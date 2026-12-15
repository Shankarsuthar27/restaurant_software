import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateOrderTotals } from '../src/utils/format.ts';
import { cancelBill, correctPayment, gstExport } from '../src/utils/ledger.ts';

const user = { id: 'u1', fullName: 'Cashier' };
const bill = {
  id: 'o1', billNo: 'INV-2', status: 'complete', tableId: 'T3',
  total: 263, subTotal: 250, taxAmount: 12.5, cgstAmount: 6.25, sgstAmount: 6.25,
  cashReturn: 0, paidAmount: 263, roundOff: 0.5,
  payments: [
    { id: 'p1', amount: 100, method: 'cash', paidAt: '2026-01-02T12:00:00Z' },
    { id: 'p2', amount: 163, method: 'upi', paidAt: '2026-01-02T12:01:00Z', txnNumber: 'REF-42' },
  ],
};
const draft = { id: 'o2', status: 'running', tableId: 'T3', total: 0, payments: [] };
const state = {
  orders: [bill, draft], tables: [{ id: 'T3', status: 'running' }],
  kots: [{ orderId: 'o1', status: 'complete' }, { orderId: 'o2', status: 'preparing' }],
};

test('a correction preserves split amounts, references, paid times and previous edits', () => {
  const first = correctPayment(bill, 'p2', 'card', user);
  const second = correctPayment(first, 'p2', 'online', user);
  assert.deepEqual(second.payments, [bill.payments[0], { ...bill.payments[1], method: 'online' }]);
  assert.equal(second.paidAmount, bill.paidAmount);
  assert.equal(first.billHistory.length, 1);
  assert.deepEqual(second.billHistory.map(e => [e.staffId, e.paymentId, e.from, e.to, e.amount]), [
    ['u1', 'p2', 'upi', 'card', 163], ['u1', 'p2', 'card', 'online', 163],
  ]);
  assert.equal(correctPayment(second, 'p2', 'online', user), second);
  assert.equal(correctPayment(draft, 'p1', 'cash', user), draft);
});

test('cash change requires enough remaining cash tender', () => {
  const withChange = { ...bill, total: 260, cashReturn: 3 };
  assert.equal(correctPayment(withChange, 'p1', 'card', user), withChange);
  assert.equal(correctPayment(withChange, 'p2', 'card', user).payments[1].method, 'card');
  const digital = { ...withChange, payments: [{ ...bill.payments[1], amount: 263 }] };
  assert.equal(correctPayment(digital, 'p2', 'wallet', user).payments[0].method, 'wallet');
});

test('voiding a historical invoice preserves the new T3 order and kitchen tickets', () => {
  assert.equal(cancelBill(state, bill.id, '   ', user), state);
  const result = cancelBill(state, bill.id, ' Duplicate ', user);
  assert.equal(result.tables[0].status, 'running');
  assert.deepEqual(result.kots, state.kots);
  assert.equal(result.orders[1], draft);
  const voided = result.orders[0];
  assert.equal(voided.cancelReason, 'Duplicate');
  assert.equal(voided.billHistory[0].previousStatus, 'complete');
  assert.equal(correctPayment(voided, 'p1', 'card', user), voided);
  assert.equal(cancelBill(result, bill.id, 'Again', user), result);
});

test('voiding the active order releases its table and cancels its open KOT', () => {
  const result = cancelBill(state, draft.id, 'Guest left', user);
  assert.equal(result.tables[0].status, 'available');
  assert.equal(result.kots[0].status, 'complete');
  assert.equal(result.kots[1].status, 'cancelled');
  assert.equal(result.kots[1].cancelReason, 'Guest left');
});

test('GST export keeps one row per bill with both payment and void history', () => {
  const edited = correctPayment(bill, 'p2', 'card', user);
  const result = cancelBill({ ...state, orders: [edited] }, bill.id, 'Duplicate', user);
  const { headers, rows } = gstExport(result.orders, 'GSTIN');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].length, headers.length);
  const cell = name => rows[0][headers.indexOf(name)];
  assert.equal(cell('CGST') + cell('SGST'), cell('GST'));
  assert.equal(cell('Total'), 263);
  assert.equal(cell('Status'), 'cancelled');
  assert.match(cell('Payments'), /REF-42/);
  assert.match(cell('Audit History'), /Cashier.*UPI to Card.*Duplicate/);
});

test('GST components reconcile to the recorded amount for odd and even paise', () => {
  for (const price of [250, 745, 19, 0]) {
    const totals = calculateOrderTotals({
      items: [{ qty: 1, unitPrice: price, addons: [], taxRatePct: 5, taxType: 'exclusive' }],
      discountType: 'fixed', discountValue: 0, serviceChargePct: 0, deliveryCharge: 0,
      containerCharge: 0, waiterTip: 0, loyaltyRedeemedAmount: 0, taxRemoved: false,
    });
    assert.equal(Math.round(100 * (totals.cgstAmount + totals.sgstAmount)), price * 5);
    assert.equal(totals.taxAmount, price * 5 / 100);
    if (price === 250) assert.deepEqual([totals.total, totals.roundOff], [263, 0.5]);
  }
});
