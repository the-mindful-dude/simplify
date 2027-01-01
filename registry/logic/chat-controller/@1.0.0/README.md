# Chat Controller

Framework-independent server-side conversation orchestration.

The controller persists the user message, loads the conversation history, consumes text chunks from a provider-neutral responder, persists the completed assistant message and returns the updated history.

## Boundaries

- The controller does not own authentication or conversation authorization.
- The application must verify conversation ownership before invoking it.
- The store and responder are injected through explicit contracts.
- Concurrent sends through one controller instance are rejected.
