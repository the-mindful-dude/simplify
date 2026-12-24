# Toast

A Radix-backed notification with four status tones. Each tone renders an icon and text and exposes
`data-tone`, so the status is not conveyed by color alone.

## Import

```tsx
import { Toast, ToastProvider } from '@simplify-dev/ui';
import type { ToastRootProps, ToastTone, ToastProviderProps } from '@simplify-dev/ui';
```

All parts are exported by name (`ToastProvider`, `ToastViewport`, `ToastRoot`, `ToastTitle`,
`ToastDescription`, `ToastAction`, `ToastClose`) and as properties of `Toast` (for example,
`Toast.Root`).

## Props and state

- `ToastProvider` wraps the queue and defaults `swipeDirection` to `'right'`; mount one near the
  application root. Other Radix provider props, including `duration` and `label`, are forwarded.
- `ToastRootProps` extends the Radix Toast `Root` props with `tone?: 'info' | 'success' | 'warning'
| 'danger'` (default `'info'`). `data-tone` is set on the root and on the icon span.
- Tone icons are `info`, `circle-check`, `triangle-exclamation` and `circle-x` respectively, and are
  marked `aria-hidden`.
- A toast is controlled through Radix `open` / `onOpenChange`, or uncontrolled through
  `defaultOpen` and dismissed by timeout, swipe or the close control. The wrapper adds no state of
  its own.

This module uses the `'use client'` boundary because Radix owns the interaction.

## Accessibility

- `Toast.Title` and `Toast.Description` are Radix's accessible name and description for the
  announcement. Keep the status in text as well as `data-tone`: the tone icon is decorative.
- `Toast.Close` has `aria-label="Dismiss notification"`. `Toast.Action` forwards Radix's `altText`,
  which describes the inline action to screen readers.
- `Toast.Viewport` is the fixed region that lays out active notifications; it has no visible outline
  but remains keyboard reachable for its controls.
- Entry, exit and swipe animations are disabled under `prefers-reduced-motion: reduce`.

## Token dependencies

`--sd-spacing-4`, `--sd-spacing-3`, `--sd-spacing-2`, `--sd-spacing-1`, `--sd-layout-sidebar-expanded`,
`--sd-z-index-toast`, `--sd-color-border-strong`, `--sd-color-border`, `--sd-color-border-focus`,
`--sd-color-surface-overlay`, `--sd-color-overlay`, `--sd-color-foreground`,
`--sd-color-foreground-muted`, `--sd-color-accent`, `--sd-color-accent-muted`, `--sd-color-info`,
`--sd-color-success`, `--sd-color-success-surface`, `--sd-color-warning`,
`--sd-color-warning-surface`, `--sd-color-danger`, `--sd-color-danger-surface`, `--sd-radius-md`,
`--sd-radius-sm`, `--sd-focus-width`, `--sd-focus-offset`, `--sd-control-size-sm`,
`--sd-font-family-sans`, `--sd-font-size-sm`, `--sd-font-size-xs`, `--sd-font-weight-semibold`,
`--sd-font-weight-medium`, `--sd-font-leading-tight`, `--sd-font-leading-normal`,
`--sd-motion-duration-normal`, `--sd-motion-duration-fast`, `--sd-motion-ease-out`,
`--sd-motion-ease-standard`, `--sd-motion-duration-instant`.

## Example

```tsx
import { Toast, ToastProvider } from '@simplify-dev/ui';

export function Notifications() {
  return (
    <ToastProvider label="Notifications">
      <Toast.Root defaultOpen tone="success">
        <Toast.Title>Asset saved</Toast.Title>
        <Toast.Description>The asset was added to your collection.</Toast.Description>
        <Toast.Action altText="Undo removal" onClick={() => {}}>
          Undo
        </Toast.Action>
        <Toast.Close />
      </Toast.Root>
      <Toast.Viewport />
    </ToastProvider>
  );
}
```
