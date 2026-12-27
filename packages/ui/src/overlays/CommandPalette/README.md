# CommandPalette

A modal command palette built on `cmdk`'s `Command.Dialog`, composed from a labelled dialog, search
input, results list, groups, items, empty state and separators.

## Import

```tsx
import { CommandPalette } from '@simplify-dev/ui';
import type { CommandPaletteRootProps, CommandPaletteItemProps } from '@simplify-dev/ui';
```

Every part is exported by name (`CommandPaletteRoot`, `CommandPaletteTrigger`,
`CommandPaletteInput`, `CommandPaletteList`, `CommandPaletteGroup`, `CommandPaletteItem`,
`CommandPaletteEmpty`, `CommandPaletteSeparator`) and as a property of `CommandPalette` (for example,
`CommandPalette.Item`).

## Props and state

- `CommandPaletteRootProps` requires `label` (the accessible dialog name) and accepts `open`,
  `defaultOpen` (default `false`), `onOpenChange`, an optional `trigger` node rendered inside the
  context, plus the remaining `Command.Dialog` props.
- State is controlled when `open` is provided; otherwise `defaultOpen` seeds internal state.
  `onOpenChange` is called in both modes.
- `CommandPalette.Trigger` is a design-system `Button` (`variant` defaults to `'secondary'`,
  excluding the icon variant) with `onOpen?`; it sets `aria-haspopup="dialog"`, reflects
  `aria-expanded` from the context and opens the palette unless the click was default-prevented.
- `CommandPalette.Input` defaults `aria-label` to `"Search commands"`; `CommandPalette.List`
  defaults `label` to `"Suggestions"`. Selecting a `CommandPalette.Item` calls its `onSelect` and
  then closes the palette through the context.

This module uses the `'use client'` boundary because cmdk owns the interaction.

## Accessibility and keyboard behavior

- The required `label` names the modal dialog (verified in `CommandPalette.test.tsx`). cmdk provides
  filtering and keyboard navigation of results, including arrow-key movement and Enter to select.
- The search field is exposed as a combobox with its `aria-label`; the input wrapper shows the focus
  ring via `:focus-within` using the focus tokens.
- `CommandPalette.Empty` renders when no command matches; separators and group headings follow cmdk
  semantics. Overlay/content animations are disabled under `prefers-reduced-motion: reduce`.

## Token dependencies

`--sd-z-index-modal`, `--sd-color-overlay`, `--sd-opacity-scrim`, `--sd-color-border`,
`--sd-color-border-strong`, `--sd-color-border-focus`, `--sd-color-surface-overlay`,
`--sd-color-foreground`, `--sd-color-foreground-muted`, `--sd-color-foreground-subtle`,
`--sd-color-accent-muted`, `--sd-radius-lg`, `--sd-radius-sm`, `--sd-focus-width`,
`--sd-focus-offset`, `--sd-spacing-1`, `--sd-spacing-2`, `--sd-spacing-3`, `--sd-spacing-4`,
`--sd-spacing-8`, `--sd-opacity-disabled`, `--sd-font-family-sans`, `--sd-font-size-sm`,
`--sd-font-size-xs`, `--sd-font-weight-semibold`, `--sd-font-leading-normal`,
`--sd-font-leading-tight`.

## Example

```tsx
import { CommandPalette } from '@simplify-dev/ui';

export function Commands() {
  return (
    <CommandPalette
      label="Command palette"
      trigger={<CommandPalette.Trigger>Open commands</CommandPalette.Trigger>}
    >
      <CommandPalette.Input />
      <CommandPalette.List>
        <CommandPalette.Empty>No results.</CommandPalette.Empty>
        <CommandPalette.Group heading="Navigation">
          <CommandPalette.Item value="dashboard">Dashboard</CommandPalette.Item>
          <CommandPalette.Item value="settings">Settings</CommandPalette.Item>
        </CommandPalette.Group>
      </CommandPalette.List>
    </CommandPalette>
  );
}
```
