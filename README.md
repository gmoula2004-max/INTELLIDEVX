<<<<<<< HEAD
# IntelliDevX — Multi-Agent AI Framework for SDLC Automation

> **Current Status:** Phase 9 Complete — Full Integration, Hardening & Verification  
> **System Architecture:** 8 AI Agents + 1 Deterministic QA Engine • LangGraph Orchestrator • PostgreSQL Persistence • FastAPI Backend • React 19 Frontend

---

## 1. Project Overview

**IntelliDevX** is an enterprise-grade multi-agent AI framework designed for intelligent requirements engineering and Software Development Lifecycle (SDLC) automation.

IntelliDevX consists of 8 specialized AI agents and 1 deterministic QA engine coordinated through a LangGraph state-driven workflow.

The platform accepts a natural-language software problem statement and coordinates this pipeline to synthesize testable requirements, quality audits, distributed microservice topologies, normalized relational database schemas, RESTful API specifications, AI-assisted defensive security reviews, deterministic test-case specifications, agile delivery plans, and formal IEEE-830-style Software Requirements Specifications (SRS).

All artifacts are persisted into PostgreSQL, validated for cross-artifact semantic consistency, connected via a database-backed Requirements Traceability Matrix (RTM), and exportable into 12 publication-grade PDF and Markdown reports.

---

## 2. Technology Stack

### Backend
- **Framework:** FastAPI (Python 3.14)
- **Persistence:** PostgreSQL 16 via SQLAlchemy 2.0 ORM + Alembic
- **Orchestration:** LangGraph (StateGraph with failure-aware conditional routing)
- **NLP & Semantics:** spaCy (`en_core_web_sm`) + Google Gemini 2.5 Flash API with deterministic offline fallback
- **Document Export:** ReportLab 5.0.1 (Platypus two-pass PDF engine with dynamic pagination)
- **Testing:** Pytest (280 automated tests passing, 0 failed)

### Frontend
- **Framework:** React 19 + TypeScript (Strict mode)
- **Bundler & Tooling:** Vite 8
- **Styling:** Tailwind CSS (Dark Precision Engineering Theme `#0A0A0B`, `#0F1011`, `#121316`)
- **Routing:** React Router v7
- **Iconography:** Lucide React
- **Data Visualization:** Recharts (Analytics and telemetry progression)
- **State Management:** Centralized `ProjectContext` + typed `apiClient`

---

## 3. The Eight Specialized SDLC Agents & QA Subsystem

| Agent | Call Sign | Color | Role & Specialization | Key Deliverables |
| :--- | :--- | :--- | :--- | :--- |
| **Ada** | `Ada` | `#4FA8FF` | **Business Analyst (AI Agent)** | Functional specifications, non-functional SLAs, actors, user stories, business rules, and project scope boundaries. |
| **Iris** | `Iris` | `#2DD4BF` | **Requirement Quality (AI Agent)** | ISO 25010 audits, ambiguity detection, completeness/clarity scores, and automated SLA rewrite recommendations. |
| **Atlas** | `Atlas` | `#A78BFA` | **Software Architect (AI Agent)** | Microservices topology design, API gateway routes, communication patterns, and Architectural Decision Records. |
| **Nova** | `Nova` | `#FB923C` | **Database Design Agent (Nova)** | Database Design Agent (Nova): Generates relational database schemas, entities, primary/foreign keys, relationships, constraints, indexes, ER modeling, and PostgreSQL-oriented DDL artifacts. The generated DDL is not automatically executed against PostgreSQL. |
| **Flux** | `Flux` | `#F472B6` | **API Designer (AI Agent)** | RESTful specifications, HTTP endpoints, JSON payload schemas, status codes, and authentication requirements. |
| **Sentinel** | `Sentinel` | `#34D399` | **Security Review Agent (Sentinel)** | Security Review Agent (Sentinel): Performs static STRIDE-based threat modeling and defensive security-posture analysis. It does not perform invasive penetration testing or live network attacks. |
| **QA Engine** | `QA Engine` | `#2DD4BF` | **Deterministic QA Engine** | QA Engine: Generates test-case specifications and deterministic validation rules. Deterministic QA/validation component, NOT an AI agent. Does not automatically execute tests against external applications. |
| **Orion** | `Orion` | `#FBBF24` | **Project Manager (AI Agent)** | Agile delivery roadmaps, sprint breakdowns, Work Breakdown Structure (WBS) tasks, and risk registers. |
| **Scribe** | `Scribe` | `#60A5FA` | **Documentation / SRS (AI Agent)** | Structured IEEE-830-style Software Requirements Specification (SRS) compiling all engineering stages. |

---

## 4. Key Architectural Capabilities

1. **Canonical Domain Blueprint:** Centralized NLP domain extractor that classifies problem statements and propagates domain actors, entities, and boundaries across all agents without domain bias or hardcoded contamination.
2. **PostgreSQL Authoritative Persistence:** Pure relational storage for all 10 artifact stages, agent execution logs, and traceability links with strict tenant isolation (`WHERE project_id = :id`).
3. **Quality Revision Loop:** Quality gate evaluating requirement clarity; automatically triggers revision cycles if scores fall below threshold before proceeding downstream.
4. **Relational Traceability Matrix (RTM):** Bidirectional traceability connecting requirements to downstream architecture components, database entities, APIs, security threats, test cases, and tasks with orphan detection.
5. **Cross-Artifact Validation & Remediation:** Semantic validation engine identifying cross-artifact discrepancies with human-in-the-loop (HITL) advisory remediations.
6. **Unified SDLC Workspace:** Single-pane dashboard tracking live lifecycle status (`NOT_STARTED`, `IN_PROGRESS`, `READY`) across all 10 stages with real database-calculated metrics.
7. **Professional Artifact Export:** 12 dedicated reports generated via ReportLab Platypus (PDF) with "Page X of Y" headers/footers, formatted tables, and GitHub-flavored Markdown.

---

## 5. Getting Started

### Prerequisites
- Python 3.11+ (Python 3.14 supported)
- Node.js 18+ and npm
- PostgreSQL 14+ running on `localhost:5432`

### Backend Setup
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate      # On Windows (or source .venv/bin/activate on Unix)
pip install -r requirements.txt
python -m spacy download en_core_web_sm

# Configure environment (.env)
DATABASE_URL=postgresql+psycopg://username:password@localhost:5432/intellidevx
GEMINI_API_KEY=your_gemini_api_key_here

# Run backend tests
python -m pytest tests/ -v

# Start FastAPI server
python -m uvicorn app.main:app --host 127.0.0.1 --port 8001
```

### Frontend Setup
```bash
# In the repository root
npm install

# Run frontend build
npm run build

# Start frontend dev server
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 6. Verification Status & Test Metrics

- **Backend Test Suite:** **280 passed, 0 failed** across 33 test modules.
- **Frontend Production Build:** Clean build with **0 TypeScript and 0 Vite errors**.
- **Live Server Smoke Test:** Verified `/health`, `/docs`, project workflows, summary, traceability, and PDF exports.
- **Domain Independence:** Verified across College Placement, Food Delivery, Hospital Healthcare, and E-Commerce.
- **Browser-Level Verification:** Live HTTP/API integration verified; automated Playwright browser session was not executed due to external Azure CDN driver download blocks in this local environment.

---

## 7. License & Disclaimers
IntelliDevX Academic & Enterprise Research Prototype.
- *Security Review Agent (Sentinel): Performs static STRIDE-based threat modeling and defensive security-posture analysis. It does not perform invasive penetration testing or live network attacks.*
- *QA Engine: Generates test-case specifications and deterministic validation rules. Deterministic QA/validation component, NOT an AI agent. Does not automatically execute tests against external applications.*
- *Database Design Agent (Nova): Generates relational database schemas, entities, primary/foreign keys, relationships, constraints, indexes, ER modeling, and PostgreSQL-oriented DDL artifacts. The generated DDL is not automatically executed against PostgreSQL.*
- *SRS export follows structured IEEE-830 formatting and does not claim formal third-party regulatory certification.*
=======
# INTELLIDEVX
>>>>>>> 89185586bbba5e227a009962d337e409ba4c413f
