import { useState } from 'react';
import { ArrowRight, Clock3 } from 'lucide-react';
import { useHospitality } from '../store/HospitalityStore';
import type { AdvanceOrder, Order, PaymentMethod } from '../types';
import { addDaysISO, formatShortINR as money, todayISO } from '../utils/format';
import { canChangePaymentMode, describeEvent, paymentNames } from '../utils/ledger';
import { Button, Input, Modal, Select } from './ui';

export type BillAction = 'history' | 'payment' | 'void';
type DialogProps = { onClose: () => void };

function BillHistory({ order }: { order: Order }) {
  const events = order.billHistory ?? [];
  const amounts: [string, number][] = [
    ['Sub total', order.subTotal], ['Discount', -order.discountAmount],
    ['CGST', order.cgstAmount], ['SGST', order.sgstAmount],
    ['Service charge', order.serviceChargeAmount], ['Delivery', order.deliveryCharge],
    ['Container', order.containerCharge], ['Tip', order.waiterTip],
    ['Loyalty redeemed', -order.loyaltyRedeemedAmount], ['Round off', order.roundOff],
    ['Total', order.total], ['Cash returned', order.cashReturn], ['Credit due', order.creditDue],
  ];
  const lines = [
    { label: 'Order opened', at: order.createdAt, actor: order.createdBy },
    ...(order.settledAt && !events.some(e => e.kind === 'settled' || e.kind === 'complimentary')
      ? [{ label: order.status === 'complimentary' ? 'Marked complimentary' : 'Bill settled', at: order.settledAt, actor: '' }] : []),
    ...events.map(e => ({
      label: describeEvent(e), at: e.at, actor: e.staffName,
      detail: `Total ${money(e.total)} · CGST ${money(e.cgst)} · SGST ${money(e.sgst)}`,
    })),
  ].reverse();
  return (
    <div className="space-y-5 text-sm">
      <div className="rounded-lg bg-slate-50 p-3 grid sm:grid-cols-2 gap-2 text-xs tabular-nums">
        {amounts.filter(([label, value]) => value || ['Sub total', 'CGST', 'SGST', 'Total'].includes(label))
        .map(([label, value]) => <div key={label} className="flex flex-wrap justify-between gap-1 px-1">
          <span className="text-slate-500">{label}</span><strong>{money(value)}</strong>
        </div>)}
      </div>
      {order.payments.length > 0 && <div>
        <h3 className="mb-2 font-semibold">Recorded payments</h3>
        {order.payments.map(p => <div key={p.id} className="flex justify-between gap-3 py-1 text-xs">
          <div className="break-all">{paymentNames[p.method]} {p.txnNumber && ' · ' + p.txnNumber}
            <div className="text-slate-500">{new Date(p.paidAt).toLocaleString('en-IN')}</div>
          </div>
          <strong className="whitespace-nowrap">{money(p.amount)}</strong>
        </div>)}
      </div>}
      <div>
        <h3 className="mb-3 font-semibold">Audit history</h3>
        {order.status === 'cancelled' && !events.some(e => e.kind === 'void') &&
          <p className="mb-3 text-xs text-red-700">Voided · {order.cancelReason || 'Reason unavailable'}</p>}
        <ol className="ml-2 border-l border-slate-200">
          {lines.map((line, index) => <li key={index} className="relative pl-5 pb-4 last:pb-0 break-words">
            <Clock3 size={16} className="absolute -left-2 top-0.5 bg-white text-blue-800" />
            <div className="font-medium">{line.label}</div>
            <p className="text-xs text-slate-500 mt-0.5">{new Date(line.at).toLocaleString('en-IN')}{line.actor && ' · ' + line.actor}</p>
            {'detail' in line && <p className="text-xs text-slate-600 mt-1">{line.detail}</p>}
          </li>)}
        </ol>
      </div>
    </div>
  );
}

export function BillDialog({ action, order, onClose }: DialogProps & { action: BillAction; order: Order }) {
  const { voidBill, updateBillPaymentMethod } = useHospitality();
  const [reason, setReason] = useState('');
  const [paymentId, setPaymentId] = useState(order.payments[0]?.id);
  const [method, setMethod] = useState<PaymentMethod>(order.payments[0]?.method);
  const payment = order.payments.find(p => p.id === paymentId);
  const title = { history: 'Bill details', payment: 'Edit payment mode', void: 'Void bill' }[action];
  const customer = [order.tableLabel, order.customerName || 'Walk-in', money(order.total)].filter(Boolean).join(' · ');
  const insufficientCash = !canChangePaymentMode(order, paymentId, method);
  return (
    <Modal open onClose={onClose} title={`${title} · ${order.billNo || 'Draft'}`} subtitle={customer} size={action === 'history' ? 'md' : 'sm'}>
      {action === 'history' ? <BillHistory order={order} /> : action === 'void' ? (
        <form className="space-y-4" onSubmit={event => {
          event.preventDefault();
          if (!reason.trim()) return;
          voidBill(order.id, reason);
          onClose();
        }}>
          <p className="text-sm text-slate-600">This cancels the bill and any open kitchen tickets. The original amounts stay in the audit history. No refund is issued automatically.</p>
          <Input autoFocus required maxLength={300} label="Reason for void" value={reason} onChange={e => setReason(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Keep bill</Button>
            <Button type="submit" variant="danger" disabled={!reason.trim() || order.status === 'cancelled'}>Confirm void</Button>
          </div>
        </form>
      ) : payment && order.status === 'complete' ? (
        <form className="space-y-4" onSubmit={event => {
          event.preventDefault();
          if (insufficientCash || payment.method === method) return;
          updateBillPaymentMethod(order.id, payment.id, method);
          onClose();
        }}>
          {order.payments.length > 1 && <Select label="Payment to edit" value={paymentId} onChange={e => {
            const selected = order.payments.find(p => p.id === e.target.value)!;
            setPaymentId(selected.id);
            setMethod(selected.method);
          }}>
            {order.payments.map((p, i) => <option key={p.id} value={p.id}>{i + 1}. {paymentNames[p.method]} · {money(p.amount)}</option>)}
          </Select>}
          <div className="flex items-end gap-3">
            <div className="flex-1 text-sm"><div className="text-xs text-slate-500 mb-1">Current mode</div>
              <div className="min-h-9 flex items-center font-semibold">{paymentNames[payment.method]} · {money(payment.amount)}</div>
            </div>
            <ArrowRight className="mb-2.5 text-slate-400" size={16} />
            <div className="flex-1">
              <Select autoFocus label="New mode" value={method} onChange={e => setMethod(e.target.value as PaymentMethod)}>
                {Object.entries(paymentNames).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </Select>
            </div>
          </div>
          {insufficientCash ? <p role="alert" className="text-sm text-red-700">Keep at least {money(order.cashReturn)} in cash to cover the change returned.</p> :
            <p className="text-xs text-slate-600">Only the payment mode changes. The amount, reference and payment time stay on record.</p>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={insufficientCash || payment.method === method}>Save change</Button>
          </div>
        </form>
      ) : <p>This payment is no longer available for editing.</p>}
    </Modal>
  );
}

export function AdvanceDialog({ onClose }: DialogProps) {
  const { addAdvanceOrder, currentUser } = useHospitality();
  const [net, setNet] = useState('');
  const [paid, setPaid] = useState('');
  const [error, setError] = useState('');
  return (
    <Modal open onClose={onClose} title="New advance order" size="sm">
      <form className="space-y-3" onSubmit={event => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const field = (name: string) => String(form.get(name) ?? '').trim();
        if (!field('customer') || !field('phone')) return setError('Enter a customer name and phone number.');
        if (new Date(field('date') + 'T' + field('time')).getTime() <= Date.now()) return setError('Choose a future delivery time.');
        addAdvanceOrder({
          orderType: field('type') as AdvanceOrder['orderType'], orderDate: todayISO(),
          deliveryDate: field('date'), deliveryTime: field('time'), customerName: field('customer'),
          phone: field('phone'), username: currentUser?.username || currentUser?.fullName || 'Staff',
          status: 'scheduled', advancePaid: Number(paid), netAmount: Number(net), notes: field('notes'),
        });
        onClose();
      }}>
        <Input autoFocus required name="customer" label="Customer or event name" />
        <div className="grid min-[420px]:grid-cols-2 gap-3">
          <Input required type="tel" name="phone" label="Phone" />
          <Select name="type" label="Order type">
            <option value="catering">Catering</option><option value="dine_in">Dine in</option>
            <option value="take_away">Take away</option><option value="delivery">Delivery</option>
          </Select>
          <Input required name="date" label="Delivery date" type="date" min={todayISO()} defaultValue={addDaysISO(todayISO(), 1)} />
          <Input required name="time" label="Delivery time" type="time" defaultValue="19:00" />
          <Input required label="Net amount (₹)" type="number" min="0.01" step="0.01" value={net} onChange={e => setNet(e.target.value)} />
          <Input label="Advance paid (₹)" type="number" min="0" max={net} step="0.01" placeholder="0.00" value={paid} onChange={e => setPaid(e.target.value)} />
        </div>
        <Input name="notes" label="Menu or event notes" />
        {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
        <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
          <span className="mr-auto text-sm font-medium">Due {money(Math.max(0, Number(net) - Number(paid)))}</span>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit">Schedule order</Button>
        </div>
      </form>
    </Modal>
  );
}
