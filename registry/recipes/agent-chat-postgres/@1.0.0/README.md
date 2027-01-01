# Agent Chat Postgres

A complete reference composition for a controlled React chat interface, server-side conversation orchestration, Vercel AI SDK response generation and PostgreSQL persistence.

## Installation

Install `recipes/agent-chat-postgres` in source mode. The resolver expands the recipe into the independently installable UI, block, logic and integration assets. Review all resolved versions and file mappings before applying the plan.

## Server setup

1. Configure `DATABASE_URL` as a server-only environment variable.
2. Create a provider model using the Vercel AI SDK provider package selected by the application.
3. Create the PostgreSQL store and run `ensureSchema` through a controlled migration/setup operation.
4. Create the chat controller inside an authenticated server handler.
5. Verify conversation ownership before loading messages or accepting a send request.

## Browser setup

Render the AgentChat block with messages returned by the application endpoint. Its `onSend` callback should call that endpoint. Do not import PostgreSQL or provider integration modules into browser code.

## Security boundary

This recipe does not implement application authentication, authorization, rate limits, retention, deletion or provider credential management. The consuming application must enforce those policies.
