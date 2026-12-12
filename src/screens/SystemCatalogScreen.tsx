import { MenuHeadTable } from '../components/MenuHeadTable';
import React, { useState } from 'react';
import { LayoutGrid, Plus, UtensilsCrossed } from 'lucide-react';
import { useHospitality } from '../store/HospitalityStore';
import { prepareMenuImage } from '../firebase/menuImages';
import type { DietType, MenuItem, TaxType } from '../types';
import { Badge, Button, Card, Input, Modal, Select } from '../components/ui';

type CatalogModal = 'table' | 'item' | null;

export const SystemCatalogScreen: React.FC = () => {
  const { state, saveTable, saveMenuItem, addFloorArea, saveTaxRule } = useHospitality();
  const [areaName, setAreaName] = useState('');
  const [slabName, setSlabName] = useState('');
  const [rate, setRate] = useState('');
  const areaExists = state.floorAreas.some(area => area.name.toLowerCase() === areaName.trim().toLowerCase());
  const slabExists = state.taxRules.some(rule => rule.name.toLowerCase() === slabName.trim().toLowerCase());
  const [modal, setModal] = useState<CatalogModal>(null);
  const [tableName, setTableName] = useState('');
  const [tablePax, setTablePax] = useState('4');
  const [tableArea, setTableArea] = useState(state.floorAreas[0]?.id || '');
  const [item, setItem] = useState<Partial<MenuItem>>({});
  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState('');

  const openItemModal = () => {
    setImageError('');
    setItem({
      menuHeadId: state.menuHeads[0]?.id || '',
      itemName: '',
      itemCode: String(100 + state.menuItems.length + 1),
      hsnCode: '996331',
      pricePos: 0,
      priceOnline: 0,
      taxRuleId: state.taxRules[0]?.id || '',
      taxType: 'exclusive',
      itemType: 'veg',
      inStock: true,
      isActive: true,
    });
    setModal('item');
  };

  const handleImageUpload = async (file?: File) => {
    if (!file) return;
    setImageUploading(true);
    setImageError('');
    try {
      const imageUrl = await prepareMenuImage(file);
      setItem((current) => ({ ...current, imageUrl }));
    } catch (error) {
      setImageError(error instanceof Error ? error.message : 'Image upload failed.');
    } finally {
      setImageUploading(false);
    }
  };

  const addTable = (event: React.FormEvent) => {
    event.preventDefault();
    if (!tableName.trim() || !tableArea) return;
    saveTable({
      tableName: tableName.trim(),
      pax: Number(tablePax) || 4,
      areaId: tableArea,
    });
    setTableName('');
    setTablePax('4');
    setModal(null);
  };

  const addItem = (event: React.FormEvent) => {
    event.preventDefault();
    if (!item.itemName?.trim() || !item.menuHeadId || !item.taxRuleId) return;
    saveMenuItem(item);
    setModal(null);
  };

  const activeTables = state.tables.filter((table) => table.isActive);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-bold">Catalog Setup</h1>
        <p className="text-xs text-[var(--color-text-muted)]">
          Set up floor areas, tax slabs, tables, menu categories, and food items for this restaurant.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2 min-w-0"><MenuHeadTable /></div>

        <Card className="p-5">
          <h2 className="text-sm font-bold mb-3">Floor areas</h2>
          <form className="space-y-3" onSubmit={event => {
            event.preventDefault();
            if (!areaName.trim() || areaExists) return;
            setTableArea(addFloorArea(areaName));
            setAreaName('');
          }}>
            <Input label="Area name" placeholder="e.g. Terrace" value={areaName} required
              error={areaExists ? 'A floor area with this name already exists.' : undefined}
              onChange={event => setAreaName(event.target.value)} />
            <Button type="submit" disabled={!areaName.trim() || areaExists}>Add floor area</Button>
          </form>
          <ul className="mt-3 flex flex-wrap gap-2">{state.floorAreas.map(area =>
            <li key={area.id}><Badge>{area.name}</Badge></li>
          )}</ul>
        </Card>
        <Card className="p-5">
          <h2 className="text-sm font-bold mb-3">Tax slabs</h2>
          <form className="space-y-3" onSubmit={event => {
            event.preventDefault();
            if (!slabName.trim() || slabExists || !rate) return;
            saveTaxRule({ name: slabName.trim(), totalRatePct: Number(rate) });
            setSlabName('');
            setRate('');
          }}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label="Slab name" placeholder="e.g. GST 5%" value={slabName} required
                error={slabExists ? 'A tax slab with this name already exists.' : undefined}
                onChange={event => setSlabName(event.target.value)} />
              <Input label="Total tax rate (%)" type="number" min="0" max="100" step="0.01" value={rate}
                required onChange={event => setRate(event.target.value)} />
            </div>
            <Button type="submit" disabled={!slabName.trim() || slabExists || !rate}>Add tax slab</Button>
          </form>
          <ul className="mt-3 flex flex-wrap gap-2">{state.taxRules.map(rule =>
            <li key={rule.id}><Badge>{rule.name} · {rule.totalRatePct}%</Badge></li>
          )}</ul>
        </Card>
        <Card className="p-5 flex flex-col">
          <div className="flex items-start justify-between gap-3">
            <div className="w-11 h-11 rounded-[10px] bg-[#dbeafe] text-[var(--color-accent)] flex items-center justify-center">
              <LayoutGrid className="w-5 h-5" />
            </div>
            <div className="text-right">
              <div className="text-xl font-bold font-mono-num">{activeTables.length}</div>
              <div className="text-[10px] uppercase font-semibold text-[var(--color-text-muted)]">Total Tables</div>
            </div>
          </div>
          <h2 className="mt-4 text-sm font-bold">Add Table</h2>
          <p className="mt-1 text-xs text-[var(--color-text-muted)] leading-relaxed">
            Create a table, assign its floor area, and set the seating capacity.
          </p>
          <Button className="mt-5 w-full" onClick={() => setModal('table')}>
            <Plus className="w-4 h-4" /> Add Table
          </Button>
        </Card>

        <Card className="p-5 flex flex-col">
          <div className="flex items-start justify-between gap-3">
            <div className="w-11 h-11 rounded-[10px] bg-[#ccfbf1] text-[var(--color-accent-secondary)] flex items-center justify-center">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div className="text-right">
              <div className="text-xl font-bold font-mono-num">{state.menuItems.length}</div>
              <div className="text-[10px] uppercase font-semibold text-[var(--color-text-muted)]">Food Items</div>
            </div>
          </div>
          <h2 className="mt-4 text-sm font-bold">Add Food Item</h2>
          <p className="mt-1 text-xs text-[var(--color-text-muted)] leading-relaxed">
            Add a menu item with category, pricing, diet type, and tax details.
          </p>
          <Button className="mt-5 w-full" variant="teal" onClick={openItemModal}>
            <Plus className="w-4 h-4" /> Add Food Item
          </Button>
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h2 className="text-sm font-bold">Current Catalog</h2>
          <Badge variant="neutral">{activeTables.length} tables • {state.menuItems.length} items</Badge>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 rounded-[8px] bg-[var(--color-surface)] border border-[var(--color-border)]">
            <div className="text-xs font-semibold">Latest Tables</div>
            <div className="mt-2 space-y-1.5">
              {activeTables.slice(-4).reverse().map((table) => (
                <div key={table.id} className="flex items-center justify-between text-xs">
                  <span className="font-medium">{table.tableName}</span>
                  <span className="text-[var(--color-text-muted)]">{table.pax} seats</span>
                </div>
              ))}
              {activeTables.length === 0 && (
                <div className="text-xs text-[var(--color-text-muted)]">No tables added yet.</div>
              )}
            </div>
          </div>
          <div className="p-3 rounded-[8px] bg-[var(--color-surface)] border border-[var(--color-border)]">
            <div className="text-xs font-semibold">Latest Food Items</div>
            <div className="mt-2 space-y-1.5">
              {state.menuItems.slice(-4).reverse().map((menuItem) => (
                <div key={menuItem.id} className="flex items-center justify-between text-xs">
                  <span className="font-medium">{menuItem.itemName}</span>
                  <span className="font-mono-num text-[var(--color-text-muted)]">₹{menuItem.pricePos}</span>
                </div>
              ))}
              {state.menuItems.length === 0 && (
                <div className="text-xs text-[var(--color-text-muted)]">No food items added yet.</div>
              )}
            </div>
          </div>
        </div>
      </Card>

      <Modal open={modal === 'table'} onClose={() => setModal(null)} title="Add Table" subtitle="Add a table to a restaurant floor area" size="sm">
        <form onSubmit={addTable} className="space-y-3">
          <Input
            label="Table Name"
            placeholder="e.g. T9"
            value={tableName}
            onChange={(event) => setTableName(event.target.value)}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="PAX"
              type="number"
              min={1}
              value={tablePax}
              onChange={(event) => setTablePax(event.target.value)}
              required
            />
            <Select label="Floor Area" value={tableArea} onChange={(event) => setTableArea(event.target.value)} required>
              {state.floorAreas.map((area) => (
                <option key={area.id} value={area.id}>
                  {area.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-border)]">
            <Button variant="outline" onClick={() => setModal(null)}>Cancel</Button>
            <Button type="submit">Add Table</Button>
          </div>
        </form>
      </Modal>

      <Modal open={modal === 'item'} onClose={() => setModal(null)} title="Add Food Item" subtitle="Create a new POS menu item" size="md">
        <form onSubmit={addItem} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Item Name"
              value={item.itemName || ''}
              onChange={(event) => setItem({ ...item, itemName: event.target.value })}
              required
            />
            <Select
              label="Category"
              value={item.menuHeadId || ''}
              onChange={(event) => setItem({ ...item, menuHeadId: event.target.value })}
              required
            >
              {state.menuHeads.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Input
              label="Item Code"
              value={item.itemCode || ''}
              onChange={(event) => setItem({ ...item, itemCode: event.target.value })}
              required
            />
            <Input
              label="HSN Code"
              value={item.hsnCode || ''}
              onChange={(event) => setItem({ ...item, hsnCode: event.target.value })}
            />
            <Input
              label="POS Price"
              type="number"
              min={0}
              value={item.pricePos ?? 0}
              onChange={(event) => setItem({ ...item, pricePos: Number(event.target.value) || 0 })}
            />
            <Input
              label="Online Price"
              type="number"
              min={0}
              value={item.priceOnline ?? 0}
              onChange={(event) => setItem({ ...item, priceOnline: Number(event.target.value) || 0 })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Diet Type"
              value={item.itemType || 'veg'}
              onChange={(event) => setItem({ ...item, itemType: event.target.value as DietType })}
            >
              <option value="veg">Veg</option>
              <option value="non_veg">Non-Veg</option>
              <option value="egg">Egg</option>
              <option value="other">Other</option>
            </Select>
            <Select
              label="Tax Slab"
              value={item.taxRuleId || ''}
              onChange={(event) => setItem({ ...item, taxRuleId: event.target.value })}
              required
            >
              {state.taxRules.map((taxRule) => (
                <option key={taxRule.id} value={taxRule.id}>{taxRule.name} ({taxRule.totalRatePct}%)</option>
              ))}
            </Select>
            <Select
              label="Tax Calculation"
              value={item.taxType || 'exclusive'}
              onChange={(event) => setItem({ ...item, taxType: event.target.value as TaxType })}
            >
              <option value="exclusive">Exclusive (Add GST)</option>
              <option value="inclusive">Inclusive (MRP)</option>
              <option value="no_tax">No Tax</option>
            </Select>
          </div>
          <Input
            label="Description"
            value={item.description || ''}
            onChange={(event) => setItem({ ...item, description: event.target.value })}
          />
          <div className="space-y-2">
            <label className="text-xs font-medium text-[var(--color-text-muted)]" htmlFor="new-food-image">
              Food Image
            </label>
            <input
              id="new-food-image"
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
              value={item.imageUrl || ''}
              onChange={(event) => setItem({ ...item, imageUrl: event.target.value })}
            />
            {imageUploading && <p className="text-xs text-[var(--color-text-muted)]">Uploading image...</p>}
            {imageError && <p role="alert" className="text-xs text-[var(--color-danger)]">{imageError}</p>}
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-border)]">
            <Button variant="outline" onClick={() => setModal(null)}>Cancel</Button>
            <Button type="submit">Add Food Item</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
