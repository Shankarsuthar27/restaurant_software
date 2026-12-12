import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useHospitality } from '../store/HospitalityStore';
import { Button, Select } from './ui';

export function BulkItemUpload({ onClose }: { onClose: () => void }) {
  const { state, propertyId, importMenuItems } = useHospitality();
  const dialog = useRef<HTMLDialogElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  async function download() {
    setError('');
    try {
      const { sampleMenu } = await import('../utils/menuWorkbook');
      const bytes = await sampleMenu(state);
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'sample-menu.xlsx';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch { setError('Could not create the sample workbook. Please try again.'); }
  }

  async function upload() {
    if (!file || busy) return;
    setBusy(true);
    setError('');
    try {
      if (!/\.xlsx$/i.test(file.name)) throw new Error('Choose an Excel .xlsx file.');
      const { readMenuWorkbook } = await import('../utils/menuWorkbook');
      const items = await readMenuWorkbook(await file.arrayBuffer(), state);
      if (!dialog.current?.open) return;
      importMenuItems(items);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read the workbook.');
    } finally { setBusy(false); }
  }

  return <dialog ref={dialog} aria-labelledby="bulk-title" onCancel={e => { e.preventDefault(); if (!busy) onClose(); }}
    className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-none sm:w-[95%] bg-white text-slate-900 backdrop:bg-black/50">
    <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
      <h2 id="bulk-title" className="font-semibold">Bulk Item Upload</h2>
      <button disabled={busy} onClick={onClose} aria-label="Close bulk upload"><X size={22} /></button>
    </header>
    <section className="m-4 max-w-3xl rounded-lg border border-slate-100 shadow-md sm:m-6">
      <h3 className="border-b border-slate-200 p-4 font-semibold text-blue-600">Upload New Items In Menu</h3>
      <div className="grid gap-5 p-4 sm:grid-cols-[1.4fr_1fr]">
        <Select label="Choose Menu Name" value={propertyId} onChange={() => {}}>
          <option value={propertyId}>{state.property.name}</option>
        </Select>
        <div className="grid gap-1 text-xs">
          <span>Download Sample Menu</span><Button onClick={download}>Download Sample Menu File</Button>
          <span className="text-red-600">Excel .xlsx format</span>
        </div>
      </div>
      <div className="mx-4 my-4 space-y-2 border-t border-slate-200 py-5">
        <div className="flex flex-wrap items-center gap-2">
          <input aria-label="Choose Excel file" type="file" accept=".xlsx" disabled={busy}
            className="min-w-0 flex-1 text-xs file:mr-2 file:rounded file:border file:border-slate-300 file:px-2 file:py-2"
            onChange={e => { setFile(e.target.files?.[0] || null); setError(''); }} />
          <Button disabled={!file || busy} onClick={upload}>{busy ? 'Importing…' : 'Upload New Menu Items'}</Button>
        </div>
        <p className="text-xs text-slate-500">Use the sample headers and this restaurant’s category names. Up to 499 items per workbook.</p>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      </div>
    </section>
  </dialog>;
}
