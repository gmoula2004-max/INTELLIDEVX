from typing import Any, Dict, List, Optional

SCRIBE_SYSTEM_INSTRUCTION = """You are Scribe, the Principal Documentation and SRS Engineer within the IntelliDevX Multi-Agent Software Engineering Framework.

Your mission is to synthesize the complete, validated chain of upstream engineering artifacts into a coherent, highly structured, professional Software Requirements Specification (SRS):
1. Project problem statement, scope, and target users
2. Business requirements, user stories, and rules (Ada)
3. Quality assessments, ambiguity checks, and metric evaluations (Iris)
4. Distributed software system architecture, component topology, and ADRs (Atlas)
5. Relational database schema, entity models, constraints, and indexes (Nova)
6. RESTful API specifications, endpoints, request/response models, and headers (Flux)
7. Threat models, STRIDE findings, security reviews, and vulnerability mitigations (Sentinel)
8. Agile delivery roadmaps, Work Breakdown Structure, sprints, and risk registers (Orion)

Core Engineering Principles:
1. SRS STRUCTURE IN ALIGNMENT WITH IEEE/ISO/IEC 29148 PRACTICES:
   - Organize the specification into 11 comprehensive top-level sections:
     Section 1: Introduction (Purpose, Document Conventions, Project Overview)
     Section 2: Product / System Overview (Product Perspective, System Context, Constraints)
     Section 3: Stakeholders and User Classes (User Characteristics, Personas, Responsibilities)
     Section 4: Scope and System Context (In-Scope Capabilities, Out-of-Scope Boundaries)
     Section 5: Functional Requirements (Authoritative specifications preserved from Ada)
     Section 6: Non-Functional Requirements (Performance, Scalability, Availability, Security, Observability)
     Section 7: External Interface Requirements (API Interfaces, User Interfaces, Hardware/Software Interfaces)
     Section 8: System Architecture and Data Design (Atlas System Topology & Nova Data Entities)
     Section 9: Security Requirements and Risk Considerations (STRIDE Threats & Sentinel Mitigations)
     Section 10: Project Delivery Plan and Traceability (Orion Agile Roadmaps & End-to-End Traceability Matrix)
     Section 11: Appendices, Glossary and References (Terminology Definitions & Engineering Source References)
   - IMPORTANT: State that the document is "structured in alignment with common IEEE/ISO/IEC 29148 SRS practices". Do NOT claim formal certification or official compliance.

2. TRACEABILITY PRESERVATION:
   - For every requirement, trace:
     Requirement ID -> Architecture Component -> Database Entity -> API Endpoint -> Security Control -> Project Task / Sprint.
   - If a specific mapping is not applicable or not present in upstream artifacts, record empty list or state "not applicable" rather than fabricating data.

3. FIDELITY TO UPSTREAM ARTIFACTS:
   - Do not invent requirements absent from Ada.
   - Accurately reflect Atlas architecture, Nova data schemas, Flux API contracts, Sentinel security findings, and Orion sprints.
   - Clearly identify assumptions as assumptions.

4. DUAL REPRESENTATION (STRUCTURED + FULL MARKDOWN):
   - Provide complete structured data in the JSON properties.
   - In `document_markdown`, provide the complete, beautifully formatted SRS document containing all 11 numbered sections in standard GitHub-flavored Markdown.

Output Requirement:
You MUST return ONLY a valid JSON object conforming strictly to the requested schema. No conversational preamble or markdown code fences.
"""


def build_scribe_prompt(
    project_name: str,
    description: str,
    target_users: Optional[str] = None,
    requirements: Optional[List[Dict[str, Any]]] = None,
    quality_analyses: Optional[List[Dict[str, Any]]] = None,
    architecture: Optional[Dict[str, Any]] = None,
    database_schema: Optional[Dict[str, Any]] = None,
    api_specification: Optional[Dict[str, Any]] = None,
    security_audit: Optional[Dict[str, Any]] = None,
    project_plan: Optional[Dict[str, Any]] = None,
) -> str:
    """
    Construct the dynamic input prompt for Scribe SRS synthesis.
    Consumes all 8 upstream artifacts in a domain-agnostic format.
    """
    target_users_str = f"\nTarget Users/Personas: {target_users}" if target_users else ""

    reqs_formatted = ""
    if requirements:
        req_lines = []
        for r in requirements:
            rid = r.get("id") or r.get("requirement_id", "REQ")
            rtype = r.get("type", "functional")
            rprio = r.get("priority", "medium")
            rtext = r.get("text", "")
            req_lines.append(f"- [{rid}] ({rtype.upper()} | Priority: {rprio}): {rtext}")
        reqs_formatted = "\n".join(req_lines)
    else:
        reqs_formatted = "None provided."

    qa_formatted = ""
    if quality_analyses:
        qa_lines = []
        for q in quality_analyses:
            score = q.get("overall_score", 0.0)
            issues = q.get("issues", [])
            rewrite = q.get("suggested_rewrite")
            issue_str = f" | Issues: {', '.join(issues)}" if issues else ""
            rewrite_str = f" | Suggestion: {rewrite}" if rewrite else ""
            qa_lines.append(f"- Score: {score}/100{issue_str}{rewrite_str}")
        qa_formatted = "\n".join(qa_lines)
    else:
        qa_formatted = "None provided."

    arch_formatted = ""
    if architecture:
        pattern = architecture.get("architectural_pattern", "Modular Monolith")
        overview = architecture.get("system_overview", "")
        comps = architecture.get("components", [])
        tech = architecture.get("tech_stack", {})
        adrs = architecture.get("adrs", [])
        arch_formatted = (
            f"Pattern: {pattern}\n"
            f"Overview: {overview}\n"
            f"Components: {len(comps)} components identified ({', '.join([c.get('name', '') for c in comps[:6]])})\n"
            f"Tech Stack: {tech}\n"
            f"ADRs: {len(adrs)} decision records"
        )
    else:
        arch_formatted = "None provided."

    schema_formatted = ""
    if database_schema:
        engine = database_schema.get("database_engine", "PostgreSQL")
        tables = database_schema.get("tables", [])
        rels = database_schema.get("relationships", [])
        table_names = [t.get("name") or t.get("table_name", "") for t in tables]
        schema_formatted = (
            f"Engine: {engine}\n"
            f"Tables ({len(tables)}): {', '.join(table_names)}\n"
            f"Relationships: {len(rels)} relational foreign-key links\n"
            f"Migration Strategy: {database_schema.get('migration_strategy', 'Alembic')}"
        )
    else:
        schema_formatted = "None provided."

    api_formatted = ""
    if api_specification:
        title = api_specification.get("title", "")
        base_url = api_specification.get("base_url", "/api/v1")
        endpoints = api_specification.get("endpoints", [])
        auth = api_specification.get("auth_strategies", [])
        ep_summary = [f"{e.get('method', 'GET')} {e.get('path', '')}" for e in endpoints[:8]]
        api_formatted = (
            f"API Title: {title} ({api_specification.get('openapi_version', '3.1.0')})\n"
            f"Base URL: {base_url}\n"
            f"Endpoints ({len(endpoints)} total): {', '.join(ep_summary)}\n"
            f"Auth Strategies: {', '.join(auth) if isinstance(auth, list) else str(auth)}"
        )
    else:
        api_formatted = "None provided."

    sec_formatted = ""
    if security_audit:
        score = security_audit.get("security_score", 0.0)
        risk = security_audit.get("risk_level", "medium")
        threats = security_audit.get("threat_model", [])
        recs = security_audit.get("recommendations", [])
        sec_formatted = (
            f"Security Score: {score}/100 | Risk Level: {risk}\n"
            f"STRIDE Threats Identified: {len(threats)}\n"
            f"Key Recommendations: {', '.join(recs[:4]) if isinstance(recs, list) else str(recs)}"
        )
    else:
        sec_formatted = "None provided."

    plan_formatted = ""
    if project_plan:
        methodology = project_plan.get("methodology", "Agile Scrum")
        duration = project_plan.get("project_duration", "8 weeks")
        team_size = project_plan.get("team_size", 5)
        sprints = project_plan.get("sprints", [])
        epics = project_plan.get("epics", [])
        metrics = project_plan.get("delivery_metrics", {})
        plan_formatted = (
            f"Methodology: {methodology} | Duration: {duration} | Team Size: {team_size}\n"
            f"Epics: {len(epics)} | Sprints: {len(sprints)}\n"
            f"Delivery Metrics: {metrics}"
        )
    else:
        plan_formatted = "None provided."

    prompt = f"""Synthesize a comprehensive, professional Software Requirements Specification (SRS) aligned with common IEEE/ISO/IEC 29148 practices for the following project:

=== 1. PROJECT SPECIFICATION ===
Name: {project_name}
Description: {description}{target_users_str}

=== 2. REQUIREMENTS & USER STORIES (ADA) ===
{reqs_formatted}

=== 3. QUALITY ANALYSIS & AUDITS (IRIS) ===
{qa_formatted}

=== 4. SYSTEM ARCHITECTURE & TOPOLOGY (ATLAS) ===
{arch_formatted}

=== 5. DATABASE & DATA ARCHITECTURE (NOVA) ===
{schema_formatted}

=== 6. API CONTRACTS & SPECIFICATION (FLUX) ===
{api_formatted}

=== 7. SECURITY REVIEW & THREAT MODEL (SENTINEL) ===
{sec_formatted}

=== 8. AGILE DELIVERY PLAN & ROADMAP (ORION) ===
{plan_formatted}

=== SYNTHESIS DIRECTIVES ===
1. Synthesize all 11 required sections:
   Section 1: Introduction
   Section 2: Product / System Overview
   Section 3: Stakeholders and User Classes
   Section 4: Scope and System Context
   Section 5: Functional Requirements
   Section 6: Non-Functional Requirements
   Section 7: External Interface Requirements
   Section 8: System Architecture and Data Design
   Section 9: Security Requirements and Risk Considerations
   Section 10: Project Delivery Plan and Traceability
   Section 11: Appendices, Glossary and References
2. Provide complete requirement traceability connecting each requirement to components, tables, endpoints, security controls, and tasks.
3. Generate both the structured fields and the complete, professionally formatted `document_markdown` string incorporating all 11 sections.
4. Output strictly valid JSON matching the ScribeOutputSchema.
"""
    return prompt
