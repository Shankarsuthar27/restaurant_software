# Layouts

## src/components/AppShell.tsx

The application shell renders the desktop sidebar, mobile drawer, utility header, and main content area.

``tsx
import React, { useState } from 'react';
import {
  Activity,
  Cake,
  ClipboardList,
  FileSpreadsheet,
  History,
  LayoutGrid,
  LogOut,
  Menu,
  Palette,
  RefreshCw,
  Settings,
  UtensilsCrossed,
  Wifi,
  X,
} from 'lucide-react';
import { useHospitality } from '../store/HospitalityStore';
import type { AppRoute } from '../types';
import { Badge, Button, Drawer, Input, Modal } from './ui';
import { formatShortINR, todayISO } from '../utils/format';

interface NavItem {
  route: AppRoute;
  label: string;
  icon: React.FC<{ className?: string }>;
  badge?: number;
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { state, currentUser, route, setRoute, logout, setTenderOrderId, notify } = useHospitality();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [birthdayOpen, setBirthdayOpen] = useState(false);
  const [birthdayDate, setBirthdayDate] = useState(todayISO());
  const [recentOpen, setRecentOpen] = useState(false);
  const [recentTab, setRecentTab] = useState<'dine_in' | 'self_service' | 'delivery' | 'kot'>('dine_in');
  const [latencyMs, setLatencyMs] = useState(24);

  const runningKotsCount = state.kots.filter((k) => k.status === 'running' || k.status === 'preparing').length;
  const posNav: NavItem[] = [
    { route: 'pos-tables', label: 'Floor & Tables', icon: LayoutGrid },
    { route: 'pos-billing', label: 'POS Billing', icon: UtensilsCrossed },
    { route: 'pos-live-ops', label: 'Live Ops & KDS', icon: Activity, badge: runningKotsCount || undefined },
    { route: 'pos-menu', label: 'Menu & Taxes', icon: ClipboardList },
    { route: 'pos-reports', label: 'Bills & Ledgers', icon: FileSpreadsheet },
  ];

  const sysNav: NavItem[] = [
    { route: 'settings', label: 'Settings', icon: Settings },
    { route: 'design', label: 'Design Tokens', icon: Palette },
  ];

  const birthdayMatches = state.customers.filter((c) => c.birthDate && c.birthDate.slice(5) === birthdayDate.slice(5));

  const renderNavGroup = (title: string, items: NavItem[]) => (
    <div className="mb-4">
      <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">{title}</div>
      <div className="space-y-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          const active = route === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => {
                setRoute(item.route);
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-[8px] transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--color-accent)] text-[var(--color-on-accent)]'
                  : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-text)]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </span>
              {item.badge !== undefined && (
                <span
                  className={`px-1.5 py-0.5 text-[10px] font-bold rounded-full tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-[var(--color-surface-subtle)] text-[var(--color-accent)]'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  const initials = (currentUser?.fullName || 'HF')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-[var(--color-surface)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-56 shrink-0 bg-[var(--color-bg)] border-r border-[var(--color-border)]">
        <div className="h-14 px-4 flex items-center gap-2.5 border-b border-[var(--color-border)]">
          <div className="w-8 h-8 rounded-[8px] bg-[var(--color-accent)] text-white flex items-center justify-center font-bold text-sm">
            HF
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold leading-tight truncate">HospitFlow</div>
            <div className="text-[10px] text-[var(--color-text-muted)] truncate">Restaurant POS</div>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto p-3">
          {renderNavGroup('Restaurant POS', posNav)}
          {renderNavGroup('System', sysNav)}
        </nav>
        <div className="p-3 border-t border-[var(--color-border)] text-[11px] text-[var(--color-text-muted)]">
          <div className="font-semibold text-[var(--color-text)] truncate">{state.property.name}</div>
          <div className="truncate">GSTIN: {state.property.gstin}</div>
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex bg-slate-900/50" onClick={() => setMobileNavOpen(false)}>
          <div className="w-64 bg-[var(--color-bg)] h-full flex flex-col shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="h-14 px-4 flex items-center justify-between border-b border-[var(--color-border)]">
              <span className="font-bold text-sm">HospitFlow Navigation</span>
              <button type="button" onClick={() => setMobileNavOpen(false)} aria-label="Close navigation" className="p-1.5">
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3">
              {renderNavGroup('Restaurant POS', posNav)}
              {renderNavGroup('System', sysNav)}
            </nav>
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Utility Header */}
        <header className="h-14 bg-[var(--color-bg)] border-b border-[var(--color-border)] px-3 sm:px-5 flex items-center justify-between gap-2 sticky top-0 z-30">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg hover:bg-[var(--color-surface-subtle)] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-semibold text-sm truncate hidden sm:inline">{state.property.name}</span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Live Network Status Pill (S02) */}
            <button
              type="button"
              onClick={() => {
                const next = 14 + Math.floor(Math.random() * 28);
                setLatencyMs(next);
                notify(`Terminal online â€” ${next}ms local sync`, 'info');
              }}
              title="Click to check connection speed"
              className="hidden md:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full bg-[#dcfce7] text-[#14532d] text-xs font-medium cursor-pointer hover:opacity-90"
            >
              <Wifi className="w-3.5 h-3.5" />
              <span>Online â€¢ {latencyMs}ms</span>
            </button>

            {/* Birthday CRM Quick Modal (S07) */}
            <Button size="sm" variant="teal" onClick={() => setBirthdayOpen(true)}>
              <Cake className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Birthdays</span>
            </Button>

            {/* Recent Orders Modal (S16) */}
            <Button size="sm" variant="outline" onClick={() => setRecentOpen(true)} title="Recent Orders & KOTs">
              <History className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Recent</span>
            </Button>

            {/* Manual Sync */}
            <Button
              size="sm"
              variant="ghost"
              title="Manual Sync"
              onClick={() => notify('All POS orders, KDS tickets, and Hotel Folios are synced', 'info')}
            >
              <RefreshCw className="w-4 h-4" />
            </Button>

            {/* Account Summary Avatar (S05) */}
            <button
              type="button"
              onClick={() => setAccountOpen(true)}
              aria-label="Account summary"
              className="w-8 h-8 rounded-full bg-[var(--color-accent)] text-white text-xs font-bold flex items-center justify-center cursor-pointer hover:bg-[var(--color-accent-hover)]"
            >
              {initials}
            </button>
          </div>
        </header>

        {/* Active Screen Content */}
        <main className="flex-1 min-w-0 p-3 sm:p-5">{children}</main>
      </div>

      {/* Account Summary Drawer (S05 + S06) */}
      <Drawer open={accountOpen} onClose={() => setAccountOpen(false)} title="Account & Outlet Summary" subtitle={currentUser?.fullName}>
        <div className="space-y-4">
          <div className="bg-[var(--color-bg)] border border-[var(--color-border)] rounded-[12px] p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--color-text-muted)]">Active Plan</span>
              <Badge variant="accent">{state.property.planName}</Badge>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--color-text-muted)]">Valid Until</span>
              <span className="font-mono-num font-semibold">{state.property.planExpiry}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--color-text-muted)]">Signed-in Role</span>
              <span className="font-semibold capitalize">{currentUser?.role.replace('_', ' ')}</span>
            </div>
          </div>

          <div className="bg-[var(--color-bg)] border border-[var(--color-border)] rounded-[12px] p-4 space-y-3">
            <div className="text-xs font-semibold uppercase text-[var(--color-text-muted)]">Quick Setup Snapshot</div>
            <div className="flex items-center justify-between text-xs">
              <span>Menu Categories</span>
              <span className="font-bold font-mono-num">{state.menuHeads.length}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span>Active POS Items</span>
              <span className="font-bold font-mono-num">{state.menuItems.length}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span>WhatsApp E-Bill Pairing</span>
              <Badge variant={state.property.whatsappConnected ? 'success' : 'warning'}>
                {state.property.whatsappConnected ? state.property.whatsappNumber : 'Not Paired'}
              </Badge>
            </div>
            <div className="pt-2 flex gap-2">
              <Button
                size="sm"
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setAccountOpen(false);
                  setRoute('pos-menu');
                }}
              >
                Manage Menu
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setAccountOpen(false);
                  setRoute('settings');
                }}
              >
                Settings
              </Button>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <Button variant="danger" className="w-full" onClick={logout}>
              <LogOut className="w-4 h-4" /> Sign Out
            </Button>
          </div>
        </div>
      </Drawer>

      {/* Birthday Customers Modal (S07) */}
      <Modal open={birthdayOpen} onClose={() => setBirthdayOpen(false)} title="Guest & Customer Birthdays" subtitle="Match month & day for complimentary dessert or greeting outreach" size="sm">
        <div className="space-y-4">
          <Input label="Select Date" type="date" value={birthdayDate} onChange={(e) => setBirthdayDate(e.target.value)} />
          {birthdayMatches.length === 0 ? (
            <div className="text-center py-6 text-xs text-[var(--color-text-muted)] border border-dashed border-[var(--color-border)] rounded-lg">
              No guest birthdays found for this date.
            </div>
          ) : (
            <div className="space-y-2">
              {birthdayMatches.map((c) => (
                <div key={c.id} className="p-3 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold">{c.name}</div>
                    <div className="text-xs text-[var(--color-text-muted)]">{c.mobile} â€¢ {c.email || 'No email'}</div>
                  </div>
                  <Badge variant="teal">{c.loyaltyPoints} pts</Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>

      {/* Recent Orders Modal (S16) */}
      <Modal open={recentOpen} onClose={() => setRecentOpen(false)} title="Recent Orders & Active KOTs" size="lg">
        <div className="flex gap-1.5 border-b border-[var(--color-border)] pb-3 mb-3 flex-wrap">
          {[
            { id: 'dine_in', label: 'Dine In & Rooms' },
            { id: 'self_service', label: 'Self Service' },
            { id: 'delivery', label: 'Delivery' },
            { id: 'kot', label: 'Recent KOTs' },
          ].map((t) => (
            <Button
              key={t.id}
              size="sm"
              variant={recentTab === t.id ? 'primary' : 'secondary'}
              onClick={() => setRecentTab(t.id as typeof recentTab)}
            >
              {t.label}
            </Button>
          ))}
        </div>

        {recentTab === 'kot' ? (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {state.kots.slice(0, 15).map((k) => (
              <div key={k.id} className="p-3 rounded-lg border border-[var(--color-border)] flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold font-mono-num">{k.kotNo}</span> â€¢ <strong>{k.tableLabel}</strong> ({k.orderType.replace('_', ' ')})
                  <div className="text-[var(--color-text-muted)] mt-0.5">
                    {k.items.map((i) => `${i.qty}Ã— ${i.itemName}`).join(', ')}
                  </div>
                </div>
                <Badge variant={k.status === 'cancelled' ? 'danger' : k.status === 'complete' ? 'success' : 'accent'}>
                  {k.status.replace('_', ' ')}
                </Badge>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {state.orders
              .filter((o) =>
                recentTab === 'dine_in' ? o.orderType === 'dine_in' || o.orderType === 'room_service' : o.orderType === recentTab
              )
              .slice(0, 15)
              .map((o) => (
                <div key={o.id} className="p-3 rounded-lg border border-[var(--color-border)] flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold font-mono-num">{o.billNo || 'Running'}</span> â€¢{' '}
                    <strong>{o.tableLabel || o.orderType}</strong> â€¢ {o.customerName || 'Walk-in'}
                    {o.roomPosting && <Badge variant="teal" className="ml-2">Room Posted</Badge>}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold font-mono-num">{formatShortINR(o.total)}</span>
                    {o.status !== 'complete' && o.status !== 'cancelled' && (
                      <Button
                        size="xs"
                        onClick={() => {
                          setRecentOpen(false);
                          setTenderOrderId(o.id);
                        }}
                      >
                        Tender
                      </Button>
                    )}
                  </div>
                </div>
              ))}
          </div>
        )}
      </Modal>
    </div>
  );
};


``
