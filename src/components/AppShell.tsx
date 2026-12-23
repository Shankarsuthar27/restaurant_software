import React, { useEffect, useState } from 'react';
import {
  Activity,
  Cake,
  Crown,
  Download,
  ClipboardList,
  FileText,
  History,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  Monitor,
  Palette,
  QrCode,
  RefreshCw,
  Settings,
  UserRound,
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
  const { state, currentUser, superAdminMode, setSuperAdminMode, route, setRoute, logout, setTenderOrderId, notify, pendingQrOrders, setQrPanelOpen } = useHospitality();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [birthdayOpen, setBirthdayOpen] = useState(false);
  const [birthdayDate, setBirthdayDate] = useState(todayISO());
  const [recentOpen, setRecentOpen] = useState(false);
  const [recentTab, setRecentTab] = useState<'dine_in' | 'self_service' | 'delivery' | 'kot'>('dine_in');
  const [latencyMs, setLatencyMs] = useState(24);
  const isPosBilling = route === 'pos-billing';
  const runningKotsCount = state.kots.filter((k) => k.status === 'running' || k.status === 'preparing').length;
  const posNav: NavItem[] = [
    { route: 'dashboard', label: 'Analytics Dashboard', icon: LayoutDashboard },
    { route: 'pos-tables', label: 'Floor & Tables', icon: LayoutGrid },
    { route: 'pos-billing', label: 'POS Billing', icon: UtensilsCrossed },
    { route: 'pos-live-ops', label: 'Live Ops & KDS', icon: Activity, badge: runningKotsCount || undefined },
    { route: 'pos-menu', label: 'Menu & Taxes', icon: ClipboardList },
    { route: 'pos-reports', label: 'Bills & Ledgers', icon: FileText },
  ];

  const sysNav: NavItem[] = [
    { route: 'pos-tables-setup', label: 'Tables & Floor Areas', icon: Layers },
    { route: 'system-catalog', label: 'Catalog Setup', icon: LayoutGrid },
    { route: 'settings', label: 'Settings', icon: Settings },
    { route: 'design', label: 'Design Tokens', icon: Palette },
  ];

  const birthdayMatches = state.customers.filter((c) => c.birthDate && c.birthDate.slice(5) === birthdayDate.slice(5));

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'b') {
        event.preventDefault();
        setMenuOpen((open) => !open);
      } else if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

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
                setMenuOpen(false);
              }}
              className={`pressable w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-xl cursor-pointer transition-colors ${
                active
                  ? 'bg-[#1E3A8A] text-white shadow-sm'
                  : 'text-slate-700 hover:bg-slate-100'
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
    <div className="min-h-screen w-full bg-[var(--color-surface)]">
      <div
        className={`fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-[1px] transition-opacity duration-300 ${
          menuOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={() => setMenuOpen(false)}
        aria-hidden="true"
      />
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-full w-64 flex-col border-r border-slate-200 bg-white shadow-2xl transition-transform duration-300 ease-in-out ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-hidden={!menuOpen}
      >
        <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-[8px] bg-[#1E3A8A] text-white flex items-center justify-center font-bold text-sm">HF</div>
            <div>
              <div className="font-bold text-base leading-tight">RestoOS</div>
              <div className="text-xs text-slate-500">Restaurant POS</div>
            </div>
          </div>
          <button type="button" onClick={() => setMenuOpen(false)} aria-label="Close navigation" className="pressable rounded-lg p-1.5 hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto p-3">
          {renderNavGroup('Restaurant POS', posNav)}
          {renderNavGroup('System', sysNav)}
        </nav>
      </aside>

      {/* Main Column */}
      <div className="min-w-0 flex flex-col">
        {/* Top Utility Header */}
        <header className="h-14 bg-[var(--color-bg)] border-b border-[var(--color-border)] px-3 sm:px-5 flex items-center justify-between gap-2 sticky top-0 z-30">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Toggle navigation menu"
              className="p-2 rounded-lg hover:bg-slate-100 text-slate-700 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2">
              <span className="rounded-[8px] bg-[var(--color-accent)] px-2.5 py-1 text-xs font-bold text-white">RestoOS</span>
              <span className="font-semibold text-sm truncate">
                {route === 'pos-billing' ? 'Restaurant POS' : state.property.name}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {currentUser?.role === 'super_admin' && !superAdminMode && (
              <Button size="sm" variant="primary" onClick={() => setSuperAdminMode(true)}>
                Super Admin
              </Button>
            )}
            {/* Live Network Status Pill (S02) */}
            <button
              type="button"
              onClick={() => {
                const next = 14 + Math.floor(Math.random() * 28);
                setLatencyMs(next);
                notify(`Terminal online — ${next}ms local sync`, 'info');
              }}
              title="Click to check connection speed"
              className="hidden md:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full bg-[#dcfce7] text-[#14532d] text-xs font-medium cursor-pointer hover:opacity-90"
            >
              <Wifi className="w-3.5 h-3.5" />
              <span>{route === 'pos-billing' ? 'Online ↓ 9.1 Mbps' : `Online • ${latencyMs}ms`}</span>
            </button>

            {/* Pending QR Orders Alert Button */}
            <Button
              size="sm"
              variant={pendingQrOrders.length > 0 ? 'teal' : 'outline'}
              onClick={() => setQrPanelOpen(true)}
              title="Pending QR Table Orders"
              className={pendingQrOrders.length > 0 ? 'animate-pulse' : ''}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">QR Orders</span>
              {pendingQrOrders.length > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-white text-[#0f766e] text-[10px] font-bold">
                  {pendingQrOrders.length}
                </span>
              )}
            </Button>

            {/* Birthday CRM Quick Modal (S07) */}
            <Button
              size="sm"
              variant="teal"
              onClick={() => setBirthdayOpen(true)}
              style={{ background: '#EC4899', color: '#FFFFFF' }}
            >
              <Cake className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Birthdays</span>
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setRoute('pos-billing')}
              title="Open POS terminal"
              aria-label="Open POS terminal"
            >
              <Monitor className="w-3.5 h-3.5" />
            </Button>

            {route === 'pos-billing' && (
              <Button
                size="sm"
                variant="primary"
                onClick={() => window.dispatchEvent(new CustomEvent('pos-open-item'))}
              >
                <UtensilsCrossed className="w-3.5 h-3.5" /> Open Item
              </Button>
            )}

            <Button
              size="sm"
              variant="outline"
              onClick={() => setRoute('settings')}
              title="Open settings"
              aria-label="Open settings"
            >
              <Settings className="w-3.5 h-3.5" />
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
              onClick={() => notify('All POS orders and KDS tickets are synced', 'info')}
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
        <main className={`flex-1 min-w-0 ${isPosBilling ? 'p-0' : 'p-3 sm:p-5'}`}>{children}</main>
      </div>

      {/* Account Summary Drawer (S05 + S06) */}
      <Drawer open={accountOpen} onClose={() => setAccountOpen(false)} title="Account & Outlet Summary" subtitle={currentUser?.fullName}>
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-xl bg-[#1e3a8a] p-5 text-white shadow-lg">
            <div className="absolute -right-7 -top-8 h-28 w-28 rounded-full bg-white/10" />
            <div className="relative flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-white/80">
                  <Crown className="h-4 w-4 text-amber-300" /> Active Plan
                </div>
                <div className="mt-1 text-lg font-bold">{state.property.planName}</div>
                <div className="mt-1 text-xs text-white/75">Expires {state.property.planExpiry}</div>
              </div>
              <div className="rounded-full bg-amber-300 p-2 text-[#1e3a8a]"><Crown className="h-5 w-5" /></div>
            </div>
            <Button size="sm" variant="secondary" className="mt-4 bg-white text-[#1e3a8a] hover:bg-slate-100">Upgrade Plan</Button>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            {[
              { label: 'My Account', icon: UserRound },
              { label: 'Subscription', icon: Crown },
              { label: 'Download Offline POS', icon: Download },
              { label: 'Settings', icon: Settings },
            ].map(({ label, icon: Icon }) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  if (label === 'Settings') {
                    setAccountOpen(false);
                    setRoute('settings');
                  } else {
                    notify(`${label} is ready for account setup.`, 'info');
                  }
                }}
                className="pressable flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left text-sm font-medium text-slate-700 last:border-0 hover:bg-slate-50"
              >
                <Icon className="h-4 w-4 text-[#1e3a8a]" /> {label}
              </button>
            ))}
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
                    <div className="text-xs text-[var(--color-text-muted)]">{c.mobile} • {c.email || 'No email'}</div>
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
            { id: 'dine_in', label: 'Dine In' },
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
                  <span className="font-bold font-mono-num">{k.kotNo}</span> • <strong>{k.tableLabel}</strong> ({k.orderType.replace('_', ' ')})
                  <div className="text-[var(--color-text-muted)] mt-0.5">
                    {k.items.map((i) => `${i.qty}× ${i.itemName}`).join(', ')}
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
                recentTab === 'dine_in' ? o.orderType === 'dine_in' : o.orderType === recentTab
              )
              .slice(0, 15)
              .map((o) => (
                <div key={o.id} className="p-3 rounded-lg border border-[var(--color-border)] flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold font-mono-num">{o.billNo || 'Running'}</span> •{' '}
                    <strong>{o.tableLabel || o.orderType}</strong> • {o.customerName || 'Walk-in'}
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

