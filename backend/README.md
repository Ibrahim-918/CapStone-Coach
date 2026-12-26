# Backend (REST API Service)

## Purpose

The `backend/` directory contains the **Capstone Coach** backend API built with **Node.js, Express.js, and JavaScript (ES Modules)**.

It exposes REST endpoints for both the web and mobile applications, enforces business rules and access control, interacts with Supabase PostgreSQL/Storage, and delegates AI tasks to the Python FastAPI microservice.

## Architectural Responsibilities

Each domain module inside `src/modules/` strictly separates concerns:

- `controllers/` — Handle HTTP requests and responses.
- `services/` — Contain domain business logic and orchestration.
- `repositories/` — Perform database queries and persistence operations.
- `routes/` — Define module API endpoints.
- `validators/` — Validate incoming request payloads and parameters.

Shared backend directories:

- `src/config/` — Runtime and environment configuration.
- `src/middleware/` — Authentication, authorization, error handling, and shared request middleware.
- `src/routes/` — Top-level API route registration.
- `src/services/` — External integrations (`supabase/`, `storage/`, `email/`, `ai-client/`).
- `src/utils/`, `helpers/`, `constants/`, `validators/`, `errors/`, `jobs/`, `events/` — Cross-cutting backend infrastructure.
- `tests/` — Unit, integration, and API tests.
