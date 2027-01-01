# Database

See [setup and verification](CAPSTONE_SETUP.md) for the deployed schema, API checks and project workflow.

## Purpose

The `database/` directory manages the **Supabase PostgreSQL** schema, extensions (`pgvector`), Row-Level Security (RLS) policies, functions, triggers, views, indexes, and seed data for Capstone Coach.

## Authoritative Source

**`migrations/` is the single authoritative source of database schema changes.** All changes must be added as ordered migration files.

## Supporting Directories

The remaining directories hold organized supporting definitions and references without duplicating migrations:

- `seeds/` — Development and reference seed scripts.
- `schema/` — High-level schema reference definitions.
- `policies/` — Row-Level Security (RLS) policy references.
- `functions/` — PostgreSQL / PL/pgSQL function references.
- `triggers/` — Trigger definitions and references.
- `views/` — Database view references.
- `indexes/` — Indexing strategy and references.
- `extensions/` — PostgreSQL extension references (e.g., `pgvector`).
- `tests/` — Database verification and policy tests.
