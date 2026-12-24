import type { Workspace } from '@simplify-dev/module-core';

/** Default local workspace used before P3 persistence/auth. */
export const DEFAULT_WORKSPACE: Workspace = Object.freeze({
  id: 'local-default',
  label: 'Local workspace',
  description: 'Fixture-backed workspace stored in this browser only.',
});

/** Fixture workspaces for the local switcher. No server or account linkage. */
export const WORKSPACE_FIXTURES: readonly Workspace[] = Object.freeze([
  DEFAULT_WORKSPACE,
  Object.freeze({
    id: 'design-system',
    label: 'Design system',
    description: 'Local workspace for UI and token exploration.',
  }),
  Object.freeze({
    id: 'registry-review',
    label: 'Registry review',
    description: 'Local workspace for reviewing registry assets.',
  }),
]);

export interface WorkspaceStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const WORKSPACE_STORAGE_KEY = 'simplify-dev.workspace-id';

/** Read the persisted workspace id from injected storage. */
export function readStoredWorkspaceId(
  storage: WorkspaceStorage | null | undefined,
  key = WORKSPACE_STORAGE_KEY,
): string | null {
  if (!storage) return null;
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

/** Persist a workspace id through injected storage. */
export function writeStoredWorkspaceId(
  storage: WorkspaceStorage | null | undefined,
  workspaceId: string,
  key = WORKSPACE_STORAGE_KEY,
): void {
  if (!storage) return;
  try {
    storage.setItem(key, workspaceId);
  } catch {
    // Local preference persistence is best-effort; the in-memory choice remains.
  }
}

/** Resolve the active workspace against known fixtures with a safe fallback. */
export function resolveWorkspace(
  workspaces: readonly Workspace[],
  workspaceId: string | null | undefined,
): Workspace {
  const fallback = workspaces[0] ?? DEFAULT_WORKSPACE;
  if (!workspaceId) return fallback;
  return workspaces.find((workspace) => workspace.id === workspaceId) ?? fallback;
}
