import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Clock3,
  Eye,
  GitFork,
  Layers,
  Printer,
  QrCode,
  RefreshCw,
  ShoppingBag,
  Truck,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useHospitality } from '../store/HospitalityStore';
import type { DiningTable, TableStatus } from '../types';
import { Button, Drawer, Input, Modal } from '../components/ui';
import { CustomerModal } from '../components/CustomerModal';
import { TableQRModal } from '../components/TableQRModal';
import { formatElapsed, formatShortINR } from '../utils/format';

type StatusFilter = TableStatus | 'all';
type TransferMode = 'bill' | 'kot' | null;

const statusStyles: Record<TableStatus, string> = {
  available: 'bg-[#9AF2C6] border-[#7AE0AD] text-slate-800',
  running: 'bg-[#3A3F8F] border-[#30357b] text-white',
  pending_tender: 'bg-[#1D4249] border-[#17383e] text-white',
  merged: 'bg-slate-200 border-slate-300 text-slate-600',
};

export const TableViewScreen: React.FC = () => {
  const {
    state,
    propertyId,
    pendingQrOrders,
    setQrPanelOpen,
    openOrderForTable,
    startCounterOrder,
    mergeTables,
    splitTableOrder,
    moveOrderToTable,
    setTenderOrderId,
    setPrintDoc,
    notify,
  } = useHospitality();

  const [selectedAreaId, setSelectedAreaId] = useState(state.floorAreas[0]?.id || '');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [transferMode, setTransferMode] = useState<TransferMode>(null);
  const [transferSourceId, setTransferSourceId] = useState<string | null>(null);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [qrTableNumber, setQrTableNumber] = useState<string | null>(null);
  const [mergeOpen, setMergeOpen] = useState(false);
  const [mergeSelectedIds, setMergeSelectedIds] = useState<string[]>([]);
  const [mergedName, setMergedName] = useState('');
  const [mergeError, setMergeError] = useState('');
  const [customerOpen, setCustomerOpen] = useState(false);

  const getActiveOrder = (tableId: string) =>
    state.orders.find((order) => order.tableId === tableId && ['running', 'pending_tender'].includes(order.status));

  const areaTables = useMemo(
    () =>
      state.tables.filter(
        (table) =>
          table.areaId === selectedAreaId &&
          table.isActive &&
          table.status !== 'merged' &&
          (statusFilter === 'all' || table.status === statusFilter)
      ),
    [state.tables, selectedAreaId, statusFilter]
  );

  const selectedTable = state.tables.find((table) => table.id === selectedTableId);
  const selectedOrder = selectedTable ? getActiveOrder(selectedTable.id) : undefined;
  const freeTables = state.tables.filter((table) => table.areaId === selectedAreaId && table.isActive && table.status === 'available');

  const resetTransfer = () => {
    setTransferMode(null);
    setTransferSourceId(null);
  };

  const handleTableClick = (table: DiningTable) => {
    if (transferMode) {
      const sourceOrder = transferSourceId ? getActiveOrder(transferSourceId) : undefined;
      if (!transferSourceId) {
        const order = getActiveOrder(table.id);
        if (!order) {
          notify('Select a running or pending table as the source.', 'warning');
          return;
        }
        setTransferSourceId(table.id);
        notify(`Source ${table.tableName} selected. Choose a destination table.`);
        return;
      }
      if (!sourceOrder) {
        resetTransfer();
        return;
      }
      const result = moveOrderToTable(sourceOrder.id, table.id);
      if (!result.ok && result.error) notify(result.error, 'error');
      resetTransfer();
      return;
    }
    setSelectedTableId(table.id);
  };

  const toggleStatusFilter = (status: TableStatus) => {
    setStatusFilter((current) => (current === status ? 'all' : status));
  };

  const handleMerge = (event: React.FormEvent) => {
    event.preventDefault();
    const result = mergeTables(mergeSelectedIds, mergedName);
    if (!result.ok && result.error) {
      setMergeError(result.error);
      return;
    }
    setMergeOpen(false);
    setMergeSelectedIds([]);
    setMergedName('');
    setMergeError('');
  };

  const statusFilters: { status: TableStatus; label: string; dot: string }[] = [
    { status: 'available', label: 'Available', dot: 'bg-[#22C55E]' },
    { status: 'running', label: 'Running', dot: 'bg-[#3A3F8F]' },
    { status: 'pending_tender', label: 'Bill Generated Pending For Tender', dot: 'bg-[#1D4249]' },
  ];

  return (
    <div className="space-y-4 bg-[#F5F7FB]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#2E368F]">Table View</h1>
          <p className="text-xs text-slate-500">Manage dining zones, active orders, and table transfers.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" className="bg-[#F05A7E] hover:bg-[#D94669]" onClick={() => notify('Menu rates synchronized.', 'success')}>
            <RefreshCw className="h-3.5 w-3.5" /> Sync Menu Rate
          </Button>
          <Button size="sm" className="bg-[#2E368F] hover:bg-[#252b79]" onClick={() => startCounterOrder('self_service')}>
            <ShoppingBag className="h-3.5 w-3.5" /> Self S.
          </Button>
          <Button size="sm" className="bg-[#2E368F] hover:bg-[#252b79]" onClick={() => startCounterOrder('delivery')}>
            <Truck className="h-3.5 w-3.5" /> Delivery
          </Button>
          <Button size="sm" variant="outline" onClick={() => setCustomerOpen(true)} aria-label="Add customer">
            <UserPlus className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <Button size="sm" className="bg-[#2E368F] hover:bg-[#252b79]" onClick={() => notify('Contactless table order enabled.', 'info')}>
          <Layers className="h-3.5 w-3.5" /> +Contact Less
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          {([
            { mode: 'bill' as const, label: 'Move Bill / Table' },
            { mode: 'kot' as const, label: 'Move KOT / Items' },
          ]).map((option) => (
            <button
              key={option.mode}
              type="button"
              onClick={() => {
                setTransferMode((current) => (current === option.mode ? null : option.mode));
                setTransferSourceId(null);
              }}
              className={`pressable rounded-full border px-3 py-1.5 text-xs font-semibold ${
                transferMode === option.mode
                  ? 'border-[#2E368F] bg-[#2E368F] text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-[#2E368F]'
              }`}
            >
              <ArrowRightLeft className="mr-1 inline h-3.5 w-3.5" />
              {option.label}
            </button>
          ))}
          <Button
            size="sm"
            variant="outline"
            className="border-blue-500 text-blue-700"
            onClick={() => {
              setMergeSelectedIds([]);
              setMergedName('');
              setMergeError('');
              setMergeOpen(true);
            }}
          >
            <GitFork className="h-3.5 w-3.5" /> Table Name Merge
          </Button>
          {statusFilters.map((filter) => (
            <button
              key={filter.status}
              type="button"
              onClick={() => toggleStatusFilter(filter.status)}
              className={`pressable rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                statusFilter === filter.status
                  ? 'border-[#2E368F] bg-indigo-50 text-[#2E368F]'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
              }`}
            >
              <span className={`mr-1.5 inline-block h-2 w-2 rounded-full ${filter.dot}`} />
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {transferMode && (
        <div className="flex items-center justify-between rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs text-indigo-900">
          <span>
            {transferSourceId ? 'Select the destination table.' : `Select a source table for ${transferMode === 'bill' ? 'bill / table' : 'KOT / items'} transfer.`}
          </span>
          <button type="button" onClick={resetTransfer} className="font-semibold">Cancel</button>
        </div>
      )}

      <div className="flex overflow-x-auto border-b border-slate-200">
        {state.floorAreas.map((area) => {
          const active = selectedAreaId === area.id;
          const count = state.tables.filter((table) => table.areaId === area.id && table.isActive && table.status !== 'merged').length;
          return (
            <button
              key={area.id}
              type="button"
              onClick={() => {
                setSelectedAreaId(area.id);
                setStatusFilter('all');
                resetTransfer();
              }}
              className={`pressable whitespace-nowrap border-x border-t px-4 py-2 text-xs font-semibold ${
                active
                  ? 'border-slate-200 bg-white text-[#2E368F] -mb-px'
                  : 'border-transparent bg-slate-100 text-slate-500 hover:text-slate-700'
              }`}
            >
              {area.name} <span className="ml-1 text-[10px] opacity-70">({count})</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {areaTables.map((table) => {
          const order = getActiveOrder(table.id);
          const selectedSource = transferSourceId === table.id;
          const hasPendingQr = pendingQrOrders.some(
            (q) => q.tableNumber.trim().toLowerCase() === table.tableName.trim().toLowerCase()
          );
          const customerName = order?.customerName || 'New Customer';
          const timer = order ? formatElapsed(order.createdAt) : '00 mins';
          return (
            <article
              key={table.id}
              role="button"
              tabIndex={0}
              onClick={() => handleTableClick(table)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  handleTableClick(table);
                }
              }}
              className={`pressable relative min-h-[148px] cursor-pointer rounded-xl border p-3 shadow-sm hover:-translate-y-0.5 hover:shadow-md ${statusStyles[table.status]} ${
                selectedSource ? 'ring-2 ring-amber-400 ring-offset-2' : hasPendingQr ? 'ring-2 ring-amber-400 ring-offset-2 animate-pulse' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-sm font-bold truncate">{table.tableName}</span>
                  {hasPendingQr && (
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setQrPanelOpen(true);
                      }}
                      className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950 shadow-xs"
                    >
                      QR Order!
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`Generate QR for ${table.tableName}`}
                    title={`Generate QR for ${table.tableName}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      setQrTableNumber(table.tableName);
                    }}
                    className="h-7 w-7 rounded bg-white text-[#1e3a8a] shadow-sm flex items-center justify-center hover:bg-slate-50"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Split ${table.tableName}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      splitTableOrder(table.id);
                    }}
                    className="h-7 w-7 rounded bg-white text-slate-800 shadow-sm flex items-center justify-center"
                  >
                    <GitFork className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="mt-5 truncate text-xs opacity-90">{customerName}</div>
              <div className="mt-4 flex items-end justify-between gap-2">
                <span className="font-mono text-sm font-bold">{formatShortINR(order?.total || 0)}</span>
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-mono ${table.status === 'available' ? 'bg-white/45' : 'bg-white/15'}`}>
                  <Clock3 className="h-3 w-3" /> {timer}
                </span>
              </div>
              {order && (
                <div className="absolute -bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
                  <button
                    type="button"
                    aria-label={`Print ${table.tableName}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      setPrintDoc({ kind: 'bill', orderId: order.id });
                    }}
                    className="h-8 w-8 rounded border border-slate-200 bg-white text-slate-700 shadow-md flex items-center justify-center"
                  >
                    <Printer className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`View ${table.tableName}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      setSelectedTableId(table.id);
                    }}
                    className="h-8 w-8 rounded border border-slate-200 bg-white text-slate-700 shadow-md flex items-center justify-center"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {areaTables.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center text-sm text-slate-500">
          No tables match this status filter.
        </div>
      )}

      <Drawer
        open={Boolean(selectedTable)}
        onClose={() => setSelectedTableId(null)}
        title={selectedTable ? `${selectedTable.tableName} Order` : 'Table Order'}
        subtitle="Current order details and quick controls"
        compact
        overlay={false}
      >
        {selectedTable && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold text-slate-800">{selectedOrder?.customerName || 'New Customer'}</div>
                  <div className="text-xs text-slate-500">{selectedTable.pax} PAX • {selectedTable.status.replace('_', ' ')}</div>
                </div>
                <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${selectedTable.status === 'available' ? 'bg-emerald-100 text-emerald-700' : 'bg-indigo-100 text-indigo-700'}`}>
                  {selectedTable.status.replace('_', ' ').toUpperCase()}
                </span>
              </div>
              <div className="mt-4 text-2xl font-bold font-mono text-slate-900">{formatShortINR(selectedOrder?.total || 0)}</div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-100 px-4 py-3 text-xs font-semibold text-slate-700">Order Items</div>
              {selectedOrder?.items.length ? (
                selectedOrder.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between border-b border-slate-100 px-4 py-3 text-xs last:border-0">
                    <span>{item.itemName} × {item.qty}</span>
                    <strong className="font-mono">{formatShortINR(item.unitPrice * item.qty)}</strong>
                  </div>
                ))
              ) : (
                <div className="px-4 py-8 text-center text-xs text-slate-400">No items in this table order.</div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button onClick={() => openOrderForTable(selectedTable.id)} className="bg-[#2E368F] hover:bg-[#252b79]">
                <Users className="h-4 w-4" /> {selectedOrder ? 'Open Order' : 'Start Order'}
              </Button>
              {selectedOrder && (
                <>
                  <Button variant="outline" onClick={() => setTenderOrderId(selectedOrder.id)}>
                    <Wallet className="h-4 w-4" /> Generate Bill
                  </Button>
                  <Button variant="teal" className="sm:col-span-2" onClick={() => setTenderOrderId(selectedOrder.id)}>
                    Settle &amp; Free Table
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </Drawer>

      <Modal open={mergeOpen} onClose={() => setMergeOpen(false)} title="Merge Table Names" subtitle="Combine two or more available tables" size="sm">
        <form onSubmit={handleMerge} className="space-y-4">
          <div className="max-h-56 space-y-2 overflow-y-auto">
            {freeTables.map((table) => (
              <label key={table.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-2 text-xs">
                <span className="flex items-center gap-2"><input type="checkbox" checked={mergeSelectedIds.includes(table.id)} onChange={(event) => setMergeSelectedIds((current) => event.target.checked ? [...current, table.id] : current.filter((id) => id !== table.id))} /> {table.tableName} ({table.pax} PAX)</span>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-700">Available</span>
              </label>
            ))}
          </div>
          <Input label="Merged Table Name" value={mergedName} onChange={(event) => setMergedName(event.target.value)} required />
          {mergeError && <p className="text-xs text-red-600">{mergeError}</p>}
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setMergeOpen(false)}>Cancel</Button><Button type="submit" disabled={mergeSelectedIds.length < 2}>Merge ({mergeSelectedIds.length})</Button></div>
        </form>
      </Modal>

      <CustomerModal open={customerOpen} onClose={() => setCustomerOpen(false)} />
      <TableQRModal
        open={Boolean(qrTableNumber)}
        onClose={() => setQrTableNumber(null)}
        restaurantId={propertyId}
        restaurantName={state.property.name}
        tableNumber={qrTableNumber || ''}
      />
    </div>
  );
};
