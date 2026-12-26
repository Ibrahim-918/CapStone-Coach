# Contributing to Capstone Coach

Thank you for contributing to **Capstone Coach**. Please follow these guidelines to keep the codebase clean, consistent, and easy to collaborate on across the team.

## 1. Git Branching Strategy

Use a clear branch structure rooted at `main`:

- `main` — Stable, reviewed code ready for demos and milestones.
- `develop` — Integration branch for completed features.
- `feature/<scope>-<short-description>` — New features (e.g., `feature/frontend-proposal-editor`).
- `fix/<scope>-<short-description>` — Bug fixes (e.g., `fix/backend-auth-role-guard`).
- `docs/<short-description>` — Documentation updates.
- `chore/<short-description>` — Tooling, scripts, or maintenance tasks.
- `ai/<short-description>` — AI/RAG pipeline experiments and modules.
- `db/<short-description>` — Database migrations and supporting SQL docs.

Always branch from the latest `develop` (or `main` when instructed) and delete merged feature branches.

## 2. Commit Message Conventions

Follow the **Conventional Commits** specification:

```text
<type>(<scope>): <short imperative summary>
```

Common types:

- `feat` — New feature
- `fix` — Bug fix
- `docs` — Documentation only
- `style` — Formatting changes (no logic change)
- `refactor` — Code restructuring without changing behavior
- `test` — Adding or updating tests
- `chore` — Build, config, or maintenance tasks

Examples:

- `feat(proposals): add version history listing endpoint`
- `fix(mobile-auth): handle expired session refresh`
- `docs(architecture): add RAG pipeline sequence diagram`

Keep commits focused, atomic, and free of unrelated edits.

## 3. Pull Requests

1. Open a Pull Request (PR) against `develop` (or `main` for release merges).
2. Write a clear title and concise summary of what changed and why.
3. Reference related issues or milestone deliverables.
4. Confirm no secrets, `.env` files, or temporary artifacts are included.
5. Note any new environment variables added to `.env.example`.
6. Include screenshots or API examples for UI and endpoint changes.

## 4. Code Reviews

- Every PR should be reviewed by at least one other team member before merging.
- Verify adherence to modular architecture and separation of concerns:
  - Keep business logic out of controllers and UI components.
  - Keep database access inside backend repositories.
  - Keep shared cross-client definitions in `shared/`.
- Provide constructive, specific feedback and resolve review threads before merge.
- Do not force-push over shared branches.

## 5. Naming Conventions

- **General directories & web/mobile files:** lowercase `kebab-case` (e.g., `research-assistant/`, `proposal-service.ts`).
- **Python packages, modules, and files:** `snake_case` (e.g., `research_assistant/`, `vector_store/`).
- **React components & TypeScript types/interfaces:** `PascalCase`.
- **Functions, variables, and hooks:** `camelCase` (React hooks prefixed with `use`).
- **Constants & environment variables:** `UPPER_SNAKE_CASE`.
- **Database tables & columns:** `snake_case`.

## 6. Team Collaboration

- Sync with the latest remote changes regularly to minimize merge conflicts.
- Communicate breaking API or contract changes in `shared/` before merging.
- Record major architectural decisions and meeting outcomes inside `docs/`.
- Keep `README.md` files updated whenever directory responsibilities change.

## 7. Database Migration Management

- `database/migrations/` is the **single authoritative source** of schema changes.
- Name migrations sequentially (e.g., `001_capstone_foundation.sql`, `002_add_proposals.sql`).
- **Never edit or delete** a migration file that has already been applied to a shared environment; create a new migration instead.
- Keep supporting SQL definitions in `database/schema/`, `policies/`, `functions/`, etc., aligned as reference documentation without duplicating migration execution.
- Always test migrations carefully before sharing with the team.

## 8. Environment Variable Security

- **Never commit** `.env`, `.env.local`, API keys, Supabase service-role keys, JWT secrets, or certificates.
- Only commit `.env.example` files containing placeholder variable names and comments.
- Share actual development credentials securely outside Git.
- Rotate any secret immediately if it is accidentally exposed or committed.
