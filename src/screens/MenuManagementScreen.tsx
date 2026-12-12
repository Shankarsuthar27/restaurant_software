import { MenuHeadTable } from '../components/MenuHeadTable';
import { BulkItemUpload } from '../components/BulkItemUpload';
import { ItemVariationSection } from '../components/ItemVariationSection';
import React, { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { useHospitality } from '../store/HospitalityStore';
import { prepareMenuImage } from '../firebase/menuImages';
import type { DietType, MenuItem, TaxType } from '../types';
import { Badge, Button, Card, DietDot, Input, Modal, Select } from '../components/ui';

type MenuTab = 'items' | 'variations' | 'categories' | 'tables' | 'taxes' | 'discounts';

export const MenuManagementScreen: React.FC = () => {
  const { state, saveMenuItem, saveTaxRule, saveDiscountRule, saveTable } = useHospitality();
  const [tab, setTab] = useState<MenuTab>('items');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');

  // Add Item Modal
  const [itemModal, setItemModal] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Partial<MenuItem>>({});
  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState('');

  // Quick forms
  const [newTableName, setNewTableName] = useState('');
  const [newTablePax, setNewTablePax] = useState('4');
  const [newTableArea, setNewTableArea] = useState(state.floorAreas[0]?.id || '');

  const [newDiscCode, setNewDiscCode] = useState('');
  const [newDiscName, setNewDiscName] = useState('');
  const [newDiscType, setNewDiscType] = useState<'pct' | 'fixed'>('pct');
  const [newDiscVal, setNewDiscVal] = useState('10');

  const [newTaxName, setNewTaxName] = useState('');
  const [newTaxRate, setNewTaxRate] = useState('12');

  const openNewItem = () => {
    setImageError('');
    setEditingItem({
      menuHeadId: state.menuHeads[0]?.id || '',
      itemName: '',
      itemCode: String(100 + state.menuItems.length + 1),
      hsnCode: '996331',
      pricePos: 200,
      priceOnline: 220,
      taxRuleId: state.taxRules[0]?.id || 'tax-gst5',
      taxType: 'exclusive',
      itemType: 'veg',
      inStock: true,
      isActive: true,
    });
    setItemModal(true);
  };

  const handleImageUpload = async (file?: File) => {
    if (!file) return;
    setImageUploading(true);
    setImageError('');
    try {
      const imageUrl = await prepareMenuImage(file);
      setEditingItem((current) => ({ ...current, imageUrl }));
    } catch (error) {
      setImageError(error instanceof Error ? error.message : 'Image upload failed.');
    } finally {
      setImageUploading(false);
    }
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem.itemName?.trim()) return;
    saveMenuItem(editingItem);
    setItemModal(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold">Menu, Tables, Tax & Discount Catalog</h1>
          <p className="text-xs text-[var(--color-text-muted)]">
            Manage POS & online item pricing, HSN codes, GST splits, floor tables, and promotional codes.
          </p>
        </div>
        {tab === 'items' && (
          <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setBulkOpen(true)}>Bulk Item Upload</Button>
          <Button size="sm" onClick={openNewItem}>
            <Plus className="w-4 h-4" /> Add Menu Item
          </Button>
          </div>
        )}
      </div>
      {bulkOpen && <BulkItemUpload onClose={() => setBulkOpen(false)} />}

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--color-border)] pb-2">
        {[
          { id: 'items', label: `Items (${state.menuItems.length})` },
          { id: 'variations', label: 'Item Variation' },
          { id: 'categories', label: `Categories (${state.menuHeads.length})` },
          { id: 'tables', label: `Tables & Areas (${state.tables.filter((t) => t.isActive).length})` },
          { id: 'taxes', label: `Tax Rules (${state.taxRules.length})` },
          { id: 'discounts', label: `Discounts (${state.discounts.length})` },
        ].map((t) => (
          <Button key={t.id} size="sm" variant={tab === t.id ? 'primary' : 'secondary'} onClick={() => setTab(t.id as MenuTab)}>
            {t.label}
          </Button>
        ))}
      </div>

      {/* ITEMS TAB */}
      {tab === 'items' && (
        <Card className="p-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search item name, code, HSN..."
                className="w-full h-9 pl-8 pr-3 text-xs border border-[var(--color-border-input)] rounded-[8px]"
              />
            </div>
            <Select value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
              <option value="all">All Categories</option>
              {state.menuHeads.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-[var(--color-text-muted)]">
                  <th className="py-2 px-2">Item</th>
                  <th className="py-2 px-2">Code</th>
                  <th className="py-2 px-2">HSN</th>
                  <th className="py-2 px-2">Category</th>
                  <th className="py-2 px-2 text-right">POS Price</th>
                  <th className="py-2 px-2 text-right">Online Price</th>
                  <th className="py-2 px-2">Tax</th>
                  <th className="py-2 px-2">Stock</th>
                  <th className="py-2 px-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {state.menuItems
                  .filter(
                    (m) =>
                      (catFilter === 'all' || m.menuHeadId === catFilter) &&
                      (!search.trim() ||
                        m.itemName.toLowerCase().includes(search.toLowerCase()) ||
                        m.itemCode.includes(search) ||
                        m.hsnCode.includes(search))
                  )
                  .map((m) => {
                    const cat = state.menuHeads.find((h) => h.id === m.menuHeadId);
                    const tax = state.taxRules.find((t) => t.id === m.taxRuleId);
                    return (
                      <tr key={m.id} className="hover:bg-[var(--color-surface)]">
                        <td className="py-2 px-2 font-medium">
                          <div className="flex items-center gap-2">
                            <DietDot type={m.itemType} />
                            <span>{m.itemName}</span>
                          </div>
                        </td>
                        <td className="py-2 px-2 font-mono-num">{m.itemCode}</td>
                        <td className="py-2 px-2 font-mono-num text-[var(--color-text-muted)]">{m.hsnCode}</td>
                        <td className="py-2 px-2">{cat?.name}</td>
                        <td className="py-2 px-2 text-right font-mono-num font-semibold">
                          {m.variations?.length ? 'Variable' : `₹${m.pricePos}`}
                        </td>
                        <td className="py-2 px-2 text-right font-mono-num">
                          {m.variations?.length ? 'Variable' : `₹${m.priceOnline}`}
                        </td>
                        <td className="py-2 px-2">
                          <Badge variant="neutral">{tax?.name || 'GST@5'}</Badge>
                        </td>
                        <td className="py-2 px-2">
                          <button
                            type="button"
                            onClick={() => saveMenuItem({ id: m.id, inStock: !m.inStock })}
                            className="cursor-pointer"
                          >
                            <Badge variant={m.inStock ? 'success' : 'danger'}>{m.inStock ? 'In Stock' : '86 / Out'}</Badge>
                          </button>
                        </td>
                        <td className="py-2 px-2 text-right">
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() => {
                              setImageError('');
                              setEditingItem(m);
                              setItemModal(true);
                            }}
                          >
                            Edit
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* CATEGORIES TAB (S18) */}
      {tab === 'variations' && <ItemVariationSection />}
      {tab === 'categories' && <MenuHeadTable />}

      {/* TABLES & AREAS TAB */}
      {tab === 'tables' && (
        <Card className="p-4 space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newTableName.trim()) return;
              saveTable({ tableName: newTableName.trim(), pax: Number(newTablePax) || 4, areaId: newTableArea });
              setNewTableName('');
            }}
            className="flex flex-wrap items-end gap-2"
          >
            <Input label="Table Name" placeholder="e.g. T9" value={newTableName} onChange={(e) => setNewTableName(e.target.value)} />
            <Input label="PAX" type="number" min={1} value={newTablePax} onChange={(e) => setNewTablePax(e.target.value)} className="w-20" />
            <Select label="Floor Area" value={newTableArea} onChange={(e) => setNewTableArea(e.target.value)}>
              {state.floorAreas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
            <Button type="submit">Add Table</Button>
          </form>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-[var(--color-text-muted)]">
                  <th className="py-2 px-2">Table / Room</th>
                  <th className="py-2 px-2">Area</th>
                  <th className="py-2 px-2">PAX</th>
                  <th className="py-2 px-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {state.tables.filter((t) => t.isActive).map((t) => (
                  <tr key={t.id}>
                    <td className="py-2 px-2 font-semibold">{t.tableName}</td>
                    <td className="py-2 px-2">{state.floorAreas.find((a) => a.id === t.areaId)?.name}</td>
                    <td className="py-2 px-2 font-mono-num">{t.pax}</td>
                    <td className="py-2 px-2">
                      <Badge variant={t.status === 'available' ? 'success' : 'accent'}>{t.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAX RULES TAB (S19b) */}
      {tab === 'taxes' && (
        <Card className="p-4 space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newTaxName.trim()) return;
              saveTaxRule({ name: newTaxName.trim(), totalRatePct: Number(newTaxRate) || 0 });
              setNewTaxName('');
            }}
            className="flex flex-wrap items-end gap-2"
          >
            <Input label="Tax Name" placeholder="e.g. GST@28" value={newTaxName} onChange={(e) => setNewTaxName(e.target.value)} />
            <Input label="Total Rate (%)" type="number" min={0} step="0.5" value={newTaxRate} onChange={(e) => setNewTaxRate(e.target.value)} className="w-28" />
            <Button type="submit">Add Tax Slab</Button>
          </form>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {state.taxRules.map((t) => (
              <div key={t.id} className="p-3.5 rounded-lg border border-[var(--color-border)] space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm">{t.name}</span>
                  <Badge variant="accent">{t.totalRatePct}%</Badge>
                </div>
                <div className="text-xs text-[var(--color-text-muted)]">
                  {t.components.length > 0 ? t.components.map((c) => `${c.name} (${c.rate}%)`).join(' + ') : 'Exempt / 0%'}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* DISCOUNTS TAB */}
      {tab === 'discounts' && (
        <Card className="p-4 space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newDiscCode.trim()) return;
              saveDiscountRule({
                code: newDiscCode.trim(),
                name: newDiscName.trim() || newDiscCode.trim(),
                discountType: newDiscType,
                value: Number(newDiscVal) || 0,
              });
              setNewDiscCode('');
              setNewDiscName('');
            }}
            className="flex flex-wrap items-end gap-2"
          >
            <Input label="Promo Code" placeholder="e.g. WEEKEND15" value={newDiscCode} onChange={(e) => setNewDiscCode(e.target.value)} />
            <Input label="Label" placeholder="Weekend 15% Off" value={newDiscName} onChange={(e) => setNewDiscName(e.target.value)} />
            <Select label="Type" value={newDiscType} onChange={(e) => setNewDiscType(e.target.value as 'pct' | 'fixed')}>
              <option value="pct">% Percent</option>
              <option value="fixed">₹ Flat</option>
            </Select>
            <Input label="Value" type="number" min={1} value={newDiscVal} onChange={(e) => setNewDiscVal(e.target.value)} className="w-24" />
            <Button type="submit">Add Discount</Button>
          </form>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {state.discounts.map((d) => (
              <div key={d.id} className="p-3.5 rounded-lg border border-[var(--color-border)] flex items-center justify-between">
                <div>
                  <div className="font-bold font-mono-num text-sm">{d.code}</div>
                  <div className="text-xs text-[var(--color-text-muted)]">{d.name}</div>
                </div>
                <Badge variant="teal">{d.discountType === 'pct' ? `${d.value}%` : `₹${d.value}`}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Add / Edit Menu Item Modal (S25) */}
      <Modal open={itemModal} onClose={() => setItemModal(false)} title={editingItem.id ? 'Edit Menu Item' : 'Add New Menu Item'} size="md">
        <form onSubmit={handleSaveItem} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Item Name *"
              value={editingItem.itemName || ''}
              onChange={(e) => setEditingItem({ ...editingItem, itemName: e.target.value })}
              required
            />
            <Select
              label="Category *"
              value={editingItem.menuHeadId || ''}
              onChange={(e) => setEditingItem({ ...editingItem, menuHeadId: e.target.value })}
            >
              {state.menuHeads.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Input
              label="Short Code *"
              value={editingItem.itemCode || ''}
              onChange={(e) => setEditingItem({ ...editingItem, itemCode: e.target.value })}
              required
            />
            <Input
              label="HSN Code"
              value={editingItem.hsnCode || ''}
              onChange={(e) => setEditingItem({ ...editingItem, hsnCode: e.target.value })}
            />
            <Input
              label="POS Price (₹)"
              type="number"
              min={0}
              value={editingItem.pricePos ?? 0}
              onChange={(e) => setEditingItem({ ...editingItem, pricePos: Number(e.target.value) || 0 })}
            />
            <Input
              label="Online Price (₹)"
              type="number"
              min={0}
              value={editingItem.priceOnline ?? 0}
              onChange={(e) => setEditingItem({ ...editingItem, priceOnline: Number(e.target.value) || 0 })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Diet Type"
              value={editingItem.itemType || 'veg'}
              onChange={(e) => setEditingItem({ ...editingItem, itemType: e.target.value as DietType })}
            >
              <option value="veg">Veg</option>
              <option value="non_veg">Non-Veg</option>
              <option value="egg">Egg</option>
              <option value="other">Other</option>
            </Select>
            <Select
              label="Tax Slab"
              value={editingItem.taxRuleId || 'tax-gst5'}
              onChange={(e) => setEditingItem({ ...editingItem, taxRuleId: e.target.value })}
            >
              {state.taxRules.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.totalRatePct}%)
                </option>
              ))}
            </Select>
            <Select
              label="Tax Calculation"
              value={editingItem.taxType || 'exclusive'}
              onChange={(e) => setEditingItem({ ...editingItem, taxType: e.target.value as TaxType })}
            >
              <option value="exclusive">Exclusive (Add GST)</option>
              <option value="inclusive">Inclusive (MRP)</option>
              <option value="no_tax">No Tax</option>
            </Select>
          </div>
          <Input
            label="Description"
            value={editingItem.description || ''}
            onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
          />
          <div className="space-y-2">
            <label className="text-xs font-medium text-[var(--color-text-muted)]" htmlFor="edit-food-image">
              Food Image
            </label>
            <input
              id="edit-food-image"
              type="file"
              accept="image/*"
              disabled={imageUploading}
              onChange={(event) => void handleImageUpload(event.target.files?.[0])}
              className="block w-full text-xs file:mr-3 file:h-8 file:px-3 file:rounded-[8px] file:border-0 file:bg-[var(--color-accent)] file:text-white file:font-medium"
            />
            <Input
              label="Or use an image URL"
              type="url"
              placeholder="https://..."
              value={editingItem.imageUrl || ''}
              onChange={(e) => setEditingItem({ ...editingItem, imageUrl: e.target.value })}
            />
            {imageUploading && <p className="text-xs text-[var(--color-text-muted)]">Uploading image...</p>}
            {imageError && <p role="alert" className="text-xs text-[var(--color-danger)]">{imageError}</p>}
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-border)]">
            <Button variant="outline" onClick={() => setItemModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Item</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

