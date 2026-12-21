# Versioning and Publication

Status: target publication contract. GitHub synchronization and immutable publication work is tracked in [#17](https://github.com/the-mindful-dude/simplify/issues/17) and [#19](https://github.com/the-mindful-dude/simplify/issues/19).

## Source and publication model

For the MVP, GitHub is authoritative for source code, manifests and history. Simplify stores validated metadata and immutable distribution artifacts derived from a repository and exact source commit.

A repository push may create or update development synchronization state for explicitly declared assets. A stable publication requires an authorized release operation and successful validation. Ordinary pushes must never mutate an existing stable release.

## Asset and library versions

Each asset has its own semantic version. A library may also have a release version to group compatible asset versions. A recipe is an asset and has its own version; the recipe release references exact or constrained versions of its dependencies.

A library release does not erase independent asset version history. Updating one asset must not require unrelated assets to change unless a shared contract or declared dependency requires a compatibility update.

## Publication provenance

Each publication record captures:
- Asset and optional library identity.
- Asset version and optional library release version.
- Publisher and owning organization.
- Stable GitHub repository identity and repository URL.
- Explicit manifest path.
- Exact source commit SHA.
- Release marker where applicable.
- Publication timestamp and actor.
- Validation and preview results.
- Artifact/file integrity metadata.
- Visibility and immutable publication state.

## Immutability

Published versions are immutable. Corrections require a new version. Repeated requests for the same publication are idempotent and cannot create duplicate records or silently replace existing content.

The registry must preserve enough validated artifact content to serve an already published version even if the source repository is later renamed, transferred, deleted or made inaccessible, subject to legal and security requirements.

## Development snapshots

Development snapshots record the source repository, configured ref, exact commit SHA, asset identity and creation time. They are distinguishable from stable releases and never participate in stable version resolution unless a consumer explicitly selects a development snapshot through a supported workflow.

## Validation gates

A release is not publishable until:
- All declared manifests validate.
- All declared source and documentation files exist at the source commit.
- Dependency constraints resolve and contain no invalid cycles.
- Targets and compatibility declarations are coherent.
- Installation metadata is safe and declarative.
- Structured documentation satisfies the asset kind requirements.
- Required preview scenarios build and pass.
- File and artifact integrity metadata is generated.
- Publisher and organization authorization is verified.

## Lifecycle

Deprecation, withdrawal and compromised-release handling is recorded as registry metadata. A compromised release can be blocked from new installation while preserving an audit trail and historical provenance.
