# Select

A Radix-backed single-value select with grouped options, built-in chevron/check icons and an
optional invalid-state message linked to the trigger.

## Import

```tsx
import { Select } from '@simplify-dev/ui';
import type { SelectRootProps, SelectTriggerProps, SelectItemProps } from '@simplify-dev/ui';
```

Every part is exported by name (`SelectRoot`, `SelectTrigger`, `SelectValue`, `SelectPortal`,
`SelectViewport`, `SelectIcon`, `SelectContent`, `SelectGroup`, `SelectLabel`, `SelectItem`,
`SelectItemText`, `SelectItemIndicator`, `SelectSeparator`, `SelectScrollUpButton`,
`SelectScrollDownButton`, `SelectMessage`) and as a property of `Select` (for example,
`Select.Item`).

## Props and state

`SelectRootProps` extends the Radix Select `Root` props with `invalid?: boolean` (default `false`).
All other part prop types extend their corresponding Radix component props, with `className`
appended to the generated CSS Module classes where styling applies.

- State is controlled through Radix `value` / `onValueChange` and `open` / `onOpenChange`, or
  uncontrolled through `defaultValue` / `defaultOpen`. The wrapper adds no separate state.
- `Select.Content` renders through `SelectPortal` and defaults to `position="popper"` and
  `sideOffset={6}`; it includes scroll-up/scroll-down affordances and a `SelectViewport`.
- `invalid` is provided through context to the trigger and message. It sets `aria-invalid` and
  `data-invalid` on `Select.Trigger` and appends the message id to its `aria-describedby` while
  preserving any caller-supplied `aria-describedby`.

This module uses the `'use client'` boundary because Radix owns the interaction.

## Accessibility and keyboard behavior

- The trigger keeps Radix's `combobox` role and keyboard model: `ArrowDown` opens the list, options
  are exposed as `option` and can be chosen with the keyboard (verified in `Select.test.tsx`).
- `Select.Message` renders `role="alert"` with a `circle-exclamation` icon and text; it is linked to
  the trigger only when `invalid` is true. Do not rely on the red border alone.
- `Select.Icon` defaults to a decorative `chevron-down` icon and `Select.Item` renders its check in
  an `aria-hidden` slot, so neither is announced twice.
- The trigger has a `:focus-visible` outline; disabled triggers use `--sd-opacity-disabled`. The
  content entry animation and trigger transition are disabled under `prefers-reduced-motion: reduce`.

## Token dependencies

`--sd-control-size-md`, `--sd-spacing-1`, `--sd-spacing-2`, `--sd-spacing-3`, `--sd-spacing-6`,
`--sd-spacing-8`, `--sd-color-border`, `--sd-color-border-strong`, `--sd-color-border-focus`,
`--sd-color-background-subtle`, `--sd-color-surface-hover`, `--sd-color-surface-overlay`,
`--sd-color-overlay`, `--sd-color-foreground`, `--sd-color-foreground-subtle`,
`--sd-color-foreground-muted`, `--sd-color-accent`, `--sd-color-accent-muted`, `--sd-color-danger`,
`--sd-radius-md`, `--sd-radius-sm`, `--sd-focus-width`, `--sd-focus-offset`,
`--sd-opacity-disabled`, `--sd-z-index-dropdown`, `--sd-font-family-sans`, `--sd-font-size-sm`,
`--sd-font-size-xs`, `--sd-font-weight-semibold`, `--sd-font-leading-tight`,
`--sd-font-leading-normal`, `--sd-motion-duration-fast`, `--sd-motion-ease-out`,
`--sd-motion-ease-standard`, `--sd-motion-duration-instant`.

## Example

```tsx
import { Select } from '@simplify-dev/ui';

export function PlanSelect() {
  return (
    <Select defaultValue="starter" invalid={false}>
      <Select.Trigger aria-label="Plan">
        <Select.Value placeholder="Choose a plan" />
        <Select.Icon />
      </Select.Trigger>
      <Select.Content>
        <Select.Group>
          <Select.Label>Plans</Select.Label>
          <Select.Item value="starter">Starter</Select.Item>
          <Select.Item value="team">Team</Select.Item>
        </Select.Group>
      </Select.Content>
      <Select.Message>Choose a valid plan.</Select.Message>
    </Select>
  );
}
```
