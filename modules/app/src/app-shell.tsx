'use client';

import type { NavContribution } from '@simplify-dev/module-core';
import {
  Button,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  Icon,
  Link,
} from '@simplify-dev/ui';
import type { ReactNode } from 'react';
import { AppSidebar } from './app-sidebar.js';
import styles from './app-shell.module.css';
import { CommandPaletteHost } from './command-palette-host.js';
import { useSidebarState, type SidebarStorage } from './use-sidebar-state.js';
import type { Workspace } from '@simplify-dev/module-core';
import type { WorkspaceStorage } from './workspace.js';

export interface AppShellProps {
  readonly children: ReactNode;
  readonly contributions?: readonly NavContribution[];
  readonly currentPath?: string;
  readonly workspaces?: readonly Workspace[];
  readonly defaultWorkspaceId?: string;
  readonly storage?: SidebarStorage | null;
  readonly workspaceStorage?: WorkspaceStorage | null;
  readonly skipHref?: string;
}

/**
 * Application shell. One sidebar config, one action set, local-only workspace
 * preference and a mobile drawer that renders the same declarative navigation.
 */
export function AppShell({
  children,
  contributions = [],
  currentPath = '/',
  workspaces,
  defaultWorkspaceId,
  storage,
  workspaceStorage,
  skipHref = '#main',
}: AppShellProps) {
  const sidebar = useSidebarState(storage === undefined ? {} : { storage });
  const sidebarProps = {
    contributions,
    currentPath,
    ...(workspaces !== undefined ? { workspaces } : {}),
    ...(defaultWorkspaceId !== undefined ? { defaultWorkspaceId } : {}),
    ...(workspaceStorage !== undefined ? { workspaceStorage } : {}),
  };

  return (
    <div className={styles.shell}>
      <Link className={styles.skipLink} href={skipHref}>
        Skip to content
      </Link>
      <div className={styles.frame}>
        <div className={styles.desktopSidebar} data-collapsed={sidebar.collapsed || undefined}>
          <AppSidebar
            {...sidebarProps}
            collapsed={sidebar.collapsed}
            onToggleCollapsed={sidebar.toggleCollapsed}
            className={styles.sidebar}
          />
        </div>

        <div className={styles.main}>
          <header className={styles.topbar}>
            <div className={styles.topbarStart}>
              <Drawer open={sidebar.mobileOpen} onOpenChange={sidebar.setMobileOpen}>
                <Button
                  className={styles.mobileOnly}
                  variant="icon"
                  label="Open navigation"
                  onClick={sidebar.openMobile}
                  leading={<Icon name="menu" size="sm" aria-hidden="true" />}
                />
                <DrawerContent side="left" showClose={false}>
                  <DrawerHeader>
                    <DrawerTitle>Navigation</DrawerTitle>
                  </DrawerHeader>
                  <DrawerBody className={styles.mobileDrawerBody}>
                    <AppSidebar
                      {...sidebarProps}
                      compact
                      showCollapseToggle={false}
                      onNavigate={sidebar.closeMobile}
                    />
                  </DrawerBody>
                </DrawerContent>
              </Drawer>
              <Link href="/" aria-label="simplify.dev home" className={styles.topbarTitle}>
                simplify.dev
              </Link>
            </div>
            <div className={styles.topbarActions}>
              <CommandPaletteHost contributions={contributions} currentPath={currentPath} />
              <Button
                className={styles.desktopOnly}
                variant="icon"
                label={sidebar.collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                onClick={sidebar.toggleCollapsed}
                leading={
                  <Icon
                    name={sidebar.collapsed ? 'panel-left' : 'chevron-left'}
                    size="sm"
                    aria-hidden="true"
                  />
                }
              />
            </div>
          </header>
          <main id="main" className={styles.content} tabIndex={-1}>
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
