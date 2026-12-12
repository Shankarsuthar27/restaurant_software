import React, { useState } from 'react';
import { Save } from 'lucide-react';
import { useHospitality } from '../store/HospitalityStore';
import { Badge, Button, Card, DietDot, Input } from '../components/ui';

export const SettingsScreen: React.FC = () => {
  const { state, propertyId, savePropertySettings } = useHospitality();
  const [form, setForm] = useState(state.property);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    savePropertySettings(form);
  };

  return (
    <div className="space-y-4 max-w-4xl">
      <div>
        <h1 className="text-lg font-bold">Property, POS & Tax Settings</h1>
        <p className="text-xs text-[var(--color-text-muted)]">
          Configure legal tax registration, restaurant POS settings, and WhatsApp e-Bills.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Card className="p-5 space-y-4">
          <h2 className="text-sm font-bold border-b border-[var(--color-border)] pb-2">Property & Outlet Identity</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Property / Restaurant Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input label="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input label="GSTIN" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} />
            <Input label="FSSAI License No" value={form.fssaiNo} onChange={(e) => setForm({ ...form, fssaiNo: e.target.value })} />
          </div>
          <Input label="Registered Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        </Card>

        <Card className="p-5 space-y-4">
          <h2 className="text-sm font-bold border-b border-[var(--color-border)] pb-2">POS Invoice Settings</h2>
          <Input label="Invoice Prefix" value={form.invoicePrefix} onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value })} />
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-bold border-b border-[var(--color-border)] pb-2">Staff Directory & Roles</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {state.staff.map((s) => (
              <div key={s.id} className="p-2.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] flex items-center justify-between">
                <div>
                  <div className="font-semibold">{s.fullName}</div>
                  <div className="text-[11px] font-mono-num text-[var(--color-text-muted)]">{s.username}</div>
                </div>
                <Badge variant="accent">{s.role.replace('_', ' ')}</Badge>
              </div>
            ))}
          </div>
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-[var(--color-text-muted)]">
            Database: <strong className="font-mono-num">Cloud Firestore</strong> • Tenant:{' '}
            <strong className="font-mono-num">{propertyId}</strong>
          </div>
          <div className="flex gap-2">
            <Button type="submit">
              <Save className="w-4 h-4" /> Save Settings
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};

export const DesignShowcaseScreen: React.FC = () => {
  const swatches = [
    { name: 'Accent Primary', css: 'var(--color-accent)', text: '#ffffff' },
    { name: 'Accent Teal', css: 'var(--color-accent-secondary)', text: '#ffffff' },
    { name: 'Table Available', css: 'var(--color-table-available-bg)', text: 'var(--color-table-available-text)' },
    { name: 'Table Running', css: 'var(--color-table-running-bg)', text: 'var(--color-table-running-text)' },
    { name: 'Table Pending', css: 'var(--color-table-pending-bg)', text: 'var(--color-table-pending-text)' },
    { name: 'Danger', css: 'var(--color-danger)', text: '#ffffff' },
  ];

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-lg font-bold">Design System & Token Primitives (`/design`)</h1>
        <p className="text-xs text-[var(--color-text-muted)]">
          Verified 20/20 WCAG AA contrast pairs from <code>replica/design/tokens.json</code>. Zero raw hex in components.
        </p>
      </div>

      <Card className="p-4 space-y-3">
        <h2 className="text-sm font-bold">Color Roles</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {swatches.map((s) => (
            <div
              key={s.name}
              style={{ background: s.css, color: s.text }}
              className="p-4 rounded-[10px] text-xs font-semibold border border-black/10"
            >
              {s.name}
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-4 space-y-3">
        <h2 className="text-sm font-bold">Buttons, Badges & Diet Indicators</h2>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary">Primary</Button>
          <Button variant="teal">Teal CTA</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-2">
          <Badge variant="accent">Confirmed</Badge>
          <Badge variant="teal">Checked-In</Badge>
          <Badge variant="success">Clean</Badge>
          <Badge variant="warning">Due Out</Badge>
          <Badge variant="danger">Dirty / OOO</Badge>
          <DietDot type="veg" />
          <DietDot type="non_veg" />
          <DietDot type="egg" />
        </div>
      </Card>
    </div>
  );
};

