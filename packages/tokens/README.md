# @simplify-dev/tokens

Framework-independent semantic design tokens and generated outputs for Simplify's own platform UI.

## Responsibilities

- `src/source/tokens.json` — canonical source for the currently implemented Cocoa / Burnt Apricot palette and semantic token roles.
- `src/generators/generate.mjs` — generates CSS and typed outputs from canonical source data.
- `src/outputs/tokens.css` and `src/outputs/tokens.generated.ts` — generated outputs consumed by platform components.
- `src/tokens.ts` — typed token API and CSS-variable access.

## Boundaries

- Must not depend on React or UI packages.
- Generated output must be reproducible from canonical source data.
- Components consume semantic roles rather than palette-specific color values.
- Brand/accent roles remain distinct from success, warning, danger and informational semantics.
- Website theme preferences and design-token assets installed into consumer projects are separate capabilities.
- This package is platform infrastructure; its presence does not make token sets or UI components registry assets.

## Current implementation

The current token source implements the Cocoa / Burnt Apricot dark palette and its semantic roles. The token generator writes the existing root/dark outputs, and tests verify source/output parity and contrast for the implemented palette.

Multiple named platform themes and separate appearance-mode preferences are approved product direction but are not yet implemented in the current token generator.

## Tracking

- [#23](https://github.com/the-mindful-dude/simplify/issues/23) — multiple named themes with Cocoa as default.
- [#24](https://github.com/the-mindful-dude/simplify/issues/24) — enforce semantic token and module boundaries.
