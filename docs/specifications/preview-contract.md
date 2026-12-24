# Asset Preview Contract

Status: target contract. Isolated preview implementation is tracked in [#18](https://github.com/the-mindful-dude/simplify/issues/18).

Preview is a required part of Simplify's discovery and publication experience. Users must be able to evaluate an asset before installation. The preview must represent the actual implementation and immutable asset version being published.

## Preview by asset kind

| Asset kind   | Required preview behavior                                                              |
| ------------ | -------------------------------------------------------------------------------------- |
| UI component | Interactive visual preview with meaningful states and variants.                        |
| Block        | Interactive preview of the functional interface composition.                           |
| Logic        | Contract harness, controlled executable scenario or observable behavior demonstration. |
| Integration  | Adapter demonstration using safe fixtures or a controlled mock service.                |
| Recipe       | Preview of the composed result with its configured dependency versions.                |
| Template     | Preview of the resulting application or a documented runnable demonstration.           |

A static screenshot may supplement a preview but does not replace an interactive preview where the target is interactive.

## Descriptor

A preview descriptor identifies:

- Asset identity and immutable version.
- Target implementation.
- Preview runtime/renderer contract.
- Entry point or registered scenario.
- Named scenarios and expected states.
- Fixture data and configuration schema.
- Required capabilities and declared dependencies.
- Supported viewport profiles where relevant.
- Resource and network policy.
- Preview build status and integrity metadata.

Preview artifacts and sessions must be linked to the exact asset/recipe version and dependency resolution. The preview must not silently load the latest source from a mutable repository ref.

## Isolation requirements

Registry content is untrusted. Preview execution must not run in a privileged web/API process or inherit the visitor's application session.

The runtime must provide:

- An isolated origin or equivalent security boundary.
- No access to Simplify session cookies, organization credentials or publishing tokens.
- No ambient host filesystem or process access.
- Restricted outbound network access.
- Controlled fixtures and mock adapters for external services.
- CPU, memory, execution-time, output-size and concurrency limits.
- Cancellation and cleanup.
- Appropriate Content Security Policy and sandbox restrictions.
- Safe error reporting that does not disclose secrets or server paths.

An iframe alone is not proof of isolation if its content runs with the privileges of the main application origin.

## Publisher validation

Publishing must verify that the preview descriptor is valid and that required preview scenarios can be built or executed in the supported isolated environment.

A failed required preview blocks publication. An unavailable optional demonstration may be shown as unavailable only where the asset type's contract explicitly allows that state; it must not be presented as a successful preview.

## User experience

Asset and recipe pages must place preview in the primary inspection flow. Users can select documented scenarios, variants, states and viewport sizes where applicable. The preview identifies the version and target being shown.

Previews must be keyboard accessible, have useful status/error states, respect reduced-motion preferences and never ask users to provide production credentials.

## Implementation note

This document defines the target contract. The current manifest schema and preview-runtime directory do not yet implement the full required isolation and publication gate.
