import type { BillEvent, Order, PaymentMethod, StaffUser } from '../types';
import type { HospitalityState } from '../data/seed';

export const paymentNames: Record<PaymentMethod, string> = {
  cash: 'Cash', upi: 'UPI', card: 'Card', wallet: 'Wallet', online: 'Online',
  bank_transfer: 'Bank transfer', cod: 'COD', razorpay: 'Razorpay',
};

export function paymentLabel(order: Order) {
  return order.payments.map(p => paymentNames[p.method]).join(' + ') || '—';
}

export const billDate = (order: Order) => order.settledAt || order.createdAt;

export function eventDetails(order: Order, user: StaffUser | null, at = new Date().toISOString()) {
  return {
    at, staffId: user?.id || '', staffName: user?.fullName || user?.username || 'Staff',
    total: order.total, cgst: order.cgstAmount, sgst: order.sgstAmount,
  };
}

export function recordBillEvent(order: Order, event: BillEvent): Order {
  return { ...order, billHistory: [...(order.billHistory ?? []), event] };
}

export function canChangePaymentMode(order: Order, paymentId: string, method: PaymentMethod) {
  // Only moving a cash payment to another mode can reduce the cash available for change.
  if (method === 'cash' || !order.cashReturn || !order.payments.some(p => p.id === paymentId && p.method === 'cash')) return true;
  const remaining = order.payments.reduce((sum, p) =>
    sum + (p.id !== paymentId && p.method === 'cash' ? p.amount : 0), 0);
  return Math.round(remaining * 100) >= Math.round(order.cashReturn * 100);
}

export function correctPayment(order: Order, paymentId: string, method: PaymentMethod, user: StaffUser | null) {
  const payment = order.payments.find(p => p.id === paymentId);
  if (order.status !== 'complete' || !payment || payment.method === method || !canChangePaymentMode(order, paymentId, method)) return order;
  const payments = order.payments.map(p => p.id === paymentId ? { ...p, method } : p);
  return recordBillEvent({ ...order, payments }, {
    ...eventDetails(order, user), kind: 'payment', paymentId, amount: payment.amount, from: payment.method, to: method,
  });
}

export function cancelBill(state: HospitalityState, id: string, reason: string, user: StaffUser | null): HospitalityState {
  const order = state.orders.find(o => o.id === id);
  if (!order || order.status === 'cancelled' || !reason.trim()) return state;
  const cancelReason = reason.trim();
  const cancelled = recordBillEvent({ ...order, status: 'cancelled', cancelReason }, {
    ...eventDetails(order, user), kind: 'void', reason: cancelReason, previousStatus: order.status,
  });
  const active = (o: Order) => o.status === 'running' || o.status === 'pending_tender';
  const releaseTable = order.tableId && active(order) &&
    !state.orders.some(o => o.id !== id && o.tableId === order.tableId && active(o));
  return {
    ...state,
    orders: state.orders.map(o => o.id === id ? cancelled : o),
    tables: releaseTable ? state.tables.map(t =>
      t.id === order.tableId && t.status !== 'merged' ? { ...t, status: 'available' } : t
    ) : state.tables,
    kots: state.kots.map(k => k.orderId === id && k.status !== 'complete' && k.status !== 'cancelled'
      ? { ...k, status: 'cancelled', cancelReason } : k),
  };
}

export function describeEvent(event: BillEvent) {
  switch (event.kind) {
    case 'issued': return 'Bill generated';
    case 'settled': return 'Bill settled';
    case 'complimentary': return 'Marked complimentary';
    case 'void': return `Voided (${event.previousStatus.replaceAll('_', ' ')}) — ${event.reason}`;
    case 'payment': return `Payment changed from ${paymentNames[event.from]} to ${paymentNames[event.to]} (₹${event.amount.toFixed(2)})`;
  }
}

// Keep one row per bill so payment corrections never duplicate invoice totals.
export function gstExport(orders: Order[], gstin: string) {
  const headers = [
    'Bill No', 'Order ID', 'GSTIN', 'Created', 'Created By', 'Settled', 'Order Type', 'Table', 'Customer',
    'Sub Total', 'Discount', 'CGST', 'SGST', 'GST', 'Service Charge', 'Delivery', 'Container', 'Tip',
    'Loyalty Redeemed', 'Round Off', 'Total', 'Payment Mode', 'Paid', 'Cash Return', 'Credit Due',
    'Status', 'Void Reason', 'Payments', 'Audit History',
  ];
  const rows = orders.map(o => [
    o.billNo || 'Draft', o.id, gstin, o.createdAt, o.createdBy, o.settledAt, o.orderType, o.tableLabel,
    o.customerName || 'Walk-in', o.subTotal, o.discountAmount, o.cgstAmount, o.sgstAmount, o.taxAmount,
    o.serviceChargeAmount, o.deliveryCharge, o.containerCharge, o.waiterTip, o.loyaltyRedeemedAmount,
    o.roundOff, o.total, paymentLabel(o), o.paidAmount, o.cashReturn, o.creditDue, o.status, o.cancelReason,
    o.payments.map(p => [p.id, p.paidAt, paymentNames[p.method], p.amount.toFixed(2), p.txnNumber].filter(Boolean).join(' ')).join(' | '),
    o.billHistory?.map(e => [
      e.at, e.staffName, e.staffId, describeEvent(e), e.kind === 'payment' ? e.paymentId : '',
      `Total ${e.total} CGST ${e.cgst} SGST ${e.sgst}`,
    ].filter(Boolean).join(' ')).join(' | '),
  ]);
  return { headers, rows };
}
