import type { OrderItem } from '../types';

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatShortINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `₹ ${safe.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDaysISO(baseISO: string, days: number): string {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function diffDaysISO(startISO: string, endISO: string): number {
  const [y1, m1, d1] = startISO.split('-').map(Number);
  const [y2, m2, d2] = endISO.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86400000);
}

export function formatDisplayDate(iso: string): string {
  if (!iso) return '—';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatElapsed(createdAt: string): string {
  const diffMs = Math.max(0, Date.now() - new Date(createdAt).getTime());
  const totalMins = Math.floor(diffMs / 60000);
  if (totalMins < 60) {
    return `${String(totalMins).padStart(2, '0')} mins`;
  }
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return `${hrs}h ${String(mins).padStart(2, '0')}m`;
}

export function calculateOrderTotals(params: {
  items: OrderItem[];
  discountType: 'pct' | 'fixed';
  discountValue: number;
  serviceChargePct: number;
  deliveryCharge: number;
  containerCharge: number;
  waiterTip: number;
  taxRemoved: boolean;
  loyaltyRedeemedAmount: number;
}) {
  const activeItems = params.items.filter((i) => i.status !== 'cancelled' && !i.isNc);

  let rawSubTotal = 0;
  let rawTax = 0;

  for (const item of activeItems) {
    const addonSum = item.addons.reduce((s, a) => s + a.price, 0);
    const grossLine = (item.unitPrice + addonSum) * item.qty;

    if (params.taxRemoved || item.taxType === 'no_tax' || item.taxRatePct <= 0) {
      rawSubTotal += grossLine;
    } else if (item.taxType === 'inclusive') {
      const base = grossLine / (1 + item.taxRatePct / 100);
      rawSubTotal += base;
      rawTax += grossLine - base;
    } else {
      rawSubTotal += grossLine;
      rawTax += grossLine * (item.taxRatePct / 100);
    }
  }

  const discountAmount =
    params.discountType === 'pct'
      ? Math.min(rawSubTotal, (rawSubTotal * Math.max(0, params.discountValue)) / 100)
      : Math.min(rawSubTotal, Math.max(0, params.discountValue));

  const discountRatio = rawSubTotal > 0 ? Math.max(0, (rawSubTotal - discountAmount) / rawSubTotal) : 1;
  const adjustedTax = params.taxRemoved ? 0 : rawTax * discountRatio;

  const afterDiscount = Math.max(0, rawSubTotal - discountAmount);
  const serviceChargeAmount = (afterDiscount * Math.max(0, params.serviceChargePct)) / 100;
  const extras =
    serviceChargeAmount +
    Math.max(0, params.deliveryCharge) +
    Math.max(0, params.containerCharge) +
    Math.max(0, params.waiterTip);

  const preRound = Math.max(0, afterDiscount + adjustedTax + extras - Math.max(0, params.loyaltyRedeemedAmount));
  const roundedTotal = Math.round(preRound);
  const roundOff = Number((roundedTotal - preRound).toFixed(2));
  // Split the recorded GST in paise so an odd paisa is only counted once.
  const taxPaise = Math.round(Number(adjustedTax.toFixed(2)) * 100);

  return {
    subTotal: Number(rawSubTotal.toFixed(2)),
    discountAmount: Number(discountAmount.toFixed(2)),
    serviceChargeAmount: Number(serviceChargeAmount.toFixed(2)),
    taxAmount: taxPaise / 100,
    cgstAmount: Math.ceil(taxPaise / 2) / 100,
    sgstAmount: Math.floor(taxPaise / 2) / 100,
    roundOff,
    total: roundedTotal,
  };
}

export function downloadCSV(filename: string, headers: string[], rows: (string | number | boolean | undefined)[][]) {
  const escapeCell = (v: string | number | boolean | undefined) => {
    const s = typeof v === 'string' && /^\s*[=+@-]/.test(v) ? `'${v}` : String(v ?? '');
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}-${Date.now().toString(36)}`;
}

