import type { AppRoute } from './types';

export const routePaths: Record<AppRoute, string> = {
  dashboard: '/dashboard',
  'pos-tables': '/tables',
  'pos-billing': '/billing',
  'pos-live-ops': '/live-ops',
  'pos-menu': '/menu',
  'pos-reports': '/reports',
  'pos-tables-setup': '/tables-setup',
  'system-catalog': '/catalog',
  settings: '/settings',
  design: '/design',
};

export function routeFromPath(pathname: string): AppRoute | null {
  const path = pathname.replace(/\/+$/, '') || '/';
  return (Object.entries(routePaths).find(([, value]) => value === path)?.[0] as AppRoute | undefined) ?? null;
}

export function navigatePath(path: string, replace = false) {
  if (window.location.pathname === path) return;
  window.history[replace ? 'replaceState' : 'pushState'](null, '', path + window.location.search + window.location.hash);
}
