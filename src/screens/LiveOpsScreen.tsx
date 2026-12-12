import React, { useState } from 'react';
import { Check, ChefHat, Clock, Flame, Power, Printer, Search, Wallet, XCircle } from 'lucide-react';
import { useHospitality } from '../store/HospitalityStore';
import { Badge, Button, Card, EmptyState } from '../components/ui';
import { formatElapsed, formatShortINR, todayISO } from '../utils/format';

type OpsTab = 'bills' | 'kds' | 'stock' | 'addons' | 'channels';

export const LiveOpsScreen: React.FC = () => {
  const {
    state,
    setTenderOrderId,
    setPrintDoc,
    updateKotStatus,
    bulkUpdateItemStock,
    toggleAddonOption,
    toggleAggregator,
  } = useHospitality();

  const [tab, setTab] = useState<OpsTab>('kds');
  const [channelFilter, setChannelFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Scheduled Stock 86ing state (S17d)
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [disableStart, setDisableStart] = useState(todayISO());
  const [disableEnd, setDisableEnd] = useState(todayISO());
  const [stockSearch, setStockSearch] = useState('');

  const pendingBills = state.orders.filter(
    (o) =>
      (o.status === 'pending_tender' || o.status === 'running') &&
      (channelFilter === 'all' || o.orderType === channelFilter) &&
      (!search.trim() ||
        (o.billNo || '').toLowerCase().includes(search.toLowerCase()) ||
        (o.tableLabel || '').toLowerCase().includes(search.toLowerCase()) ||
        (o.customerName || '').toLowerCase().includes(search.toLowerCase()))
  );

  const liveKots = state.kots.filter((k) => k.status === 'running' || k.status === 'preparing' || k.status === 'ready');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold">Live Operations & Kitchen Display (KDS)</h1>
          <p className="text-xs text-[var(--color-text-muted)]">
            Track pending KOT tickets, settle waiting bills, schedule out-of-stock items, and manage delivery channels.
          </p>
        </div>
      </div>

      {/* 5 Tabs matching S17a–S17e */}
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--color-border)] pb-2">
        {[
          { id: 'kds', label: `KOT / KDS View (${liveKots.length})` },
          { id: 'bills', label: `Pending Bills (${pendingBills.length})` },
          { id: 'stock', label: 'Item Stock Status (86ing)' },
          { id: 'addons', label: 'Add-on On/Off' },
          { id: 'channels', label: 'Outlet Channel Status' },
        ].map((t) => (
          <Button
            key={t.id}
            size="sm"
            variant={tab === t.id ? 'primary' : 'secondary'}
            onClick={() => setTab(t.id as OpsTab)}
          >
            {t.label}
          </Button>
        ))}
      </div>

      {/* S17b: KOT / KDS Board */}
      {tab === 'kds' && (
        <>
          {liveKots.length === 0 ? (
            <EmptyState
              title="Kitchen queue is clear"
              description="New Kitchen Order Tickets fired from POS Billing will appear here in real time."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {liveKots.map((kot) => (
                <Card key={kot.id} className="overflow-hidden flex flex-col">
                  <div
                    className={`px-4 py-2.5 flex items-center justify-between text-white ${
                      kot.status === 'ready'
                        ? 'bg-[var(--color-success)]'
                        : kot.status === 'preparing'
                        ? 'bg-[var(--color-warning)]'
                        : 'bg-[var(--color-accent)]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <ChefHat className="w-4 h-4" />
                      <span className="font-bold font-mono-num text-sm">{kot.kotNo}</span>
                      <span className="text-xs bg-white/20 px-2 py-0.5 rounded">{kot.tableLabel}</span>
                    </div>
                    <span className="text-xs inline-flex items-center gap-1 font-mono-num">
                      <Clock className="w-3 h-3" /> {formatElapsed(kot.createdAt)}
                    </span>
                  </div>

                  <div className="p-3.5 flex-1 space-y-2">
                    <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
                      <span className="uppercase font-semibold">{kot.orderType.replace('_', ' ')}</span>
                      {kot.isNcKot && <Badge variant="warning">NC KOT</Badge>}
                    </div>
                    <ul className="divide-y divide-[var(--color-border)] text-xs">
                      {kot.items.map((it, idx) => (
                        <li key={idx} className="py-1.5 flex items-start justify-between gap-2">
                          <div>
                            <div className="font-semibold text-[var(--color-text)]">
                              {it.itemName} {it.variationName ? `(${it.variationName})` : ''}
                            </div>
                            {it.addons.length > 0 && (
                              <div className="text-[11px] text-[var(--color-text-muted)]">+ {it.addons.join(', ')}</div>
                            )}
                            {it.comment && <div className="text-[11px] italic text-[var(--color-warning)]">Note: {it.comment}</div>}
                          </div>
                          <span className="font-bold font-mono-num text-sm px-2 py-0.5 rounded bg-[var(--color-surface-subtle)]">
                            ×{it.qty}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="px-3.5 py-2.5 bg-[var(--color-surface)] border-t border-[var(--color-border)] flex items-center justify-between gap-1.5">
                    <Button
                      size="xs"
                      variant="danger"
                      onClick={() => updateKotStatus(kot.id, 'cancelled', 'Cancelled from KDS')}
                    >
                      <XCircle className="w-3.5 h-3.5" /> Cancel
                    </Button>
                    <div className="flex gap-1.5">
                      {kot.status === 'running' && (
                        <Button size="xs" variant="secondary" onClick={() => updateKotStatus(kot.id, 'preparing')}>
                          <Flame className="w-3.5 h-3.5" /> Preparing
                        </Button>
                      )}
                      {kot.status !== 'ready' ? (
                        <Button size="xs" variant="teal" onClick={() => updateKotStatus(kot.id, 'ready')}>
                          <Check className="w-3.5 h-3.5" /> Mark Ready
                        </Button>
                      ) : (
                        <Button size="xs" variant="primary" onClick={() => updateKotStatus(kot.id, 'pending_for_bill')}>
                          Bump / Served
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {/* S17a: Bill View Card Wall */}
      {tab === 'bills' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {['all', 'dine_in', 'room_service', 'self_service', 'delivery'].map((ch) => (
                <Button
                  key={ch}
                  size="xs"
                  variant={channelFilter === ch ? 'primary' : 'outline'}
                  onClick={() => setChannelFilter(ch)}
                >
                  {ch.replace('_', ' ').toUpperCase()}
                </Button>
              ))}
            </div>
            <div className="relative w-64">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search bill #, table, guest..."
                className="w-full h-8 pl-8 pr-3 text-xs bg-white border border-[var(--color-border-input)] rounded-[8px]"
              />
            </div>
          </div>

          {pendingBills.length === 0 ? (
            <EmptyState title="No pending bills" description="All active orders have been settled." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {pendingBills.map((o) => (
                <Card key={o.id} className="p-4 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-sm">
                        {o.tableLabel || o.orderType} {o.billNo ? `• #${o.billNo}` : ''}
                      </span>
                      <Badge variant={o.status === 'pending_tender' ? 'teal' : 'accent'}>
                        {o.status.replace('_', ' ')}
                      </Badge>
                    </div>
                    <div className="text-xs text-[var(--color-text-muted)] mb-2">
                      {o.customerName || 'Walk-in'} {o.customerPhone ? `• ${o.customerPhone}` : ''} • {formatElapsed(o.createdAt)}
                    </div>
                    <div className="text-xs bg-[var(--color-surface)] rounded p-2 space-y-1">
                      {o.items.map((it) => (
                        <div key={it.id} className="flex justify-between">
                          <span className="truncate">
                            {it.qty}× {it.itemName}
                          </span>
                          <span className="font-mono-num">₹{(it.unitPrice * it.qty).toFixed(0)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[var(--color-border)]">
                    <span className="text-base font-bold font-mono-num text-[var(--color-accent)]">
                      {formatShortINR(o.total)}
                    </span>
                    <div className="flex gap-1.5">
                      <Button size="xs" variant="outline" onClick={() => setPrintDoc({ kind: 'bill', orderId: o.id })}>
                        <Printer className="w-3.5 h-3.5" /> Print
                      </Button>
                      <Button size="xs" variant="teal" onClick={() => setTenderOrderId(o.id)}>
                        <Wallet className="w-3.5 h-3.5" /> Tender
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* S17d: Scheduled Item Stock Status (86ing) */}
      {tab === 'stock' && (
        <Card className="p-4 space-y-3">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[200px]">
              <label className="text-xs font-medium text-[var(--color-text-muted)] block mb-1">Search Items</label>
              <input
                type="text"
                value={stockSearch}
                onChange={(e) => setStockSearch(e.target.value)}
                placeholder="Filter by item name or code"
                className="w-full h-9 px-3 text-xs border border-[var(--color-border-input)] rounded-[8px]"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--color-text-muted)] block mb-1">Disable From</label>
              <input
                type="date"
                value={disableStart}
                onChange={(e) => setDisableStart(e.target.value)}
                className="h-9 px-2.5 text-xs border border-[var(--color-border-input)] rounded-[8px]"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--color-text-muted)] block mb-1">Auto Re-Enable On</label>
              <input
                type="date"
                value={disableEnd}
                onChange={(e) => setDisableEnd(e.target.value)}
                className="h-9 px-2.5 text-xs border border-[var(--color-border-input)] rounded-[8px]"
              />
            </div>
            <Button
              size="sm"
              variant="teal"
              disabled={selectedItemIds.length === 0}
              onClick={() => {
                bulkUpdateItemStock(selectedItemIds, true);
                setSelectedItemIds([]);
              }}
            >
              Enable Selected ({selectedItemIds.length})
            </Button>
            <Button
              size="sm"
              variant="danger"
              disabled={selectedItemIds.length === 0}
              onClick={() => {
                bulkUpdateItemStock(selectedItemIds, false, disableStart, disableEnd);
                setSelectedItemIds([]);
              }}
            >
              Disable Selected ({selectedItemIds.length})
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-[var(--color-text-muted)]">
                  <th className="py-2 px-2 w-8">Select</th>
                  <th className="py-2 px-2">Code</th>
                  <th className="py-2 px-2">Item Name</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 px-2">Scheduled Window</th>
                  <th className="py-2 px-2 text-right">Quick Toggle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {state.menuItems
                  .filter(
                    (m) =>
                      !stockSearch.trim() ||
                      m.itemName.toLowerCase().includes(stockSearch.toLowerCase()) ||
                      m.itemCode.includes(stockSearch)
                  )
                  .map((m) => (
                    <tr key={m.id} className="hover:bg-[var(--color-surface)]">
                      <td className="py-2 px-2">
                        <input
                          type="checkbox"
                          checked={selectedItemIds.includes(m.id)}
                          onChange={(e) =>
                            setSelectedItemIds((prev) =>
                              e.target.checked ? [...prev, m.id] : prev.filter((id) => id !== m.id)
                            )
                          }
                        />
                      </td>
                      <td className="py-2 px-2 font-mono-num">{m.itemCode}</td>
                      <td className="py-2 px-2 font-medium">{m.itemName}</td>
                      <td className="py-2 px-2">
                        <Badge variant={m.inStock ? 'success' : 'danger'}>{m.inStock ? 'In Stock' : 'Out of Stock'}</Badge>
                      </td>
                      <td className="py-2 px-2 text-[var(--color-text-muted)]">
                        {m.inStock ? '—' : `${m.disabledFrom || todayISO()} → ${m.disabledUntil || 'Manual'}`}
                      </td>
                      <td className="py-2 px-2 text-right">
                        <Button
                          size="xs"
                          variant={m.inStock ? 'outline' : 'teal'}
                          onClick={() => bulkUpdateItemStock([m.id], !m.inStock, disableStart, disableEnd)}
                        >
                          {m.inStock ? 'Mark 86 (Out)' : 'Restore Stock'}
                        </Button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* S17e: Add-on On/Off */}
      {tab === 'addons' && (
        <div className="space-y-3">
          {state.addonGroups.map((g) => (
            <Card key={g.id} className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-semibold">{g.name}</h3>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    Selection rules: Min {g.minSelect} / Max {g.maxSelect}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {g.options.map((opt) => (
                  <div
                    key={opt.id}
                    className="p-3 rounded-lg border border-[var(--color-border)] flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-semibold">{opt.name}</div>
                      <div className="text-[var(--color-text-muted)] font-mono-num">
                        {opt.price > 0 ? `+₹${opt.price}` : 'Free'}
                      </div>
                    </div>
                    <Button
                      size="xs"
                      variant={opt.isAvailable ? 'teal' : 'danger'}
                      onClick={() => toggleAddonOption(g.id, opt.id, !opt.isAvailable)}
                    >
                      {opt.isAvailable ? 'ON' : 'OFF'}
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* S17c: Outlet Online/Offline Channel Status */}
      {tab === 'channels' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {state.aggregators.map((agg) => (
            <Card key={agg.id} className="p-4 flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold">{agg.name}</div>
                <div className="text-xs text-[var(--color-text-muted)] mt-0.5">
                  Status:{' '}
                  <strong className={agg.isOnline ? 'text-[var(--color-success)]' : 'text-[var(--color-danger)]'}>
                    {agg.isOnline ? 'Accepting Orders' : 'Paused / Offline'}
                  </strong>
                </div>
              </div>
              <Button size="sm" variant={agg.isOnline ? 'teal' : 'danger'} onClick={() => toggleAggregator(agg.id)}>
                <Power className="w-3.5 h-3.5" /> {agg.isOnline ? 'Online' : 'Offline'}
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

