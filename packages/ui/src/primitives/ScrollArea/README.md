# ScrollArea

A Radix-backed scroll container with token-styled scrollbars for either axis.

## Import

```tsx
import {
  ScrollArea,
  ScrollAreaCorner,
  ScrollAreaRoot,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from '@simplify-dev/ui';
import type {
  ScrollAreaCornerProps,
  ScrollAreaRootProps,
  ScrollAreaScrollbarProps,
  ScrollAreaThumbProps,
  ScrollAreaViewportProps,
} from '@simplify-dev/ui';
```

All parts are available as named exports and as properties of `ScrollArea` (for example,
`ScrollArea.Viewport`).

## Props and state

Each prop type is `ComponentPropsWithoutRef` of its corresponding Radix Scroll Area part, with
`className` appended to the generated CSS Module classes. `ScrollAreaScrollbar` defaults
`orientation` to `'vertical'` and selects vertical or horizontal styling from it.

The wrapper adds no controlled state: scrollbar visibility and thumb position remain Radix-managed.
This module uses the `'use client'` boundary because Radix owns the interaction.

## Accessibility

- The viewport is the scrollable region. Give it `aria-label` or `aria-labelledby` when it is its own
  landmark; the rendered Radix viewport carries `data-radix-scroll-area-viewport`.
- The viewport has a `:focus-visible` outline using `--sd-focus-width`/`--sd-color-border-focus`.
- `ScrollArea.Thumb` is the draggable Radix thumb; `ScrollArea.Corner` fills the intersection when
  both scrollbars are visible. Neither adds its own semantics.
- The scrollbar background transition is removed under `prefers-reduced-motion: reduce`.

## Token dependencies

`--sd-focus-width`, `--sd-color-border-focus`, `--sd-focus-offset`, `--sd-color-surface-hover`,
`--sd-spacing-2`, `--sd-spacing-1`, `--sd-radius-full`, `--sd-color-border-strong`,
`--sd-motion-duration-fast`, `--sd-motion-duration-instant`, `--sd-motion-ease-standard`.

## Example

```tsx
import { ScrollArea } from '@simplify-dev/ui';

export function AssetList() {
  return (
    <ScrollArea>
      <ScrollArea.Viewport aria-label="Recent assets" style={{ height: '12rem' }}>
        <p>Asset list</p>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="vertical">
        <ScrollArea.Thumb />
      </ScrollArea.Scrollbar>
      <ScrollArea.Corner />
    </ScrollArea>
  );
}
```
