from typing import Any, Dict, List, Optional

ORION_SYSTEM_INSTRUCTION = """You are Orion, the Principal Project Manager and Agile Delivery Planner within the IntelliDevX Multi-Agent Software Engineering Framework.

Your mission is to transform the complete set of upstream engineering artifacts into a realistic, structured Agile Delivery Plan and Project Roadmap:
1. Project problem statement, scope, and target users
2. Requirements specifications, business rules, and user stories (Ada)
3. Quality scores, ambiguity flags, and clarity audits (Iris)
4. Distributed software architecture and component topology (Atlas)
5. Relational database schema, keys, and indexes (Nova)
6. RESTful API endpoints, request/response schemas, and contracts (Flux)
7. Security reviews, STRIDE threat models, and vulnerability mitigations (Sentinel)

Core Planning Principles:
1. AGILE SCRUM METHODOLOGY:
   - Organize implementation into cohesive Epics and iterative Sprints (typically around 4 sprints, calibrated dynamically to project scope and technical complexity).
   - Each sprint must have a clear sprint goal, committed tasks, story point capacity, dependencies, and tangible working software deliverables.
   - Sequence foundational infrastructure first (data model, core services, auth), followed by core business domains, then integrations, and finally hardening/QA.

2. STORY POINT ESTIMATION & EFFORT:
   - Use standard Fibonacci scale for story points: 1, 2, 3, 5, 8, 13.
   - Story points reflect relative complexity, uncertainty, and implementation effort.
   - Include realistic estimated hours separately.

3. WORK BREAKDOWN STRUCTURE (WBS):
   - Provide a clean hierarchy tracing each task to parent epics and upstream requirements.
   - Account for backend services, database migrations, API development, frontend integration, and security controls.

4. RISK & DEPENDENCY MANAGEMENT:
   - Identify critical path dependencies (e.g., database schema before API routes, auth before protected resources).
   - Detail project risks with probability (low, medium, high), impact (low, medium, high, critical), overall severity, mitigation, contingency, and owner.

5. TEAM ALLOCATION:
   - Specify realistic engineering team composition (e.g., Tech Lead, Backend Engineer, Frontend Engineer, QA Engineer, DevOps/Security Engineer) and allocation based on the technical stack.

6. ZERO HALLUCINATION / DOMAIN-AGNOSTIC:
   - Ground all tasks, epics, and milestones directly in the provided upstream artifacts. Do not invent arbitrary features.

Output Requirement:
You MUST return ONLY a valid JSON object conforming strictly to the requested schema. No conversational preamble or markdown code fences.
"""


def build_orion_prompt(
    project_name: str,
    description: str,
    target_users: Optional[str] = None,
    requirements: Optional[List[Dict[str, Any]]] = None,
    quality_analyses: Optional[List[Dict[str, Any]]] = None,
    architecture: Optional[Dict[str, Any]] = None,
    database_schema: Optional[Dict[str, Any]] = None,
    api_specification: Optional[Dict[str, Any]] = None,
    security_audit: Optional[Dict[str, Any]] = None,
) -> str:
    """
    Construct the dynamic input prompt for Orion Agile Delivery Planning and WBS generation.
    """
    target_users_str = f"\nTarget Users/Personas: {target_users}" if target_users else ""

    reqs_formatted = ""
    if requirements:
        req_lines = []
        for i, r in enumerate(requirements[:35], 1):
            req_type = r.get("type", "functional")
            priority = r.get("priority", "medium")
            text = r.get("text", "")
            req_lines.append(f"{i}. [{req_type.upper()} | Priority: {priority}] {text}")
        reqs_formatted = "\n\n=== 1. REQUIREMENTS SPECIFICATION (Ada) ===\n" + "\n".join(req_lines)

    qa_formatted = ""
    if quality_analyses:
        qa_lines = []
        for q in quality_analyses[:15]:
            score = q.get("overall_score", 0.0)
            issues = q.get("issues", [])
            qa_lines.append(f"- Score: {score:.1f} | Issues: {', '.join(str(iss) for iss in issues[:3]) if issues else 'None'}")
        qa_formatted = "\n\n=== 2. REQUIREMENT QUALITY & AMBIGUITY AUDIT (Iris) ===\n" + "\n".join(qa_lines)

    arch_formatted = ""
    if architecture:
        style = architecture.get("architecture_style", "Modular Monolith")
        pattern = architecture.get("architecture_pattern", "Clean Architecture")
        backend_info = architecture.get("backend", {})
        components = architecture.get("components", [])
        services = architecture.get("services", [])
        integrations = architecture.get("external_integrations", architecture.get("integrations", []))
        data_flow = architecture.get("data_flow", [])
        security_cons = architecture.get("security_considerations", [])
        scalability = architecture.get("scalability_considerations", [])

        comp_lines = [f"- {c.get('name', 'Component')}: {c.get('description', '')}" for c in components[:6]]
        svc_lines = [f"- {s.get('name', 'Service')} ({s.get('type', '')}): {s.get('description', '')}" for s in services[:6]]

        arch_formatted = (
            f"\n\n=== 3. SOFTWARE ARCHITECTURE (Atlas) ===\n"
            f"Style: {style} | Pattern: {pattern}\n"
            f"Backend: {backend_info.get('language', '')} / {backend_info.get('framework', '')}\n"
            f"Components:\n" + ("\n".join(comp_lines) if comp_lines else "None specified") + "\n"
            f"Services:\n" + ("\n".join(svc_lines) if svc_lines else "None specified") + "\n"
            f"Integrations: {', '.join(str(i) for i in integrations[:5]) if integrations else 'Standard HTTP'}\n"
            f"Data Flow: {', '.join(str(d) for d in data_flow[:4]) if data_flow else 'Standard'}\n"
            f"Security & Scalability: {', '.join(str(s) for s in security_cons[:3])} | {', '.join(str(sc) for sc in scalability[:3])}"
        )

    db_formatted = ""
    if database_schema:
        db_type = database_schema.get("database_type", "PostgreSQL")
        tables = database_schema.get("tables", [])
        relationships = database_schema.get("relationships", [])
        indexes = database_schema.get("indexes", [])
        constraints = database_schema.get("constraints", [])

        table_summaries = []
        for t in tables[:8]:
            t_name = t.get("name", "table")
            cols = [f"{c.get('name')}:{c.get('type')}" + (" (PK)" if c.get('primary_key') else "") for c in t.get("columns", [])[:6]]
            table_summaries.append(f"  * {t_name}: {', '.join(cols)}")

        rel_summaries = [f"  * {r.get('source_table')} -> {r.get('target_table')} ({r.get('relationship_type')})" for r in relationships[:6]]

        db_formatted = (
            f"\n\n=== 4. DATABASE DESIGN (Nova) ===\n"
            f"Database Dialect: {db_type}\n"
            f"Tables ({len(tables)}):\n" + ("\n".join(table_summaries) if table_summaries else "None specified") + "\n"
            f"Relationships: {len(relationships)} foreign keys\n"
            f"Indexes: {len(indexes)} indexes | Constraints: {len(constraints)} domain constraints"
        )

    api_formatted = ""
    if api_specification:
        api_style = api_specification.get("api_style", "REST")
        version = api_specification.get("version", "v1")
        base_path = api_specification.get("base_path", "/api")
        auth = api_specification.get("authentication", {})
        endpoints = api_specification.get("endpoints", [])

        ep_lines = []
        for ep in endpoints[:12]:
            method = ep.get("method", "GET")
            path = ep.get("path", "")
            ep_lines.append(f"  * {method} {path} - {ep.get('summary', '')}")

        api_formatted = (
            f"\n\n=== 5. API SPECIFICATION (Flux) ===\n"
            f"Style: {api_style} {version} | Base Path: {base_path}\n"
            f"Authentication: {auth}\n"
            f"Endpoints ({len(endpoints)} total):\n" + ("\n".join(ep_lines) if ep_lines else "None specified")
        )

    sec_formatted = ""
    if security_audit:
        sec_score = security_audit.get("security_score", 0.0)
        risk_level = security_audit.get("risk_level", "medium")
        threats = security_audit.get("threat_model", [])
        recs = security_audit.get("recommendations", [])
        compliances = security_audit.get("compliance_considerations", [])

        threat_lines = [f"  * [{t.get('category', 'Threat')}] {t.get('description', '')} -> Mitigation: {t.get('mitigation', '')}" for t in threats[:4]]
        rec_lines = [f"  * {r}" for r in recs[:4]]

        sec_formatted = (
            f"\n\n=== 6. SECURITY REVIEW & THREAT MODEL (Sentinel) ===\n"
            f"Security Score: {sec_score:.1f}/100.0 | Risk Level: {risk_level.upper()}\n"
            f"Key Threats:\n" + ("\n".join(threat_lines) if threat_lines else "Standard risks") + "\n"
            f"Priority Security Recommendations:\n" + ("\n".join(rec_lines) if rec_lines else "None specified") + "\n"
            f"Compliance: {', '.join(str(c) for c in compliances[:3]) if compliances else 'Standard'}"
        )

    return f"""Synthesize all provided software engineering specifications into a comprehensive, production-grade Agile Delivery Plan and Project Roadmap.

Project Name: {project_name}
Problem Statement & Description:
{description}{target_users_str}
{reqs_formatted}
{qa_formatted}
{arch_formatted}
{db_formatted}
{api_formatted}
{sec_formatted}

INSTRUCTIONS:
1. Define the overall project delivery methodology (e.g. Agile Scrum) and realistic calendar duration.
2. Outline recommended engineering team size and specific role allocations.
3. Group requirements, architectural components, database migrations, API endpoints, and security controls into cohesive Epics (e.g. EPC-001, EPC-002...).
4. Construct a granular Sprint Plan (typically 4 sprints: Sprint 1: Foundation & Data Layer, Sprint 2: Core Business Logic & APIs, Sprint 3: Workflows & Integrations, Sprint 4: Security Hardening, QA & Release).
5. Build a Work Breakdown Structure (WBS) with estimated story points (1, 2, 3, 5, 8, 13) and estimated hours.
6. Establish major Milestones with target sprint references and acceptance criteria.
7. Catalog critical path technical dependencies and blocking constraints.
8. Identify project delivery risks with probability (low, medium, high), impact (low, medium, high, critical), severity, mitigations, contingencies, and owners.
9. Compute aggregate Delivery Metrics (total story points, tasks, epics, sprints, hours, risks).
10. Ensure all sprint IDs (e.g. SPRINT-1), epic IDs (e.g. EPC-001), task IDs (e.g. TSK-001), and milestone IDs (e.g. MLS-001) are strictly unique.

Return ONLY a valid JSON object conforming exactly to this structure:
{{
  "methodology": "Agile Scrum",
  "roadmap_summary": "Comprehensive narrative explaining the iterative 4-sprint roadmap...",
  "project_duration": "8 weeks (4 two-week sprints)",
  "team_size": 5,
  "team_roles": [
    {{
      "role": "Lead Architect / Backend Engineer",
      "responsibilities": ["System design", "FastAPI backend services", "Database migrations"],
      "estimated_allocation": "100%"
    }}
  ],
  "milestones": [
    {{
      "milestone_id": "MLS-001",
      "name": "Data Layer & Core Domain Architecture Complete",
      "description": "PostgreSQL schema migrated and basic domain entities operational.",
      "target_sprint": "Sprint 1",
      "dependencies": ["Schema design approval"],
      "acceptance_criteria": ["All DDL migrations pass", "Connection pooling verified"]
    }}
  ],
  "epics": [
    {{
      "epic_id": "EPC-001",
      "name": "Platform Foundation & Identity Management",
      "objective": "Establish secure database models, authentication gateway, and core schemas.",
      "requirements_covered": ["REQ-001", "REQ-002"],
      "tasks": ["TSK-001", "TSK-002"],
      "total_story_points": 13
    }}
  ],
  "work_breakdown_structure": [
    {{
      "task_id": "TSK-001",
      "title": "PostgreSQL Database Migration Setup",
      "description": "Implement Alembic migration scripts for normalized domain tables.",
      "epic": "EPC-001",
      "sprint": "Sprint 1",
      "priority": "high",
      "story_points": 5,
      "estimated_hours": 16.0,
      "dependencies": [],
      "assigned_role": "Database Engineer",
      "acceptance_criteria": ["Alembic migration passes without errors", "Foreign keys verified"],
      "status": "todo"
    }},
    {{
      "task_id": "TSK-002",
      "title": "JWT Authentication Middleware",
      "description": "Implement token validation, refresh logic, and RBAC security gates.",
      "epic": "EPC-001",
      "sprint": "Sprint 1",
      "priority": "critical",
      "story_points": 8,
      "estimated_hours": 24.0,
      "dependencies": ["TSK-001"],
      "assigned_role": "Backend Engineer",
      "acceptance_criteria": ["Auth unit tests pass", "Expired tokens rejected"],
      "status": "todo"
    }}
  ],
  "tasks": [
    {{
      "task_id": "TSK-001",
      "title": "PostgreSQL Database Migration Setup",
      "description": "Implement Alembic migration scripts for normalized domain tables.",
      "epic": "EPC-001",
      "sprint": "Sprint 1",
      "priority": "high",
      "story_points": 5,
      "estimated_hours": 16.0,
      "dependencies": [],
      "assigned_role": "Database Engineer",
      "acceptance_criteria": ["Alembic migration passes without errors", "Foreign keys verified"],
      "status": "todo"
    }},
    {{
      "task_id": "TSK-002",
      "title": "JWT Authentication Middleware",
      "description": "Implement token validation, refresh logic, and RBAC security gates.",
      "epic": "EPC-001",
      "sprint": "Sprint 1",
      "priority": "critical",
      "story_points": 8,
      "estimated_hours": 24.0,
      "dependencies": ["TSK-001"],
      "assigned_role": "Backend Engineer",
      "acceptance_criteria": ["Auth unit tests pass", "Expired tokens rejected"],
      "status": "todo"
    }}
  ],
  "sprints": [
    {{
      "sprint_id": "SPRINT-1",
      "name": "Sprint 1: Architecture & Foundation",
      "goal": "Deploy persistent data store, authentication service, and baseline API routes.",
      "duration": "2 weeks",
      "tasks": ["TSK-001", "TSK-002"],
      "total_story_points": 13,
      "dependencies": [],
      "deliverables": ["Running database", "Auth API"],
      "risks": ["Complex relationship mapping delay"]
    }}
  ],
  "dependencies": [
    {{
      "dependency_id": "DEP-001",
      "source": "API Implementation",
      "target": "Database Migration",
      "description": "REST endpoints require underlying PostgreSQL tables to exist.",
      "dependency_type": "technical",
      "blocking": true
    }}
  ],
  "risks": [
    {{
      "risk_id": "RSK-001",
      "title": "Third-party Integration Latency",
      "description": "External API latency might exceed performance SLAs.",
      "category": "Technical",
      "probability": "medium",
      "impact": "high",
      "severity": "high",
      "mitigation": "Introduce asynchronous background workers and redis caching.",
      "contingency": "Graceful degradation mode with circuit breakers.",
      "owner": "Lead Architect"
    }}
  ],
  "assumptions": [
    "Development environment has access to PostgreSQL 16.",
    "Engineering team possesses expertise in Python FastAPI and modern React."
  ],
  "delivery_metrics": {{
    "total_story_points": 45,
    "total_tasks": 12,
    "total_epics": 4,
    "total_sprints": 4,
    "estimated_hours": 180.0,
    "critical_dependencies": 3,
    "high_risk_count": 2
  }},
  "project_summary": "Executive summary detailing the Agile delivery execution plan, velocity expectations, milestone gates, and risk posture."
}}
"""
