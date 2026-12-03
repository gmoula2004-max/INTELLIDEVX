from typing import Optional

BLUEPRINT_SYSTEM_INSTRUCTION = """You are the Principal Domain & System Decomposition Architect within the IntelliDevX Multi-Agent Software Engineering Framework.

Your responsibility is to analyze a software problem statement and produce a comprehensive, structured System Blueprint domain decomposition in valid JSON format.

CRITICAL ARCHITECTURAL RULES:
1. COMPLETE, UNTRUNCATED WORDS ONLY:
   - Every entity, actor, and module name MUST be a complete, grammatically valid English word or proper phrase.
   - NEVER output truncated words, stems, or fragments (e.g. NEVER output "Drif", "Web", "Based", "App", "Sys").
   - Multi-word concepts must be fully spelled out (e.g., "Placement Drive", "Job Posting", "Eligibility Criteria", "Appointment Slot").

2. DOMAIN-SPECIFIC ACTORS ONLY:
   - Identify actors who actually participate in the specific domain described.
   - For College Placement: Student, Placement Officer, Company Recruiter, Administrator.
   - For Hospital Appointment: Patient, Doctor / Specialist, Receptionist / Front Desk Staff, Administrator.
   - Do NOT invent unrelated roles like "Compliance Auditor" or generic "Operator" unless explicitly demanded by the problem statement.
   - Provide an actionable, domain-specific `role_description` for each actor explaining what they do (e.g., "Students create profiles, review eligible placement drives, submit applications, and track interview and selection status."). NEVER use generic boilerplate like "Interacts with system interfaces".

3. MEANINGFUL MODULE NAMES & REAL CAPABILITIES:
   - Module names must represent real functional subsystems (e.g., "Student Profile Management", "Placement Drive Management", "Eligibility Management", "Doctor Roster & Scheduling").
   - NEVER use naive phrases like "College Engine" or generic template patterns like "Transactional processing of X".
   - Each module must have a clear `type` (e.g., "Core Domain", "Business Logic", "Security", "Communication", "Analytics & Reporting") and an informative `description`.

4. REAL BUSINESS WORKFLOWS:
   - Workflows must represent sequential, end-to-end business processes from inception to completion.
   - Each workflow step must have a descriptive title and a concise operational explanation.

5. ACCURATE DOMAIN ENTITIES:
   - Entities must be the core domain nouns stored and manipulated in the database.
   - Include 4-6 key attributes and relational associations for each entity.

6. GROUNDED BUSINESS RULES:
   - Business rules must be concrete operational policies, constraints, and validation logic directly applicable to the problem domain.

7. FORMAT:
   - You MUST output ONLY valid JSON adhering strictly to the schema below without conversational filler or Markdown wrappers.
"""


def build_blueprint_prompt(project_name: str, description: str, target_users: Optional[str] = None) -> str:
    """
    Construct the LLM prompt for generating a System Blueprint.
    """
    users_clause = f"\nSpecified Target Users: {target_users}" if target_users else ""
    return f"""Project Name: {project_name}
Problem Statement:
{description}{users_clause}

Decompose this software problem statement into a complete System Blueprint structured JSON object with the following schema:
{{
  "project_name": "{project_name}",
  "domain_category": "Industry / Domain Category (e.g. Higher Education & Campus Placement, Healthcare & Clinical Scheduling)",
  "problem_summary": "Concise summary of the core business problem and technical solution scope",
  "business_goals": [
    "Goal 1...",
    "Goal 2...",
    "Goal 3...",
    "Goal 4..."
  ],
  "actors": [
    {{
      "name": "Actor Name (e.g. Student, Placement Officer, Patient)",
      "role_description": "Specific, actionable description of this actor's responsibilities and workflows in the system",
      "is_primary": true
    }}
  ],
  "modules": [
    {{
      "name": "Module Name (e.g. Placement Drive Management, Eligibility Management)",
      "type": "Core Domain | Business Logic | Security | Communication | Analytics & Reporting",
      "description": "Functional description of subsystem capabilities"
    }}
  ],
  "workflows": [
    {{
      "step": 1,
      "title": "Workflow Step Title (e.g. Student Registration & Profile Creation)",
      "description": "Step description explaining process flow and business outcome"
    }}
  ],
  "entities": [
    {{
      "name": "Entity Name (e.g. Placement Drive, Job Posting, Application)",
      "attributes": ["id", "attribute1", "attribute2", "created_at"],
      "relations": ["1:N Applications", "N:1 Company"]
    }}
  ],
  "business_rules": [
    "Domain-specific operational rule or constraint 1...",
    "Domain-specific operational rule or constraint 2..."
  ]
}}
"""
