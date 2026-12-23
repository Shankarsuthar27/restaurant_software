import type { AppRoute, StaffRole } from '../types';

export interface PermissionMap {
  allowAll?: boolean;
  'pos.billing'?: boolean;
  'pos.kot'?: boolean;
  'pos.void'?: boolean;
  'pos.discount'?: boolean;
  'pos.menu'?: boolean;
  'pos.reports'?: boolean;
  'admin.team'?: boolean;
  'admin.settings'?: boolean;
  [key: string]: boolean | undefined;
}

export const FULL_PERMISSIONS_TEMPLATE: PermissionMap = {
  allowAll: true,
  'pos.billing': true,
  'pos.kot': true,
  'pos.void': true,
  'pos.discount': true,
  'pos.menu': true,
  'pos.reports': true,
  'admin.team': true,
  'admin.settings': true,
};

export const ROLE_PERMISSION_PRESETS: Record<StaffRole, PermissionMap> = {
  super_admin: { ...FULL_PERMISSIONS_TEMPLATE },
  owner: { ...FULL_PERMISSIONS_TEMPLATE },
  manager: { ...FULL_PERMISSIONS_TEMPLATE },
  host: {
    'pos.billing': true,
    'pos.reports': true,
  },
  cashier: {
    'pos.billing': true,
    'pos.kot': true,
    'pos.discount': true,
    'pos.reports': true,
  },
  captain: {
    'pos.billing': true,
    'pos.kot': true,
  },
  waiter: {
    'pos.billing': true,
    'pos.kot': true,
  },
  delivery_boy: {
    'pos.billing': true,
  },
  kitchen: {
    'pos.kot': true,
  },
};

export function hasPermission(role: StaffRole | undefined, permissions: PermissionMap | undefined, key: string): boolean {
  if (!role) return false;
  if (role === 'super_admin' || role === 'owner' || role === 'manager' || permissions?.allowAll) return true;
  const preset = ROLE_PERMISSION_PRESETS[role] || {};
  return Boolean(permissions?.[key] ?? preset[key]);
}

const ROUTE_PERMISSION: Partial<Record<AppRoute, string>> = {
  'pos-tables': 'pos.billing',
  'pos-billing': 'pos.billing',
  'pos-live-ops': 'pos.kot',
  'pos-menu': 'pos.menu',
  'pos-tables-setup': 'pos.menu',
  'pos-reports': 'pos.reports',
  settings: 'admin.settings',
};

export function canAccessRoute(role: StaffRole | undefined, permissions: PermissionMap | undefined, route: AppRoute): boolean {
  const req = ROUTE_PERMISSION[route];
  if (!req) return true;
  return hasPermission(role, permissions, req);
}
