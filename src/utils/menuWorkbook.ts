import { Workbook } from 'exceljs';
import type { HospitalityState } from '../data/seed';
import type { DietType, MenuItem, TaxType } from '../types';
import { uid } from './format';

type Catalog = Pick<HospitalityState, 'menuHeads' | 'taxRules' | 'menuItems'>;
const headers = ['Item Name', 'Item Code', 'Category', 'POS Price', 'Online Price', 'Tax Slab', 'Tax Type', 'Diet Type', 'HSN Code'];
const normalize = (value: string) => value.trim().toLowerCase();

export async function sampleMenu(catalog: Catalog) {
  const book = new Workbook();
  const sheet = book.addWorksheet('Menu Items');
  sheet.addRow(headers);
  const slab = catalog.taxRules.find(rule => rule.isActive);
  sheet.addRow(['Example dish', 'SAMPLE-001', catalog.menuHeads.find(head => head.isActive)?.name || 'Starters',
    100, 100, slab?.name || '', slab ? 'exclusive' : 'no_tax', 'veg', '996331']);
  sheet.getRow(1).font = { bold: true };
  sheet.columns.forEach(column => { column.width = 20; });
  return book.xlsx.writeBuffer();
}

export async function readMenuWorkbook(buffer: ArrayBuffer, catalog: Catalog): Promise<MenuItem[]> {
  const book = new Workbook();
  await book.xlsx.load(buffer);
  const sheet = book.getWorksheet('Menu Items') || book.worksheets[0];
  if (!sheet) throw new Error('The workbook has no worksheets.');
  const columns = new Map<string, number>();
  sheet.getRow(1).eachCell((cell, index) => {
    const key = normalize(cell.text);
    if (columns.has(key)) throw new Error('Duplicate column: ' + cell.text);
    columns.set(key, index);
  });
  for (const header of headers.slice(0, 4)) {
    if (!columns.has(normalize(header))) throw new Error('Missing column: ' + header);
  }
  const codes = new Set(catalog.menuItems.map(item => normalize(item.itemCode)));
  const items: MenuItem[] = [];
  sheet.eachRow((row, n) => {
    if (n === 1) return;
    const value = (header: string) => {
      const index = columns.get(normalize(header));
      return index ? row.getCell(index).text.trim() : '';
    };
    if (headers.every(header => !value(header))) return;
    const fail = (reason: string): never => { throw new Error('Row ' + n + ': ' + reason); };
    const itemName = value('Item Name'), itemCode = value('Item Code');
    if (!itemName || !itemCode) fail('Item Name and Item Code are required.');
    if (codes.has(normalize(itemCode))) fail('Item code already exists: ' + itemCode);
    codes.add(normalize(itemCode));
    const category = catalog.menuHeads.find(h => h.isActive && normalize(h.name) === normalize(value('Category')));
    const menuHeadId = category?.id ?? fail('Use an active category from this restaurant.');
    const price = (header: string) => {
      const raw = value(header), amount = Number(raw);
      if (!raw || !Number.isFinite(amount) || amount < 0) fail(header + ' must be a non-negative number.');
      return amount;
    };
    const pricePos = price('POS Price');
    const slabName = value('Tax Slab');
    const slab = catalog.taxRules.find(t => t.isActive && normalize(t.name) === normalize(slabName));
    const taxType = normalize(value('Tax Type') || (slabName ? 'exclusive' : 'no_tax')) as TaxType;
    const itemType = normalize(value('Diet Type') || 'veg') as DietType;
    if (!['inclusive', 'exclusive', 'no_tax'].includes(taxType)) fail('Invalid Tax Type.');
    if (!slab && (slabName || taxType !== 'no_tax')) fail('Use an active tax slab from this restaurant.');
    if (!['veg', 'non_veg', 'egg', 'other'].includes(itemType)) fail('Invalid Diet Type.');
    items.push({ id: uid('mi'), itemName, itemCode, menuHeadId, pricePos,
      priceOnline: value('Online Price') ? price('Online Price') : pricePos,
      taxRuleId: slab?.id || '', taxType, itemType, hsnCode: value('HSN Code'), description: '',
      isPopular: false, ignoreSellingReport: false, inStock: true, isActive: true });
    if (items.length > 499) fail('Upload at most 499 items per file.');
  });
  if (!items.length) throw new Error('The worksheet contains no menu items.');
  return items;
}
