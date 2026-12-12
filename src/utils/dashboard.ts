import type { HospitalityState } from '../data/seed';
import type { OrderType, PaymentMethod } from '../types';

export const periods = ['Today', 'Yesterday', 'Last 7 Days', 'This Month'] as const;
export type Period = typeof periods[number];
export const channels = [
  { key: 'dine_in', label: 'Dine In', color: '#38A1F3' },
  { key: 'self_service', label: 'Self Service / Pick Up', color: '#4CAF50' },
  { key: 'delivery', label: 'Delivery', color: '#F59E0B' },
  { key: 'online', label: 'Online', color: '#9333EA' },
] as const;

function day(date: Date, offset = 0) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset);
}

function dateKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export function dashboardPeriod(state: HospitalityState, period: Period, now: Date) {
  const today = day(now);
  const end = day(today, period === 'Yesterday' ? 0 : 1);
  const days = period === 'This Month' ? today.getDate() : period === 'Last 7 Days' ? 7 : 1;
  const start = day(end, -days);
  const previousStart = period === 'This Month' ? new Date(today.getFullYear(), today.getMonth() - 1, 1) : day(start, -days);
  const previousEnd = Math.min(+start, +day(previousStart, days));
  const inPeriod = (time: number) => time >= +start && time < +end;
  const chart = Array.from({ length: days }, (_, i) => ({
    label: day(start, i).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
    dine_in: 0, self_service: 0, delivery: 0, online: 0,
  }));
  const orders = chart.map(point => ({ ...point }));
  const bucket = new Map(chart.map((_, i) => [+day(start, i), i]));
  const metrics = Object.fromEntries(channels.map(c => [c.key, { sales: 0, orders: 0, average: 0, items: 0 }])) as Record<OrderType, {sales: number; orders: number; average: number; items: number}>;
  const receipts: Record<PaymentMethod, number> = { cash: 0, card: 0, wallet: 0, razorpay: 0, upi: 0, cod: 0, online: 0, bank_transfer: 0 };
  const sold = new Map<string, number>();
  for (const item of state.menuItems) if (item.isActive) sold.set(item.itemName, 0);
  const directory = new Map(state.customers.map(c => [c.id, c]));
  const byPhone = new Map(state.customers.filter(c => c.mobile).map(c => [c.mobile, c]));
  const customers = new Map<string, {key: string; name: string; number: string; orders: number; value: number; last: number}>();
  let totalRevenue = 0, previousRevenue = 0;
  for (const order of state.orders) {
    if (order.status !== 'complete') continue;
    const time = Date.parse(order.settledAt || order.createdAt);
    if (time >= +previousStart && time < previousEnd) previousRevenue += order.total;
    let change = order.cashReturn || 0;
    for (const payment of order.payments || []) {
      const returned = payment.method === 'cash' ? Math.min(change, payment.amount) : 0;
      change -= returned;
      if (inPeriod(payment.paidAt ? Date.parse(payment.paidAt) : time)) receipts[payment.method] += payment.amount - returned;
    }
    if (!inPeriod(time)) continue;
    totalRevenue += order.total;
    const metric = metrics[order.orderType];
    const index = bucket.get(+day(new Date(time)))!;
    chart[index][order.orderType] += order.total;
    orders[index][order.orderType]++;
    metric.sales += order.total;
    metric.orders++;
    for (const item of order.items) {
      if (item.status === 'cancelled' || item.isNc) continue;
      metric.items += item.qty;
      sold.set(item.itemName, (sold.get(item.itemName) || 0) + item.qty);
    }
    const customer = directory.get(order.customerId || '') || byPhone.get(order.customerPhone || '');
    const key = customer?.id || order.customerId || order.customerPhone;
    if (key) {
      const row = customers.get(key) || { key, name: customer?.name || order.customerName || 'Guest', number: customer?.mobile || order.customerPhone || '—', orders: 0, value: 0, last: time };
      row.orders++;
      row.value += order.total;
      row.last = Math.max(row.last, time);
      customers.set(key, row);
    }
  }
  for (const metric of Object.values(metrics)) metric.average = metric.orders ? metric.sales / metric.orders : 0;
  const ranked = [...sold].sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]));
  const dayCloses = state.dayCloses.filter(close => close.businessDate >= dateKey(start) && close.businessDate < dateKey(end));
  return { chart, orders, channels: metrics, totalRevenue, previousRevenue, receipts,
    growth: previousRevenue ? (totalRevenue - previousRevenue) * 100 / previousRevenue : null,
    low: ranked.slice(0, 8), top: ranked.filter(([,qty]) => qty > 0).sort((a,b) => b[1] - a[1]).slice(0, 8),
    customers: [...customers.values()].sort((a,b) => b.value - a.value),
    expenses: dayCloses.length ? dayCloses.reduce((sum,c) => sum + c.pettyCashExpenses, 0) : null,
  };
}
export type DashboardPeriod = ReturnType<typeof dashboardPeriod>;
