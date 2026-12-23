import React, { useState } from 'react';
import { Layers, MapPin, Pencil, Plus, QrCode, Trash2 } from 'lucide-react';
import { useHospitality } from '../store/HospitalityStore';
import type { DiningTable, FloorArea } from '../types';
import { Badge, Button, Card, EmptyState, Input, Modal, Select } from '../components/ui';
import { TableQRModal } from '../components/TableQRModal';

export const TablesSetupScreen: React.FC = () => {
  const { state, propertyId, saveFloorArea, deleteFloorArea, saveTable, deleteTable, notify } = useHospitality();
  const [qrTableNumber, setQrTableNumber] = useState<string | null>(null);

  // Floor Area Form
  const [areaName, setAreaName] = useState('');
  const [areaSort, setAreaSort] = useState(String(state.floorAreas.length + 1));
  const [editingArea, setEditingArea] = useState<FloorArea | null>(null);

  // Table Form
  const [tableName, setTableName] = useState('');
  const [tablePax, setTablePax] = useState('4');
  const [tableAreaId, setTableAreaId] = useState(state.floorAreas[0]?.id || '');
  const [tableDesc, setTableDesc] = useState('');
  const [filterAreaId, setFilterAreaId] = useState('all');
  const [editingTable, setEditingTable] = useState<DiningTable | null>(null);

  const activeAreaId = tableAreaId || state.floorAreas[0]?.id || '';

  const handleAddArea = (e: React.FormEvent) => {
    e.preventDefault();
    if (!areaName.trim()) return;
    saveFloorArea({ name: areaName.trim(), sortOrder: Number(areaSort) || state.floorAreas.length + 1 });
    setAreaName('');
    setAreaSort(String(state.floorAreas.length + 2));
  };

  const handleAddTable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tableName.trim() || !activeAreaId) {
      notify('Create a Floor Area first, then enter a Table Name.', 'warning');
      return;
    }
    saveTable({
      tableName: tableName.trim(),
      pax: Math.max(1, Number(tablePax) || 4),
      areaId: activeAreaId,
      description: tableDesc.trim(),
    });
    setTableName('');
    setTableDesc('');
  };

  const sortedAreas = [...state.floorAreas].sort((a, b) => a.sortOrder - b.sortOrder);
  const visibleTables = state.tables.filter(
    (t) => t.isActive && t.status !== 'merged' && (filterAreaId === 'all' || t.areaId === filterAreaId)
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-[var(--color-text)]">Add Table & Floor Areas</h1>
        <p className="text-xs text-[var(--color-text-muted)]">
          Configure restaurant dining sections (Dine In, RoofTop, AC Hall, Garden) and manage tables & seating capacity.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Floor Areas Management */}
        <Card className="lg:col-span-5 p-4 space-y-4 h-fit">
          <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-2.5">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[var(--color-accent)]" /> Floor Areas ({sortedAreas.length})
            </h2>
          </div>

          <form onSubmit={handleAddArea} className="flex flex-wrap items-end gap-2">
            <Input
              label="Floor Area Name *"
              placeholder="e.g. Rooftop Terrace"
              value={areaName}
              onChange={(e) => setAreaName(e.target.value)}
              className="flex-1 min-w-[160px]"
              required
            />
            <Input
              label="Order"
              type="number"
              min={1}
              value={areaSort}
              onChange={(e) => setAreaSort(e.target.value)}
              className="w-20"
            />
            <Button type="submit" size="md">
              <Plus className="w-4 h-4" /> Add Area
            </Button>
          </form>

          {sortedAreas.length === 0 ? (
            <EmptyState
              title="No floor areas yet"
              description="Add your first dining section above (e.g. Main Hall, RoofTop, AC Section)."
            />
          ) : (
            <div className="space-y-2">
              {sortedAreas.map((area) => {
                const count = state.tables.filter((t) => t.areaId === area.id && t.isActive).length;
                return (
                  <div
                    key={area.id}
                    className="p-3 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-[var(--color-text)] flex items-center gap-2">
                        <span>{area.name}</span>
                        <Badge variant="accent">{count} tables</Badge>
                      </div>
                      <div className="text-[11px] text-[var(--color-text-muted)]">Sort order: {area.sortOrder}</div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button size="xs" variant="outline" onClick={() => setEditingArea(area)} title="Edit area">
                        <Pencil className="w-3 h-3" />
                      </Button>
                      <Button
                        size="xs"
                        variant="ghost"
                        title="Delete area"
                        onClick={() => {
                          const res = deleteFloorArea(area.id);
                          if (!res.ok && res.error) notify(res.error, 'error');
                        }}
                      >
                        <Trash2 className="w-3.5 h-3.5 text-[var(--color-danger)]" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Right: Dining Tables Management */}
        <Card className="lg:col-span-7 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-2.5">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <Layers className="w-4 h-4 text-[var(--color-accent-secondary)]" /> Dining Tables ({visibleTables.length})
            </h2>
            <Select value={filterAreaId} onChange={(e) => setFilterAreaId(e.target.value)} aria-label="Filter by floor area">
              <option value="all">All Floor Areas</option>
              {sortedAreas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
          </div>

          <form onSubmit={handleAddTable} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-3">
              <Input
                label="Table Name *"
                placeholder="e.g. T9, RT4"
                value={tableName}
                onChange={(e) => setTableName(e.target.value)}
                required
              />
            </div>
            <div className="sm:col-span-4">
              <Select
                label="Floor Area *"
                value={activeAreaId}
                onChange={(e) => setTableAreaId(e.target.value)}
              >
                {sortedAreas.length === 0 ? (
                  <option value="">Create an area first</option>
                ) : (
                  sortedAreas.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))
                )}
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Input
                label="PAX"
                type="number"
                min={1}
                max={30}
                value={tablePax}
                onChange={(e) => setTablePax(e.target.value)}
              />
            </div>
            <div className="sm:col-span-3">
              <Button type="submit" variant="teal" className="w-full" disabled={sortedAreas.length === 0}>
                <Plus className="w-4 h-4" /> Add Table
              </Button>
            </div>
            <div className="sm:col-span-12">
              <Input
                label="Description / Location Note (Optional)"
                placeholder="e.g. Window booth, Corner table"
                value={tableDesc}
                onChange={(e) => setTableDesc(e.target.value)}
              />
            </div>
          </form>

          {visibleTables.length === 0 ? (
            <EmptyState
              title="No tables configured"
              description="Add tables using the form above so staff can take Dine-In orders on the Floor View."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--color-border)] text-[var(--color-text-muted)]">
                    <th className="py-2 px-2">Table</th>
                    <th className="py-2 px-2">Floor Area</th>
                    <th className="py-2 px-2">PAX</th>
                    <th className="py-2 px-2">Note</th>
                    <th className="py-2 px-2">Status</th>
                    <th className="py-2 px-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {visibleTables.map((t) => {
                    const area = state.floorAreas.find((a) => a.id === t.areaId);
                    return (
                      <tr key={t.id} className="hover:bg-[var(--color-surface)]">
                        <td className="py-2.5 px-2 font-bold">{t.tableName}</td>
                        <td className="py-2.5 px-2">{area?.name || '—'}</td>
                        <td className="py-2.5 px-2 font-mono-num">{t.pax}</td>
                        <td className="py-2.5 px-2 text-[var(--color-text-muted)]">{t.description || '—'}</td>
                        <td className="py-2.5 px-2">
                          <Badge variant={t.status === 'available' ? 'success' : t.status === 'pending_tender' ? 'teal' : 'accent'}>
                            {t.status.replace('_', ' ')}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-2 text-right">
                          <div className="inline-flex gap-1">
                            <Button
                              size="xs"
                              variant="teal"
                              onClick={() => setQrTableNumber(t.tableName)}
                              title={`Generate QR for ${t.tableName}`}
                            >
                              <QrCode className="w-3 h-3" /> Generate QR
                            </Button>
                            <Button size="xs" variant="outline" onClick={() => setEditingTable(t)} title="Edit table">
                              <Pencil className="w-3 h-3" />
                            </Button>
                            <Button
                              size="xs"
                              variant="ghost"
                              disabled={t.status !== 'available'}
                              title={t.status !== 'available' ? 'Settle active order before removing' : 'Delete table'}
                              onClick={() => deleteTable(t.id)}
                            >
                              <Trash2 className="w-3.5 h-3.5 text-[var(--color-danger)]" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      {/* Edit Area Modal */}
      <Modal open={Boolean(editingArea)} onClose={() => setEditingArea(null)} title="Edit Floor Area" size="sm">
        {editingArea && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveFloorArea(editingArea);
              setEditingArea(null);
            }}
            className="space-y-3"
          >
            <Input
              label="Area Name *"
              value={editingArea.name}
              onChange={(e) => setEditingArea({ ...editingArea, name: e.target.value })}
              required
            />
            <Input
              label="Sort Order"
              type="number"
              min={1}
              value={editingArea.sortOrder}
              onChange={(e) => setEditingArea({ ...editingArea, sortOrder: Number(e.target.value) || 1 })}
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditingArea(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Area</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Edit Table Modal */}
      <Modal open={Boolean(editingTable)} onClose={() => setEditingTable(null)} title="Edit Dining Table" size="sm">
        {editingTable && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveTable(editingTable);
              setEditingTable(null);
            }}
            className="space-y-3"
          >
            <Input
              label="Table Name *"
              value={editingTable.tableName}
              onChange={(e) => setEditingTable({ ...editingTable, tableName: e.target.value })}
              required
            />
            <Select
              label="Floor Area"
              value={editingTable.areaId}
              onChange={(e) => setEditingTable({ ...editingTable, areaId: e.target.value })}
            >
              {sortedAreas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
            <Input
              label="PAX Capacity"
              type="number"
              min={1}
              value={editingTable.pax}
              onChange={(e) => setEditingTable({ ...editingTable, pax: Math.max(1, Number(e.target.value) || 1) })}
            />
            <Input
              label="Description"
              value={editingTable.description}
              onChange={(e) => setEditingTable({ ...editingTable, description: e.target.value })}
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditingTable(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Table</Button>
            </div>
          </form>
        )}
      </Modal>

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
