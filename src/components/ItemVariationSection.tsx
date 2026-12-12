import { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { Workbook } from 'exceljs';
import { useHospitality } from '../store/HospitalityStore';
import { uid } from '../utils/format';
import type { ItemVariation, MenuItem } from '../types';
import { Button, Input, Modal, Select } from './ui';

export function ItemVariationSection() {
  const { state, saveMenuItem } = useHospitality();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [editing, setEditing] = useState<{ itemId: string; variation?: ItemVariation } | null>(null);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const rows = state.menuItems.flatMap(item => (item.variations || []).map(variation => ({ item, variation })))
    .filter(({ item, variation }) => variation.name.toLowerCase().includes(search.trim().toLowerCase()) || item.itemName.toLowerCase().includes(search.trim().toLowerCase()));
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, pages);
  const shown = rows.slice((current - 1) * size, current * size);

  function open(item?: MenuItem, variation?: ItemVariation) {
    setEditing({ itemId: item?.id || state.menuItems[0]?.id || '', variation });
    setName(variation?.name || '');
    setPrice(variation ? String(variation.pricePos) : '');
    setError('');
  }

  function save() {
    const item = state.menuItems.find(entry => entry.id === editing?.itemId);
    const amount = Number(price);
    if (!item || !name.trim() || !price || !Number.isFinite(amount) || amount < 0) {
      setError('Choose an item, variation name, and a valid amount.');
      return;
    }
    if (item.variations?.some(v => v.id !== editing?.variation?.id && v.name.trim().toLowerCase() === name.trim().toLowerCase())) {
      setError('This item already has a variation with that name.');
      return;
    }
    const variation: ItemVariation = { id: editing?.variation?.id || uid('var'), name: name.trim(), pricePos: amount,
      priceOnline: editing?.variation?.priceOnline ?? amount, isDefault: editing?.variation?.isDefault ?? !item.variations?.length,
      isActive: editing?.variation?.isActive ?? true };
    saveMenuItem({ id: item.id, variations: editing?.variation
      ? item.variations?.map(v => v.id === variation.id ? variation : v)
      : [...(item.variations || []), variation] });
    setEditing(null);
  }

  async function upload(file?: File) {
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      if (!/\.xlsx$/i.test(file.name)) throw new Error('Choose an Excel .xlsx file.');
      const workbook = new Workbook();
      await workbook.xlsx.load(await file.arrayBuffer());
      const sheet = workbook.worksheets[0];
      if (!sheet || ['itemId', 'variationName', 'amount'].some((header, index) => sheet.getRow(1).getCell(index + 1).text.trim() !== header)) {
        throw new Error('The first row must be: itemId, variationName, amount.');
      }
      const updates = new Map<string, ItemVariation[]>(state.menuItems.map(item => [item.id, [...(item.variations || [])]]));
      let count = 0;
      sheet.eachRow((row, index) => {
        if (index === 1) return;
        const itemId = row.getCell(1).text.trim(), variationName = row.getCell(2).text.trim();
        const amountText = row.getCell(3).text.trim(), amount = Number(amountText);
        if (!itemId && !variationName && !amountText) return;
        const existing = updates.get(itemId);
        if (!existing || !variationName || !amountText || !Number.isFinite(amount) || amount < 0) throw new Error('Invalid itemId, variationName, or amount on row ' + index + '.');
        if (existing.some(v => v.name.toLowerCase() === variationName.toLowerCase())) throw new Error('Duplicate variation on row ' + index + '.');
        existing.push({ id: uid('var'), name: variationName, pricePos: amount, priceOnline: amount, isDefault: !existing.length, isActive: true });
        count++;
      });
      if (!count) throw new Error('No variations found in the file.');
      for (const [itemId, variations] of updates) {
        const original = state.menuItems.find(item => item.id === itemId)!;
        if (variations.length !== (original.variations?.length || 0)) saveMenuItem({ id: itemId, variations });
      }
      setError(count + ' variations imported.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Upload failed.'); }
    finally { setUploading(false); }
  }

  return <section className="rounded-lg border border-slate-200 bg-white p-3">
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded bg-rose-50 p-2">
      <Input aria-label="Search by item variation name" placeholder="Search by item variation name" value={search}
        onChange={event => { setSearch(event.target.value); setPage(1); }} />
      <div className="flex flex-wrap gap-2">
        <label className="inline-flex cursor-pointer items-center rounded bg-emerald-700 px-3 text-xs font-semibold text-white">
          {uploading ? 'Uploading…' : 'Upload All Item Variation'}
          <input type="file" accept=".xlsx" disabled={uploading} className="sr-only" onChange={event => void upload(event.target.files?.[0])} />
        </label>
        <Button onClick={() => open()}><Plus size={15} /> Add Item Variation</Button>
      </div>
    </div>
    <p className="mb-2 text-xs text-rose-600">Excel columns: itemId, variationName, amount. Use item IDs from this restaurant.</p>
    {error && <p role="status" className="mb-2 text-xs text-rose-700">{error}</p>}
    <div className="overflow-x-auto"><table className="w-full min-w-[550px] border-collapse text-center text-sm">
      <thead className="bg-indigo-100"><tr>{['#', 'Item', 'Item Variation Name', 'Amount', 'Status', 'Action'].map(label => <th key={label} className="border border-slate-200 p-2">{label}</th>)}</tr></thead>
      <tbody>{shown.map(({ item, variation }, index) => <tr key={variation.id}>
        <td className="border border-slate-200 p-2">{(current - 1) * size + index + 1}</td>
        <td className="border border-slate-200 p-2">{item.itemName}</td>
        <td className="border border-slate-200 p-2">{variation.name}</td>
        <td className="border border-slate-200 p-2">₹{variation.pricePos}</td>
        <td className="border border-slate-200 p-2"><button role="switch" aria-checked={variation.isActive !== false} aria-label={variation.name + ' active'}
          onClick={() => saveMenuItem({ id: item.id, variations: item.variations?.map(v => v.id === variation.id ? { ...v, isActive: v.isActive === false } : v) })}
          className={'h-5 w-10 rounded-full ' + (variation.isActive === false ? 'bg-slate-400' : 'bg-indigo-800')}>●</button></td>
        <td className="border border-slate-200 p-2"><button aria-label={'Edit ' + variation.name} onClick={() => open(item, variation)}><Pencil size={16} /></button></td>
      </tr>)}{!shown.length && <tr><td colSpan={6} className="p-5 text-slate-500">No item variations found.</td></tr>}</tbody>
    </table></div>
    <div className="mt-2 flex items-center justify-between gap-2">
      <select aria-label="Rows per page" value={size} onChange={event => { setSize(Number(event.target.value)); setPage(1); }}><option>10</option><option>25</option><option>50</option></select>
      <div className="flex gap-1"><Button variant="outline" disabled={current === 1} onClick={() => setPage(current - 1)}>‹</Button><span>{current} / {pages}</span><Button variant="outline" disabled={current === pages} onClick={() => setPage(current + 1)}>›</Button></div>
    </div>
    <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.variation ? 'Edit Item Variation' : 'Add Item Variation'} size="sm">
      <form className="space-y-3" onSubmit={event => { event.preventDefault(); save(); }}>
        <Select label="Item" value={editing?.itemId || ''} onChange={event => setEditing(current => current && { ...current, itemId: event.target.value })} disabled={!!editing?.variation} required>
          <option value="">Choose item</option>{state.menuItems.map(item => <option key={item.id} value={item.id}>{item.itemName} ({item.itemCode})</option>)}
        </Select>
        <Input label="Item Variation Name" value={name} onChange={event => setName(event.target.value)} required />
        <Input label="Amount" type="number" min="0" step="0.01" value={price} onChange={event => setPrice(event.target.value)} required />
        {error && <p role="alert" className="text-xs text-rose-700">{error}</p>}
        <Button type="submit">Save Variation</Button>
      </form>
    </Modal>
  </section>;
}
