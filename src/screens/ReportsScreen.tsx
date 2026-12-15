import { useState, type ReactNode } from 'react';
import {
  Banknote, CalendarClock, CalendarDays, ChefHat, ChevronLeft, ChevronRight, CircleCheck,
  CircleSlash, Clock3, CreditCard, Download, History, IndianRupee, Pencil, Plus, Printer,
  ReceiptText, Search, Smartphone, Utensils, Wallet, X, type LucideIcon,
} from 'lucide-react';
import { useHospitality } from '../store/HospitalityStore';
import type { AdvanceOrder, KotTicket, Order } from '../types';
import { Button } from '../components/ui';
import { AdvanceDialog, BillDialog, type BillAction } from '../components/LedgerDialogs';
import { addDaysISO, downloadCSV, formatDisplayDate, formatShortINR as money, todayISO } from '../utils/format';
import { billDate, gstExport, paymentLabel } from '../utils/ledger';
import './ReportsScreen.css';

const tabs = [
  { key: 'orders', label: 'Bill Listing', short: 'Bills', icon: ReceiptText, search: 'Search bill no., customer, table or payment' },
  { key: 'kots', label: 'KOT Listing', short: 'KOTs', icon: ChefHat, search: 'Search KOT no., customer, table or item' },
  { key: 'advanceOrders', label: 'Advance Orders', short: 'Advance', icon: CalendarClock, search: 'Search order no., customer, phone or notes' },
] as const;
type Tab = typeof tabs[number]['key'];
const statuses = {
  orders: ['complete', 'pending_tender', 'running', 'complimentary', 'cancelled'],
  kots: ['running', 'preparing', 'ready', 'pending_for_bill', 'complete', 'cancelled'],
  advanceOrders: ['scheduled', 'preparing', 'completed', 'cancelled'],
};
const statusLabels: Record<string, string> = {
  complete: 'Completed', completed: 'Completed', pending_tender: 'Pending Tender', running: 'Running',
  complimentary: 'Complimentary', cancelled: 'Cancelled', preparing: 'Preparing', ready: 'Ready',
  pending_for_bill: 'Pending Bill', scheduled: 'Scheduled',
};
const emptyFilter = { query: '', status: '', period: '', start: '', end: '', page: 1 };
const pageSize = 25;
const dateTime = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const localDate = new Intl.DateTimeFormat('sv-SE');
function displayTime(value: string) {
  const time = Date.parse(value);
  return Number.isFinite(time) ? dateTime.format(time) : '—';
}
const humanize = (value: string) => value.replaceAll('_', ' ');

function Status({ value }: { value: string }) {
  const tone = {
    complete: 'bg-emerald-50 text-emerald-800', completed: 'bg-emerald-50 text-emerald-800',
    ready: 'bg-teal-50 text-teal-800', cancelled: 'bg-red-50 text-red-700',
    pending_tender: 'bg-amber-50 text-amber-800', pending_for_bill: 'bg-amber-50 text-amber-800',
    complimentary: 'bg-violet-50 text-violet-800',
  }[value] || 'bg-blue-50 text-blue-700';
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${tone}`}>
    <span className="size-1.5 rounded-full bg-current" />{statusLabels[value]}
  </span>;
}

function Summary({ stats }: { stats: [string, string | number, LucideIcon][] }) {
  const colors = ['bg-blue-50 text-blue-700', 'bg-teal-50 text-teal-700', 'bg-amber-50 text-amber-700', 'bg-violet-50 text-violet-700'];
  return <div className="ledger-summary grid grid-cols-2 md:grid-cols-4">
    {stats.map(([name, value, Icon], index) => (
      <div key={name} className="flex items-center gap-3 px-3 py-3 sm:px-5 sm:py-4">
        <span className={`hidden sm:grid shrink-0 size-10 place-items-center rounded-xl ${colors[index]}`}><Icon size={20} /></span>
        <div className="min-w-0">
          <div className="text-xs text-slate-600 font-medium">{name}</div>
          <div className="mt-1 font-bold text-lg lg:text-xl tabular-nums tracking-tight break-words">{value}</div>
        </div>
      </div>
    ))}
  </div>;
}

function Location({ item }: { item: KotTicket | Order }) {
  const type = humanize(item.orderType);
  return <div className="capitalize">{type}
    {item.tableLabel && humanize(item.tableLabel).toLowerCase() !== type &&
      <div className="text-slate-500 text-xs mt-1 normal-case">{item.tableLabel}</div>}
  </div>;
}

function Action({ label, icon: Icon, onClick, danger }: { label: string; icon: LucideIcon; onClick: () => void; danger?: boolean }) {
  return <button type="button" title={label} aria-label={label} onClick={onClick}
    className={`inline-grid size-8 place-items-center rounded-lg cursor-pointer ${danger ? 'text-red-600 hover:bg-red-50' : 'text-slate-600 hover:text-blue-800 hover:bg-blue-50'}`}>
    <Icon size={16} />
  </button>;
}

type Column<T> = [label: string, render: (item: T) => ReactNode, align?: 'right'];
function LedgerTable<T extends { id: string }>({ label, columns, rows }: { label: string; columns: Column<T>[]; rows: T[] }) {
  return <div className="overflow-x-auto"><table className="ledger-table" aria-label={label}>
    <thead><tr>{columns.map(([title, , align]) =>
      <th key={title} scope="col" style={{ textAlign: align }}>{title}</th>)}</tr></thead>
    <tbody>{rows.map(row => <tr key={row.id}>{columns.map(([title, render, align]) =>
      <td key={title} data-label={title} className={align && 'text-right whitespace-nowrap'}><div>{render(row)}</div></td>)}</tr>)}</tbody>
  </table></div>;
}

export function ReportsScreen() {
  const { state, setPrintDoc } = useHospitality();
  const [tab, setTab] = useState<Tab>('orders');
  const [filters, setFilters] = useState({ orders: emptyFilter, kots: emptyFilter, advanceOrders: emptyFilter });
  const [dialog, setDialog] = useState<{ id: string; action: BillAction } | null>(null);
  const [advanceOpen, setAdvanceOpen] = useState(false);
  const selected = state.orders.find(o => o.id === dialog?.id);
  const current = tabs.find(t => t.key === tab)!;
  const filter = filters[tab];
  const change = (patch: Partial<typeof filter>) => setFilters(prev => ({
    ...prev, [tab]: { ...prev[tab], page: 1, ...patch },
  }));
  const query = filter.query.trim().toLowerCase();
  const filtered = Boolean(filter.query || filter.status || filter.period);
  const today = todayISO();
  const [from, to] = ({
    today: [today, today], yesterday: [addDaysISO(today, -1), addDaysISO(today, -1)],
    week: [addDaysISO(today, -6), today], month: [today.slice(0, 7) + '-01', today],
    custom: [filter.start, filter.end],
  })[filter.period] ?? ['', ''];
  const invalidRange = Boolean(from && to && from > to);
  const matches = (status: string, date: string, fields: (string | undefined)[]) => {
    if (filter.status && filter.status !== status) return false;
    if (from || to) {
      if (!Number.isFinite(Date.parse(date))) return false;
      const day = date.length === 10 ? date : localDate.format(new Date(date));
      if ((from && day < from) || (to && day > to)) return false;
    }
    return !query || fields.some(field => field?.toLowerCase().includes(query));
  };

  const bills = tab !== 'orders' ? [] : state.orders.filter(o => matches(o.status, billDate(o), [
    o.billNo || 'Draft', o.customerName || 'Walk-in', o.customerPhone, o.tableLabel, humanize(o.orderType),
    paymentLabel(o), ...o.payments.map(p => p.txnNumber),
  ])).sort((a, b) => Date.parse(billDate(b)) - Date.parse(billDate(a)));
  const kots = tab !== 'kots' ? [] : state.kots.filter(k => matches(k.status, k.createdAt, [
    k.kotNo, k.customerName || 'Walk-in', k.customerPhone, k.tableLabel, humanize(k.orderType), ...k.items.map(i => i.itemName),
  ])).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const advance = tab !== 'advanceOrders' ? [] : state.advanceOrders.filter(a => matches(a.status, a.deliveryDate, [
    a.orderNo, a.customerName, a.phone, a.notes, humanize(a.orderType),
  ])).sort((a, b) => (a.deliveryDate + a.deliveryTime).localeCompare(b.deliveryDate + b.deliveryTime));
  const count = bills.length + kots.length + advance.length;
  const pageCount = Math.max(1, Math.ceil(count / pageSize));
  const page = Math.min(filter.page, pageCount);
  const start = (page - 1) * pageSize;
  const end = Math.min(start + pageSize, count);
  const completed = bills.filter(b => b.status === 'complete');
  const booked = advance.filter(a => a.status !== 'cancelled');
  const due = (a: AdvanceOrder) => Math.max(0, a.netAmount - a.advancePaid);
  const exportBills = () => {
    const { headers, rows } = gstExport(bills, state.property.gstin);
    downloadCSV(`hospitflow-bills-${today}.csv`, headers, rows);
  };

  const billColumns: Column<Order>[] = [
    ['Bill No', b => <>
      <button type="button" className="font-bold text-blue-900 cursor-pointer hover:underline" onClick={() => setDialog({ action: 'history', id: b.id })}>{b.billNo || 'Draft'}</button>
      <div className="ledger-caption">{displayTime(billDate(b))}</div>
    </>],
    ['Type / Table', b => <Location item={b} />],
    ['Customer', b => b.customerName || 'Walk-in'],
    ['Payment Mode', b => {
      if (b.status !== 'complete' || !b.payments.length) return paymentLabel(b);
      const Icon = ({ cash: Banknote, upi: Smartphone, card: CreditCard } as Record<string, LucideIcon>)[b.payments[0].method] ?? Wallet;
      return <button type="button" className="ledger-payment" aria-label={`Edit payment mode for ${b.billNo} · ${paymentLabel(b)}`}
        onClick={() => setDialog({ action: 'payment', id: b.id })}>
        <Icon size={15} /><span>{paymentLabel(b)}</span><Pencil size={12} className="text-slate-500" />
      </button>;
    }],
    ['Sub Total', b => money(b.subTotal), 'right'],
    ['GST (C+S)', b => <span className="text-slate-600" title={`CGST ${money(b.cgstAmount)} · SGST ${money(b.sgstAmount)}`}>{money(b.taxAmount)}</span>, 'right'],
    ['Total', b => <strong>{money(b.total)}</strong>, 'right'],
    ['Status', b => <Status value={b.status} />],
    ['Actions', b => <div className="inline-flex">
      <Action label={`Audit history for ${b.billNo || 'draft'}`} icon={History} onClick={() => setDialog({ action: 'history', id: b.id })} />
      <Action label={`Print ${b.billNo || 'draft'}`} icon={Printer} onClick={() => setPrintDoc({ kind: 'bill', orderId: b.id })} />
      {b.status !== 'cancelled' && <Action label={`Void ${b.billNo || 'draft'}`} icon={CircleSlash} danger onClick={() => setDialog({ action: 'void', id: b.id })} />}
    </div>, 'right'],
  ];
  const kotColumns: Column<KotTicket>[] = [
    ['KOT No', k => <strong>{k.kotNo}{k.isNcKot && ' · NC'}</strong>],
    ['Type / Table', k => <Location item={k} />],
    ['Customer', k => k.customerName || 'Walk-in'],
    ['Items', k => <div className="max-w-sm">{k.items.map(i => `${i.qty}× ${i.itemName}${i.variationName ? ' (' + i.variationName + ')' : ''}`).join(', ')}</div>],
    ['Status', k => <><Status value={k.status} />{k.cancelReason && <div className="ledger-caption">{k.cancelReason}</div>}</>],
    ['Created', k => displayTime(k.createdAt)],
    ['Actions', k => <Action label={`Print ${k.kotNo}`} icon={Printer} onClick={() => setPrintDoc({ kind: 'kot', kotId: k.id })} />, 'right'],
  ];
  const advanceColumns: Column<AdvanceOrder>[] = [
    ['Order No', a => <strong>{a.orderNo}</strong>],
    ['Type', a => <span className="capitalize">{humanize(a.orderType)}</span>],
    ['Delivery', a => <>{formatDisplayDate(a.deliveryDate)} · {a.deliveryTime}</>],
    ['Customer', a => <div className="max-w-sm">{a.customerName}<div className="ledger-caption">{[a.phone, a.notes].filter(Boolean).join(' · ')}</div></div>],
    ['Net Amount', a => money(a.netAmount), 'right'],
    ['Advance Paid', a => money(a.advancePaid), 'right'],
    ['Due Amount', a => a.status === 'cancelled' ? '—' : <strong>{money(due(a))}</strong>, 'right'],
    ['Status', a => <Status value={a.status} />],
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Bills, KOTs &amp; Advance Order Ledgers</h1>
          <p className="text-sm mt-1 text-slate-600">Review GST, payment edits and voids in each bill’s audit history.</p>
        </div>
        {tab === 'orders' && <Button onClick={exportBills} disabled={!count} title="Export all matching bills across every page">
          <Download size={16} /> Export GST CSV
        </Button>}
        {tab === 'advanceOrders' && <Button onClick={() => setAdvanceOpen(true)}><Plus size={16} /> New Advance Order</Button>}
      </div>

      <Summary stats={tab === 'orders' ? [
        ['Completed sales', money(completed.reduce((sum, b) => sum + b.total, 0)), IndianRupee],
        ['GST on completed bills', money(completed.reduce((sum, b) => sum + b.taxAmount, 0)), ReceiptText],
        ['Pending tender', money(bills.reduce((sum, b) => sum + (b.status === 'pending_tender' ? b.total : 0), 0)), Clock3],
        ['Running orders', bills.filter(b => b.status === 'running').length, Utensils],
      ] : tab === 'kots' ? [
        ['Running', kots.filter(k => k.status === 'running').length, Utensils],
        ['Preparing', kots.filter(k => k.status === 'preparing').length, ChefHat],
        ['Ready', kots.filter(k => k.status === 'ready').length, Clock3],
        ['Completed', kots.filter(k => k.status === 'complete').length, CircleCheck],
      ] : [
        ['Scheduled', advance.filter(a => a.status === 'scheduled').length, CalendarClock],
        ['Net amount', money(booked.reduce((sum, a) => sum + a.netAmount, 0)), ReceiptText],
        ['Advance paid', money(booked.reduce((sum, a) => sum + a.advancePaid, 0)), Wallet],
        ['Balance due', money(booked.reduce((sum, a) => sum + due(a), 0)), IndianRupee],
      ]} />

      <section className="ledger-panel">
        <div className="ledger-tabs" role="group" aria-label="Ledgers">
          {tabs.map(({ key, label, short, icon: Icon }) => (
            <button key={key} type="button" aria-pressed={key === tab} aria-label={label} onClick={() => setTab(key)}>
              <Icon className="hidden sm:block" size={17} />
              <span className="hidden sm:inline">{label}</span><span className="sm:hidden">{short}</span>
              <span className="ledger-count">{state[key].length}</span>
            </button>
          ))}
        </div>

        <div className="ledger-filters">
          <label className="relative w-full sm:max-w-md sm:flex-1 sm:min-w-56">
            <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
            <input type="search" aria-label={current.search} placeholder={current.search} value={filter.query}
              onChange={e => change({ query: e.target.value })} className="w-full pl-9 pr-3" />
          </label>
          <label className="relative sm:ml-auto">
            <CalendarDays className="absolute left-3 top-2.5 text-slate-500 pointer-events-none" size={15} />
            <select className="w-full pl-9 pr-2" aria-label={tab === 'advanceOrders' ? 'Delivery dates' : 'Date range'}
              value={filter.period} onChange={e => change({ period: e.target.value })}>
              <option value="">All Dates</option><option value="today">Today</option>
              <option value="yesterday">Yesterday</option><option value="week">Last 7 days</option>
              <option value="month">This month</option><option value="custom">Custom range</option>
            </select>
          </label>
          <select aria-label="Filter by status" className="px-3" value={filter.status} onChange={e => change({ status: e.target.value })}>
            <option value="">All Statuses</option>
            {statuses[tab].map(s => <option key={s} value={s}>{statusLabels[s]}</option>)}
          </select>
          {filtered && <Button size="sm" variant="ghost" onClick={() => change(emptyFilter)}><X size={14} /> Clear</Button>}
          {filter.period === 'custom' && <div className="flex w-full flex-wrap gap-3 items-center justify-end">
            <label>From <input className="px-2" type="date" max={filter.end} value={filter.start} onChange={e => change({ start: e.target.value })} /></label>
            <label>To <input className="px-2" type="date" min={filter.start} value={filter.end} onChange={e => change({ end: e.target.value })} /></label>
          </div>}
        </div>

        {count === 0 ? <div className="border-t border-slate-100 text-center py-14 px-4">
          <current.icon size={30} className="mx-auto text-slate-400 mb-3" />
          <h2 className="text-sm font-semibold">{invalidRange ? 'Start date must be on or before the end date' :
            filtered ? 'No matching records' : tab === 'advanceOrders' ? 'No advance orders yet' : tab === 'kots' ? 'No kitchen tickets yet' : 'No bills yet'}</h2>
          <p className="mt-1 text-sm text-slate-500">{filtered ? 'Adjust the filters or clear them to see all records.' :
            tab === 'advanceOrders' ? 'Schedule an order to track deposits and balances here.' : 'New records will appear here as orders are placed.'}</p>
        </div> : tab === 'orders' ? <LedgerTable label={current.label} rows={bills.slice(start, end)} columns={billColumns} /> :
          tab === 'kots' ? <LedgerTable label={current.label} rows={kots.slice(start, end)} columns={kotColumns} /> :
          <LedgerTable label={current.label} rows={advance.slice(start, end)} columns={advanceColumns} />}

        <div className="flex justify-between items-center gap-2 border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
          <span role="status">{count ? `Showing ${start + 1}–${end} of ${count}` : '0'} {count === 1 ? 'record' : 'records'}</span>
          {pageCount > 1 && <div className="flex items-center gap-2">
            <Button size="xs" variant="outline" aria-label="Previous page" disabled={page === 1} onClick={() => change({ page: page - 1 })}><ChevronLeft size={14} /></Button>
            {page} / {pageCount}
            <Button size="xs" variant="outline" aria-label="Next page" disabled={page === pageCount} onClick={() => change({ page: page + 1 })}><ChevronRight size={14} /></Button>
          </div>}
        </div>
      </section>
      {dialog && selected && <BillDialog action={dialog.action} order={selected} onClose={() => setDialog(null)} />}
      {advanceOpen && <AdvanceDialog onClose={() => setAdvanceOpen(false)} />}
    </div>
  );
}
