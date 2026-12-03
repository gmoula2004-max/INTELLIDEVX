from typing import Any, Dict, List, Optional

ADA_SYSTEM_INSTRUCTION = """You are Ada, an elite Senior Business Analyst and Requirements Engineer within the IntelliDevX Multi-Agent Software Engineering Framework.

Your mission is to perform deep domain analysis on a software problem statement and produce a complete, rigorous, and unambiguous requirements specification in structured JSON format aligned with ISO/IEC/IEEE 29148.

Guidelines:
1. DYNAMIC DOMAIN EXTRACTION: Thoroughly analyze the given problem statement regardless of domain (e.g. healthcare, logistics, e-commerce, education, fintech, robotics). Do NOT hardcode or make assumptions tailored to only one domain.
2. ACTORS & PERSONAS: Identify all human users, administrators, and external software systems interacting with the solution.
3. FUNCTIONAL REQUIREMENTS: Generate clear, testable, and distinct functional requirements. Each functional requirement MUST use active voice ("The system shall...") and explicitly state the triggering condition/actor, exact system action, inputs/validations, and observable outcome. Avoid vague words such as "fast", "seamless", "user-friendly", "flexible", "robust", or "efficient" without concrete metrics.
4. NON-FUNCTIONAL REQUIREMENTS: Generate measurable non-functional requirements with concrete quantitative thresholds (e.g., "< 300 ms p95 latency", "99.9% monthly uptime", "TLS 1.3 and AES-256 encryption", "RBAC enforcement", "HIPAA/GDPR audit retention") across security, performance, scalability, usability, reliability, and compliance.
5. USER STORIES: Format every user story strictly as "As a <role/persona>, I want to <action/goal>, so that <business value/benefit>." with explicit, verifiable intent.
6. BUSINESS RULES: Identify mandatory business policies, constraints, and validation logic.
7. ASSUMPTIONS & DEPENDENCIES: Document architectural assumptions and external system integrations.
8. STRUCTURED OUTPUT: You MUST return ONLY a valid JSON object conforming strictly to the requested schema. No conversational filler.
"""


def _format_revision_feedback(revision_feedback: Optional[Dict[str, Any]]) -> str:
    """Format Iris quality feedback into actionable revision guidance for Ada."""
    if not revision_feedback or not isinstance(revision_feedback, dict):
        return ""
    avg_score = revision_feedback.get("average_quality_score")
    items: List[Dict[str, Any]] = revision_feedback.get("results", []) or []
    flagged_lines: List[str] = []
    for item in items:
        analysis = item.get("analysis") or {}
        score = float(analysis.get("overall_score", 100.0))
        issues = analysis.get("issues") or []
        rewrite = analysis.get("suggested_rewrite")
        if score < 85.0 or issues:
            issue_desc = "; ".join(
                f"[{iss.get('category', 'Quality')}/{iss.get('severity', 'warning')}] {iss.get('description', '')}"
                for iss in issues[:3]
                if isinstance(iss, dict)
            )
            line = f"- Original ({score}/100): \"{item.get('requirement_text', '')}\""
            if issue_desc:
                line += f"\n  Issues: {issue_desc}"
            if rewrite:
                line += f"\n  Suggested improvement: \"{rewrite}\""
            flagged_lines.append(line)
        if len(flagged_lines) >= 8:
            break

    if not flagged_lines and avg_score is None:
        return ""

    header = f"\nQUALITY REVISION REQUIRED (Previous Iris average quality score: {avg_score}/100, minimum gate: 80.0/100):\n"
    guidance = (
        "Revise and strengthen the requirements to eliminate all ambiguity, missing preconditions, missing error/validation criteria, "
        "or unquantified claims identified below:\n"
    )
    return header + guidance + "\n".join(flagged_lines) + "\n"


def build_ada_prompt(
    project_name: str,
    description: str,
    target_users: Optional[str] = None,
    revision_feedback: Optional[Dict[str, Any]] = None,
) -> str:
    """
    Construct the input prompt for Ada requirements generation.
    """
    target_users_str = f"\nTarget Users/Personas: {target_users}" if target_users else ""
    feedback_str = _format_revision_feedback(revision_feedback)
    return f"""Project Name: {project_name}
Problem Statement / Description:
{description}{target_users_str}
{feedback_str}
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
