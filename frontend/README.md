# Frontend (Web Application)

## Purpose

The `frontend/` directory contains the **Capstone Coach** web application built with **React, TypeScript, Vite, and Tailwind CSS**.

It serves student, supervisor, and optional administrator dashboards with feature-based modularity.

## Key Responsibilities

- `public/` — Static assets served directly by Vite (`images/`, `icons/`, `fonts/`).
- `src/assets/` — Bundled static assets (`images/`, `icons/`, `illustrations/`).
- `src/components/` — Shared reusable UI components (buttons, forms, tables, charts, modals, navigation).
- `src/layouts/` — Role- and context-specific page layouts (`auth/`, `student/`, `supervisor/`, `admin/`).
- `src/features/` — Self-contained feature modules, each organized with `components/`, `pages/`, `hooks/`, `services/`, and `types/`.
- `src/routes/` — Route definitions and access control guards.
- `src/services/` — Shared API and Supabase client layers.
- `src/hooks/`, `context/`, `store/`, `utils/`, `constants/`, `types/`, `config/`, `styles/`, `validations/` — Cross-feature application infrastructure.
- `tests/` — Unit, integration, and end-to-end test suites.
