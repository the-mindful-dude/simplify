# EmptyState

A centered placeholder for a collection or view with no content, composed from a heading,
description, decorative glyph slot and action row.

## Import

```tsx
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateIcon,
  EmptyStateRoot,
  EmptyStateTitle,
} from '@simplify-dev/ui';
import type {
  EmptyStateActionsProps,
  EmptyStateDescriptionProps,
  EmptyStateIconProps,
  EmptyStateRootProps,
  EmptyStateTitleProps,
} from '@simplify-dev/ui';
```

All parts are available as named exports and as properties of `EmptyState` (for example,
`EmptyState.Title`).

## Props

- `EmptyStateRootProps` and `EmptyStateActionsProps` are `HTMLAttributes<HTMLDivElement>`.
- `EmptyStateIconProps` is `HTMLAttributes<HTMLDivElement>` with an optional `ReactNode` child.
- `EmptyStateTitleProps` is `HTMLAttributes<HTMLHeadingElement>`; it renders `<h2>`.
- `EmptyStateDescriptionProps` is `HTMLAttributes<HTMLParagraphElement>`; it renders `<p>`.

Each part accepts `className`, which is appended to its CSS Module classes, and forwards its ref and
remaining native attributes. There are no component-specific state props and no controlled or
uncontrolled state. This file has no `'use client'` directive.

## Accessibility

- `EmptyState.Title` is a real `<h2>`, so the empty state participates in the document heading
  structure.
- `EmptyState.Icon` is `aria-hidden` by default. It becomes exposed only when the wrapper itself
  receives `aria-label`, `aria-labelledby`, or a `role` other than `presentation`. A labeled child
  `Icon` alone stays hidden behind the wrapper's `aria-hidden`, so put the name on
  `EmptyState.Icon` when the glyph conveys meaning.
- `EmptyState.Description` is a `<p>`; `EmptyState.Actions` is a plain row for consumer-provided
  interactive controls (for example design-system `Button`s), which retain their own keyboard and
  focus behavior.

## Token dependencies

`--sd-spacing-3`, `--sd-spacing-8`, `--sd-spacing-6`, `--sd-spacing-2`, `--sd-spacing-12`,
`--sd-color-border`, `--sd-color-surface-inset`, `--sd-color-foreground`,
`--sd-color-foreground-muted`, `--sd-color-accent-muted`, `--sd-color-accent`, `--sd-radius-lg`,
`--sd-radius-full`, `--sd-font-family-sans`, `--sd-font-size-lg`, `--sd-font-size-sm`,
`--sd-font-weight-semibold`, `--sd-font-leading-tight`, `--sd-font-leading-normal`.

## Example

```tsx
import { Button, EmptyState, Icon } from '@simplify-dev/ui';

export function NoAssets() {
  return (
    <EmptyState>
      <EmptyState.Icon aria-label="No assets">
        <Icon name="package" size="lg" />
      </EmptyState.Icon>
      <EmptyState.Title>No assets yet</EmptyState.Title>
      <EmptyState.Description>Install your first asset to get started.</EmptyState.Description>
      <EmptyState.Actions>
        <Button>Browse registry</Button>
      </EmptyState.Actions>
    </EmptyState>
  );
}
```
