import React, { useState } from 'react';
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Crown,
  Eye,
  EyeOff,
  Globe,
  LogOut,
  Plus,
  Search,
  ShieldCheck,
  Store,
  Users,
} from 'lucide-react';
import { useHospitality } from '../store/HospitalityStore';
import type { SaasTenantRecord } from '../types';
import { Badge, Button, Card, Input, Modal, Select } from '../components/ui';

export const SuperAdminDashboard: React.FC = () => {
  const { saasTenants, createRestaurantTenant, updateTenantSubscription, switchTenant, logout, currentUser } =
    useHospitality();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | SaasTenantRecord['subscriptionStatus']>('ALL');
  const [createOpen, setCreateOpen] = useState(false);

  // New Restaurant Tenant Form
  const [restaurantName, setRestaurantName] = useState('');
  const [tradeName, setTradeName] = useState('');
  const [propertyId, setPropertyId] = useState('');
  const [domainSlug, setDomainSlug] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerLoginId, setOwnerLoginId] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [showOwnerPw, setShowOwnerPw] = useState(false);
  const [plan, setPlan] = useState<SaasTenantRecord['plan']>('PRO');
  const [subStatus, setSubStatus] = useState<SaasTenantRecord['subscriptionStatus']>('ACTIVE');
  const [maxTables, setMaxTables] = useState('40');
  const [maxStaff, setMaxStaff] = useState('25');
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');

  const handleNameChange = (val: string) => {
    setRestaurantName(val);
    const slug = val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    setDomainSlug(slug);
    if (/^rest_[a-z0-9_-]+$/i.test(val.trim())) {
      setPropertyId('rest_' + val.trim().slice(5));
      return;
    }
    setPropertyId(slug ? `rest_${slug.replace(/-/g, '_')}_01` : '');
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setCreating(true);
    try {
      const res = await createRestaurantTenant({
        restaurantName,
        tradeName,
        propertyId,
        domainSlug,
        ownerName,
        ownerEmail,
        ownerLoginId: ownerLoginId || ownerEmail,
        ownerPassword,
        plan,
        subscriptionStatus: subStatus,
        maxTables: Number(maxTables) || 40,
        maxStaff: Number(maxStaff) || 25,
      });
      if (!res.ok) {
        setFormError(res.error || 'Could not create restaurant');
        return;
      }
      setCreateOpen(false);
      setRestaurantName('');
      setTradeName('');
      setPropertyId('');
      setDomainSlug('');
      setOwnerName('');
      setOwnerEmail('');
      setOwnerLoginId('');
      setOwnerPassword('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Restaurant creation failed.');
    } finally {
      setCreating(false);
    }
  };

  const filtered = saasTenants.filter((t) => {
    if (statusFilter !== 'ALL' && t.subscriptionStatus !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        t.restaurantName.toLowerCase().includes(q) ||
        t.propertyId.toLowerCase().includes(q) ||
        t.ownerName.toLowerCase().includes(q) ||
        t.ownerEmail.toLowerCase().includes(q) ||
        t.websiteDomain.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const activeCount = saasTenants.filter((t) => t.subscriptionStatus === 'ACTIVE').length;
  const trialCount = saasTenants.filter((t) => t.subscriptionStatus === 'TRIAL').length;
  const suspendedCount = saasTenants.filter(
    (t) => t.subscriptionStatus === 'SUSPENDED' || t.subscriptionStatus === 'EXPIRED'
  ).length;

  return (
    <div className="min-h-screen bg-[var(--color-surface)] flex flex-col">
      {/* Top SaaS Control Plane Header */}
      <header className="h-16 bg-[#0f172a] text-white px-4 sm:px-8 flex items-center justify-between border-b border-slate-800 sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-[10px] bg-[var(--color-accent)] flex items-center justify-center">
            <Crown className="w-5 h-5 text-amber-300" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight flex items-center gap-2">
              RestoOS SaaS Control Plane
              <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30">
                Super Admin
              </span>
            </div>
            <div className="text-[11px] text-slate-400">
              Multi-Tenant Provisioning • Firestore Project: hotel-aravali-20101
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden sm:inline text-xs text-slate-300">{currentUser?.fullName}</span>
          <Button size="sm" variant="teal" onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4" /> Create New Restaurant
          </Button>
          <Button size="sm" variant="danger" onClick={logout}>
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-5">
        {/* Platform KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Card className="p-4">
            <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
              <span>Total Restaurants</span>
              <Building2 className="w-4 h-4 text-[var(--color-accent)]" />
            </div>
            <div className="text-2xl font-bold font-mono-num mt-1.5">{saasTenants.length}</div>
            <div className="text-[11px] text-[var(--color-text-muted)] mt-1">Isolated `properties/{'{propertyId}'}`</div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
              <span>Active Subscriptions</span>
              <CheckCircle2 className="w-4 h-4 text-[var(--color-success)]" />
            </div>
            <div className="text-2xl font-bold font-mono-num mt-1.5 text-[var(--color-success)]">{activeCount}</div>
            <div className="text-[11px] text-[var(--color-text-muted)] mt-1">Live POS & QR ordering enabled</div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
              <span>Trial Tenants</span>
              <Store className="w-4 h-4 text-[var(--color-accent-secondary)]" />
            </div>
            <div className="text-2xl font-bold font-mono-num mt-1.5 text-[var(--color-accent-secondary)]">
              {trialCount}
            </div>
            <div className="text-[11px] text-[var(--color-text-muted)] mt-1">Onboarding in progress</div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
              <span>Suspended / Expired</span>
              <ShieldCheck className="w-4 h-4 text-[var(--color-danger)]" />
            </div>
            <div className="text-2xl font-bold font-mono-num mt-1.5 text-[var(--color-danger)]">{suspendedCount}</div>
            <div className="text-[11px] text-[var(--color-text-muted)] mt-1">Blocked by Firestore rules</div>
          </Card>
        </div>

        {/* Filter & Search Bar */}
        <Card className="p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(['ALL', 'ACTIVE', 'TRIAL', 'SUSPENDED', 'EXPIRED'] as const).map((st) => (
                <Button
                  key={st}
                  size="sm"
                  variant={statusFilter === st ? 'primary' : 'secondary'}
                  onClick={() => setStatusFilter(st)}
                >
                  {st}
                </Button>
              ))}
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search restaurant, propertyId, owner..."
                className="w-full h-9 pl-8 pr-3 text-xs border border-[var(--color-border-input)] rounded-[8px]"
              />
            </div>
          </div>

          {/* Tenant Directory Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-[var(--color-text-muted)] whitespace-nowrap">
                  <th className="py-2.5 px-2">Restaurant & Property ID</th>
                  <th className="py-2.5 px-2">Owner & Login</th>
                  <th className="py-2.5 px-2">Domain Slug</th>
                  <th className="py-2.5 px-2">Plan & Quotas</th>
                  <th className="py-2.5 px-2">Subscription</th>
                  <th className="py-2.5 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {filtered.map((t) => (
                  <tr key={t.propertyId} className="hover:bg-[var(--color-surface)] whitespace-nowrap">
                    <td className="py-3 px-2">
                      <div className="font-bold text-sm text-[var(--color-text)]">{t.restaurantName}</div>
                      <div className="font-mono-num text-[11px] text-[var(--color-accent)]">{t.propertyId}</div>
                    </td>
                    <td className="py-3 px-2">
                      <div className="font-semibold">{t.ownerName}</div>
                      <div className="text-[11px] text-[var(--color-text-muted)]">
                        {t.ownerEmail} • ID: <span className="font-mono-num">{t.ownerLoginId}</span>
                      </div>
                    </td>
                    <td className="py-3 px-2">
                      <span className="inline-flex items-center gap-1 font-mono-num text-[11px] text-[var(--color-text-muted)]">
                        <Globe className="w-3 h-3" /> /order/{t.websiteDomain}
                      </span>
                    </td>
                    <td className="py-3 px-2">
                      <Badge variant="accent">{t.plan}</Badge>
                      <div className="text-[11px] text-[var(--color-text-muted)] mt-1 flex items-center gap-2">
                        <span>{t.maxTables} tables</span>
                        <span className="inline-flex items-center gap-0.5">
                          <Users className="w-3 h-3" /> {t.maxStaff}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-2">
                      <select
                        value={t.subscriptionStatus}
                        onChange={(e) =>
                          updateTenantSubscription(t.propertyId, e.target.value as SaasTenantRecord['subscriptionStatus'])
                        }
                        aria-label={`Subscription status for ${t.restaurantName}`}
                        className="h-8 px-2 text-xs font-semibold rounded-[8px] border border-[var(--color-border-input)] bg-white"
                      >
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="TRIAL">TRIAL</option>
                        <option value="SUSPENDED">SUSPENDED</option>
                        <option value="EXPIRED">EXPIRED</option>
                      </select>
                    </td>
                    <td className="py-3 px-2 text-right">
                      <Button size="xs" variant="primary" onClick={() => switchTenant(t.propertyId)}>
                        Open POS <ArrowUpRight className="w-3.5 h-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </main>

      {/* Create New Restaurant Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Provision New Restaurant Tenant"
        subtitle="Creates saasTenants, saasDomains, saasUsers, properties/{propertyId}, settings, and staff in Firestore"
        size="lg"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Restaurant Name *"
              placeholder="e.g. Spice Garden Bistro"
              value={restaurantName}
              onChange={(e) => handleNameChange(e.target.value)}
              required
            />
            <Input
              label="Trade Name"
              placeholder="e.g. Spice Garden"
              value={tradeName}
              onChange={(e) => setTradeName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Tenant Property ID *"
              placeholder="rest_spice_garden_01"
              value={propertyId}
              onChange={(e) => setPropertyId(e.target.value)}
              required
            />
            <Input
              label="QR / Online Ordering Domain Slug *"
              placeholder="spice-garden"
              value={domainSlug}
              onChange={(e) => setDomainSlug(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--color-border)]">
            <Input
              label="Owner Full Name *"
              placeholder="e.g. Rajesh Kapoor"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              required
            />
            <Input
              label="Owner Email *"
              type="email"
              placeholder="owner@spicegarden.in"
              value={ownerEmail}
              onChange={(e) => setOwnerEmail(e.target.value)}
              required
            />
            <Input
              label="Owner Login ID"
              placeholder="Defaults to Owner Email"
              value={ownerLoginId}
              onChange={(e) => setOwnerLoginId(e.target.value)}
            />
            <div className="flex flex-col gap-1">
              <label htmlFor="owner-password-input" className="text-xs font-medium text-[var(--color-text-muted)]">
                Owner Password * (min 6 chars)
              </label>
              <div className="relative">
                <input
                  id="owner-password-input"
                  type={showOwnerPw ? 'text' : 'password'}
                  placeholder="Create login password"
                  value={ownerPassword}
                  onChange={(e) => setOwnerPassword(e.target.value)}
                  minLength={6}
                  required
                  className="w-full h-9 pl-3 pr-9 text-sm bg-[var(--color-bg)] text-[var(--color-text)] border rounded-[8px] border-[var(--color-border-input)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
                />
                <button
                  type="button"
                  onClick={() => setShowOwnerPw((v) => !v)}
                  aria-label={showOwnerPw ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)] hover:text-[var(--color-text)] cursor-pointer"
                >
                  {showOwnerPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[var(--color-border)]">
            <Select label="Plan" value={plan} onChange={(e) => setPlan(e.target.value as SaasTenantRecord['plan'])}>
              <option value="STARTER">STARTER</option>
              <option value="PRO">PRO</option>
              <option value="ENTERPRISE">ENTERPRISE</option>
            </Select>
            <Select
              label="Status"
              value={subStatus}
              onChange={(e) => setSubStatus(e.target.value as SaasTenantRecord['subscriptionStatus'])}
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="TRIAL">TRIAL</option>
            </Select>
            <Input
              label="Max Tables"
              type="number"
              min={1}
              value={maxTables}
              onChange={(e) => setMaxTables(e.target.value)}
            />
            <Input
              label="Max Staff"
              type="number"
              min={1}
              value={maxStaff}
              onChange={(e) => setMaxStaff(e.target.value)}
            />
          </div>

          {formError && (
            <div role="alert" className="p-2.5 rounded-lg bg-[#fee2e2] text-[#991b1b] text-xs font-medium">
              {formError}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-border)]">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="teal" loading={creating}>
              <Plus className="w-4 h-4" /> Provision Restaurant
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
