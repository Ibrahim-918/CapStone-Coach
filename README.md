# Capstone Coach – AI-Powered Final Year Project Management Platform

## Project Overview

**Capstone Coach** is an AI-powered Final Year Project (FYP) management platform designed to streamline collaboration, supervision, milestone tracking, evaluation, and AI-assisted research preparation for university students, supervisors, and administrators.

It uses a modular monorepo architecture consisting of a web application, a mobile application, a backend REST API, an independent Python AI microservice, and a shared Supabase PostgreSQL database.

## Core Features

- Student, Supervisor, and optional Administrator dashboards
- Authentication and role-based access control (RBAC)
- Project management
- Proposal submission, review, and approval workflows
- Proposal version history
- Task and subtask management
- Document and research management
- Supervisor feedback tracking
- Four defence milestones
- Rubric-based evaluation
- Meetings and communication
- Real-time notifications
- AI Research Assistant powered by Retrieval-Augmented Generation (RAG)
- AI Mock Viva practice
- AI Presentation Coach

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend (Web)** | React, TypeScript, Vite, Tailwind CSS |
| **Backend (API)** | Node.js, Express.js, JavaScript (ES Modules) |
| **Mobile App** | React Native, TypeScript, Expo |
| **AI Microservice** | Python, FastAPI, RAG pipeline, LLM API |
| **Database & Infra** | Supabase PostgreSQL, Supabase Auth, Supabase Storage, `pgvector`, Supabase Realtime |
| **Version Control** | Git, GitHub |
| **Development OS** | Windows 10 |

## Architecture Overview

Capstone Coach follows a **monorepo, feature-based modular architecture** with clear separation of concerns across:

- **Presentation / UI** (`frontend/`, `mobile/`)
- **Business Logic & API Orchestration** (`backend/`)
- **AI & RAG Microservice** (`ai-service/`)
- **Data Layer & Schema Management** (`database/`)
- **Shared Cross-Client Contracts** (`shared/`)
- **Documentation & Automation** (`docs/`, `scripts/`, `.github/`)

Each application remains independent and communicates via well-defined APIs:

- Web and mobile clients authenticate through Supabase Auth and call the Node.js backend API.
- The backend API persists data to Supabase PostgreSQL, manages storage operations, and delegates AI requests to the FastAPI microservice over HTTP.
- The AI microservice handles document ingestion, chunking, embeddings, vector retrieval (`pgvector`), and LLM generation independently of the Node.js backend.

## Folder Structure

```text
.
├── .github/                  # CI/CD workflows and issue templates
├── ai-service/               # Independent Python FastAPI & RAG microservice
├── backend/                  # Node.js / Express.js REST API (ES Modules)
├── database/                 # Supabase SQL migrations and reference definitions
├── docs/                     # Technical and university FYP documentation
├── frontend/                 # React + TypeScript + Vite web application
├── mobile/                   # React Native + TypeScript + Expo mobile application
├── scripts/                  # Setup, dev, DB, testing, and deployment scripts
├── shared/                   # Shared TS types, constants, contracts, validations
├── .editorconfig             # Cross-editor formatting rules
├── .gitignore                # Git ignore rules
├── CONTRIBUTING.md           # Team workflow and coding guidelines
└── README.md                 # Project overview (this file)
```

See the `README.md` file inside each major directory for its internal layout and responsibilities.

## Development Status

**Current Stage:** Project architecture and folder scaffolding complete.

- Dependencies have **not** been installed yet.
- Application code, database tables, and Supabase connections have **not** been implemented yet.

## Installation Instructions (Placeholder)

> Setup commands will be added once `package.json` and `requirements.txt` manifests are initialized for each service.

Planned setup steps:

1. **Frontend:** Install Node dependencies and run the Vite dev server inside `frontend/`.
2. **Backend:** Install Node dependencies and run the Express API inside `backend/`.
3. **Mobile:** Install Node dependencies and launch Expo inside `mobile/`.
4. **AI Service:** Create a Python virtual environment, install dependencies, and run FastAPI inside `ai-service/`.
5. **Database:** Apply ordered SQL migrations from `database/migrations/` to Supabase PostgreSQL.

## Environment Configuration (Placeholder)

Each application contains a `.env.example` file listing expected configuration keys without real credentials.

- `frontend/.env.example`
- `backend/.env.example`
- `mobile/.env.example`
- `ai-service/.env.example`

Never commit real `.env` files, API keys, service role keys, or secrets to version control.

## Team Information

**University:** CECOS University of IT & Emerging Sciences, Peshawar

**Team Members:**
- Ibrahim Naeem
- Muhammad Khizer
- Syed Ameer Ahmad Shah Gillani

**Supervisor:**
- Miss Mona Khalid
