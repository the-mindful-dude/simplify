# ADR-020 — Cocoa / Burnt Apricot visual foundation

- **Status:** Accepted; theme scope amended by ADR-026 on 2026-12-21.
- **Decision retained:** Cocoa / Burnt Apricot remains the default Simplify platform palette and all visual values remain token-driven.

## Context

Simplify requires a distinctive platform design system with accessible semantic colors, consistent controls and restrained motion. The original direction established Cocoa / Burnt Apricot and centralized its tokens.

## Decision

Retain Cocoa / Burnt Apricot as the default palette. Its existing semantic roles and source values remain the baseline unless contrast verification identifies a required correction.

Raw values live in the canonical token source and generated outputs are regenerated rather than hand-edited. Components consume semantic token roles. The package `@simplify-dev/ui` remains the platform's own UI foundation, not a registry asset library.

The earlier dark-only product scope is superseded by ADR-026. Multiple named themes and independently selected appearance modes are now part of the product contract. Cocoa remains the default; additional palettes must use the same semantic role contract and pass accessibility checks.

The existing control, navigation, overlay, focus and reduced-motion standards remain in force. All app-level interactive controls use the public design-system components; third-party UI engines remain confined to `packages/ui`.

## Consequences

The Cocoa appearance is preserved rather than redesigned. Multiple palettes are additive and share one component implementation. Theme identity and appearance mode must be modeled separately, and raw theme values must not leak into components or application pages.
