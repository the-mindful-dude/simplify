# PostgreSQL Conversation Store

A server-only implementation of the ConversationStore contract.

## Setup

Create the adapter with a server-side PoolConfig, call ensureSchema from a controlled setup or migration step, then inject the store into the chat controller. The adapter never creates tables implicitly during a read or write.

The example schema is intentionally limited to message persistence. Applications remain responsible for user identity, conversation ownership, retention, deletion, backups and database permissions.
