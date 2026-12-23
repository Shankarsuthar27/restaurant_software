import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Download, Printer, QrCode, UtensilsCrossed } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { Button, Modal } from './ui';

export interface TableQRModalProps {
  open: boolean;
  onClose: () => void;
  restaurantId: string;
  restaurantName: string;
  tableNumber: string;
}

export const TableQRModal: React.FC<TableQRModalProps> = ({
  open,
  onClose,
  restaurantId,
  restaurantName,
  tableNumber,
}) => {
  const qrWrapperRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const orderUrl = `${window.location.origin}/order/${encodeURIComponent(restaurantId)}/${encodeURIComponent(tableNumber)}`;

  const handleDownloadPng = () => {
    const canvas = qrWrapperRef.current?.querySelector('canvas');
    if (!canvas) return;
    const pngUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = `table-${tableNumber.replace(/[^a-z0-9_-]/gi, '_')}-qr.png`;
    link.click();
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(orderUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const tableTentPrint = (
    <div id="printable-document" className="mx-auto max-w-[340px] bg-white p-6 text-center text-slate-900 border-2 border-slate-900 rounded-2xl">
      <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white mb-3">
        <UtensilsCrossed className="w-3.5 h-3.5" /> Scan to Order
      </div>
      <h2 className="text-xl font-extrabold tracking-tight">{restaurantName}</h2>
      <p className="text-sm font-semibold text-slate-600 mt-1">Table {tableNumber}</p>
      <div className="my-5 inline-flex rounded-xl border border-slate-200 p-3 bg-white">
        <QRCodeCanvas value={orderUrl} size={220} includeMargin={true} />
      </div>
      <p className="text-xs font-medium text-slate-600">
        Point your phone camera at the QR code to browse our live menu and place your order directly.
      </p>
      <div className="mt-3 pt-2 border-t border-dashed border-slate-300 text-[10px] text-slate-400 break-all">
        {orderUrl}
      </div>
    </div>
  );

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={`Table ${tableNumber} — QR Ordering Code`}
        subtitle={restaurantName}
        size="sm"
      >
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#eff6ff] px-3 py-1 text-xs font-semibold text-[#1e3a8a]">
            <QrCode className="w-3.5 h-3.5" /> Self-Ordering Table Tent
          </div>

          <div
            ref={qrWrapperRef}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <QRCodeCanvas value={orderUrl} size={220} includeMargin={true} />
          </div>

          <div className="w-full rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-[11px] font-mono text-slate-600 break-all">
            {orderUrl}
          </div>

          <div className="grid grid-cols-3 gap-2 w-full pt-1">
            <Button size="sm" variant="primary" onClick={handleDownloadPng}>
              <Download className="w-3.5 h-3.5" /> Download PNG
            </Button>
            <Button size="sm" variant="teal" onClick={() => window.print()}>
              <Printer className="w-3.5 h-3.5" /> Print QR
            </Button>
            <Button size="sm" variant="outline" onClick={() => void handleCopyLink()}>
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy Link'}
            </Button>
          </div>
        </div>
      </Modal>
      {createPortal(<div id="print-portal">{tableTentPrint}</div>, document.body)}
    </>
  );
};
