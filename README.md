# simplify.dev

> **Build more. Rebuild less.**

Simplify is a developer platform for discovering, inspecting, composing, publishing and installing reusable software assets.

It goes beyond component libraries. A Simplify asset can be a UI component, functional block, reusable logic module, integration, recipe or application template. Assets can be installed independently or composed into a documented feature through a recipe.

## What Simplify is for

Developers repeatedly rebuild the same capabilities: agent interfaces, durable conversation logic, upload workflows, dashboard features, validation, integrations and application foundations.

Finding source code is only part of the problem. Developers also need to understand compatibility, dependencies, configuration, integration points, update behavior and whether an implementation is trustworthy.

Simplify makes those details explicit. It provides a common asset contract, a registry, previews, structured documentation and a CLI that installs assets into real projects.

## How it works

1. **Discover** public assets and recipes without creating an account.
2. **Inspect** the implementation, version, dependencies, supported targets, documentation and preview.
3. **Install** an asset or recipe into an existing project through the CLI.
4. **Compose** independently usable assets into complete features without duplicating their implementation.
5. **Publish** assets from GitHub-backed source repositories and make selected versions public or private.

An asset detail page provides a copyable installation command. The CLI resolves dependencies, produces an installation plan, verifies content integrity and protects files that developers have changed.

## Assets and recipes

Assets are the primary units of discovery, versioning and installation. The current asset vocabulary is:

- **UI components** — reusable visual primitives.
- **Blocks** — functional interface compositions.
- **Logic** — reusable behavior and state management.
- **Integrations** — adapters for external services and runtime capabilities.
- **Recipes** — documented compositions of independently installable assets.
- **Templates** — application or substantial feature starting points.

A recipe can compose a chat block, durable agent logic, a model/provider adapter and a persistence integration. Each part remains independently usable; the recipe explains how the parts connect and how to configure the complete result.

## Source and publishing model

For the MVP, GitHub is the source of truth for repository source code, manifests and history. Each Simplify organization connects a GitHub account as its GitHub integration. Authorized members select repositories when validating or publishing assets. Each publication records the selected repository, explicit manifest paths and exact immutable commit. Ordinary pushes do not automatically synchronize or publish assets; Studio, CLI or explicitly configured GitHub Actions initiate publication.

Simplify manages asset identity, validation, discovery, previews, publication metadata, immutable distribution and installation. It does not replace GitHub or host general-purpose source repositories.

## Public platform and Studio

The public website is for product discovery, registry browsing, documentation and previews. Public assets can be explored without signing in.

Authenticated users work in Studio, where they manage organizations, the connected GitHub account, source selections, assets, recipes, releases and members. Organization membership—not a browser-local workspace selector—is the ownership and authorization boundary.

## Design system

Cocoa / Burnt Apricot remains the default Simplify website theme. The platform will support multiple named themes with semantic tokens. The platform's own `@simplify-dev/ui` package is the UI foundation used to build Simplify itself; it is not automatically a registry asset.

## Technology and status

The initial implementation focuses on TypeScript, React and Next.js while keeping asset contracts extensible to other languages and frameworks.

Simplify is under active development and is not yet production-ready. The GitHub-backed publication pipeline, hosted registry API, organization authorization, isolated preview runtime and complete public/Studio experiences are tracked as implementation work.

## The goal

Make substantial, well-engineered software reusable and composable, and make the path from discovering an asset to integrating it into a real project predictable.
