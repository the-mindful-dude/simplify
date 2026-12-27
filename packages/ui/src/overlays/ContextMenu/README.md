# ContextMenu

A Radix-backed, keyboard-accessible context menu with items, groups, check/radio items, submenus
and shortcut hints.

## Import

```tsx
import { ContextMenu } from '@simplify-dev/ui';
import type {
  ContextMenuContentProps,
  ContextMenuRootProps,
  ContextMenuItemProps,
} from '@simplify-dev/ui';
```

Every part is exported by name (`ContextMenuRoot`, `ContextMenuTrigger`, `ContextMenuPortal`,
`ContextMenuContent`, `ContextMenuItem`, `ContextMenuLabel`, `ContextMenuSeparator`,
`ContextMenuGroup`, `ContextMenuCheckboxItem`, `ContextMenuRadioGroup`, `ContextMenuRadioItem`,
`ContextMenuShortcut`, `ContextMenuSub`, `ContextMenuSubTrigger`, `ContextMenuSubContent`) and as a
property of `ContextMenu` (for example, `ContextMenu.Item`).

## Props and state

All prop types extend the corresponding Radix Context Menu props, with `className` appended to the
generated CSS Module classes where styling applies.

- `ContextMenuRootProps` forwards `open`, `defaultOpen` and `onOpenChange`; `ContextMenu.Sub` owns
  its own Radix submenu state. State is controlled or uncontrolled according to those props — the
  wrapper adds none of its own.
- `ContextMenuContent` requires exactly one of `aria-label` or `aria-labelledby` at the type level
  and renders through `ContextMenuPortal`.
- Checkbox and radio items prepend a built-in indicator inside an `aria-hidden` slot; submenu
  triggers append a decorative chevron. `ContextMenu.Shortcut` is a plain `<span>` for a keyboard
  hint.

This module uses the `'use client'` boundary because Radix owns the interaction.

## Accessibility and keyboard behavior

- `ContextMenu.Trigger` opens on right-click or the context-menu key. Radix provides `menu` and
  `menuitem` roles, arrow-key navigation, submenu handling and Escape dismissal (the menu role and
  item activation are verified in `ContextMenu.test.tsx`).
- `ContextMenu.Content` must be labelled with `aria-label` or `aria-labelledby`.
- The trigger has a `:focus-visible` outline using the focus tokens; highlighted and open items use
  `--sd-color-accent-muted`. The content entry animation is disabled under
  `prefers-reduced-motion: reduce`.

## Token dependencies

`--sd-spacing-1`, `--sd-spacing-2`, `--sd-spacing-3`, `--sd-spacing-8`, `--sd-color-border`,
`--sd-color-border-strong`, `--sd-color-border-focus`, `--sd-color-surface-overlay`,
`--sd-color-overlay`, `--sd-color-foreground`, `--sd-color-foreground-muted`,
`--sd-color-foreground-subtle`, `--sd-color-accent`, `--sd-color-accent-muted`, `--sd-radius-md`,
`--sd-radius-sm`, `--sd-focus-width`, `--sd-focus-offset`, `--sd-opacity-disabled`,
`--sd-z-index-dropdown`, `--sd-font-family-sans`, `--sd-font-family-mono`, `--sd-font-size-sm`,
`--sd-font-size-xs`, `--sd-font-weight-semibold`, `--sd-font-leading-tight`,
`--sd-motion-duration-fast`, `--sd-motion-ease-out`.

## Example

```tsx
import { ContextMenu } from '@simplify-dev/ui';

export function AssetActions() {
  return (
    <ContextMenu>
      <ContextMenu.Trigger>
        <span>Asset card</span>
      </ContextMenu.Trigger>
      <ContextMenu.Content aria-label="Asset actions">
        <ContextMenu.Label>Actions</ContextMenu.Label>
        <ContextMenu.Item>Duplicate</ContextMenu.Item>
        <ContextMenu.Separator />
        <ContextMenu.Item disabled>Archive</ContextMenu.Item>
      </ContextMenu.Content>
    </ContextMenu>
  );
}
```
