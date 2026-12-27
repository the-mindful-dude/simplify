# Popover

A Radix-backed floating surface anchored to a trigger, with an optional anchor, arrow and close
control.

## Import

```tsx
import {
  Popover,
  PopoverAnchor,
  PopoverArrow,
  PopoverClose,
  PopoverContent,
  PopoverPortal,
  PopoverTrigger,
} from '@simplify-dev/ui';
import type { PopoverContentProps, PopoverRootProps, PopoverTriggerProps } from '@simplify-dev/ui';
```

Every part is exported by name and as a property of `Popover` (for example, `Popover.Content`).

## Props and state

All prop types extend the corresponding Radix Popover component props, with `className` appended to
the generated CSS Module classes where styling applies.

- `PopoverRootProps` forwards Radix state props: `open`, `defaultOpen` and `onOpenChange`. State is
  controlled when `open` is supplied and uncontrolled through `defaultOpen` otherwise.
- `PopoverContent` requires exactly one of `aria-label` or `aria-labelledby` at the type level. It
  renders through `PopoverPortal`, defaults to `sideOffset={6}` and `align="start"`, and accepts
  `Popover.Arrow` for a pointer.
- `Popover.Anchor` positions the content independently of the trigger when needed.

This module uses the `'use client'` boundary because Radix owns the interaction.

## Accessibility and keyboard behavior

- `Popover.Trigger` is a Radix trigger button, so click and native keyboard activation open the
  surface. Closing through `Popover.Close` returns focus to the trigger (verified in
  `Popover.test.tsx`); Radix also handles dismissal and the trigger/content relationship.
- The accessible name on `Popover.Content` is mandatory: pass `aria-label` or point
  `aria-labelledby` at a visible heading.
- The content and close control have `:focus-visible` outlines using the focus tokens. The content
  entry animation is disabled under `prefers-reduced-motion: reduce`.

## Token dependencies

`--sd-control-size-md`, `--sd-control-size-sm`, `--sd-spacing-2`, `--sd-spacing-4`,
`--sd-color-border`, `--sd-color-border-strong`, `--sd-color-border-focus`,
`--sd-color-surface-raised`, `--sd-color-surface-hover`, `--sd-color-surface-overlay`,
`--sd-color-overlay`, `--sd-color-foreground`, `--sd-color-foreground-muted`,
`--sd-color-accent-muted`, `--sd-radius-md`, `--sd-radius-sm`, `--sd-focus-width`,
`--sd-focus-offset`, `--sd-z-index-popover`, `--sd-font-family-sans`, `--sd-font-size-sm`,
`--sd-font-leading-normal`, `--sd-motion-duration-fast`, `--sd-motion-ease-out`.

## Example

```tsx
import { Button, Popover } from '@simplify-dev/ui';

export function FilterPopover() {
  return (
    <Popover>
      <Popover.Trigger asChild>
        <Button variant="outline">Filters</Button>
      </Popover.Trigger>
      <Popover.Content aria-label="Filter options">
        <p>Filter body</p>
        <Popover.Close asChild>
          <Button variant="ghost">Done</Button>
        </Popover.Close>
      </Popover.Content>
    </Popover>
  );
}
```
