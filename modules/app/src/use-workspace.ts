'use client';

import { useCallback, useMemo, useState } from 'react';
import type { Workspace } from '@simplify-dev/module-core';
import {
  WORKSPACE_STORAGE_KEY,
  readStoredWorkspaceId,
  resolveWorkspace,
  writeStoredWorkspaceId,
  type WorkspaceStorage,
} from './workspace.js';

export interface UseWorkspaceOptions {
  workspaces: readonly Workspace[];
  defaultWorkspaceId?: string | undefined;
  storage?: WorkspaceStorage | null | undefined;
  storageKey?: string;
}

export interface WorkspaceState {
  activeWorkspace: Workspace;
  workspaces: readonly Workspace[];
  setActiveWorkspaceId: (workspaceId: string) => void;
}

function resolveStorage(storage?: WorkspaceStorage | null): WorkspaceStorage | null {
  if (storage !== undefined) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Local workspace switcher state. The selection is a browser preference only
 * until P3 persists user-scoped workspaces.
 */
export function useWorkspace(options: UseWorkspaceOptions): WorkspaceState {
  const storage = resolveStorage(options.storage);
  const storageKey = options.storageKey ?? WORKSPACE_STORAGE_KEY;
  const workspaces = options.workspaces;

  const [activeWorkspaceId, setActiveWorkspaceIdState] = useState<string>(() => {
    const stored = readStoredWorkspaceId(storage, storageKey);
    return resolveWorkspace(workspaces, stored ?? options.defaultWorkspaceId ?? null).id;
  });

  const setActiveWorkspaceId = useCallback(
    (workspaceId: string) => {
      const resolved = resolveWorkspace(workspaces, workspaceId);
      setActiveWorkspaceIdState(resolved.id);
      writeStoredWorkspaceId(storage, resolved.id, storageKey);
    },
    [storage, storageKey, workspaces],
  );

  const activeWorkspace = useMemo(
    () => resolveWorkspace(workspaces, activeWorkspaceId),
    [activeWorkspaceId, workspaces],
  );

  return { activeWorkspace, workspaces, setActiveWorkspaceId };
}
