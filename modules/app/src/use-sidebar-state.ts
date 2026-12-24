'use client';

import { useCallback, useMemo, useState } from 'react';

export interface SidebarStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface UseSidebarStateOptions {
  /** Storage key used for the collapsed preference. */
  storageKey?: string;
  /** Initial collapsed state when no stored preference exists. */
  defaultCollapsed?: boolean;
  /** Injected storage for tests/hosts; defaults to window.localStorage in browser. */
  storage?: SidebarStorage | null | undefined;
}

export interface SidebarState {
  collapsed: boolean;
  mobileOpen: boolean;
  setCollapsed: (collapsed: boolean) => void;
  toggleCollapsed: () => void;
  openMobile: () => void;
  closeMobile: () => void;
  setMobileOpen: (open: boolean) => void;
}

export const SIDEBAR_COLLAPSED_STORAGE_KEY = 'simplify-dev.sidebar-collapsed';

function readCollapsed(
  storage: SidebarStorage | null | undefined,
  key: string,
  defaultCollapsed: boolean,
): boolean {
  if (!storage) return defaultCollapsed;
  try {
    const value = storage.getItem(key);
    if (value === 'true') return true;
    if (value === 'false') return false;
  } catch {
    return defaultCollapsed;
  }
  return defaultCollapsed;
}

function writeCollapsed(
  storage: SidebarStorage | null | undefined,
  key: string,
  collapsed: boolean,
): void {
  if (!storage) return;
  try {
    storage.setItem(key, String(collapsed));
  } catch {
    // Local preference persistence is best-effort.
  }
}

function resolveStorage(storage?: SidebarStorage | null): SidebarStorage | null {
  if (storage !== undefined) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Owns sidebar collapse/mobile state. Collapse preference is local-only and
 * persisted through injected storage; no server or account linkage.
 */
export function useSidebarState(options: UseSidebarStateOptions = {}): SidebarState {
  const storageKey = options.storageKey ?? SIDEBAR_COLLAPSED_STORAGE_KEY;
  const defaultCollapsed = options.defaultCollapsed ?? false;
  const storage = resolveStorage(options.storage);

  const [collapsed, setCollapsedState] = useState<boolean>(() =>
    readCollapsed(storage, storageKey, defaultCollapsed),
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  const setCollapsed = useCallback(
    (next: boolean) => {
      setCollapsedState(next);
      writeCollapsed(storage, storageKey, next);
    },
    [storage, storageKey],
  );

  const toggleCollapsed = useCallback(() => {
    setCollapsedState((previous) => {
      const next = !previous;
      writeCollapsed(storage, storageKey, next);
      return next;
    });
  }, [storage, storageKey]);

  const openMobile = useCallback(() => setMobileOpen(true), []);
  const closeMobile = useCallback(() => setMobileOpen(false), []);

  return useMemo(
    () => ({
      collapsed,
      mobileOpen,
      setCollapsed,
      toggleCollapsed,
      openMobile,
      closeMobile,
      setMobileOpen,
    }),
    [collapsed, mobileOpen, setCollapsed, toggleCollapsed, openMobile, closeMobile],
  );
}
