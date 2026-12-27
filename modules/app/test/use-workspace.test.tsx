import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useWorkspace } from '../src/use-workspace.js';
import { WORKSPACE_FIXTURES, WORKSPACE_STORAGE_KEY } from '../src/workspace.js';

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

describe('useWorkspace', () => {
  it('reads stored workspace and persists selection', () => {
    const storage = createStorage({ [WORKSPACE_STORAGE_KEY]: 'design-system' });
    const { result } = renderHook(() => useWorkspace({ workspaces: WORKSPACE_FIXTURES, storage }));

    expect(result.current.activeWorkspace.id).toBe('design-system');

    act(() => {
      result.current.setActiveWorkspaceId('registry-review');
    });

    expect(result.current.activeWorkspace.id).toBe('registry-review');
    expect(storage.snapshot()[WORKSPACE_STORAGE_KEY]).toBe('registry-review');
  });

  it('falls back safely for unknown stored or selected ids', () => {
    const storage = createStorage({ [WORKSPACE_STORAGE_KEY]: 'missing' });
    const { result } = renderHook(() => useWorkspace({ workspaces: WORKSPACE_FIXTURES, storage }));

    expect(result.current.activeWorkspace.id).toBe(WORKSPACE_FIXTURES[0]?.id);

    act(() => {
      result.current.setActiveWorkspaceId('also-missing');
    });
    expect(result.current.activeWorkspace.id).toBe(WORKSPACE_FIXTURES[0]?.id);
    expect(storage.snapshot()[WORKSPACE_STORAGE_KEY]).toBe(WORKSPACE_FIXTURES[0]?.id);
  });
});
