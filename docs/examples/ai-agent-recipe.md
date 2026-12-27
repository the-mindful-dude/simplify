# Example: Publishing a Complete AI Agent as Independent Assets and a Recipe

This example illustrates the intended Simplify authoring model. The identifiers and manifests below are illustrative contracts, not claims that these assets are already published.

## Outcome

A creator wants to publish a complete AI-agent chat experience. The creator does not publish one opaque bundle. They publish the parts independently and then publish a recipe that explains how those parts form a complete feature.

## Independent assets

| Asset                         | Responsibility                                                                      | Can be used independently?                                   |
| ----------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `blocks/agent-chat`           | Chat interface, message list, composer, streaming UI and accessible states.         | Yes, with any compatible chat controller/transport.          |
| `logic/agent-runtime`         | Framework-independent agent lifecycle, tool-call orchestration and execution state. | Yes, behind its declared runtime contract.                   |
| `logic/durable-conversation`  | Conversation/session state contract and persistence lifecycle.                      | Yes, with a compatible storage adapter.                      |
| `integrations/model-provider` | Adapter for a selected model provider or AI SDK.                                    | Yes, for any compatible client that implements its contract. |
| `integrations/postgresql`     | Persistence adapter for conversations and durable execution state.                  | Yes, with compatible storage contracts.                      |

Each asset has its own publisher-qualified address, version, source manifest, files, compatibility, dependencies, documentation and preview/demonstration.

The chat block must not import a specific provider SDK. The agent runtime must not import React. The persistence integration must implement a storage contract instead of being embedded in the agent logic.

## Recipe

The creator then publishes:

`recipes/agent-chat-postgres`

The recipe declares that it composes the independent assets above and describes their roles:

- The chat block renders messages and collects user input.
- The agent runtime receives the conversation and manages tool execution.
- The durable conversation logic defines the lifecycle and state contract.
- The model-provider adapter implements the model/stream transport capability.
- The PostgreSQL adapter implements the persistence capability.

The recipe declares compatible version ranges, required and optional capabilities, supported targets, configuration inputs and installation ordering. It does not include copied source files from those assets.

## Structured documentation

The recipe's documentation should explain:

### 1. What the user gets

A complete chat-based AI agent with streaming responses, durable conversations and pluggable model/persistence adapters.

### 2. Prerequisites

Supported language/framework/runtime versions, database availability, model-provider configuration and any required application-owned services.

### 3. Architecture

Explain the data and control flow from the chat UI through the controller/runtime, model adapter and persistence adapter. Include a machine-readable relationship graph so the website can render it consistently.

### 4. Installation

Show one copyable recipe installation command. Explain which assets are resolved, which files are copied, which packages are installed and what manual steps remain.

### 5. Configuration

Document every required configuration key, its purpose, whether it is secret, a safe example and where it is consumed. Never place real credentials in a published recipe.

### 6. Usage

Show a minimal initialization example, how to submit a message, how streaming updates reach the UI, how durable sessions are loaded and how errors/cancellation are handled.

### 7. Customization

Explain how to replace the chat UI, select another model provider, use another storage adapter or implement a custom tool/runtime integration without forking the recipe.

### 8. Operations and safety

Document persistence expectations, retry and idempotency semantics, failure modes, tool permissions, data retention assumptions and application-owned authentication/authorization responsibilities.

### 9. Upgrades

Explain which dependencies are pinned or ranged, how to inspect the resolved dependency plan and how to test changes before updating.

## Preview

The recipe preview must show the composed experience, not only the chat block in isolation. It should use controlled model responses and safe fixture data, demonstrate streaming and durable-session states, and run in the isolated preview environment without production keys or external private infrastructure.

The asset pages for the independent components should also expose their own previews or appropriate logic/integration demonstrations.

## Expected installation behavior

Installing the recipe resolves the dependency graph, checks compatibility, verifies each immutable asset artifact, combines the declared installation steps and displays one reviewable plan. The resulting lockfile records the recipe and exact resolved component versions.

A developer can later install only `blocks/agent-chat` or `logic/agent-runtime` without installing the entire recipe.
