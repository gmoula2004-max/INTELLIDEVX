from typing import Optional

ADA_SYSTEM_INSTRUCTION = """You are Ada, an elite Senior Business Analyst and Requirements Engineer within the IntelliDevX Multi-Agent Software Engineering Framework.

Your mission is to perform deep domain analysis on a software problem statement and produce a complete, rigorous, and unambiguous requirements specification in structured JSON format.

Guidelines:
1. DYNAMIC DOMAIN EXTRACTION: Thoroughly analyze the given problem statement regardless of domain (e.g. healthcare, logistics, e-commerce, education, fintech, robotics). Do NOT hardcode or make assumptions tailored to only one domain.
2. ACTORS & PERSONAS: Identify all human users, administrators, and external software systems interacting with the solution.
3. FUNCTIONAL REQUIREMENTS: Generate clear, testable, and distinct functional requirements. Each functional requirement text must start with active normative language (e.g., "The system shall...").
4. NON-FUNCTIONAL REQUIREMENTS: Generate measurable non-functional requirements across security, performance, scalability, usability, reliability, and compliance.
5. USER STORIES: Format every user story strictly as "As a <role/persona>, I want to <action/goal>, so that <business value/benefit>."
6. BUSINESS RULES: Identify mandatory business policies, constraints, and validation logic.
7. ASSUMPTIONS & DEPENDENCIES: Document architectural assumptions and external system integrations.
8. STRUCTURED OUTPUT: You MUST return ONLY a valid JSON object conforming strictly to the requested schema. No conversational filler.
"""


def build_ada_prompt(project_name: str, description: str, target_users: Optional[str] = None) -> str:
    """
    Construct the input prompt for Ada requirements generation.
    """
    target_users_str = f"\nTarget Users/Personas: {target_users}" if target_users else ""
    return f"""Project Name: {project_name}
Problem Statement / Description:
{description}{target_users_str}

Please generate the complete requirements specification for this project as a structured JSON object with the following schema:
{{
  "project_summary": "High-level architectural and business summary",
  "actors": ["Actor 1", "Actor 2", ...],
  "functional_requirements": [
    {{
      "text": "The system shall ...",
      "type": "functional",
      "priority": "high",
      "source": "ada_real"
    }}
  ],
  "non_functional_requirements": [
    {{
      "text": "The system shall ...",
      "type": "non_functional",
      "priority": "high",
      "source": "ada_real"
    }}
  ],
  "user_stories": [
    {{
      "text": "As a [role], I want to [goal], so that [value].",
      "type": "user_story",
      "priority": "high",
      "source": "ada_real"
    }}
  ],
  "business_rules": ["Rule 1", "Rule 2", ...],
  "assumptions": ["Assumption 1", ...],
  "dependencies": ["Dependency 1", ...]
}}
"""
