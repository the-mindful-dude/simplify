'use client';

import type { NavContribution } from '@simplify-dev/module-core';
import {
  Button,
  CommandPalette,
  CommandPaletteEmpty,
  CommandPaletteGroup,
  CommandPaletteInput,
  CommandPaletteItem,
  CommandPaletteList,
  Icon,
} from '@simplify-dev/ui';
import { useCallback, useMemo, useState } from 'react';
import { buildNavGroups } from './nav-config.js';
import type { NavItem } from './nav-config.js';
import { usePrefersReducedMotion } from './use-prefers-reduced-motion.js';

export interface CommandPaletteHostProps {
  readonly contributions?: readonly NavContribution[];
  readonly currentPath?: string;
  readonly onNavigate?: (href: string) => void;
}

/**
 * Shell-owned command palette. Navigation data arrives from the composition
 * root; the UI package has no route knowledge.
 */
export function CommandPaletteHost({
  contributions = [],
  currentPath = '/',
  onNavigate,
}: CommandPaletteHostProps) {
  const [open, setOpen] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const groups = useMemo(() => buildNavGroups(contributions), [contributions]);

  const select = useCallback(
    (item: NavItem) => {
      setOpen(false);
      if (onNavigate) {
        onNavigate(item.href);
        return;
      }
      if (typeof window !== 'undefined') {
        window.location.assign(item.href);
      }
    },
    [onNavigate],
  );

  return (
    <CommandPalette
      label="Command palette"
      open={open}
      onOpenChange={setOpen}
      data-reduced-motion={reducedMotion || undefined}
      trigger={
        <Button
          variant="ghost"
          size="sm"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen(true)}
          leading={<Icon name="search" size="sm" aria-hidden="true" />}
        >
          <span>Quick actions</span>
        </Button>
      }
    >
      <CommandPaletteInput placeholder="Search destinations" />
      <CommandPaletteList>
        <CommandPaletteEmpty>No matching destinations.</CommandPaletteEmpty>
        {groups.map((group) => (
          <CommandPaletteGroup key={group.id} heading={group.label}>
            {group.items.map((item) => (
              <CommandPaletteItem
                key={item.id}
                value={`${group.label} ${item.label} ${item.href}`}
                onSelect={() => select(item)}
              >
                <Icon name={item.icon} size="sm" aria-hidden="true" />
                <span>{item.label}</span>
                {currentPath === item.href ? <span>(current)</span> : null}
              </CommandPaletteItem>
            ))}
          </CommandPaletteGroup>
        ))}
      </CommandPaletteList>
    </CommandPalette>
  );
}
