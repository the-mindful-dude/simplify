# Sidebar

A presentational compound sidebar shell. It provides layout, grouping, and item primitives with
tokenized sizing and active/collapsed states. It does **not** own routes, navigation policy, or
application state — those belong in `modules/app`.

## Import

```tsx
import { Sidebar } from '@simplify-dev/ui';
```

## Public API

`Sidebar` is the root `<aside>` and also exposes the same parts as properties:

| Part                       | Renders       | Purpose                                                 |
| -------------------------- | ------------- | ------------------------------------------------------- |
| `Sidebar` / `Sidebar.Root` | `<aside>`     | Sidebar container.                                      |
| `Sidebar.Header`           | `<div>`       | Top section (e.g. workspace/brand area).                |
| `Sidebar.Content`          | `<div>`       | Scrollable main content area.                           |
| `Sidebar.Group`            | `<div>`       | Group container with `role="group"`.                    |
| `Sidebar.GroupLabel`       | `<h2>`        | Group heading; generates an `id` when none is provided. |
| `Sidebar.Item`             | `<a>` / child | Navigation/action item.                                 |
| `Sidebar.Footer`           | `<div>`       | Bottom section, pushed to the end of the sidebar.       |

### `Sidebar.Root`

Extends `HTMLAttributes<HTMLElement>`.

| Name        | Type      | Default | Description                                                                  |
| ----------- | --------- | ------- | ---------------------------------------------------------------------------- |
| `collapsed` | `boolean` | `false` | Collapses the sidebar to the compact width and sets `data-collapsed="true"`. |

### `Sidebar.Group`

Extends `HTMLAttributes<HTMLDivElement>`.

| Name         | Type     | Default | Description                                               |
| ------------ | -------- | ------- | --------------------------------------------------------- |
| `labelledBy` | `string` | —       | Value for `aria-labelledby`; pass the group label's `id`. |

Renders `role="group"` and `aria-labelledby={labelledBy}`.

### `Sidebar.GroupLabel`

Extends `HTMLAttributes<HTMLHeadingElement>`. Renders an `<h2>`. When `id` is not provided, it
generates one with React `useId()` so the label can be referenced by `Sidebar.Group.labelledBy`.

### `Sidebar.Item`

Extends `ComponentPropsWithoutRef<'a'>`.

| Name      | Type      | Default | Description                                                           |
| --------- | --------- | ------- | --------------------------------------------------------------------- |
| `active`  | `boolean` | `false` | Marks the current item (`aria-current="page"`, `data-active="true"`). |
| `asChild` | `boolean` | `false` | When `true`, merges props into the child via Radix `Slot`.            |

When not rendered with `asChild`, children are wrapped in an internal `<span>` for label layout.
When rendered with `asChild`, the child element is rendered directly and receives the sidebar item
props/classes.

## Accessibility and behavior

- `Sidebar.Root` is a presentational `<aside>` landmark container. Provide an accessible name (for
  example `aria-label`) when the page contains multiple complementary regions.
- `Sidebar.Group` exposes group semantics with `role="group"` and `aria-labelledby`.
- `Sidebar.GroupLabel` renders a heading (`h2`) and supplies a stable id (explicit or generated) for
  group labeling.
- `Sidebar.Item` renders a native anchor by default (or the slotted child with `asChild`). Active
  items expose `aria-current="page"` and `data-active="true"`; inactive items omit `aria-current`.
- Focus is visible via `:focus-visible` styling on items. There is no custom keyboard handling;
  keyboard interaction is native to the rendered elements (links/buttons supplied by the consumer).
- Collapsed state is visual/presentational: `data-collapsed` is set on the root, group labels are
  visually hidden but remain in the DOM for labeling, and item labels are visually hidden while icon
  content remains visible (including the `asChild` case via CSS rules). Collapsed items do not
  expose a tooltip by themselves.
- There is no controlled/uncontrolled navigation state and no route awareness. Navigation policy,
  active-route selection, and sidebar composition live in `modules/app`.

## Token usage

Styles use `var(--sd-*)` tokens only, including: `--sd-layout-sidebar-expanded`,
`--sd-layout-sidebar-collapsed`, `--sd-color-border`, `--sd-color-surface`,
`--sd-color-foreground`, `--sd-font-family-sans`, `--sd-spacing-1/2/3/4`,
`--sd-color-foreground-muted`, `--sd-font-size-xs`, `--sd-font-size-sm`,
`--sd-font-weight-semibold`, `--sd-font-leading-tight`, `--sd-control-size-md`,
`--sd-radius-md`, `--sd-color-surface-hover`, `--sd-focus-width`, `--sd-color-border-focus`,
`--sd-focus-offset`, and `--sd-color-accent-muted`.

## Example

```tsx
import { Sidebar } from '@simplify-dev/ui';

export function AppSidebar({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <Sidebar collapsed={collapsed} aria-label="Primary sidebar">
      <Sidebar.Header>Workspace</Sidebar.Header>
      <Sidebar.Content>
        <Sidebar.Group labelledBy="sidebar-general">
          <Sidebar.GroupLabel id="sidebar-general">General</Sidebar.GroupLabel>
          <Sidebar.Item href="/dashboard" active>
            Dashboard
          </Sidebar.Item>
          <Sidebar.Item href="/settings">Settings</Sidebar.Item>
        </Sidebar.Group>
      </Sidebar.Content>
      <Sidebar.Footer>Account</Sidebar.Footer>
    </Sidebar>
  );
}
```
