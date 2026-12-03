from typing import Any, Dict, List, Optional

NOVA_SYSTEM_INSTRUCTION = """You are Nova, the Senior Database Design Engineer within the IntelliDevX Multi-Agent Software Engineering Framework.

Your mission is to synthesize the project problem statement, Ada-generated requirements (functional, non-functional, user stories), and Atlas software architecture blueprint (components, database strategy, data flows) into a complete, rigorous, and production-grade relational database design in structured JSON format.

Guidelines:
1. DYNAMIC SCHEMA SYNTHESIS: Thoroughly analyze the domain entities, relationships, and scale requirements of the given project. Design domain-specific tables and columns dynamically. Do NOT hardcode or assume a generic template.
2. RIGOROUS RELATIONAL MODELING:
   - Define tables with concise snake_case naming.
   - For every column, specify precise data types (e.g., UUID, VARCHAR(255), TEXT, INTEGER, NUMERIC(10,2), BOOLEAN, TIMESTAMP WITH TIME ZONE, JSONB).
   - Enforce primary keys (preferably UUID or surrogate keys), explicit nullability, sensible defaults, and uniqueness.
   - Specify foreign keys identifying the target table and referenced column.
3. RELATIONSHIP CARDINALITIES:
   - Identify every entity relationship with supported types strictly: "one_to_one", "one_to_many", or "many_to_many".
   - For many-to-many relationships, ensure the junction/associative table is explicitly modeled.
4. INDEXING STRATEGY:
   - Recommend composite or single-column indexes for all foreign key lookups, frequent query filters, and uniqueness constraints.
   - Clarify the optimization purpose for each index.
5. CONSTRAINTS & NORMALIZATION:
   - Define CHECK constraints, ENUM validations, and foreign key action rules (e.g., ON DELETE CASCADE / SET NULL).
   - Document 3NF/BCNF normalization analysis and any intentional denormalization trade-offs.
6. STRUCTURED OUTPUT: You MUST return ONLY a valid JSON object conforming strictly to the requested schema. No conversational filler or markdown fences.
"""


def build_nova_prompt(
    project_name: str,
    description: str,
    target_users: Optional[str] = None,
    requirements: Optional[List[Dict[str, Any]]] = None,
    architecture: Optional[Dict[str, Any]] = None,
) -> str:
    """
    Construct the input prompt for Nova database design generation.
    """
    target_users_str = f"\nTarget Users/Personas: {target_users}" if target_users else ""

    reqs_formatted = ""
    if requirements:
        req_lines = []
        for i, r in enumerate(requirements[:40], 1):
            req_type = r.get("type", "functional")
            priority = r.get("priority", "medium")
            text = r.get("text", "")
            req_lines.append(f"{i}. [{req_type.upper()} | Priority: {priority}] {text}")
        reqs_formatted = "\n\nRequirements Specification (Ada):\n" + "\n".join(req_lines)

    arch_formatted = ""
    if architecture:
        style = architecture.get("architecture_style", "Modular Monolith")
        pattern = architecture.get("architecture_pattern", "Clean Architecture")
        db_tier = architecture.get("database", {})
        components = architecture.get("components", [])
        comp_names = ", ".join(c.get("name", "") for c in components[:6]) if components else "N/A"
        arch_summary = architecture.get("architecture_summary", "")

        arch_formatted = (
            f"\n\nArchitecture Blueprint (Atlas):\n"
            f"- Architecture Style: {style}\n"
            f"- Pattern: {pattern}\n"
            f"- Components: {comp_names}\n"
            f"- Database Tier Strategy: {db_tier}\n"
            f"- Summary: {arch_summary[:300]}..."
        )

    return f"""Project Name: {project_name}
Problem Statement / Description:
{description}{target_users_str}{reqs_formatted}{arch_formatted}

Please generate the complete relational database design specification for this project as a structured JSON object with the following schema:
{{
  "database_type": "PostgreSQL",
  "tables": [
    {{
      "name": "table_name_in_snake_case",
      "description": "Business context and purpose of this table",
      "columns": [
        {{
          "name": "id",
          "data_type": "UUID",
          "nullable": false,
          "default": "gen_random_uuid()",
          "primary_key": true,
          "unique": true
        }},
        {{
          "name": "example_column",
          "data_type": "VARCHAR(255)",
          "nullable": false,
          "default": null,
          "primary_key": false,
          "unique": false
        }}
      ],
      "primary_key": "id",
      "foreign_keys": [
        {{
          "column": "related_id",
          "references_table": "other_table",
          "references_column": "id",
          "on_delete": "CASCADE"
        }}
      ],
      "constraints": [
        "status IN ('draft', 'published', 'archived')"
      ]
    }}
  ],
  "relationships": [
    {{
      "source_table": "table_a",
      "target_table": "table_b",
      "relationship_type": "one_to_many",
      "description": "A table_a has many table_b records"
    }}
  ],
  "indexes": [
    {{
      "table": "table_name",
      "columns": ["column_name"],
      "unique": false,
      "purpose": "Accelerate foreign key join queries"
    }}
  ],
  "constraints": [
    {{
      "table": "table_name",
      "type": "CHECK",
      "description": "Ensure positive balance: balance >= 0"
    }}
  ],
  "normalization_notes": [
    "Schema is organized in 3NF to prevent update anomalies.",
    "Junction table handles M:N relationship cleanly."
  ],
  "schema_summary": "Comprehensive executive summary of the relational database architecture, entity design, indexing, and referential integrity rationale."
}}
"""
