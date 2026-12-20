export { AppShell } from './app-shell.js';
export type { AppShellProps } from './app-shell.js';

export { AppSidebar, WorkspaceSwitcher, sidebarActions } from './app-sidebar.js';
export { isNavItemActive } from './nav-config.js';
export type { AppSidebarProps, SidebarAction, WorkspaceSwitcherProps } from './app-sidebar.js';

export { CommandPaletteHost } from './command-palette-host.js';
export type { CommandPaletteHostProps } from './command-palette-host.js';

export { navConfig, buildNavGroups } from './nav-config.js';
export type { NavGroup, NavItem } from './nav-config.js';

export { useSidebarState, SIDEBAR_COLLAPSED_STORAGE_KEY } from './use-sidebar-state.js';
export type { SidebarState, SidebarStorage, UseSidebarStateOptions } from './use-sidebar-state.js';

export { useWorkspace } from './use-workspace.js';
export type { UseWorkspaceOptions, WorkspaceState } from './use-workspace.js';

export {
  DEFAULT_WORKSPACE,
  WORKSPACE_FIXTURES,
  WORKSPACE_STORAGE_KEY,
  readStoredWorkspaceId,
  resolveWorkspace,
  writeStoredWorkspaceId,
} from './workspace.js';
export type { WorkspaceStorage } from './workspace.js';

export { usePrefersReducedMotion } from './use-prefers-reduced-motion.js';
