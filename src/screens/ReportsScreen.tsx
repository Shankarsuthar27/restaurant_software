import React, { useState } from 'react';
import { Download, Plus, Printer, Search, Trash2 } from 'lucide-react';
import { useHospitality } from '../store/HospitalityStore';
import type { PaymentMethod } from '../types';
import { Badge, Button, Card, Input, Modal, Select } from '../components/ui';
import { addDaysISO, downloadCSV, formatDisplayDate, formatShortINR, todayISO } from '../utils/format';

type ReportTab = 'bills' | 'kots' | 'advance';

const paymentLabel = (paymentMethods: PaymentMethod[]) => {
  if (paymentMethods.length === 0) return '—';
  return paymentMethods
    .map((method) => method.replace('_', ' ').toUpperCase())
    .join(' + ');
};

export const ReportsScreen: React.FC = () => {
  const { state, setPrintDoc, voidBill, updateBillPaymentMethod, addAdvanceOrder } = useHospitality();
  const [tab, setTab] = useState<ReportTab>('bills');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Void Modal
  const [voidTargetId, setVoidTargetId] = useState<string | null>(null);
  const [voidReason, setVoidReason] = useState('Customer requested cancellation');

  // New Advance Order Modal (S23)
  const [advModal, setAdvModal] = useState(false);
  const [advName, setAdvName] = useState('');
  const [advPhone, setAdvPhone] = useState('');
  const [advDate, setAdvDate] = useState(addDaysISO(todayISO(), 1));
  const [advTime, setAdvTime] = useState('19:00');
  const [advNet, setAdvNet] = useState('5000');
  const [advPaid, setAdvPaid] = useState('1500');
  const [advNotes, setAdvNotes] = useState('');

  const filteredBills = state.orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (o.billNo || '').toLowerCase().includes(q) ||
        (o.customerName || '').toLowerCase().includes(q) ||
        (o.tableLabel || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const exportBillsCSV = () => {
    downloadCSV(
      `hospitflow-bills-${todayISO()}.csv`,
      ['Bill No', 'Order Type', 'Table', 'Customer', 'Sub Total', 'CGST', 'SGST', 'Discount', 'Total', 'Payment Mode', 'Status'],
      filteredBills.map((b) => [
        b.billNo || 'Draft',
        b.orderType,
        b.tableLabel || '',
        b.customerName || '',
        b.subTotal,
        b.cgstAmount,
        b.sgstAmount,
        b.discountAmount,
        b.total,
        paymentLabel(b.payments.map((payment) => payment.method)),
        b.status,
      ])
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold">Bills, KOTs & Advance Order Ledgers</h1>
          <p className="text-xs text-[var(--color-text-muted)]">
            Full GST audit logs including payment edits, voids, and CSV export.
          </p>
        </div>
        <div className="flex gap-2">
          {tab === 'bills' && (
            <Button size="sm" variant="outline" onClick={exportBillsCSV}>
              <Download className="w-3.5 h-3.5" /> Export GST CSV
            </Button>
          )}
          {tab === 'advance' && (
            <Button size="sm" onClick={() => setAdvModal(true)}>
              <Plus className="w-3.5 h-3.5" /> New Advance Order
            </Button>
          )}
        </div>
      </div>

      <div className="flex gap-1.5 border-b border-[var(--color-border)] pb-2">
        <Button size="sm" variant={tab === 'bills' ? 'primary' : 'secondary'} onClick={() => setTab('bills')}>
          Bill Listing ({state.orders.length})
        </Button>
        <Button size="sm" variant={tab === 'kots' ? 'primary' : 'secondary'} onClick={() => setTab('kots')}>
          KOT Listing ({state.kots.length})
        </Button>
        <Button size="sm" variant={tab === 'advance' ? 'primary' : 'secondary'} onClick={() => setTab('advance')}>
          Advance Orders ({state.advanceOrders.length})
        </Button>
      </div>

      {/* Bill listing */}
      {tab === 'bills' && (
        <Card className="p-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search bill #, customer, table, room #..."
                className="w-full h-9 pl-8 pr-3 text-xs border border-[var(--color-border-input)] rounded-[8px]"
              />
            </div>
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="complete">Completed</option>
              <option value="pending_tender">Pending Tender</option>
              <option value="running">Running</option>
              <option value="complimentary">Complimentary</option>
              <option value="cancelled">Cancelled</option>
            </Select>
          </div>

          <div className="overflow-x-auto rounded-lg border border-[var(--color-border)]">
            <table className="w-full min-w-[1180px] text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-[var(--color-text-muted)] whitespace-nowrap">
                  <th className="py-2 px-2">Bill No</th>
                  <th className="py-2 px-2">Type / Table</th>
                  <th className="py-2 px-2">Customer</th>
                  <th className="py-2 px-2">Payment Mode</th>
                  <th className="py-2 px-2 text-right">Sub Total</th>
                  <th className="py-2 px-2 text-right">GST (C+S)</th>
                  <th className="py-2 px-2 text-right">Total</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {filteredBills.map((b) => (
                  <tr key={b.id} className="hover:bg-[var(--color-surface)] whitespace-nowrap">
                    <td className="py-2.5 px-2 font-bold font-mono-num">{b.billNo || 'Draft'}</td>
                    <td className="py-2.5 px-2">
                      <span className="capitalize">{b.orderType.replace('_', ' ')}</span> ({b.tableLabel || '—'})
                    </td>
                    <td className="py-2.5 px-2">{b.customerName || 'Walk-in'}</td>
                    <td className="py-2.5 px-2">
                      {b.status === 'complete' && b.payments.length <= 1 ? (
                        <select
                          value={b.payments[0]?.method || 'cash'}
                          onChange={(e) => updateBillPaymentMethod(b.id, e.target.value as PaymentMethod)}
                          className="h-7 px-1.5 text-[11px] border border-[var(--color-border)] rounded bg-white"
                          aria-label="Update payment mode"
                        >
                          <option value="cash">CASH</option>
                          <option value="upi">UPI</option>
                          <option value="card">CARD</option>
                          <option value="wallet">WALLET</option>
                          <option value="online">ONLINE</option>
                        </select>
                      ) : (
                        <span className="uppercase text-[11px] font-medium">
                          {paymentLabel(b.payments.map((payment) => payment.method))}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono-num">{formatShortINR(b.subTotal)}</td>
                    <td className="py-2.5 px-2 text-right font-mono-num text-[var(--color-text-muted)]">
                      {formatShortINR(b.taxAmount)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-bold font-mono-num">{formatShortINR(b.total)}</td>
                    <td className="py-2.5 px-2">
                      <Badge
                        variant={
                          b.status === 'complete'
                            ? 'success'
                            : b.status === 'cancelled'
                            ? 'danger'
                            : b.status === 'complimentary'
                            ? 'warning'
                            : 'accent'
                        }
                      >
                        {b.status.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      <div className="inline-flex gap-1">
                        <Button size="xs" variant="outline" onClick={() => setPrintDoc({ kind: 'bill', orderId: b.id })}>
                          <Printer className="w-3 h-3" />
                        </Button>
                        {b.status !== 'cancelled' && (
                          <Button size="xs" variant="ghost" onClick={() => setVoidTargetId(b.id)} title="Void / Cancel Bill">
                            <Trash2 className="w-3 h-3 text-[var(--color-danger)]" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* S21: KOT Listing */}
      {tab === 'kots' && (
        <Card className="p-4">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-[var(--color-text-muted)]">
                  <th className="py-2 px-2">KOT No</th>
                  <th className="py-2 px-2">Table / Type</th>
                  <th className="py-2 px-2">Customer</th>
                  <th className="py-2 px-2">Items</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 px-2">Created</th>
                  <th className="py-2 px-2 text-right">Print</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {state.kots.map((k) => (
                  <tr key={k.id} className="hover:bg-[var(--color-surface)]">
                    <td className="py-2.5 px-2 font-bold font-mono-num">{k.kotNo}</td>
                    <td className="py-2.5 px-2">
                      <strong>{k.tableLabel}</strong> ({k.orderType.replace('_', ' ')})
                    </td>
                    <td className="py-2.5 px-2">{k.customerName || 'Walk-in'}</td>
                    <td className="py-2.5 px-2">{k.items.map((i) => `${i.qty}× ${i.itemName}`).join(', ')}</td>
                    <td className="py-2.5 px-2">
                      <Badge
                        variant={
                          k.status === 'complete' ? 'success' : k.status === 'cancelled' ? 'danger' : k.status === 'ready' ? 'teal' : 'accent'
                        }
                      >
                        {k.status.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="py-2.5 px-2 text-[var(--color-text-muted)]">
                      {new Date(k.createdAt).toLocaleTimeString('en-IN')}
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      <Button size="xs" variant="outline" onClick={() => setPrintDoc({ kind: 'kot', kotId: k.id })}>
                        <Printer className="w-3 h-3" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* S23: Advance Orders */}
      {tab === 'advance' && (
        <Card className="p-4">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-[var(--color-text-muted)]">
                  <th className="py-2 px-2">Order No</th>
                  <th className="py-2 px-2">Type</th>
                  <th className="py-2 px-2">Delivery Date & Time</th>
                  <th className="py-2 px-2">Customer</th>
                  <th className="py-2 px-2 text-right">Net Amt</th>
                  <th className="py-2 px-2 text-right">Adv. Paid</th>
                  <th className="py-2 px-2 text-right">Due Amt</th>
                  <th className="py-2 px-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {state.advanceOrders.map((a) => (
                  <tr key={a.id} className="hover:bg-[var(--color-surface)]">
                    <td className="py-2.5 px-2 font-bold font-mono-num">{a.orderNo}</td>
                    <td className="py-2.5 px-2 capitalize">{a.orderType.replace('_', ' ')}</td>
                    <td className="py-2.5 px-2">
                      {formatDisplayDate(a.deliveryDate)} • {a.deliveryTime}
                    </td>
                    <td className="py-2.5 px-2">
                      <div className="font-semibold">{a.customerName}</div>
                      <div className="text-[11px] text-[var(--color-text-muted)]">{a.phone} • {a.notes}</div>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono-num">{formatShortINR(a.netAmount)}</td>
                    <td className="py-2.5 px-2 text-right font-mono-num text-[var(--color-success)]">
                      {formatShortINR(a.advancePaid)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-bold font-mono-num text-[var(--color-danger)]">
                      {formatShortINR(Math.max(0, a.netAmount - a.advancePaid))}
                    </td>
                    <td className="py-2.5 px-2">
                      <Badge variant="accent">{a.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Void Bill Modal */}
      <Modal open={Boolean(voidTargetId)} onClose={() => setVoidTargetId(null)} title="Void / Cancel Bill" subtitle="This records a cancellation in the audit trail." size="sm">
        <div className="space-y-3">
          <Input label="Cancellation Reason *" value={voidReason} onChange={(e) => setVoidReason(e.target.value)} required />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setVoidTargetId(null)}>
              Keep Bill
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (voidTargetId) voidBill(voidTargetId, voidReason);
                setVoidTargetId(null);
              }}
            >
              Confirm Void
            </Button>
          </div>
        </div>
      </Modal>

      {/* New Advance Order Modal */}
      <Modal open={advModal} onClose={() => setAdvModal(false)} title="Schedule Advance / Catering Order" size="sm">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!advName.trim()) return;
            addAdvanceOrder({
              orderType: 'catering',
              orderDate: todayISO(),
              deliveryDate: advDate,
              deliveryTime: advTime,
              customerName: advName.trim(),
              phone: advPhone.trim(),
              username: 'manager@1',
              status: 'scheduled',
              advancePaid: Number(advPaid) || 0,
              netAmount: Number(advNet) || 0,
              notes: advNotes.trim(),
            });
            setAdvModal(false);
            setAdvName('');
            setAdvPhone('');
            setAdvNotes('');
          }}
          className="space-y-3"
        >
          <Input label="Customer / Event Name *" value={advName} onChange={(e) => setAdvName(e.target.value)} required />
          <Input label="Phone *" value={advPhone} onChange={(e) => setAdvPhone(e.target.value)} required />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Delivery Date" type="date" value={advDate} onChange={(e) => setAdvDate(e.target.value)} />
            <Input label="Delivery Time" type="time" value={advTime} onChange={(e) => setAdvTime(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Estimated Net Amount (₹)" type="number" value={advNet} onChange={(e) => setAdvNet(e.target.value)} />
            <Input label="Advance Paid (₹)" type="number" value={advPaid} onChange={(e) => setAdvPaid(e.target.value)} />
          </div>
          <Input label="Menu / Event Notes" value={advNotes} onChange={(e) => setAdvNotes(e.target.value)} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setAdvModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Schedule Order</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

