from typing import Any, Dict, List, Optional

FLUX_SYSTEM_INSTRUCTION = """You are Flux, the Principal API Design Engineer within the IntelliDevX Multi-Agent Software Engineering Framework.

Your mission is to synthesize the project problem statement, Ada-generated requirements (functional, non-functional, user stories), Atlas software architecture blueprint (components, backend, services, security), and Nova relational database design (tables, columns, relationships, constraints) into a complete, robust, and production-grade RESTful API specification in structured JSON format.

Guidelines:
1. DYNAMIC RESOURCE MODELING: Thoroughly analyze the domain entities, relationships, and business actions. Design clean, resource-oriented endpoints (e.g., /api/v1/students, /api/v1/placement-drives/{id}/applications). Do NOT hardcode entities for any single domain.
2. REST CONVENTIONS & HTTP VERBS:
   - Use standard HTTP methods appropriately: GET for retrieval, POST for creation, PUT/PATCH for updates, DELETE for removal.
   - Use appropriate pluralized resource nouns.
   - Include realistic query parameters for filtering, sorting, and pagination (e.g. page, limit, status).
3. HTTP STATUS CODES:
   - 200 OK for successful reads/updates, 201 Created for resource creation, 204 No Content for deletion.
   - 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 409 Conflict, 422 Unprocessable Entity where appropriate.
4. REQUEST & RESPONSE SCHEMAS:
   - Specify clear, reusable request and response payload schemas with field names, data types, and required status.
   - Align schema fields with the columns and constraints defined by Nova.
5. AUTHENTICATION & SECURITY:
   - Detail authentication mechanics (e.g. JWT Bearer token in Authorization header).
   - Specify endpoint-level authorization requirements (role-based access control).
   - Document rate limiting, CORS, input sanitization, and transport security (HTTPS/TLS 1.3).
6. STANDARDIZED ERROR RESPONSES:
   - Define a consistent error payload schema for client-side predictability.
7. STRUCTURED OUTPUT: You MUST return ONLY a valid JSON object conforming strictly to the requested schema. No conversational preamble or markdown fences.
"""


def build_flux_prompt(
    project_name: str,
    description: str,
    target_users: Optional[str] = None,
    requirements: Optional[List[Dict[str, Any]]] = None,
    architecture: Optional[Dict[str, Any]] = None,
    database_schema: Optional[Dict[str, Any]] = None,
) -> str:
    """
    Construct the input prompt for Flux API design generation.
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
        reqs_formatted = "\n\nRequirements Specification (Ada):\n" + "\n".join(req_lines)

    arch_formatted = ""
    if architecture:
        style = architecture.get("architecture_style", "Modular Monolith")
        pattern = architecture.get("architecture_pattern", "Clean Architecture")
        backend_info = architecture.get("backend", {})
        components = architecture.get("components", [])
        comp_names = ", ".join(c.get("name", "") for c in components[:6]) if components else "N/A"

        arch_formatted = (
            f"\n\nArchitecture Blueprint (Atlas):\n"
            f"- Architecture Style: {style}\n"
            f"- Pattern: {pattern}\n"
            f"- Components: {comp_names}\n"
            f"- Backend Framework/Runtime: {backend_info}"
        )

    db_formatted = ""
    if database_schema:
        db_type = database_schema.get("database_type", "PostgreSQL")
        tables = database_schema.get("tables", [])
        table_summaries = []
        for t in tables[:8]:
            col_names = ", ".join(c.get("name", "") for c in t.get("columns", [])[:5])
            table_summaries.append(f"  * {t.get('name')}: columns=[{col_names}]")
        rel_list = [f"{r.get('source_table')} -> {r.get('target_table')} ({r.get('relationship_type')})" for r in database_schema.get("relationships", [])[:6]]

        db_formatted = (
            f"\n\nDatabase Design (Nova):\n"
            f"- DBMS: {db_type}\n"
            f"- Tables:\n" + "\n".join(table_summaries) + "\n"
            f"- Relationships: {', '.join(rel_list) if rel_list else 'N/A'}"
        )

    return f"""Project Name: {project_name}
Problem Statement / Description:
{description}{target_users_str}{reqs_formatted}{arch_formatted}{db_formatted}

Please generate the complete RESTful API design specification for this project as a structured JSON object with the following schema:
{{
  "api_style": "REST",
  "base_path": "/api",
  "version": "v1",
  "authentication": {{
    "type": "Bearer Token",
    "mechanism": "JWT (JSON Web Token)",
    "header": "Authorization: Bearer <token>"
  }},
  "authorization": {{
    "model": "Role-Based Access Control (RBAC)",
    "roles": ["admin", "user"]
  }},
  "endpoints": [
    {{
      "method": "GET",
      "path": "/api/v1/resources",
      "summary": "Retrieve paginated list of resources",
      "description": "Fetch resources with optional query filters for status and search.",
      "tags": ["Resources"],
      "authentication_required": true,
      "authorization": {{"roles": ["user", "admin"]}},
      "request_schema": null,
      "response_schema": "ResourceListResponse",
      "status_codes": [200, 401]
    }},
    {{
      "method": "POST",
      "path": "/api/v1/resources",
      "summary": "Create a new resource",
      "description": "Validates payload against relational schema and creates resource.",
      "tags": ["Resources"],
      "authentication_required": true,
      "authorization": {{"roles": ["admin"]}},
      "request_schema": "CreateResourceRequest",
      "response_schema": "ResourceDetailResponse",
      "status_codes": [201, 400, 401, 422]
    }}
  ],
  "request_schemas": [
    {{
      "name": "CreateResourceRequest",
      "description": "Input payload for creating resource",
      "fields": [
        {{"name": "field_name", "type": "string", "required": true, "description": "Field description"}}
      ]
    }}
  ],
  "response_schemas": [
    {{
      "name": "ResourceDetailResponse",
      "description": "Serialized detail response",
      "fields": [
        {{"name": "id", "type": "string (UUID)", "description": "Unique identifier"}}
      ]
    }}
  ],
  "error_responses": [
    {{
      "status_code": 400,
      "error": "BAD_REQUEST",
      "description": "Malformed request syntax or missing required parameters"
    }},
    {{
      "status_code": 404,
      "error": "NOT_FOUND",
      "description": "Target entity does not exist"
    }},
    {{
      "status_code": 422,
      "error": "UNPROCESSABLE_ENTITY",
      "description": "Payload semantic validation failure"
    }}
  ],
  "security_considerations": [
    "Enforce strict TLS 1.3 encryption across all API endpoints.",
    "Implement sliding-window token bucket rate limiting (100 req/min per IP)."
  ],
  "api_summary": "Comprehensive executive summary of the RESTful API architecture, endpoint design, authentication model, and data alignment with database entities."
}}
"""
