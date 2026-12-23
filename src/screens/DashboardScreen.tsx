import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  BarChart3,
  Box,
  BriefcaseBusiness,
  ChevronLeft,
  ChevronRight,
  Coins,
  CreditCard,
  IndianRupee,
  Package,
  ReceiptText,
  ShoppingBag,
  Store,
  TrendingUp,
  UtensilsCrossed,
  WalletCards,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useHospitality } from '../store/HospitalityStore';

import { dashboardPeriod, channels as CHANNELS, periods as periodOptions, type DashboardPeriod, type Period } from '../utils/dashboard';
import type { Order } from '../types';

type ChannelMetric = DashboardPeriod['channels']['dine_in'];
const formatINR = (value: number) => value.toLocaleString('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 });

const PeriodSelect: React.FC<{ value: Period; onChange: (period: Period) => void }> = ({ value, onChange }) => (
  <select
    value={value}
    onChange={(event) => onChange(event.target.value as Period)}
    className="h-7 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-600 outline-none focus:ring-2 focus:ring-indigo-100"
  >
    {periodOptions.map((period) => (
      <option key={period}>{period}</option>
    ))}
  </select>
);

const CardHeader: React.FC<{ title: string; period: Period; onPeriodChange: (period: Period) => void }> = ({
  title,
  period,
  onPeriodChange,
}) => (
  <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
    <h2 className="text-sm font-bold text-slate-800">{title}</h2>
    <PeriodSelect value={period} onChange={onPeriodChange} />
  </div>
);

const AnalyticsCard: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <section className={`overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${className}`}>
    {children}
  </section>
);

const ChannelMetricCard: React.FC<{
  title: string;
  period: Period;
  onPeriodChange: (period: Period) => void;
  metric: ChannelMetric;
  totalOrdersLabel?: string;
}> = ({ title, period, onPeriodChange, metric, totalOrdersLabel = 'No. of orders' }) => {
  const stats = [
    { label: 'Total sales', value: formatINR(metric.sales), icon: ReceiptText, tone: 'bg-emerald-50 text-emerald-600' },
    { label: totalOrdersLabel, value: metric.orders.toLocaleString('en-IN'), icon: Package, tone: 'bg-rose-50 text-rose-500' },
    { label: 'Average', value: formatINR(metric.average), icon: BarChart3, tone: 'bg-pink-50 text-pink-500' },
    { label: 'No. of Items', value: metric.items.toLocaleString('en-IN'), icon: Box, tone: 'bg-cyan-50 text-cyan-600' },
  ];

  return (
    <AnalyticsCard>
      <CardHeader title={title} period={period} onPeriodChange={onPeriodChange} />
      <div className="grid grid-cols-2">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className={`p-3.5 ${index % 2 === 0 ? 'border-r border-slate-100' : ''} ${index < 2 ? 'border-b border-slate-100' : ''}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500">{stat.label}</span>
                <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${stat.tone}`}>
                  <Icon className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="mt-2 text-lg font-bold font-mono-num text-slate-800">{stat.value}</div>
            </div>
          );
        })}
      </div>
    </AnalyticsCard>
  );
};

const ChartTooltip = ({ active, payload, label, isOrders = false }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string; isOrders?: boolean }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-lg">
      <div className="mb-2 font-bold text-slate-800">{label}</div>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-5">
            <span className="flex items-center gap-1.5 text-slate-500">
              <span className="h-2 w-2 rounded-full" style={{ background: entry.color }} />
              {entry.name}
            </span>
            <strong className="font-mono-num text-slate-800">{isOrders ? entry.value : formatINR(entry.value)}</strong>
          </div>
        ))}
      </div>
    </div>
  );
};

const ChannelLegend = () => (
  <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 px-3 pb-3 pt-1">
    {CHANNELS.map((channel) => (
      <span key={channel.key} className="flex items-center gap-1 text-[10px] text-slate-500">
        <span className="h-2 w-2 rounded-sm" style={{ background: channel.color }} />
        {channel.label}
      </span>
    ))}
  </div>
);

const SalesChart: React.FC<{ data: DashboardPeriod['chart']; period: Period; onPeriodChange: (period: Period) => void }> = ({ period, onPeriodChange, data }) => {
  const total = data.reduce((sum, item) => sum + CHANNELS.reduce((channelSum, channel) => channelSum + item[channel.key], 0), 0);
  return (
    <AnalyticsCard>
      <CardHeader title="Sales Growth" period={period} onPeriodChange={onPeriodChange} />
      <div className="px-3 pt-3">
        <div className="mb-1 text-[11px] text-slate-500">Total revenue</div>
        <div className="font-mono-num text-xl font-bold text-slate-800">{formatINR(total)}</div>
      </div>
      <div className="h-[235px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 24, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid stroke="#eef2f7" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
            <YAxis domain={[0, 'auto']} tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
            <Tooltip cursor={{ fill: '#f8fafc' }} content={<ChartTooltip />} />
            {CHANNELS.map((channel) => (
              <Bar key={channel.key} dataKey={channel.key} name={channel.label} stackId="sales" fill={channel.color} radius={channel.key === 'online' ? [4, 4, 0, 0] : 0} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ChannelLegend />
    </AnalyticsCard>
  );
};

const OrdersChart: React.FC<{ data: DashboardPeriod['orders']; period: Period; onPeriodChange: (period: Period) => void }> = ({ period, onPeriodChange, data }) => {
  return (
    <AnalyticsCard>
      <CardHeader title="Completed Orders" period={period} onPeriodChange={onPeriodChange} />
      <div className="px-3 pt-3">
        <div className="mb-1 text-[11px] text-slate-500">Order volume</div>
        <div className="font-mono-num text-xl font-bold text-slate-800">
          {data.reduce((sum, item) => sum + CHANNELS.reduce((channelSum, channel) => channelSum + item[channel.key], 0), 0)} orders
        </div>
      </div>
      <div className="h-[235px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 24, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid stroke="#eef2f7" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
            <YAxis domain={[0, 'auto']} tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
            <Tooltip cursor={{ fill: '#f8fafc' }} content={<ChartTooltip isOrders />} />
            {CHANNELS.map((channel) => (
              <Bar key={channel.key} dataKey={channel.key} name={channel.label} fill={channel.color} radius={[3, 3, 0, 0]} maxBarSize={18} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ChannelLegend />
    </AnalyticsCard>
  );
};

const MenuPerformanceCard: React.FC<{
  title: string;
  period: Period;
  onPeriodChange: (period: Period) => void;
  items: [string, number][];
  low?: boolean;
}> = ({ title, period, onPeriodChange, items, low }) => (
  <AnalyticsCard>
    <CardHeader title={title} period={period} onPeriodChange={onPeriodChange} />
    <div className="p-3">
      <div className="space-y-1">
        {!items.length && <p className="text-xs text-slate-500">No items to rank for this period.</p>}
        {items.map(([name, count], index) => (
          <div key={name} className={`flex items-center justify-between gap-3 rounded-lg px-2 py-2 ${index % 2 ? 'bg-slate-50/70' : ''}`}>
            <span className="truncate text-xs font-medium text-slate-700">{name}</span>
            <span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold ${low ? 'bg-rose-50 text-rose-600' : 'bg-rose-100 text-rose-600'}`}>
              Sold : {count}
            </span>
          </div>
        ))}
      </div>
    </div>
  </AnalyticsCard>
);

const ReceiptCard: React.FC<{ amounts: DashboardPeriod['receipts']; period: Period; onPeriodChange: (period: Period) => void }> = ({ period, onPeriodChange, amounts }) => {
  const receipts = Object.entries(amounts).map(([method, value]) => ({
    label: method === 'upi' ? 'UPI' : method === 'cod' ? 'Cash on delivery' : method.replace('_',' '),
    value, icon: method === 'cash' ? Banknote : CreditCard, tone: 'bg-emerald-50 text-emerald-700',
  }));
  return (
    <AnalyticsCard>
      <CardHeader title="Restaurant Total Receipts" period={period} onPeriodChange={onPeriodChange} />
      <div className="grid grid-cols-2 divide-x divide-y divide-slate-100">
        {receipts.map((receipt) => {
          const Icon = receipt.icon;
          return (
            <div key={receipt.label} className="flex items-center justify-between gap-2 p-4">
              <div>
                <div className="text-[11px] text-slate-500">{receipt.label}</div>
                <div className="mt-1 font-mono-num text-lg font-bold text-slate-800">{formatINR(receipt.value)}</div>
              </div>
              <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${receipt.tone}`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
          );
        })}
      </div>
    </AnalyticsCard>
  );
};

const TopCustomersCard: React.FC<{ rows: DashboardPeriod['customers']; period: Period; onPeriodChange: (period: Period) => void }> = ({ period, onPeriodChange, rows }) => {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const visibleRows = rows.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <AnalyticsCard>
      <CardHeader title="Top Customers" period={period} onPeriodChange={onPeriodChange} />
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-[10px] uppercase tracking-wide text-slate-500">
              <th className="px-4 py-2.5">Name</th>
              <th className="px-3 py-2.5">Number</th>
              <th className="px-3 py-2.5">Orders</th>
              <th className="px-3 py-2.5">Bill Value</th>
              <th className="px-4 py-2.5">Last order date</th>
            </tr>
          </thead>
          <tbody>
            {!visibleRows.length && <tr><td colSpan={5} className="p-4 text-slate-500">No identified customers in this period.</td></tr>}
            {visibleRows.map((customer, index) => (
              <tr key={customer.key} className={index % 2 ? 'bg-slate-50/70' : 'bg-white'}>
                <td className="px-4 py-3 font-semibold text-slate-700">{customer.name}</td>
                <td className="px-3 py-3 font-mono-num text-slate-500">{customer.number}</td>
                <td className="px-3 py-3 font-mono-num font-semibold text-slate-700">{customer.orders}</td>
                <td className="px-3 py-3 font-mono-num font-semibold text-slate-800">{formatINR(customer.value)}</td>
                <td className="px-4 py-3 text-slate-500">{new Date(customer.last).toLocaleDateString('en-IN')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3">
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Previous page" disabled={safePage === 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-500 disabled:opacity-40">
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          {Array.from({ length: pageCount }, (_, index) => index + 1).map((number) => (
            <button key={number} type="button" onClick={() => setPage(number)} className={`h-7 min-w-7 rounded-md px-2 text-xs font-semibold ${safePage === number ? 'bg-indigo-700 text-white' : 'border border-slate-200 text-slate-600'}`}>
              {number}
            </button>
          ))}
          <button type="button" aria-label="Next page" disabled={safePage === pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))} className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-500 disabled:opacity-40">
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }} className="h-7 rounded-md border border-slate-200 bg-white px-2 text-[11px] text-slate-600">
          <option value={5}>5 customers</option>
          <option value={8}>8 customers</option>
        </select>
      </div>
    </AnalyticsCard>
  );
};

const RecentOrdersCard = ({ orders }: { orders: Order[] }) => {
  const recent = [...orders].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, 5);
  return <AnalyticsCard>
    <h2 className="border-b border-slate-100 px-4 py-3 text-sm font-bold">Recent Orders</h2>
    <div className="divide-y divide-slate-100 px-4 py-2 text-xs">
      {!recent.length && <p className="py-4 text-slate-500">No recent orders.</p>}
      {recent.map((order) => {
        const statusTone =
          order.status === 'complete'
            ? 'bg-emerald-50 text-emerald-700'
            : order.status === 'cancelled'
            ? 'bg-rose-50 text-rose-700'
            : order.status === 'pending_tender'
            ? 'bg-teal-50 text-teal-700'
            : 'bg-indigo-50 text-indigo-700';
        return (
          <div key={order.id} className="flex items-center justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <strong className="font-mono-num text-slate-900">{order.billNo || order.id}</strong>
                <span className="text-slate-400">•</span>
                <span className="font-medium text-slate-700 truncate">
                  {order.tableLabel || order.orderType.replace('_', ' ')}
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                <span>{new Date(order.createdAt).toLocaleString('en-IN')}</span>
                <span className="text-slate-300">•</span>
                <span className={`inline-block rounded-full px-1.5 py-0.5 text-[10px] font-semibold capitalize ${statusTone}`}>
                  {order.status.replace('_', ' ')}
                </span>
              </div>
            </div>
            <strong className="font-mono-num text-sm text-slate-900 shrink-0">{formatINR(order.total)}</strong>
          </div>
        );
      })}
    </div>
  </AnalyticsCard>;
};

export const DashboardScreen: React.FC = () => {
  const { state } = useHospitality();
  const [salesPeriod, setSalesPeriod] = useState<Period>('Today');
  const [ordersPeriod, setOrdersPeriod] = useState<Period>('Today');
  const [revenuePeriod, setRevenuePeriod] = useState<Period>('Today');
  const [dineInPeriod, setDineInPeriod] = useState<Period>('Today');
  const [websitePeriod, setWebsitePeriod] = useState<Period>('Today');
  const [pickupPeriod, setPickupPeriod] = useState<Period>('Today');
  const [receiptPeriod, setReceiptPeriod] = useState<Period>('Today');
  const [topPeriod, setTopPeriod] = useState<Period>('Today');
  const [lowPeriod, setLowPeriod] = useState<Period>('Today');
  const [customersPeriod, setCustomersPeriod] = useState<Period>('Yesterday');
  const [expensesPeriod, setExpensesPeriod] = useState<Period>('Today');


  const [deliveryPeriod, setDeliveryPeriod] = useState<Period>('Today');

  const [dayKey, setDayKey] = useState(() => new Date().toDateString());
  React.useEffect(() => {
    const timer = window.setInterval(() => setDayKey(new Date().toDateString()), 30000);
    return () => window.clearInterval(timer);
  }, []);
  const periodData = useMemo(() => Object.fromEntries(periodOptions.map(period =>
    [period, dashboardPeriod(state, period, new Date(dayKey))]
  )) as Record<Period, DashboardPeriod>, [state, dayKey]);
  const revenue = periodData[revenuePeriod];
  const growthPositive = (revenue.growth ?? 0) >= 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{state.property.name}</h1>
          <p className="mt-1 text-xs text-slate-500">Sales and rankings reflect completed bills. Receipts reflect recorded payments.</p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Live analytics
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <SalesChart data={periodData[salesPeriod].chart} period={salesPeriod} onPeriodChange={setSalesPeriod} />
        <OrdersChart data={periodData[ordersPeriod].orders} period={ordersPeriod} onPeriodChange={setOrdersPeriod} />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <AnalyticsCard>
              <CardHeader title="Total Revenue" period={revenuePeriod} onPeriodChange={setRevenuePeriod} />
              <div className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-mono-num text-3xl font-bold text-slate-800">{formatINR(revenue.totalRevenue)}</div>
                    <div className="mt-1 text-[11px] text-slate-500">{revenuePeriod === 'This Month' ? 'Previous month to date' : 'Previous period'}: {formatINR(revenue.previousRevenue)}</div>
                  </div>
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <TrendingUp className="h-4 w-4" />
                  </span>
                </div>
                <span className={`mt-3 inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold ${growthPositive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'}`}>
                  {revenue.growth === null ? null : growthPositive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                  {revenue.growth === null ? 'No comparison' : Math.abs(revenue.growth).toFixed(2) + '%'}
                </span>
              </div>
            </AnalyticsCard>
            <ChannelMetricCard title="Dine In" period={dineInPeriod} onPeriodChange={setDineInPeriod} metric={periodData[dineInPeriod].channels.dine_in} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <ChannelMetricCard title="Online" period={websitePeriod} onPeriodChange={setWebsitePeriod} metric={periodData[websitePeriod].channels.online} />
            <ChannelMetricCard title="Self Service / Pick Up" period={pickupPeriod} onPeriodChange={setPickupPeriod} metric={periodData[pickupPeriod].channels.self_service} />
          </div>

          <ReceiptCard amounts={periodData[receiptPeriod].receipts} period={receiptPeriod} onPeriodChange={setReceiptPeriod} />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <MenuPerformanceCard title="Top Selling" period={topPeriod} onPeriodChange={setTopPeriod} items={periodData[topPeriod].top} />
            <MenuPerformanceCard title="Low Selling" period={lowPeriod} onPeriodChange={setLowPeriod} items={periodData[lowPeriod].low} low />
          </div>
        </div>

        <div className="space-y-4">
          <TopCustomersCard rows={periodData[customersPeriod].customers} period={customersPeriod} onPeriodChange={setCustomersPeriod} />
          <AnalyticsCard>
            <CardHeader title="Petty Cash Expenses" period={expensesPeriod} onPeriodChange={setExpensesPeriod} />
            <p className="p-4 text-sm">{periodData[expensesPeriod].expenses === null ? 'No day-close expense records for this period.' : formatINR(periodData[expensesPeriod].expenses!)}</p>
          </AnalyticsCard>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <RecentOrdersCard orders={state.orders} />
            <ChannelMetricCard title="Delivery" period={deliveryPeriod} onPeriodChange={setDeliveryPeriod} metric={periodData[deliveryPeriod].channels.delivery} />
          </div>
        </div>
      </div>
    </div>
  );
};
