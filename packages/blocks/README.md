# @simplify-dev/blocks

Internal workspace for reusable functional block implementations and shared authoring conventions.

## Intended responsibility

A block is a functional interface composition. It may depend on platform UI components, independent logic assets and declared integration contracts. Blocks should not absorb provider-specific or application-owned business rules.

A block intended for registry publication must have its own explicit asset manifest, source files, dependencies, documentation and preview. The presence of files in this package does not make them registry assets automatically.

## Boundaries

- Depends on the platform UI package and appropriate interaction/behavior contracts.
- Must not own application authentication, authorization, credentials or persistence policy.
- Provider and database behavior enters through explicit integration contracts.
- Each block must be importable without loading unrelated blocks.
- Logic must remain independently testable and reusable.
- Registry ingestion must never scan this package or any other local directory to discover publishable assets.

## Status

The package structure is a scaffold; the listed block implementations are not yet complete. Official registry publication requires an explicit source manifest and publication process.

## Tracking

- [#15](https://github.com/the-mindful-dude/simplify/issues/15) — asset contract and explicit source declaration.
- [#16](https://github.com/the-mindful-dude/simplify/issues/16) — independently installable assets and recipe composition.
