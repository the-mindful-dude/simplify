# Drawer

An edge-anchored panel built on the Radix Dialog primitive, reusing the Dialog trigger, overlay,
title, description and close parts. Navigation policy is not part of this primitive; `modules/app`
owns route knowledge and the mobile navigation host.

## Import

```tsx
import { Drawer } from '@simplify-dev/ui';
import type { DrawerContentProps, DrawerRootProps, DrawerSide } from '@simplify-dev/ui';
```

Every part is exported by name (`DrawerRoot`, `DrawerTrigger`, `DrawerPortal`, `DrawerOverlay`,
`DrawerContent`, `DrawerHeader`, `DrawerBody`, `DrawerFooter`, `DrawerTitle`, `DrawerDescription`,
`DrawerClose`) and as a property of `Drawer` (for example, `Drawer.Content`).

## Props and state

- `DrawerRootProps` is the Radix Dialog `Root` props; `open`, `defaultOpen` and `onOpenChange`
  control the drawer (controlled when `open` is supplied, otherwise uncontrolled via
  `defaultOpen`). The wrapper adds no state.
- `DrawerContentProps` extends the Radix Dialog `Content` props with `side?: 'left' | 'right' |
'bottom'` (default `'right'`) and `showClose?: boolean` (default `true`). `side` is exposed as
  `data-side`; the built-in close control is labelled `"Close drawer"`.
- `DrawerHeader`, `DrawerBody` and `DrawerFooter` accept `HTMLAttributes<HTMLDivElement>` and
  `className`. `DrawerBody` is the scrollable region.

This module uses the `'use client'` boundary because Radix owns the interaction.

## Accessibility and keyboard behavior

- Radix supplies the modal `dialog` semantics, focus trap, Escape-to-close and focus restoration to
  the trigger (all verified in `Drawer.test.tsx`).
- `Drawer.Title` becomes the accessible name and `Drawer.Description` is linked through
  `aria-describedby`; render both when the panel needs a name and supporting context.
- The built-in close button has `aria-label="Close drawer"` and a `:focus-visible` outline. Set
  `showClose={false}` only when another clearly accessible close control is provided.
- The entry animation for each side is disabled under `prefers-reduced-motion: reduce`.

## Token dependencies

`--sd-layout-sidebar-expanded`, `--sd-layout-topbar-height`, `--sd-z-index-modal`,
`--sd-color-border`, `--sd-color-border-strong`, `--sd-color-border-focus`, `--sd-color-overlay`,
`--sd-color-surface-overlay`, `--sd-color-foreground`, `--sd-color-foreground-muted`,
`--sd-color-accent-muted`, `--sd-radius-lg`, `--sd-radius-full`, `--sd-focus-width`,
`--sd-focus-offset`, `--sd-spacing-3`, `--sd-spacing-4`, `--sd-spacing-6`,
`--sd-control-size-sm`, `--sd-font-family-sans`, `--sd-motion-duration-normal`,
`--sd-motion-ease-out`.

## Example

```tsx
import { Button, Drawer, Icon } from '@simplify-dev/ui';

export function NavigationDrawer() {
  return (
    <Drawer>
      <Drawer.Trigger asChild>
        <Button variant="icon" label="Open navigation">
          <Icon name="menu" size="md" />
        </Button>
      </Drawer.Trigger>
      <Drawer.Content side="left">
        <Drawer.Header>
          <Drawer.Title>Navigation</Drawer.Title>
          <Drawer.Description>Primary destinations</Drawer.Description>
        </Drawer.Header>
        <Drawer.Body>Menu body</Drawer.Body>
      </Drawer.Content>
    </Drawer>
  );
}
```
