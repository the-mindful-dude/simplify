# ADR-027 — Organization GitHub account connection and publication-scoped repositories

- **Status:** Accepted product decision.
- **Related work:** [#17](https://github.com/the-mindful-dude/simplify/issues/17), [#21](https://github.com/the-mindful-dude/simplify/issues/21).

## Context

The organization needs a durable GitHub integration, but a repository is only a source location for one or more asset releases. Treating a repository as the organization's GitHub connection conflates account identity, technical authorization, asset ownership and publication provenance.

## Decision

Each Simplify organization connects a GitHub account (user or GitHub organization) as its GitHub integration. This connection is the organization-level account context used for repository discovery and GitHub App authorization.

Repositories are selected for individual validation and publication operations. Repository selection does not create a permanent repository-to-organization association. Each publication records the stable repository ID, owner/name snapshot, explicit manifest paths, resolved commit SHA, optional release marker, actor and integrity metadata.

Studio, CLI and configured GitHub Actions may initiate publication. A GitHub Release/tag event may initiate publication only under an explicit organization-level policy. Ordinary pushes do not automatically synchronize registry assets or publish releases.

GitHub OAuth identity, organization GitHub account connection, GitHub App installation authorization and Simplify organization membership are separate authorization concepts. A publication requires the relevant checks independently.

Disconnecting the organization's GitHub account or revoking installation access blocks future repository discovery and publication. It does not delete organization assets, remove historical provenance or invalidate already stored immutable publication artifacts.

## Consequences

Persistence and API contracts must model organization GitHub account connections, GitHub App installation state, per-operation repository selections and immutable publication provenance separately. Studio must present account connection management separately from repository selection and publication history. Existing repository-link and push-driven synchronization designs are superseded for the MVP.
