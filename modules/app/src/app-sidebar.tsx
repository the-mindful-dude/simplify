'use client';

import type { NavContribution, Workspace } from '@simplify-dev/module-core';
import {
  Button,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Icon,
  Link,
  type IconName,
} from '@simplify-dev/ui';
import { useId, useState } from 'react';
import styles from './app-shell.module.css';
import type { NavGroup, NavItem } from './nav-config.js';
import { buildNavGroups, isNavItemActive } from './nav-config.js';
import { useWorkspace } from './use-workspace.js';
import type { WorkspaceStorage } from './workspace.js';
import { WORKSPACE_FIXTURES } from './workspace.js';

export interface SidebarAction {
  readonly id: string;
  readonly label: string;
  readonly icon?: IconName;
  readonly onSelect: (item: NavItem) => void;
  readonly destructive?: boolean;
}

/** The one declarative action set shared by desktop and mobile navigation. */
export const sidebarActions: readonly SidebarAction[] = Object.freeze([
  Object.freeze({
    id: 'open',
    label: 'Open in new tab',
    icon: 'external-link' as IconName,
    onSelect: (item: NavItem) => {
      if (typeof window === 'undefined') return;
      window.open(item.href, '_blank', 'noopener,noreferrer');
    },
  }),
  Object.freeze({
    id: 'copy-link',
    label: 'Copy link',
    icon: 'copy' as IconName,
    onSelect: (item: NavItem) => {
      if (typeof navigator === 'undefined' || !navigator.clipboard) return;
      const href =
        typeof window === 'undefined'
          ? item.href
          : new URL(item.href, window.location.href).toString();
      void navigator.clipboard.writeText(href).catch(() => undefined);
    },
  }),
]);

export interface WorkspaceSwitcherProps {
  readonly workspaces: readonly Workspace[];
  readonly activeWorkspace: Workspace;
  readonly onSelect: (workspaceId: string) => void;
}

/** Local-only workspace picker; no server, account or credential linkage. */
export function WorkspaceSwitcher({
  workspaces,
  activeWorkspace,
  onSelect,
}: WorkspaceSwitcherProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={styles.workspaceTrigger}
        aria-label={`Workspace: ${activeWorkspace.label}`}
      >
        <Icon name="layers" size="sm" aria-hidden="true" />
        <span className={styles.workspaceMeta}>
          <span className={styles.workspaceName}>{activeWorkspace.label}</span>
          <span className={styles.workspaceHint}>Local preference</span>
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" aria-label="Switch workspace">
        <DropdownMenuLabel>Local workspaces</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {workspaces.map((workspace) => (
          <DropdownMenuItem
            key={workspace.id}
            aria-current={workspace.id === activeWorkspace.id ? 'true' : undefined}
            onSelect={() => onSelect(workspace.id)}
          >
            {workspace.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface NavItemContentProps {
  readonly item: NavItem;
  readonly active: boolean;
  readonly showLabel?: boolean;
}

function NavItemContent({ item, active, showLabel = true }: NavItemContentProps) {
  return (
    <>
      <Icon
        name={item.icon}
        size="sm"
        aria-hidden="true"
        {...(styles.itemIcon ? { className: styles.itemIcon } : {})}
      />
      {showLabel ? <span className={styles.itemLabel}>{item.label}</span> : null}
      {active ? <span className={styles.srOnly}> (current page)</span> : null}
    </>
  );
}

// isNavItemActive is provided by nav-config.ts and re-exported by the module index.

interface NavGroupSectionProps {
  readonly group: NavGroup;
  readonly currentPath: string;
  readonly collapsed: boolean;
  readonly onNavigate?: (() => void) | undefined;
  readonly compact?: boolean;
}

function NavGroupSection({
  group,
  currentPath,
  collapsed,
  onNavigate,
  compact = false,
}: NavGroupSectionProps) {
  const labelId = useId();
  const [open, setOpen] = useState(true);
  const isCollapsed = collapsed || compact;

  return (
    <Collapsible open={open} onOpenChange={setOpen} className={styles.group}>
      <CollapsibleTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          aria-labelledby={labelId}
          className={styles.groupToggle}
          leading={
            <Icon
              name="chevron-down"
              size="sm"
              {...(styles.groupChevron ? { className: styles.groupChevron } : {})}
            />
          }
        >
          <span id={labelId} className={styles.groupLabelText}>
            {group.label}
          </span>
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className={styles.groupItems}>
        {group.items.map((item) => {
          const active = isNavItemActive(item, currentPath);
          const link = (
            <Link
              href={item.href}
              aria-label={item.label}
              onClick={onNavigate}
              className={styles.item}
              data-active={active || undefined}
              {...(active ? { 'aria-current': 'page' as const } : {})}
            >
              <NavItemContent item={item} active={active} showLabel={!isCollapsed} />
            </Link>
          );

          return (
            <ContextMenu key={item.id}>
              <ContextMenuTrigger className={styles.itemRow} aria-label={`${item.label} actions`}>
                {link}
              </ContextMenuTrigger>
              <ContextMenuContent aria-label={`${item.label} actions`}>
                <ContextMenuLabel>{item.label}</ContextMenuLabel>
                <ContextMenuSeparator />
                {sidebarActions.map((action) => (
                  <ContextMenuItem
                    key={action.id}
                    onSelect={() => action.onSelect(item)}
                    {...(action.destructive ? { 'data-destructive': 'true' } : {})}
                  >
                    {action.label}
                  </ContextMenuItem>
                ))}
              </ContextMenuContent>
            </ContextMenu>
          );
        })}
      </CollapsibleContent>
    </Collapsible>
  );
}

export interface AppSidebarProps {
  readonly contributions?: readonly NavContribution[];
  readonly currentPath?: string;
  readonly collapsed?: boolean;
  readonly onToggleCollapsed?: () => void;
  readonly workspaces?: readonly Workspace[] | undefined;
  readonly defaultWorkspaceId?: string | undefined;
  readonly workspaceStorage?: WorkspaceStorage | null | undefined;
  readonly onNavigate?: (() => void) | undefined;
  readonly compact?: boolean;
  readonly showCollapseToggle?: boolean;
  readonly className?: string | undefined;
}

/** Declarative grouped navigation with one action set and a local workspace switcher. */
export function AppSidebar({
  contributions = [],
  currentPath = '/',
  collapsed = false,
  onToggleCollapsed,
  workspaces = WORKSPACE_FIXTURES,
  defaultWorkspaceId,
  workspaceStorage,
  onNavigate,
  compact = false,
  showCollapseToggle = true,
  className,
}: AppSidebarProps) {
  const groups = buildNavGroups(contributions);
  const workspace = useWorkspace({
    workspaces,
    ...(defaultWorkspaceId !== undefined ? { defaultWorkspaceId } : {}),
    ...(workspaceStorage !== undefined ? { storage: workspaceStorage } : {}),
  });

  return (
    <div className={className} data-collapsed={collapsed || undefined}>
      <div className={styles.brand}>
        <span className={styles.brandMark} aria-hidden="true">
          sd
        </span>
        {!compact ? <span className={styles.brandLabel}>simplify.dev</span> : null}
      </div>
      <div className={styles.sidebarStack}>
        <WorkspaceSwitcher
          workspaces={workspace.workspaces}
          activeWorkspace={workspace.activeWorkspace}
          onSelect={workspace.setActiveWorkspaceId}
        />
        {groups.map((group) => (
          <NavGroupSection
            key={group.id}
            group={group}
            currentPath={currentPath}
            collapsed={collapsed}
            compact={compact}
            {...(onNavigate ? { onNavigate } : {})}
          />
        ))}
      </div>
      {showCollapseToggle && onToggleCollapsed ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggleCollapsed}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          leading={
            <Icon
              name={collapsed ? 'chevron-right' : 'chevron-left'}
              size="sm"
              aria-hidden="true"
            />
          }
        >
          <span className={styles.footerLabel}>{collapsed ? 'Expand' : 'Collapse'}</span>
        </Button>
      ) : null}
    </div>
  );
}
