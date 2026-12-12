import React, { useEffect, useState } from 'react';
import { CheckCircle2, Gift, Plus, Printer, RotateCcw, UserPlus } from 'lucide-react';
import { useHospitality } from '../store/HospitalityStore';
import type { PaymentMethod } from '../types';
import { calculateOrderTotals, formatShortINR } from '../utils/format';
import { Badge, Button, Drawer, Input } from '../components/ui';
import { CustomerModal } from '../components/CustomerModal';

const PAYMENT_MODES: { key: PaymentMethod; label: string }[] = [
  { key: 'cash', label: 'CASH' },
  { key: 'card', label: 'CARD' },
  { key: 'wallet', label: 'WALLET' },
  { key: 'razorpay', label: 'RAZORPAY / 3P' },
  { key: 'upi', label: 'UPI' },
  { key: 'cod', label: 'CASH ON DELIVERY' },
  { key: 'online', label: 'ONLINE PAYMENT' },
];

export const TenderDrawer: React.FC = () => {
  const { state, tenderOrderId, setTenderOrderId, settleOrder, updateOrderMeta } = useHospitality();
  const order = state.orders.find((o) => o.id === tenderOrderId);

  const [discountType, setDiscountType] = useState<'pct' | 'fixed'>('fixed');
  const [discountValue, setDiscountValue] = useState(0);
  const [discountCode, setDiscountCode] = useState('');
  const [showDiscountPicker, setShowDiscountPicker] = useState(false);
  const [loyaltyPts, setLoyaltyPts] = useState(0);
  const [deliveryCharge, setDeliveryCharge] = useState(0);
  const [containerCharge, setContainerCharge] = useState(0);
  const [waiterTip, setWaiterTip] = useState(0);
  const [serviceChargePct, setServiceChargePct] = useState(0);
  const [taxRemoved, setTaxRemoved] = useState(false);
  const [ebill, setEbill] = useState(true);
  const [txnNumber, setTxnNumber] = useState('');
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [showCustModal, setShowCustModal] = useState(false);
  const [error, setError] = useState('');

  const customer = order?.customerId ? state.customers.find((c) => c.id === order.customerId) : undefined;

  useEffect(() => {
    if (!order) return;
    setDiscountType(order.discountType);
    setDiscountValue(order.discountValue);
    setDiscountCode(order.discountCode || '');
    setLoyaltyPts(order.loyaltyRedeemedPts);
    setDeliveryCharge(order.deliveryCharge);
    setContainerCharge(order.containerCharge);
    setWaiterTip(order.waiterTip);
    setServiceChargePct(order.serviceChargePct);
    setTaxRemoved(order.taxRemoved);
    setTxnNumber('');
    setError('');
    setAmounts({ cash: String(order.total) });
  }, [order?.id]);

  if (!order) return null;

  const totals = calculateOrderTotals({
    items: order.items,
    discountType,
    discountValue,
    serviceChargePct,
    deliveryCharge,
    containerCharge,
    waiterTip,
    taxRemoved,
    loyaltyRedeemedAmount: loyaltyPts,
  });

  const paidSum = PAYMENT_MODES.reduce((s, m) => s + (parseFloat(amounts[m.key] || '0') || 0), 0);
  const balanceDue = Math.max(0, Number((totals.total - paidSum).toFixed(2)));
  const cashReturn = Math.max(0, Number((paidSum - totals.total).toFixed(2)));

  const fillFullMode = (mode: PaymentMethod) => {
    setAmounts({ [mode]: String(totals.total) });
  };

  const handleSettle = (opts: { print?: boolean; complimentary?: boolean }) => {
    setError('');
    const payments = PAYMENT_MODES.map((m) => ({
      method: m.key,
      amount: parseFloat(amounts[m.key] || '0') || 0,
      txnNumber,
    })).filter((p) => p.amount > 0);

    const res = settleOrder(order.id, {
      payments,
      discountType,
      discountValue,
      discountCode,
      serviceChargePct,
      deliveryCharge,
      containerCharge,
      waiterTip,
      taxRemoved,
      loyaltyRedeemedPts: loyaltyPts,
      complimentary: opts.complimentary,
      print: opts.print,
      ebill,
    });
    if (!res.ok && res.error) setError(res.error);
  };

  return (
    <>
      <Drawer
        open={Boolean(tenderOrderId)}
        onClose={() => setTenderOrderId(null)}
        title={`Tender & Settlement — ${order.tableLabel || 'Order'}`}
        subtitle={`${order.billNo ? `Bill #${order.billNo} • ` : ''}${order.items.length} item(s) • ${order.orderType.replace('_', ' ').toUpperCase()}`}
        wide
      >
        {/* Top Customer Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--color-bg)] border border-[var(--color-border)] rounded-[10px] p-3 mb-4">
          <div className="flex items-center gap-2.5 text-sm">
            <span className="font-medium text-[var(--color-text-muted)]">Guest / Customer:</span>
            <span className="font-semibold text-[var(--color-text)]">
              {customer ? `${customer.name} (${customer.mobile})` : order.customerName || 'Walk-in Guest'}
            </span>
            {customer && <Badge variant="accent">{customer.loyaltyPoints} Loyalty Pts</Badge>}
          </div>
          <Button size="sm" variant="outline" onClick={() => setShowCustModal(true)}>
            <UserPlus className="w-3.5 h-3.5" /> {customer ? 'Change Customer' : 'Add Customer'}
          </Button>
        </div>

        {/* Two-column Tender layout matching S11 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Sale Summary Card */}
          <div className="lg:col-span-5 bg-[var(--color-bg)] border border-[var(--color-border)] rounded-[12px] p-4 space-y-3 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-2">
              <h3 className="text-sm font-semibold text-[var(--color-accent)]">Sale Summary</h3>
              <span className="text-xs text-[var(--color-text-muted)]">{order.items.reduce((s, i) => s + i.qty, 0)} qty</span>
            </div>

            {/* Discount Row */}
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--color-text)]">Discount {discountCode ? `(${discountCode})` : ''}</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono-num text-[var(--color-danger)]">-{formatShortINR(totals.discountAmount)}</span>
                  <button
                    type="button"
                    onClick={() => setShowDiscountPicker((v) => !v)}
                    className="p-1 rounded-full border border-[var(--color-accent)] text-[var(--color-accent)] hover:bg-[var(--color-surface-subtle)] cursor-pointer"
                    aria-label="Apply discount"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
              {showDiscountPicker && (
                <div className="mt-2 p-2.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] space-y-2">
                  <div className="flex flex-wrap gap-1">
                    {state.discounts.filter((d) => d.isActive).map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          setDiscountType(d.discountType);
                          setDiscountValue(d.value);
                          setDiscountCode(d.code);
                        }}
                        className="px-2 py-1 text-[11px] rounded border border-[var(--color-border-input)] bg-[var(--color-bg)] hover:border-[var(--color-accent)] cursor-pointer"
                      >
                        {d.code} ({d.discountType === 'pct' ? `${d.value}%` : `₹${d.value}`})
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={discountType}
                      onChange={(e) => setDiscountType(e.target.value as 'pct' | 'fixed')}
                      className="h-8 px-2 text-xs border border-[var(--color-border-input)] rounded bg-white"
                    >
                      <option value="pct">%</option>
                      <option value="fixed">₹ Flat</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      value={discountValue}
                      onChange={(e) => {
                        setDiscountValue(Number(e.target.value) || 0);
                        setDiscountCode('CUSTOM');
                      }}
                      className="h-8 px-2 text-xs border border-[var(--color-border-input)] rounded w-full bg-white"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Loyalty Redeem */}
            <div className="flex items-center justify-between text-xs">
              <span>
                Loyalty Points: <strong>{customer?.loyaltyPoints ?? 0}</strong>
              </span>
              <Button
                size="xs"
                variant="secondary"
                disabled={!customer || customer.loyaltyPoints <= 0}
                onClick={() => setLoyaltyPts(Math.min(customer?.loyaltyPoints ?? 0, Math.floor(totals.total / 2)))}
              >
                Redeem {loyaltyPts > 0 ? `(${loyaltyPts} pts)` : ''}
              </Button>
            </div>

            {/* Numeric Charges */}
            {[
              { label: 'Delivery Charge', value: deliveryCharge, set: setDeliveryCharge },
              { label: 'Container Charge', value: containerCharge, set: setContainerCharge },
              { label: 'Waiter Tip', value: waiterTip, set: setWaiterTip },
              { label: 'Service Charge %', value: serviceChargePct, set: setServiceChargePct },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => row.set(0)}
                    aria-label={`Reset ${row.label}`}
                    className="text-[var(--color-text-muted)] hover:text-[var(--color-text)] cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                  <span>{row.label}</span>
                </div>
                <input
                  type="number"
                  min={0}
                  value={row.value}
                  onChange={(e) => row.set(Math.max(0, Number(e.target.value) || 0))}
                  className="w-24 h-8 px-2 text-right font-mono-num text-xs border border-[var(--color-border-input)] rounded bg-[var(--color-bg)]"
                />
              </div>
            ))}

            <label className="flex items-center gap-2 text-xs cursor-pointer pt-1">
              <input type="checkbox" checked={taxRemoved} onChange={(e) => setTaxRemoved(e.target.checked)} />
              <span>Remove Tax (Tax Exempt)</span>
            </label>

            <div className="border-t border-[var(--color-border)] pt-2.5 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--color-text-muted)]">Sub Total</span>
                <span className="font-mono-num">{formatShortINR(totals.subTotal)}</span>
              </div>
              {!taxRemoved && (
                <div className="flex justify-between">
                  <span className="text-[var(--color-text-muted)]">CGST + SGST</span>
                  <span className="font-mono-num">{formatShortINR(totals.taxAmount)}</span>
                </div>
              )}
              {loyaltyPts > 0 && (
                <div className="flex justify-between text-[var(--color-success)]">
                  <span>Loyalty Redeemed</span>
                  <span className="font-mono-num">-{formatShortINR(loyaltyPts)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold pt-2 border-t border-[var(--color-border)]">
                <span>Grand Total</span>
                <span className="font-mono-num text-[var(--color-accent)]">{formatShortINR(totals.total)}</span>
              </div>
            </div>
          </div>

          {/* Right: Split payment grid */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              {/* Payment Modes Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {PAYMENT_MODES.map((m) => (
                  <div
                    key={m.key}
                    className="bg-[var(--color-bg)] border border-[var(--color-border)] rounded-[10px] p-2.5 hover:border-[var(--color-accent)] transition-colors"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-semibold text-[var(--color-accent)]">{m.label}</span>
                      <button
                        type="button"
                        onClick={() => fillFullMode(m.key)}
                        className="text-[10px] text-[var(--color-text-muted)] hover:text-[var(--color-accent)] underline cursor-pointer"
                      >
                        Exact
                      </button>
                    </div>
                    <input
                      type="number"
                      min={0}
                      placeholder="0.00"
                      value={amounts[m.key] ?? ''}
                      onChange={(e) => setAmounts((prev) => ({ ...prev, [m.key]: e.target.value }))}
                      className="w-full h-9 px-2.5 text-sm font-mono-num border border-[var(--color-border-input)] rounded-[8px] bg-[var(--color-bg)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
                    />
                  </div>
                ))}
              </div>

              {/* Settlement Summary Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-[var(--color-bg)] border border-[var(--color-border)] rounded-[10px] p-2.5">
                  <div className="text-[10px] font-semibold uppercase text-[var(--color-text-muted)]">Balance / Due</div>
                  <div className={`text-base font-bold font-mono-num mt-1 ${balanceDue > 0 ? 'text-[var(--color-danger)]' : 'text-[var(--color-success)]'}`}>
                    {formatShortINR(balanceDue)}
                  </div>
                </div>
                <div className="bg-[var(--color-bg)] border border-[var(--color-border)] rounded-[10px] p-2.5">
                  <div className="text-[10px] font-semibold uppercase text-[var(--color-text-muted)]">Total Tendered</div>
                  <div className="text-base font-bold font-mono-num mt-1">{formatShortINR(paidSum)}</div>
                </div>
                <div className="bg-[var(--color-bg)] border border-[var(--color-border)] rounded-[10px] p-2.5">
                  <div className="text-[10px] font-semibold uppercase text-[var(--color-text-muted)]">Cash Return</div>
                  <div className="text-base font-bold font-mono-num mt-1 text-[var(--color-accent-secondary)]">
                    {formatShortINR(cashReturn)}
                  </div>
                </div>
                <div className="bg-[var(--color-bg)] border border-[var(--color-border)] rounded-[10px] p-2.5">
                  <div className="text-[10px] font-semibold uppercase text-[var(--color-text-muted)] mb-1">TXN / UPI Ref</div>
                  <input
                    type="text"
                    placeholder="Optional ref"
                    value={txnNumber}
                    onChange={(e) => setTxnNumber(e.target.value)}
                    className="w-full h-7 px-2 text-xs border border-[var(--color-border-input)] rounded bg-[var(--color-bg)]"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                <input type="checkbox" checked={ebill} onChange={(e) => setEbill(e.target.checked)} />
                <span>Send WhatsApp E-Bill automatically on settlement</span>
              </label>

              {error && <p className="text-xs font-medium text-[var(--color-danger)]">{error}</p>}
            </div>

            {/* Footer Action Buttons */}
            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[var(--color-border)]">
              <Button variant="outline" onClick={() => setTenderOrderId(null)}>
                Close
              </Button>
              <Button variant="secondary" onClick={() => handleSettle({ complimentary: true })}>
                <Gift className="w-4 h-4" /> Complimentary
              </Button>
              <Button variant="primary" onClick={() => handleSettle({ print: false })}>
                <CheckCircle2 className="w-4 h-4" /> Save Settlement
              </Button>
              <Button variant="teal" onClick={() => handleSettle({ print: true })}>
                <Printer className="w-4 h-4" /> Save & Print Bill
              </Button>
            </div>
          </div>
        </div>
      </Drawer>

      <CustomerModal
        open={showCustModal}
        onClose={() => setShowCustModal(false)}
        initialCustomer={customer}
        onSelect={(c) => {
          updateOrderMeta(order.id, { customerId: c.id, customerName: c.name, customerPhone: c.mobile });
        }}
      />
    </>
  );
};
