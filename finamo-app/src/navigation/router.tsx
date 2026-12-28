import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import type { ActiveWorkspacePage, RouteId, RouteLocation } from '../api/types';

export const PROTECTED_ROUTE_IDS: RouteId[] = [
  'dashboard',
  'expenses',
  'expense_add',
  'expense_edit',
  'budgets',
  'wealth',
  'profile',
];

export function safeNextUrl(nextUrl: string | undefined | null, fallback = '/dashboard'): string {
  if (!nextUrl) return fallback;
  const cleaned = nextUrl.trim();
  if (cleaned.startsWith('/') && !cleaned.startsWith('//')) {
    return cleaned;
  }
  return fallback;
}

export function parseUrlToLocation(href: string): RouteLocation {
  const raw = (href || '/').trim() || '/';
  const [rawPath, rawSearch = ''] = raw.split('?');
  const pathname = (rawPath || '/').replace(/\/+$/, '') || '/';

  const query: Record<string, string> = {};
  if (rawSearch) {
    const sp = new URLSearchParams(rawSearch);
    sp.forEach((value, key) => {
      query[key] = value;
    });
  }

  const editMatch = /^\/expenses\/(\d+)\/edit$/.exec(pathname);
  if (editMatch) {
    return {
      id: 'expense_edit',
      path: `${pathname}${rawSearch ? `?${rawSearch}` : ''}`,
      params: { id: editMatch[1] },
      query,
    };
  }

  const staticMap: Record<string, RouteId> = {
    '/': 'landing',
    '/login': 'login',
    '/register': 'register',
    '/dashboard': 'dashboard',
    '/expenses': 'expenses',
    '/expenses/add': 'expense_add',
    '/budgets': 'budgets',
    '/wealth': 'wealth',
    '/profile': 'profile',
    '/terms': 'terms',
    '/privacy': 'privacy',
  };

  const id = staticMap[pathname] || 'landing';
  const normalizedPath = staticMap[pathname] ? pathname : '/';
  return {
    id,
    path: `${normalizedPath}${rawSearch ? `?${rawSearch}` : ''}`,
    params: {},
    query,
  };
}

export function buildHref(
  pathname: string,
  query?: Record<string, string | number | boolean | undefined | null>
): string {
  if (!query) return pathname;
  const sp = new URLSearchParams();
  Object.entries(query).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v) !== '') {
      sp.set(k, String(v));
    }
  });
  const qs = sp.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

export function getActiveWorkspacePage(routeId: RouteId): ActiveWorkspacePage | undefined {
  switch (routeId) {
    case 'dashboard':
      return 'dashboard';
    case 'expenses':
    case 'expense_add':
    case 'expense_edit':
      return 'expenses';
    case 'budgets':
      return 'budgets';
    case 'wealth':
      return 'wealth';
    case 'profile':
      return 'profile';
    default:
      return undefined;
  }
}

interface RouterContextValue {
  location: RouteLocation;
  navigate: (href: string, opts?: { replace?: boolean }) => void;
  goBack: () => void;
}

const RouterContext = createContext<RouterContextValue | null>(null);

function getInitialHref(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return `${window.location.pathname || '/'}${window.location.search || ''}`;
  }
  return '/';
}

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const [history, setHistory] = useState<RouteLocation[]>(() => [
    parseUrlToLocation(getInitialHref()),
  ]);

  const location = history[history.length - 1];

  const navigate = useCallback((href: string, opts?: { replace?: boolean }) => {
    const nextLoc = parseUrlToLocation(href);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (opts?.replace) {
        window.history.replaceState(null, '', nextLoc.path);
      } else if (`${window.location.pathname}${window.location.search}` !== nextLoc.path) {
        window.history.pushState(null, '', nextLoc.path);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    setHistory((prev) => {
      if (opts?.replace) {
        return [...prev.slice(0, -1), nextLoc];
      }
      return [...prev, nextLoc];
    });
  }, []);

  const goBack = useCallback(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.history.length > 1) {
      window.history.back();
      return;
    }
    setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onPopState = () => {
      const nextLoc = parseUrlToLocation(
        `${window.location.pathname || '/'}${window.location.search || ''}`
      );
      setHistory((prev) => [...prev.slice(0, -1), nextLoc]);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  return (
    <RouterContext.Provider value={{ location, navigate, goBack }}>
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter(): RouterContextValue {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error('useRouter must be used inside RouterProvider');
  return ctx;
}
