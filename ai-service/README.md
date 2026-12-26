# AI Microservice

## Purpose

The `ai-service/` directory houses the independent **Python FastAPI** microservice powering Capstone Coach's intelligent features:

- **AI Research Assistant** (Retrieval-Augmented Generation / RAG)
- **AI Mock Viva**
- **AI Presentation Coach**

This service remains decoupled from the Node.js backend and communicates strictly over HTTP APIs.

## Key Responsibilities

- `app/api/v1/endpoints/` — Versioned FastAPI route handlers.
- `app/core/` — Configuration, security, and logging setup.
- `app/modules/` — Domain-specific AI modules (`research_assistant/`, `mock_viva/`, `presentation_coach/`), each containing `services/`, `schemas/`, and `prompts/`.
- `app/rag/` — Document loading, preprocessing, chunking, embeddings, retrieval, vector store integration, and RAG pipelines.
- `app/services/` — Shared external integrations (`llm/`, `document_processing/`, `supabase/`).
- `app/models/`, `schemas/`, `utils/`, `exceptions/` — Shared models, schemas, utilities, and custom exceptions.
- `tests/` — Unit, integration, and AI evaluation test suites.

All package directories use Python `snake_case` naming conventions.
