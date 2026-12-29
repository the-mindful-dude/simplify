# Conversation Store Contract

This framework-independent asset defines the message shape and persistence port shared by conversation logic and storage adapters.

Implementations must preserve message identity, conversation ownership and chronological ordering. The contract performs no I/O and makes no assumptions about a database provider.
