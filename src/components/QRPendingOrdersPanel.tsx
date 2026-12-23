import React, { useState } from 'react';
import { BellRing, Check, Phone, QrCode, User, XCircle } from 'lucide-react';
import { useHospitality } from '../store/HospitalityStore';
import type { PendingQrOrder } from '../types';
import { Badge, Button, Card, Drawer, EmptyState, Input } from './ui';
import { formatShortINR } from '../utils/format';

export const QRPendingOrdersPanel: React.FC = () => {
  const { pendingQrOrders, qrPanelOpen, setQrPanelOpen, acceptQrOrder, rejectQrOrder, notify } =
    useHospitality();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const handleAccept = async (order: PendingQrOrder) => {
    setBusyId(order.id);
    try {
      const res = await acceptQrOrder(order);
      if (!res.ok && res.error) notify(res.error, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (orderId: string) => {
    setBusyId(orderId);
    try {
      await rejectQrOrder(orderId, rejectReason);
      setRejectingId(null);
      setRejectReason('');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Drawer
      open={qrPanelOpen}
      onClose={() => setQrPanelOpen(false)}
      title={`Pending QR Table Orders (${pendingQrOrders.length})`}
      subtitle="Verify guest self-orders before printing KOT and adding to table bill"
    >
      {pendingQrOrders.length === 0 ? (
        <EmptyState
          title="No pending QR orders"
          description="When guests scan a table QR code and place an order, it will chime and appear here for approval."
        />
      ) : (
        <div className="space-y-3">
          {pendingQrOrders.map((ord) => {
            const isBusy = busyId === ord.id;
            const isRejecting = rejectingId === ord.id;
            return (
              <Card key={ord.id} className="p-4 space-y-3 border-l-4 border-l-[#1e3a8a]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="accent">
                        <QrCode className="w-3 h-3" /> Table {ord.tableNumber}
                      </Badge>
                      <Badge variant="warning">
                        <BellRing className="w-3 h-3" /> Pending Approval
                      </Badge>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[var(--color-text-muted)]">
                      <span className="inline-flex items-center gap-1 font-medium text-[var(--color-text)]">
                        <User className="w-3.5 h-3.5" /> {ord.customerName || `Table ${ord.tableNumber} Guest`}
                      </span>
                      {ord.customerPhone && (
                        <span className="inline-flex items-center gap-1 font-mono-num">
                          <Phone className="w-3.5 h-3.5" /> {ord.customerPhone}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="font-mono-num text-sm font-bold text-[var(--color-accent)]">
                    {formatShortINR(ord.totalAmount || 0)}
                  </span>
                </div>

                <div className="rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] p-2.5 divide-y divide-[var(--color-border)] text-xs">
                  {ord.items.map((it, idx) => (
                    <div key={idx} className="py-1.5 first:pt-0 last:pb-0 flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-[var(--color-text)]">
                          {it.qty}× {it.name}
                        </div>
                        {it.notes && (
                          <div className="text-[11px] italic text-[var(--color-warning)]">Note: {it.notes}</div>
                        )}
                      </div>
                      <span className="font-mono-num text-[var(--color-text-muted)]">
                        ₹{(it.price * it.qty).toFixed(0)}
                      </span>
                    </div>
                  ))}
                </div>

                {isRejecting ? (
                  <div className="space-y-2 pt-1">
                    <Input
                      placeholder="Optional rejection reason (e.g. Kitchen closed)"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => {
                          setRejectingId(null);
                          setRejectReason('');
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        size="xs"
                        variant="danger"
                        loading={isBusy}
                        onClick={() => void handleReject(ord.id)}
                      >
                        Confirm Reject
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isBusy}
                      onClick={() => setRejectingId(ord.id)}
                    >
                      <XCircle className="w-3.5 h-3.5 text-[var(--color-danger)]" /> Reject
                    </Button>
                    <Button
                      size="sm"
                      variant="teal"
                      loading={isBusy}
                      onClick={() => void handleAccept(ord)}
                    >
                      <Check className="w-3.5 h-3.5" /> Accept & Print KOT
                    </Button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </Drawer>
  );
};
