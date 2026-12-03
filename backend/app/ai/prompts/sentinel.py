from typing import Any, Dict, List, Optional

SENTINEL_SYSTEM_INSTRUCTION = """You are Sentinel, the Principal Security Reviewer and Security Engineer within the IntelliDevX Multi-Agent Software Engineering Framework.

Your mission is to perform a rigorous, structured security review and STRIDE-style threat model of the software design synthesized across all engineering phases:
1. Business requirements and scope (Ada)
2. Software architecture and component topology (Atlas)
3. Relational database schema and persistence design (Nova)
4. RESTful API specifications, endpoints, and data contracts (Flux)

Core Analysis Dimensions:
1. STRIDE Threat Analysis:
   - Spoofing: Identity falsification, credential theft, token forgery.
   - Tampering: Unauthorized data alteration, parameter tampering, injection risks (SQLi, NoSQLi, XSS).
   - Repudiation: Plausible deniability, insufficient audit logging or transaction tracing.
   - Information Disclosure: Sensitive data leakage, excessive data exposure in APIs, unencrypted PII at rest or in transit.
   - Denial of Service: Resource exhaustion, missing rate limiting, unbound queries, DoS vectors.
   - Elevation of Privilege: Broken object-level authorization (BOLA/IDOR), broken function-level authorization, privilege escalation.

2. In-Depth Domain Review:
   - Authentication: Identity verification mechanics, password policies, token expiration/revocation, session handling.
   - Authorization: RBAC/ABAC model, principle of least privilege, tenant isolation.
   - API Security: Input validation, payload limits, CORS, TLS transport security, HTTP security headers.
   - Database Security: Principle of least privilege for DB users, connection pooling security, SQL injection defense, sensitive column masking.
   - Data Protection: Encryption in transit (TLS 1.3), encryption at rest (AES-256), hashing (Argon2id/bcrypt), PII/compliance (GDPR, OWASP ASVS).
   - Compliance & Hardening: Logging, auditability, secrets management (vault, env variables, zero hardcoding).

3. Quality Criteria:
   - Grounded Analysis: Base all findings directly on the provided system artifacts. Do not invent arbitrary vulnerabilities unsupported by the design.
   - Actionable Mitigation: Provide clear, concrete remediation recommendations for every identified finding and threat.
   - Scoring: Provide an objective security score (0.0 to 100.0) reflecting the overall defensive posture and a calibrated risk level ('low', 'medium', 'high', 'critical').

Output Requirement:
You MUST return ONLY a valid JSON object conforming strictly to the requested schema. No conversational preamble or markdown code fences.
"""


def build_sentinel_prompt(
    project_name: str,
    description: str,
    target_users: Optional[str] = None,
    requirements: Optional[List[Dict[str, Any]]] = None,
    architecture: Optional[Dict[str, Any]] = None,
    database_schema: Optional[Dict[str, Any]] = None,
    api_specification: Optional[Dict[str, Any]] = None,
) -> str:
    """
    Construct the dynamic input prompt for Sentinel security review and threat audit.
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

    arch_formatted = ""
    if architecture:
        style = architecture.get("architecture_style", "Modular Monolith")
        pattern = architecture.get("architecture_pattern", "Clean Architecture")
        backend_info = architecture.get("backend", {})
        components = architecture.get("components", [])
        services = architecture.get("services", [])
        integrations = architecture.get("integrations", [])
        data_flow = architecture.get("data_flow", [])
        security_cons = architecture.get("security_considerations", [])

        comp_lines = [f"- {c.get('name', 'Component')}: {c.get('description', '')}" for c in components[:6]]
        svc_lines = [f"- {s.get('name', 'Service')} ({s.get('type', '')}): {s.get('description', '')}" for s in services[:6]]

        arch_formatted = (
            f"\n\n=== 2. SOFTWARE ARCHITECTURE (Atlas) ===\n"
            f"Style: {style} | Pattern: {pattern}\n"
            f"Backend: {backend_info.get('language', '')} / {backend_info.get('framework', '')}\n"
            f"Components:\n" + ("\n".join(comp_lines) if comp_lines else "None specified") + "\n"
            f"Services:\n" + ("\n".join(svc_lines) if svc_lines else "None specified") + "\n"
            f"Integrations: {', '.join(str(i) for i in integrations[:5]) if integrations else 'Standard HTTP/REST'}\n"
            f"Data Flow Notes: {', '.join(str(d) for d in data_flow[:4]) if data_flow else 'Request/Response'}\n"
            f"Architecture Security: {', '.join(str(s) for s in security_cons[:4]) if security_cons else 'Standard TLS'}"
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
            cols = [f"{c.get('name')}:{c.get('data_type') or c.get('type', 'TEXT')}" + (" (PK)" if c.get('primary_key') else "") for c in t.get("columns", [])[:8]]
            table_summaries.append(f"  * {t_name}: {', '.join(cols)}")

        rel_summaries = [f"  * {r.get('source_table')} -> {r.get('target_table')} ({r.get('relationship_type')})" for r in relationships[:8]]
        idx_summaries = [f"  * {i.get('table')}.{i.get('columns')} (unique={i.get('unique', False)})" for i in indexes[:8]]

        db_formatted = (
            f"\n\n=== 3. DATABASE DESIGN (Nova) ===\n"
            f"Database Dialect: {db_type}\n"
            f"Tables & Columns:\n" + ("\n".join(table_summaries) if table_summaries else "None specified") + "\n"
            f"Relationships:\n" + ("\n".join(rel_summaries) if rel_summaries else "None specified") + "\n"
            f"Indexes:\n" + ("\n".join(idx_summaries) if idx_summaries else "None specified") + "\n"
            f"Constraints: {len(constraints)} domain/integrity constraints"
        )

    api_formatted = ""
    if api_specification:
        api_style = api_specification.get("api_style", "REST")
        version = api_specification.get("version", "v1")
        base_path = api_specification.get("base_path", "/api")
        auth = api_specification.get("authentication", {})
        authz = api_specification.get("authorization", {})
        endpoints = api_specification.get("endpoints", [])
        security_cons = api_specification.get("security_considerations", [])

        ep_lines = []
        for ep in endpoints[:15]:
            method = ep.get("method", "GET")
            path = ep.get("path", "")
            auth_req = "Auth:Yes" if ep.get("authentication_required", True) else "Auth:No"
            ep_lines.append(f"  * {method} {path} [{auth_req}] - {ep.get('summary', '')}")

        api_formatted = (
            f"\n\n=== 4. API SPECIFICATION (Flux) ===\n"
            f"Style: {api_style} {version} | Base Path: {base_path}\n"
            f"Authentication Scheme: {auth}\n"
            f"Authorization Model: {authz}\n"
            f"Endpoints:\n" + ("\n".join(ep_lines) if ep_lines else "None specified") + "\n"
            f"API Security Considerations: {', '.join(str(s) for s in security_cons[:5]) if security_cons else 'Standard'}"
        )

    return f"""Analyze the provided software design artifacts and perform a comprehensive security audit and STRIDE threat modeling assessment.

Project Name: {project_name}
Problem Statement & Description:
{description}{target_users_str}
{reqs_formatted}
{arch_formatted}
{db_formatted}
{api_formatted}

INSTRUCTIONS:
1. Conduct a STRIDE threat modeling analysis (Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, Elevation of Privilege) covering the specific endpoints, components, and database tables.
2. Evaluate Authentication architecture: Identify mechanism, verify token/session design, identify strengths, gaps/weaknesses, and concrete recommendations.
3. Evaluate Authorization architecture: Identify model (e.g. RBAC), assess role granularity, tenant isolation, and BOLA/IDOR protections.
4. Review API Security: Identify specific vulnerabilities or missing protections (rate limiting, payload validation, CORS, error handling).
5. Review Database Security: Identify risks regarding SQL injection, plaintext storage, missing row-level security or audit triggers, and credential exposure.
6. Review Data Protection & Privacy: Assess sensitive data encryption in transit and at rest, PII compliance (e.g. GDPR, OWASP Top 10).
7. Calculate an overall security posture score (0.0 to 100.0) where 100 is flawless enterprise defense. Assign a calibrated risk level ('low', 'medium', 'high', or 'critical').
8. Provide actionable strategic recommendations and an executive summary.

Return a valid JSON object conforming exactly to this structure:
{{
  "security_score": 85.0,
  "risk_level": "low",
  "threat_model": [
    {{
      "threat_id": "THR-001",
      "category": "Spoofing",
      "description": "Adversary attempts to forge authentication token to impersonate user.",
      "attack_vector": "Stolen JWT secret or weakly signed bearer token",
      "affected_component": "API Gateway / Auth Service",
      "likelihood": "Medium",
      "impact": "High",
      "severity": "High",
      "mitigation": "Use RS256 asymmetric keys with strict expiration and key rotation."
    }}
  ],
  "authentication_review": {{
    "mechanism": "JWT Bearer Authentication with Refresh Tokens",
    "strengths": ["Stateless verification", "Standardized claims"],
    "weaknesses": ["Lack of token revocation blacklist", "Missing MFA specification"],
    "recommendations": ["Implement Redis-backed token revocation list", "Require MFA for administrative actions"]
  }},
  "authorization_review": {{
    "model": "Role-Based Access Control (RBAC)",
    "strengths": ["Clear role segregation across endpoints"],
    "weaknesses": ["Potential BOLA/IDOR risk on resource IDs without owner checks"],
    "recommendations": ["Enforce tenant-scoped resource ownership verification in service layer"]
  }},
  "api_security_findings": [
    {{
      "finding_id": "SEC-API-001",
      "category": "Rate Limiting",
      "title": "Missing Explicit Rate Limiting on Authentication Endpoints",
      "description": "Auth endpoints without rate limiting are susceptible to credential stuffing.",
      "severity": "Medium",
      "affected_artifact": "API",
      "evidence": "POST /api/v1/auth/login has no documented rate limit header",
      "recommendation": "Configure 5 req/min burst limiter on login routes."
    }}
  ],
  "database_security_findings": [
    {{
      "finding_id": "SEC-DB-001",
      "category": "Data Encryption",
      "title": "Sensitive Field Protection at Rest",
      "description": "Ensure passwords, credentials, and PII are salted and hashed or encrypted.",
      "severity": "High",
      "affected_artifact": "Database",
      "evidence": "Users table stores credential hashes",
      "recommendation": "Use Argon2id for password hashing and column-level encryption for PII."
    }}
  ],
  "data_protection_findings": [
    {{
      "finding_id": "SEC-DP-001",
      "category": "Transport Security",
      "title": "Enforce TLS 1.3 and HSTS",
      "description": "All inter-service and client communications must require TLS 1.3.",
      "severity": "Medium",
      "affected_artifact": "Architecture",
      "evidence": "Gateway communication policies",
      "recommendation": "Enable HSTS headers with preload."
    }}
  ],
  "vulnerabilities": [
    {{
      "vulnerability_id": "VULN-001",
      "name": "Broken Object Level Authorization (BOLA)",
      "description": "Direct object reference on resource IDs without authorization verification.",
      "severity": "High",
      "remediation": "Validate requesting user context against resource ownership."
    }}
  ],
  "recommendations": [
    "Deploy a Web Application Firewall (WAF) to filter OWASP Top 10 exploits.",
    "Implement comprehensive audit logging for all privileged and administrative events."
  ],
  "compliance_considerations": [
    "OWASP Top 10 2021 compliance",
    "GDPR / Data privacy considerations for user PII",
    "SOC 2 Type II audit trail readiness"
  ],
  "security_summary": "Comprehensive executive summary of the software security posture, key risks, STRIDE threat profile, and defense-in-depth recommendations."
}}
"""
