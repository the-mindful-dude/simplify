# @simplify-dev/tokens

Framework-independent semantic design tokens and generated outputs for Simplify's own platform UI.

## Responsibilities

- `src/source/tokens.json` — canonical shared non-color tokens and the legacy Cocoa color baseline.
- `src/source/themes.json` — canonical named theme metadata and complete semantic color palettes.
- `src/generators/generate.mjs` — validates theme completeness and deterministically generates CSS and typed outputs.
- `src/outputs/tokens.css` and `src/outputs/tokens.generated.ts` — generated artifacts consumed by platform components.
- `src/tokens.ts` — typed theme API, default-token compatibility exports and stylesheet generation.

## Theme contract

Theme identity is independent from appearance mode:

- `data-sd-theme` selects a named semantic palette (`cocoa` or `graphite`).
- `data-sd-mode` represents the appearance mode independently.
- Cocoa / Burnt Apricot remains the default and preserves its established semantic values.
- Every named theme must define exactly the canonical color roles. Components consume those roles and never branch on theme names.
- Status roles (success, warning, danger and info) retain their meaning across palettes.

The default theme is also emitted on `:root` so server-rendered pages have a deterministic palette before client-side preferences are available. The generated stylesheet scopes overrides to `[data-sd-theme]`.

## Generation and verification

Run:

```sh
pnpm --filter @simplify-dev/tokens generate
pnpm --filter @simplify-dev/tokens test
pnpm --filter @simplify-dev/tokens typecheck
```

The generator rejects incomplete or extra semantic color roles, invalid theme identifiers and non-hex color values. Tests verify source/output parity, role completeness and WCAG contrast thresholds for every palette.

## Boundaries

- Must not depend on React or UI packages.
- Generated output must be reproducible from canonical source data.
- Website theme preferences and design-token assets installed into consumer projects are separate capabilities.
- This package is platform infrastructure; its presence does not make token sets or UI components registry assets.

## Tracking

- [#23](https://github.com/the-mindful-dude/simplify/issues/23) — multiple named themes with Cocoa as default.
- [#24](https://github.com/the-mindful-dude/simplify/issues/24) — enforce semantic token and module boundaries.
