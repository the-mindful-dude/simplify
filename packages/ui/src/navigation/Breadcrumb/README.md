# Breadcrumb

A compound breadcrumb navigation for showing the current location within a hierarchy. It renders
semantic landmark/list markup and exposes each part as a public subcomponent.

## Import

```tsx
import { Breadcrumb } from '@simplify-dev/ui';
```

## Public API

`Breadcrumb` is the root `<div>` and also exposes the same parts as properties:

| Part                             | Renders                  | Purpose                                                       |
| -------------------------------- | ------------------------ | ------------------------------------------------------------- |
| `Breadcrumb` / `Breadcrumb.Root` | `<div>`                  | Layout wrapper (`className` merged).                          |
| `Breadcrumb.Nav`                 | `<nav>`                  | Landmark navigation. Defaults `aria-label` to `"Breadcrumb"`. |
| `Breadcrumb.List`                | `<ol>`                   | Ordered breadcrumb list.                                      |
| `Breadcrumb.Item`                | `<li>`                   | List item wrapper for a link, current page, or ellipsis.      |
| `Breadcrumb.Link`                | `<a>` / `<span>` / child | Link to an ancestor, or the current-page label.               |
| `Breadcrumb.Separator`           | `<li>`                   | Decorative separator.                                         |
| `Breadcrumb.Ellipsis`            | `<span>`                 | Decorative collapsed-items indicator.                         |

### `Breadcrumb.Nav`

Extends `HTMLAttributes<HTMLElement>`.

| Name         | Type     | Default        | Description                  |
| ------------ | -------- | -------------- | ---------------------------- |
| `aria-label` | `string` | `'Breadcrumb'` | Accessible name for the nav. |

### `Breadcrumb.Link`

Extends `AnchorHTMLAttributes<HTMLAnchorElement>`.

| Name      | Type      | Default | Description                                                                  |
| --------- | --------- | ------- | ---------------------------------------------------------------------------- |
| `current` | `boolean` | `false` | When `true`, renders a non-link `<span>` for the current page.               |
| `asChild` | `boolean` | `false` | When `true` and not `current`, merges props into the child via Radix `Slot`. |
| `href`    | `string`  | —       | Destination for a non-current link.                                          |

### `Breadcrumb.Separator`

Extends `LiHTMLAttributes<HTMLLIElement>`. Renders `children` when provided; otherwise renders
`<Icon name="chevron-right" size="sm" />`.

### `Breadcrumb.Ellipsis`

Extends `HTMLAttributes<HTMLSpanElement>`. Renders `<Icon name="ellipsis" size="sm" />`.

## Accessibility and behavior

- `Breadcrumb.Nav` renders a `nav` landmark with an accessible label (`"Breadcrumb"` by default).
- `Breadcrumb.List`/`Breadcrumb.Item` use ordered-list semantics (`ol`/`li`).
- A non-current `Breadcrumb.Link` renders a normal anchor (`a`) or the slotted child. Keyboard and
  focus behavior are native to the rendered link element.
- A current `Breadcrumb.Link` renders a `<span>` with `aria-current="page"` and
  `data-current="true"` (no anchor role/link behavior).
- `Breadcrumb.Separator` and `Breadcrumb.Ellipsis` are decorative: they render with
  `role="presentation"` and `aria-hidden="true"`.
- There is no controlled/uncontrolled state. This module has no `'use client'` directive.

## Token usage

Styles use `var(--sd-*)` tokens only: `--sd-font-family-sans`, `--sd-spacing-1`,
`--sd-color-foreground-muted`, `--sd-font-size-sm`, `--sd-font-leading-normal`,
`--sd-color-foreground`, `--sd-color-border-focus`, `--sd-focus-width`, `--sd-focus-offset`,
`--sd-font-weight-medium`, and `--sd-color-foreground-subtle`.

## Example

```tsx
import { Breadcrumb } from '@simplify-dev/ui';

export function PageBreadcrumb() {
  return (
    <Breadcrumb>
      <Breadcrumb.Nav aria-label="Breadcrumb">
        <Breadcrumb.List>
          <Breadcrumb.Item>
            <Breadcrumb.Link href="/">Home</Breadcrumb.Link>
          </Breadcrumb.Item>
          <Breadcrumb.Separator />
          <Breadcrumb.Item>
            <Breadcrumb.Link href="/assets" current>
              Assets
            </Breadcrumb.Link>
          </Breadcrumb.Item>
        </Breadcrumb.List>
      </Breadcrumb.Nav>
    </Breadcrumb>
  );
}
```
