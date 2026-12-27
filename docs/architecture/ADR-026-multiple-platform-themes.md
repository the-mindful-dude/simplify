# ADR-026 — Multiple named platform themes with Cocoa as the default

- **Status:** Accepted product decision; amends the dark-only release scope of ADR-020.
- **Related work:** [#23](https://github.com/the-mindful-dude/simplify/issues/23).

## Context

Cocoa / Burnt Apricot is the established Simplify visual identity and should remain the default. Restricting the platform to a single dark palette is no longer the desired product experience. Users should be able to select among multiple named themes without forcing every component to implement theme-specific behavior.

## Decision

Theme identity and appearance mode are separate concepts:

- Theme selects a named semantic palette.
- Mode selects an appearance variant supported by that palette, such as dark or light.

Cocoa / Burnt Apricot remains the default palette. Additional palettes are introduced as complete semantic token sets. Components consume semantic roles and do not contain palette-specific raw colors or conditionals.

Theme values are authored in canonical token data and generated into supported outputs. Theme and mode preferences are persisted separately. Server rendering must start from a deterministic selection to avoid hydration mismatch or theme flash.

The platform website's theme preference is distinct from a design-token asset that a developer may install into a consuming project. `packages/ui` remains platform UI and consumes semantic tokens; it is not automatically published as a registry asset.

## Consequences

The token generator and tests must support multiple named palettes and their accessible variants. Cocoa values remain the default baseline. All palettes must meet contrast, focus, status-color and reduced-motion requirements.
