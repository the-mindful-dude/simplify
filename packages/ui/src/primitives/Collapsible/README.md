# Collapsible

A Radix-backed disclosure for revealing a region below a trigger, with token-driven open/close
height animations.

## Import

```tsx
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleRoot,
  CollapsibleTrigger,
} from '@simplify-dev/ui';
import type {
  CollapsibleContentProps,
  CollapsibleRootProps,
  CollapsibleTriggerProps,
} from '@simplify-dev/ui';
```

All parts are available as named exports and as properties of `Collapsible` (for example,
`Collapsible.Content`).

## Props and state

Each prop type is `ComponentPropsWithoutRef` of its corresponding Radix Collapsible part, with
`className` appended to the generated CSS Module classes. Radix state props are forwarded
unchanged:

- `CollapsibleRootProps`: `open`, `defaultOpen`, `onOpenChange` and `disabled`.
- `CollapsibleTriggerProps` and `CollapsibleContentProps`: the corresponding Radix trigger/content
  props.

State is controlled when `open` is supplied and uncontrolled via `defaultOpen` otherwise; the
wrapper adds no state of its own. This module uses the `'use client'` boundary because Radix owns
the interaction.

## Accessibility and behavior

- `Collapsible.Trigger` is a Radix button: native keyboard activation is preserved and Radix sets
  `aria-expanded` on it (verified in `Collapsible.test.tsx`).
- `Collapsible.Content` exposes `data-state="open" | "closed"`; Radix supplies the trigger/content
  relationship.
- Open and close animations animate height using `--radix-collapsible-content-height` with
  `--sd-motion-*` tokens, and are disabled under `prefers-reduced-motion: reduce`.
- The trigger has a `:focus-visible` outline using the focus tokens.

## Token dependencies

`--sd-font-family-sans`, `--sd-spacing-2`, `--sd-spacing-3`, `--sd-radius-sm`,
`--sd-color-foreground`, `--sd-color-foreground-muted`, `--sd-color-surface-hover`,
`--sd-color-border-focus`, `--sd-focus-width`, `--sd-focus-offset`, `--sd-font-size-sm`,
`--sd-font-weight-medium`, `--sd-font-leading-tight`, `--sd-font-leading-normal`,
`--sd-motion-duration-normal`, `--sd-motion-duration-fast`, `--sd-motion-ease-out`,
`--sd-motion-ease-standard`.

## Example

```tsx
import { Collapsible } from '@simplify-dev/ui';

export function AdvancedFilters() {
  return (
    <Collapsible defaultOpen={false}>
      <Collapsible.Trigger>Advanced filters</Collapsible.Trigger>
      <Collapsible.Content>Filter controls</Collapsible.Content>
    </Collapsible>
  );
}
```
