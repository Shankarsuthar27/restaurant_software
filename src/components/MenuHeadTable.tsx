import { useState } from 'react';
import { Check, Pencil } from 'lucide-react';
import { useHospitality } from '../store/HospitalityStore';
import type { MenuHead } from '../types';
import { Button, Input, Modal } from './ui';

const tabs = ['POS Menu Head', 'Online Menu Main Menu Head', 'Map Main Menu Head to POS Menu Head'] as const;
const cell = 'border border-[#dae0e9] px-3 py-2';
const action = 'inline-flex h-8 w-8 items-center justify-center rounded-md border bg-white';

export function MenuHeadTable() {
  const { state, saveMenuHead } = useHospitality();
  const [tab, setTab] = useState<typeof tabs[number]>(tabs[0]);
  const [search, setSearch] = useState('');
  const [size, setSize] = useState(10);
  const [page, setPage] = useState(1);
  const [draft, setDraft] = useState<Partial<MenuHead> | null>(null);
  const [detail, setDetail] = useState<MenuHead | null>(null);
  const mapping = tab === tabs[2];
  const list = tab === tabs[1] ? 'onlineMenuHeads' : 'menuHeads';
  const title = list === 'menuHeads' ? 'POS Menu Head' : 'Online Menu Head';
  const heads = state[list];
  const filtered = heads.filter(h => h.name.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * size, current * size);
  const duplicate = draft && heads.some(h => h.id !== draft.id && h.name.trim().toLowerCase() === draft.name?.trim().toLowerCase());

  return <section aria-label="Menu categories" className="bg-white text-sm text-slate-950">
    <nav aria-label="Menu head views" className="flex overflow-x-auto sm:justify-center bg-[#505b9f] text-white">
      {tabs.map(label => <button key={label} aria-pressed={tab === label}
        className={'shrink-0 px-4 py-3 text-xs uppercase font-bold border-b-2 ' + (tab === label ? 'border-white' : 'border-transparent text-white/75')}
        onClick={() => { setTab(label); setPage(1); setSearch(''); }}>{label}</button>)}
    </nav>
    <div className="p-2">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-gradient-to-r from-[#efd7db] via-[#faf7ff] to-[#efd7db] p-2">
        <input type="search" aria-label="Search by menu head" placeholder="Search by menu head" value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
          className="w-full max-w-md rounded border border-slate-200 bg-white px-3 py-2" />
        {!mapping && <Button size="sm" onClick={() => setDraft({ name: '', group: '' })}>Add {title}</Button>}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[570px] border-collapse text-center">
          <thead className="bg-[#ced4f7]"><tr>
            {['#', title, mapping ? 'Online Menu Head' : 'Group', 'Status', 'Action'].map(label =>
              <th key={label} scope="col" className={cell + ' h-16 font-semibold'}>{label}
                {label === 'Status' && <small className="block text-[#505b9f]">Inactive / Active</small>}
              </th>)}
          </tr></thead>
          <tbody>{rows.map((head, index) => <tr key={head.id} className="h-12 hover:bg-slate-100">
            <td className={cell}>{index + 1}</td><td className={cell}>{head.name}</td>
            <td className={cell}>{mapping ? <select aria-label={'Online menu head for ' + head.name}
              value={head.onlineHeadId || ''} onChange={e => saveMenuHead(list, { id: head.id, onlineHeadId: e.target.value })}
              className="max-w-56 rounded border border-slate-300 p-1">
              <option value="">Not mapped</option>
              {state.onlineMenuHeads.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
            </select> : head.group}</td>
            <td className={cell}><button role="switch" aria-checked={head.isActive} aria-label={head.name + ' active'}
              onClick={() => saveMenuHead(list, { id: head.id, isActive: !head.isActive })}
              className={'inline-flex h-5 w-10 items-center rounded-full px-0.5 ' + (head.isActive ? 'justify-end bg-[#222d80]' : 'justify-start bg-slate-400')}>
              <span className="h-4 w-4 rounded-full bg-white" /></button></td>
            <td className={cell}><div className="flex justify-center gap-3">
              <button className={action + ' text-blue-600'} title={'Edit ' + head.name} onClick={() => setDraft({ ...head })}><Pencil size={15} /></button>
              <button className={action + ' text-green-700'} title={'Review ' + head.name} onClick={() => setDetail(head)}><Check size={16} /></button>
            </div></td>
          </tr>)}
          {!rows.length && <tr><td colSpan={5} className={cell + ' h-16'}>{search ? 'No matching menu heads.' : 'No menu heads yet.'}</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <select aria-label="Rows per page" className="rounded border border-slate-200 p-2" value={size}
          onChange={e => { setSize(Number(e.target.value)); setPage(1); }}>{[10, 25, 50, 100].map(n => <option key={n}>{n}</option>)}</select>
        <nav aria-label="Category pages" className="flex flex-wrap overflow-hidden rounded border border-slate-200 text-blue-700">
          {['«', '‹', ...Array.from({ length: pages }, (_, i) => i + 1), '›', '»'].map(value => {
            const first = value === '«', previous = value === '‹', next = value === '›';
            const target = typeof value === 'number' ? value : first ? 1 : previous ? current - 1 : next ? current + 1 : pages;
            if (typeof value === 'number' && value > 1 && value < pages && Math.abs(value - current) > 2) {
              return Math.abs(value - current) === 3 ? <span key={value} className="px-2 py-1.5">…</span> : null;
            }
            return <button key={value} aria-label={typeof value === 'number' ? 'Page ' + value : first ? 'First page' : previous ? 'Previous page' : next ? 'Next page' : 'Last page'}
              aria-current={value === current ? 'page' : undefined} disabled={target < 1 || target > pages || (typeof value === 'string' && target === current)}
              className={'border-r border-slate-200 px-3 py-1.5 disabled:text-slate-400 ' + (value === current ? 'bg-blue-600 text-white' : '')}
              onClick={() => setPage(target)}>{value}</button>;
          })}
        </nav>
      </div>
    </div>
    <Modal open={!!draft} onClose={() => setDraft(null)} title={(draft?.id ? 'Edit ' : 'Add ') + title} size="sm">
      {draft && <form className="space-y-3" onSubmit={e => {
        e.preventDefault();
        if (!draft.name?.trim() || duplicate) return;
        saveMenuHead(list, { id: draft.id, name: draft.name.trim(), group: draft.group?.trim() || '' });
        setDraft(null);
      }}>
        <Input autoFocus label={title} required value={draft.name || ''} error={duplicate ? 'This name already exists.' : undefined}
          onChange={e => setDraft({ ...draft, name: e.target.value })} />
        <Input label="Group" value={draft.group || ''} onChange={e => setDraft({ ...draft, group: e.target.value })} />
        <Button type="submit" disabled={!!duplicate || !draft.name?.trim()}>Save</Button>
      </form>}
    </Modal>
    <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.name || title} size="sm">
      {detail && <dl className="grid grid-cols-2 gap-2 text-sm"><dt>Group</dt><dd>{detail.group || 'None'}</dd>
        <dt>Status</dt><dd>{detail.isActive ? 'Active' : 'Inactive'}</dd></dl>}
    </Modal>
  </section>;
}
