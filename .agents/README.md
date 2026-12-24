# Coordinator Governance

This directory is the coordinator's source of truth for scope, ownership, task state, evidence, decisions, and handoffs.

Agents must read `../AGENTS.md` in full before acting. Read `.agents/ledger.yaml`, `.agents/ownership.yaml`, and all relevant files under `.agents/reports/` and `.agents/decisions/` before changing work state.

Only the coordinator may write directly under `.agents/**`. Project files under `apps/`, `packages/`, `modules/`, `schemas/`, `docs/`, configuration, tests, and `TODO.md` require a bounded delegated task with an explicit write lease.
