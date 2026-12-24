import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SIDEBAR_COLLAPSED_STORAGE_KEY, useSidebarState } from '../src/use-sidebar-state.js';

function createStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
    snapshot() {
      return Object.fromEntries(map.entries());
    },
  };
}

describe('useSidebarState', () => {
  it('reads persisted collapse state and toggles/persists updates', () => {
    const storage = createStorage({ [SIDEBAR_COLLAPSED_STORAGE_KEY]: 'true' });
    const { result } = renderHook(() => useSidebarState({ storage }));

    expect(result.current.collapsed).toBe(true);

    act(() => {
      result.current.toggleCollapsed();
    });
    expect(result.current.collapsed).toBe(false);
    expect(storage.snapshot()[SIDEBAR_COLLAPSED_STORAGE_KEY]).toBe('false');

    act(() => {
      result.current.setCollapsed(true);
    });
    expect(result.current.collapsed).toBe(true);
    expect(storage.snapshot()[SIDEBAR_COLLAPSED_STORAGE_KEY]).toBe('true');
  });

  it('falls back to default when storage is missing or invalid and owns mobile state', () => {
    const storage = createStorage({ [SIDEBAR_COLLAPSED_STORAGE_KEY]: 'not-bool' });
    const { result } = renderHook(() =>
      useSidebarState({
        storage,
        defaultCollapsed: true,
        storageKey: SIDEBAR_COLLAPSED_STORAGE_KEY,
      }),
    );

    expect(result.current.collapsed).toBe(true);
    expect(result.current.mobileOpen).toBe(false);

    act(() => {
      result.current.openMobile();
    });
    expect(result.current.mobileOpen).toBe(true);

    act(() => {
      result.current.closeMobile();
    });
    expect(result.current.mobileOpen).toBe(false);
  });
});
