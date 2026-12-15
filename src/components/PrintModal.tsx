import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer } from 'lucide-react';
import { useHospitality } from '../store/HospitalityStore';
import { Button, Modal } from './ui';
import { formatShortINR } from '../utils/format';

export const PrintModal: React.FC = () => {
  const { state, printDoc, setPrintDoc } = useHospitality();
  const [paperSize, setPaperSize] = useState<'80mm' | '58mm'>('80mm');
  if (!printDoc) return null;

  const { property } = state;
  const thermalClass = paperSize === '58mm' ? 'thermal-58mm max-w-[230px] text-[10px]' : 'thermal-80mm max-w-[320px] text-xs';

  if (printDoc.kind === 'kot') {
    const kot = state.kots.find((k) => k.id === printDoc.kotId);
    if (!kot) return null;
    const kotSheet = (
      <div id="printable-document" className={`mx-auto bg-white border border-dashed border-[var(--color-border-input)] p-3.5 font-mono text-black leading-snug ${thermalClass}`}>
        <div className="text-center border-b border-dashed border-slate-400 pb-2 mb-2">
          <div className="font-bold text-sm uppercase">{kot.isNcKot ? 'NC KOT (NO CHARGE)' : 'KITCHEN ORDER TICKET'}</div>
          {kot.status === 'cancelled' && <div className="font-bold text-base">CANCELLED</div>}
          <div className="text-[11px]">{property.name}</div>
          <div className="mt-1 font-semibold">
            {kot.kotNo} • {kot.tableLabel}
          </div>
          <div className="text-[11px] text-slate-600">
            {kot.orderType.replace('_', ' ').toUpperCase()} • {new Date(kot.createdAt).toLocaleTimeString('en-IN')}
          </div>
        </div>
        <table className="w-full text-left mb-3">
          <thead>
            <tr className="border-b border-slate-300">
              <th className="py-1">Item</th>
              <th className="py-1 text-right">Qty</th>
            </tr>
          </thead>
          <tbody>
            {kot.items.map((it, idx) => (
              <tr key={idx} className="border-b border-dotted border-slate-200">
                <td className="py-1.5 pr-2">
                  <div className="font-semibold">
                    {it.itemName} {it.variationName ? `(${it.variationName})` : ''}
                  </div>
                  {it.addons.length > 0 && <div className="text-[10px] text-slate-600">+ {it.addons.join(', ')}</div>}
                  {it.comment && <div className="text-[10px] italic">Note: {it.comment}</div>}
                </td>
                <td className="py-1.5 text-right font-bold text-sm align-top">{it.qty}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="text-center text-[10px] text-slate-500 border-t border-dashed border-slate-400 pt-2">
          Prepared by: {kot.createdBy}
        </div>
      </div>
    );
    return (
      <>
        <Modal open onClose={() => setPrintDoc(null)} title={`Kitchen Order Ticket — ${kot.kotNo}`} size="sm">
          {kotSheet}
          <div className="flex items-center justify-between gap-2 mt-4">
            <div className="inline-flex rounded-lg border border-[var(--color-border)] overflow-hidden text-xs">
              <button
                type="button"
                onClick={() => setPaperSize('80mm')}
                className={`px-2.5 py-1 font-medium cursor-pointer ${paperSize === '80mm' ? 'bg-[var(--color-accent)] text-white' : 'bg-white text-[var(--color-text)]'}`}
              >
                80mm
              </button>
              <button
                type="button"
                onClick={() => setPaperSize('58mm')}
                className={`px-2.5 py-1 font-medium cursor-pointer ${paperSize === '58mm' ? 'bg-[var(--color-accent)] text-white' : 'bg-white text-[var(--color-text)]'}`}
              >
                58mm
              </button>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setPrintDoc(null)}>
                Close
              </Button>
              <Button onClick={() => window.print()}>
                <Printer className="w-4 h-4" /> Print {paperSize} KOT
              </Button>
            </div>
          </div>
        </Modal>
        {createPortal(<div id="print-portal">{kotSheet}</div>, document.body)}
      </>
    );
  }

  if (printDoc.kind === 'bill') {
    const order = state.orders.find((o) => o.id === printDoc.orderId);
    if (!order) return null;
    const billSheet = (
      <div id="printable-document" className={`mx-auto bg-white border border-dashed border-[var(--color-border-input)] p-3.5 font-mono text-black leading-snug ${thermalClass}`}>
          <div className="text-center border-b border-dashed border-slate-400 pb-2 mb-2">
            <div className="font-bold text-sm">{property.name}</div>
            <div className="text-[10px] text-slate-600">{property.address}</div>
            <div className="text-[10px] text-slate-600">
              GSTIN: {property.gstin} | FSSAI: {property.fssaiNo}
            </div>
            <div className="mt-1.5 font-semibold">TAX INVOICE #{order.billNo || 'PROFORMA'}</div>
            {order.status === 'cancelled' && <div className="font-bold text-base">VOID</div>}
          </div>
          <div className="flex justify-between text-[11px] mb-2">
            <span>
              {order.orderType.replace('_', ' ').toUpperCase()}: <strong>{order.tableLabel || 'Counter'}</strong>
            </span>
            <span>{new Date(order.settledAt || order.createdAt).toLocaleString('en-IN')}</span>
          </div>
          {order.customerName && (
            <div className="text-[11px] mb-2">
              Guest: <strong>{order.customerName}</strong> {order.customerPhone ? `(${order.customerPhone})` : ''}
            </div>
          )}
          <table className="w-full text-left border-y border-dashed border-slate-400 my-2">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="py-1">Item</th>
                <th className="py-1 text-right">Qty</th>
                <th className="py-1 text-right">Amt</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((it) => {
                const addonSum = it.addons.reduce((s, a) => s + a.price, 0);
                const line = (it.unitPrice + addonSum) * it.qty;
                return (
                  <tr key={it.id}>
                    <td className="py-1 pr-1">
                      {it.itemName} {it.variationName ? `(${it.variationName})` : ''}
                      {it.isNc && ' [NC]'}
                    </td>
                    <td className="py-1 text-right">{it.qty}</td>
                    <td className="py-1 text-right">{it.isNc ? '0.00' : line.toFixed(2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="space-y-1 text-[11px]">
            <div className="flex justify-between">
              <span>Sub Total</span>
              <span>{order.subTotal.toFixed(2)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between">
                <span>Discount {order.discountCode ? `(${order.discountCode})` : ''}</span>
                <span>-{order.discountAmount.toFixed(2)}</span>
              </div>
            )}
            {order.serviceChargeAmount > 0 && (
              <div className="flex justify-between">
                <span>Service Charge ({order.serviceChargePct}%)</span>
                <span>{order.serviceChargeAmount.toFixed(2)}</span>
              </div>
            )}
            {order.deliveryCharge > 0 && (
              <div className="flex justify-between">
                <span>Delivery Charge</span>
                <span>{order.deliveryCharge.toFixed(2)}</span>
              </div>
            )}
            {order.containerCharge > 0 && (
              <div className="flex justify-between">
                <span>Container Charge</span>
                <span>{order.containerCharge.toFixed(2)}</span>
              </div>
            )}
            {!order.taxRemoved && order.taxAmount > 0 && (
              <>
                <div className="flex justify-between">
                  <span>CGST</span>
                  <span>{order.cgstAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>SGST</span>
                  <span>{order.sgstAmount.toFixed(2)}</span>
                </div>
              </>
            )}
            {order.waiterTip > 0 && (
              <div className="flex justify-between">
                <span>Staff Tip</span>
                <span>{order.waiterTip.toFixed(2)}</span>
              </div>
            )}
            {order.roundOff !== 0 && (
              <div className="flex justify-between">
                <span>Round Off</span>
                <span>{order.roundOff.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-sm border-t border-dashed border-slate-400 pt-1.5 mt-1.5">
              <span>GRAND TOTAL</span>
              <span>{formatShortINR(order.total)}</span>
            </div>
          </div>
          {order.payments.length > 0 && (
            <div className="mt-2 pt-2 border-t border-dashed border-slate-300 text-[11px]">
              {order.payments.map((p) => (
                <div key={p.id} className="flex justify-between">
                  <span>Paid ({p.method.replace('_', ' ').toUpperCase()})</span>
                  <span>{formatShortINR(p.amount)}</span>
                </div>
              ))}
            </div>
          )}
          <div className="text-center text-[10px] text-slate-500 mt-3">Thank you for dining with us!</div>
        </div>
    );
    return (
      <>
        <Modal open onClose={() => setPrintDoc(null)} title={`Tax Receipt — ${order.billNo || 'Draft'}`} size="sm">
          {billSheet}
          <div className="flex items-center justify-between gap-2 mt-4">
            <div className="inline-flex rounded-lg border border-[var(--color-border)] overflow-hidden text-xs">
              <button
                type="button"
                onClick={() => setPaperSize('80mm')}
                className={`px-2.5 py-1 font-medium cursor-pointer ${paperSize === '80mm' ? 'bg-[var(--color-accent)] text-white' : 'bg-white text-[var(--color-text)]'}`}
              >
                80mm
              </button>
              <button
                type="button"
                onClick={() => setPaperSize('58mm')}
                className={`px-2.5 py-1 font-medium cursor-pointer ${paperSize === '58mm' ? 'bg-[var(--color-accent)] text-white' : 'bg-white text-[var(--color-text)]'}`}
              >
                58mm
              </button>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setPrintDoc(null)}>
                Close
              </Button>
              <Button onClick={() => window.print()}>
                <Printer className="w-4 h-4" /> Print {paperSize} Receipt
              </Button>
            </div>
          </div>
        </Modal>
        {createPortal(<div id="print-portal">{billSheet}</div>, document.body)}
      </>
    );
  }

  return null;
};

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

