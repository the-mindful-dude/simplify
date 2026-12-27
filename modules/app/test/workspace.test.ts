import { describe, expect, it } from 'vitest';

import {
  DEFAULT_WORKSPACE,
  WORKSPACE_FIXTURES,
  WORKSPACE_STORAGE_KEY,
  readStoredWorkspaceId,
  resolveWorkspace,
  writeStoredWorkspaceId,
} from '../src/workspace.js';

function createStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
    dump() {
      return Object.fromEntries(map.entries());
    },
  };
}

describe('workspace helpers', () => {
  it('resolves known workspaces and falls back safely', () => {
    expect(resolveWorkspace(WORKSPACE_FIXTURES, 'design-system').id).toBe('design-system');
    expect(resolveWorkspace(WORKSPACE_FIXTURES, 'missing').id).toBe(DEFAULT_WORKSPACE.id);
    expect(resolveWorkspace(WORKSPACE_FIXTURES, null).id).toBe(DEFAULT_WORKSPACE.id);
    expect(resolveWorkspace([], null).id).toBe(DEFAULT_WORKSPACE.id);
  });

  it('reads and writes local workspace preference through injected storage', () => {
    const storage = createStorage();
    expect(readStoredWorkspaceId(storage, WORKSPACE_STORAGE_KEY)).toBeNull();

    writeStoredWorkspaceId(storage, 'registry-review');
    expect(readStoredWorkspaceId(storage, WORKSPACE_STORAGE_KEY)).toBe('registry-review');
    expect(storage.dump()[WORKSPACE_STORAGE_KEY]).toBe('registry-review');
  });

  it('tolerates storage failures', () => {
    const broken = {
      getItem() {
        throw new Error('boom');
      },
      setItem() {
        throw new Error('boom');
      },
    };

    expect(readStoredWorkspaceId(broken)).toBeNull();
    expect(() => writeStoredWorkspaceId(broken, 'x')).not.toThrow();
  });
});
