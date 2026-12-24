# Versioning and Publication

Status: target publication contract. GitHub account integration and explicit publication are tracked in [#17](https://github.com/the-mindful-dude/simplify/issues/17) and [#19](https://github.com/the-mindful-dude/simplify/issues/19).

## Source and publication model

For the MVP, GitHub is authoritative for source code, manifests and history. Each Simplify organization connects a GitHub account as its integration. Repositories are selected per publication; they are not permanently linked as the organization's GitHub connection.

Studio, CLI or a configured GitHub Actions workflow explicitly initiates publication. The selected branch, tag or release reference is resolved to an exact source commit SHA. Every manifest and file read uses that SHA. Ordinary pushes do not automatically synchronize assets or mutate registry development state.

A GitHub Release/tag event may initiate publication only when the organization has explicitly configured that repository/ref as a publication source and the event satisfies the same authorization and validation pipeline. The event itself is not an authorization grant.

## Asset and library versions

Each asset has its own semantic version. A library may also have a release version to group compatible asset versions. A recipe is an asset and has its own version; the recipe release references exact or constrained versions of its dependencies.

A library release does not erase independent asset version history. Updating one asset must not require unrelated assets to change unless a shared contract or declared dependency requires a compatibility update.

## Publication provenance

Each immutable publication record captures:

- Asset and optional library identity.
- Asset version and optional library release version.
- Publisher and owning Simplify organization.
- Organization GitHub account connection ID used for authorization.
- Stable GitHub repository ID and owner/name/URL snapshot.
- Explicit manifest path(s).
- Requested ref and resolved exact source commit SHA.
- Optional GitHub tag/release ID and URL as provenance, not as mutable source identity.
- Publication timestamp and actor.
- Validation and preview results.
- Artifact/file integrity metadata.
- Visibility and immutable publication state.

Repository provenance belongs to the publication record. It must not be modeled as a permanent repository link owned by the organization. A repository may be selected repeatedly and its name/URL may change without changing prior publication identity.

## Immutability and disconnection

Published versions are immutable. Corrections require a new version. Repeated requests for the same publication are idempotent and cannot create duplicate records or silently replace existing content.

The registry must preserve enough validated artifact content to serve an already published version even if the GitHub account is disconnected, the installation is revoked, or the repository is renamed, transferred, deleted or made inaccessible, subject to legal and security requirements. Disconnection blocks future source operations; it does not erase historical provenance or invalidate published artifacts.

## Development snapshots

Development snapshots are not created automatically from ordinary pushes. If a future or explicitly configured workflow creates a development snapshot, it must be initiated by an authorized operation and record the source repository, exact commit SHA, asset identity, actor and creation time. Such snapshots are distinct from stable releases and never participate in stable version resolution unless a consumer explicitly selects them through a supported workflow.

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
- The connected GitHub account and GitHub App installation can access the selected repository at publication time.

## Lifecycle

Deprecation, withdrawal and compromised-release handling is recorded as registry metadata. A compromised release can be blocked from new installation while preserving an audit trail and historical provenance.
