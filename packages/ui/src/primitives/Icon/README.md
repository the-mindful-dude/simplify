# Icon

A curated Lucide glyph rendered with semantic sizing tokens. Consumers choose a name from the
design-system allow-list; arbitrary Lucide components or untrusted strings are not part of the
public API.

## Import

```tsx
import { Icon } from '@simplify-dev/ui';
import type { IconName, IconProps, IconSize } from '@simplify-dev/ui';
```

## Props

| Name        | Type       | Default | Description                                                  |
| ----------- | ---------- | ------- | ------------------------------------------------------------ |
| `name`      | `IconName` | —       | Required glyph name from the curated map in `icons.ts`.      |
| `size`      | `IconSize` | `'md'`  | `sm`/`md`/`lg` map to 16/20/24 px; exposed as `data-size`.   |
| `label`     | `string`   | —       | Accessible name. Omit for a decorative, `aria-hidden` glyph. |
| `className` | `string`   | —       | Appended to the generated CSS Module classes.                |

`IconProps` extends `Omit<LucideProps, 'size'>`, so other Lucide SVG props are forwarded, and the
ref targets `SVGSVGElement`. `IconName` is `keyof typeof icons`. The allow-list is:

`arrow-right`, `book-open`, `box`, `check`, `chevron-down`, `chevron-left`, `chevron-right`,
`chevron-up`, `circle`, `circle-check`, `circle-exclamation`, `circle-x`, `code`, `component`,
`copy`, `ellipsis`, `external-link`, `folder`, `house`, `inbox`, `info`, `layers`, `layout-grid`,
`loader-circle`, `log-out`, `menu`, `moon`, `package`, `panel-left`, `plus`, `search`, `settings`,
`sliders-horizontal`, `sun`, `terminal`, `trash`, `triangle-exclamation`, `user`, `x`.

## Accessibility and state

- With `label`, the SVG renders `role="img"` and `aria-label={label}`.
- Without `label`, it renders `aria-hidden="true"`, no `role`, and `focusable="false"`, so it is
  neither announced nor focusable. Do not rely on an unlabeled icon alone to convey meaning.
- The component is stateless; there is no controlled/uncontrolled API. This file has no
  `'use client'` directive.

## Token dependencies

`--sd-icon-size-16`, `--sd-icon-size-20`, `--sd-icon-size-24`.

## Example

```tsx
import { Button, Icon } from '@simplify-dev/ui';

export function SearchButton() {
  return (
    <Button variant="icon" label="Search" size="md">
      <Icon name="search" size="md" />
    </Button>
  );
}
```
