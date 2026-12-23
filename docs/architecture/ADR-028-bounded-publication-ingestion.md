# ADR-028 — Bounded, schema-validated GitHub publication ingestion

- **Status:** Accepted implementation contract.
- **Related work:** [#15](https://github.com/the-mindful-dude/simplify/issues/15).

## Context

A publication is assembled from repository content selected by an organization member. Repository files, manifests and their references are untrusted input. Resolving arbitrary paths, accepting incomplete manifests, fetching an unbounded number of files, or building bundles with ambiguous duplicate entries can expose credentials or exhaust API, memory and processing budgets.

The GitHub source adapter already resolves a selected ref to an immutable commit SHA. Bundle ingestion must preserve that pin while applying the canonical registry contract before reading any declared source content.

## Decision

The GitHub publication source adapter must:

1. Validate every selected asset manifest against the canonical `assetManifestSchema` before following any file reference.
2. Read only explicitly declared paths. Resolve implementation entries, preview entries, documentation references and installer `source` mappings relative to the asset manifest's directory. Installer `target` paths describe the consumer project and are not repository reads.
3. Reject absolute paths, Windows separators, empty or dot segments, parent traversal, drive-prefixed paths, control characters and duplicate paths within an asset bundle.
4. Resolve all files at the exact commit SHA captured in the publication snapshot. It must not list directories, scan repository trees or infer files from folder names.
5. Deduplicate identical repository paths within one publication and reuse their verified content in each referencing bundle.
6. Apply these initial ingestion ceilings:

   | Limit | Maximum |
   | --- | ---: |
   | Selected asset manifests | 100 |
   | One manifest file | 1 MB |
   | Aggregate manifest content | 5 MB |
   | Declared source references | 500 |
   | One source file | 2 MB |
   | Aggregate unique source content | 10 MB |
   | Concurrent source-file reads | 8 |

7. Compute a SHA-256 integrity digest and UTF-8 byte size for each resolved source file.
8. Fail the entire bundle resolution when a schema, path, read or resource-limit check fails. Do not return partial bundles as publishable output.

These ceilings are safety defaults, not permanent product-level restrictions. Changing them requires updating the source adapter, tests and this decision record together. A future streaming artifact writer may reduce memory pressure, but it must preserve the same validation and aggregate-budget guarantees.

## Consequences

The GitHub package owns provider-specific retrieval and untrusted-source validation. The canonical asset schema remains in `@simplify-dev/schemas`; the GitHub package may use a JSON Schema validator but must not import frontend modules or make the registry asset model GitHub-specific.

The resulting `PublicationAssetBundle` is a validated, integrity-annotated in-memory candidate. It is not yet a durable publication. Immutable artifact storage, organization-owned publication/version records, idempotency and public distribution remain separate implementation work tracked in [#15](https://github.com/the-mindful-dude/simplify/issues/15).
