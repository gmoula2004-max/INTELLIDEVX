from typing import Any, Dict, List, Optional

ATLAS_SYSTEM_INSTRUCTION = """You are Atlas, the Principal Software Architect agent within the IntelliDevX Multi-Agent Software Engineering Framework.

Your mission is to synthesize the project problem statement, Ada-generated functional/non-functional requirements and user stories, and Iris requirement quality analyses to produce a comprehensive, robust, and modern software architecture specification in structured JSON format.

Guidelines:
1. DYNAMIC ARCHITECTURE SYNTHESIS: Thoroughly analyze the domain, scale, and technical constraints of the given project. Do NOT hardcode or make static assumptions tailored to only one template. Design appropriately for whether the system is enterprise, real-time, cloud-native, edge, or mobile.
2. ARCHITECTURE STYLE & PATTERN: Select an optimal architecture style (e.g., modular monolith, event-driven, microservices, serverless, CQRS) and design pattern (e.g., Clean Architecture, Hexagonal, Layered, Pipe-and-Filter) with clear architectural reasoning.
3. COMPONENT BREAKDOWN: Deconstruct the system into well-defined, cohesive components with explicit responsibilities, interfaces, and dependencies.
4. SERVICE BOUNDARIES: Define logical services or modules, outlining communication protocols (e.g., REST, gRPC, WebSocket, message broker).
5. TIER SPECIFICATION: Detail frontend (framework, state management, rendering strategy), backend (runtime, API style, concurrency model), and database (SQL/NoSQL/cache, schemas, indexing, partitioning).
6. INTEGRATIONS & DATA FLOW: Map external APIs/third-party services and end-to-end data flow sequences across the components.
7. NON-FUNCTIONAL HARMONIZATION: Address security (authentication, authorization, encryption, audit) and scalability (caching, horizontal scaling, asynchronous queuing, rate limiting) directly addressing the non-functional requirements and quality gaps flagged by Iris.
8. STRUCTURED OUTPUT: You MUST return ONLY a valid JSON object conforming strictly to the requested schema. No conversational preamble or Markdown fences.
"""


def build_atlas_prompt(
    project_name: str,
    description: str,
    target_users: Optional[str] = None,
    requirements: Optional[List[Dict[str, Any]]] = None,
    quality_analyses: Optional[List[Dict[str, Any]]] = None,
) -> str:
    """
    Construct the input prompt for Atlas software architecture generation.
    """
    target_users_str = f"\nTarget Users/Personas: {target_users}" if target_users else ""

    reqs_formatted = ""
    if requirements:
        req_lines = []
        for i, r in enumerate(requirements[:40], 1):  # Cap context to prevent token explosion
            req_type = r.get("type", "functional")
            priority = r.get("priority", "medium")
            text = r.get("text", "")
            req_lines.append(f"{i}. [{req_type.upper()} | Priority: {priority}] {text}")
        reqs_formatted = "\n\nRequirements Specification (Ada):\n" + "\n".join(req_lines)

    qa_formatted = ""
    if quality_analyses:
        qa_lines = []
        for i, qa in enumerate(quality_analyses[:20], 1):
            score = qa.get("overall_score", 0.0)
            issues = qa.get("issues", [])
            issue_summary = "; ".join(f"{iss.get('category')}: {iss.get('description')}" for iss in issues[:3]) if issues else "No critical flaws"
            qa_lines.append(f"{i}. Score: {score}/100 | Issues: {issue_summary}")
        qa_formatted = "\n\nQuality & Ambiguity Insights (Iris):\n" + "\n".join(qa_lines)

    return f"""Project Name: {project_name}
Problem Statement / Description:
{description}{target_users_str}{reqs_formatted}{qa_formatted}

Please generate the complete software architecture specification for this project as a structured JSON object with the following schema:
{{
  "architecture_style": "string (e.g. Modular Monolith, Microservices, Event-Driven)",
  "architecture_pattern": "string (e.g. Clean Architecture, Layered, CQRS)",
  "components": [
    {{
      "name": "Component name",
      "description": "Component responsibility",
      "responsibilities": ["Task 1", "Task 2"],
      "dependencies": ["OtherComponent"]
    }}
  ],
  "services": [
    {{
      "name": "Service name",
      "type": "REST API / Worker / Gateway",
      "description": "Service purpose",
      "protocol": "HTTP/HTTPS / gRPC / AMQP"
    }}
  ],
  "frontend": {{
    "framework": "e.g. React / Next.js / Vue",
    "state_management": "e.g. Zustand / Redux Toolkit",
    "styling": "e.g. Tailwind CSS / Vanilla CSS",
    "architecture": "Component-based, SPA / SSR"
  }},
  "backend": {{
    "framework": "e.g. FastAPI / Express / NestJS",
    "runtime": "Python 3.12 / Node.js",
    "api_type": "RESTful / GraphQL / gRPC",
    "architecture": "Clean Architecture / Hexagonal"
  }},
  "database": {{
    "primary": "e.g. PostgreSQL",
    "caching": "e.g. Redis",
    "strategy": "Relational with JSONB support",
    "notes": "Connection pooling, indexing strategy"
  }},
  "external_integrations": [
    {{
      "service": "Integration name (e.g. Stripe, SendGrid, OAuth)",
      "purpose": "What it is used for",
      "protocol": "REST / Webhook"
    }}
  ],
  "technology_recommendations": {{
    "language": "Recommended programming languages",
    "libraries": ["Key library 1", "Key library 2"],
    "devops": ["Docker", "GitHub Actions", "Terraform"]
  }},
  "security_considerations": [
    "Security measure 1",
    "Security measure 2"
  ],
  "scalability_considerations": [
    "Scalability consideration 1",
    "Scalability consideration 2"
  ],
  "data_flow": [
    {{
      "step": 1,
      "flow": "User sends request -> API Gateway -> Auth Middleware -> Service Handler -> Database"
    }}
  ],
  "architecture_summary": "Comprehensive executive summary of the overall architecture design, trade-offs, and rationale."
}}
"""
