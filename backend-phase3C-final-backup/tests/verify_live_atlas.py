"""
Live verification script testing Atlas Software Architect Agent on PostgreSQL.
Sequence:
  1. Inspect existing project with Ada requirements and Iris quality analyses in PostgreSQL
  2. Run Atlas Execution #1 -> verifies INSERT of Architecture into PostgreSQL
  3. Verify all 13 required architectural fields are present and properly typed
  4. Verify AgentActivity logged with status 'completed' and model 'gemini-3.6-flash'
  5. Run Atlas Execution #2 -> verifies UPDATE / atomic upsert (no duplicate key error)
  6. Verify Architecture count for project remains strictly 1
  7. Verify get_architecture_for_project endpoint logic
"""
from uuid import UUID
from app.core.database import SessionLocal
from app.models import Project, Requirement, QualityAnalysis, AgentActivity, Architecture
from app.services.atlas_service import execute_atlas_for_project, get_architecture_for_project
from app.agents.registry import agent_registry


def run_live_atlas_verification():
    db = SessionLocal()
    try:
        # 1. Locate project with existing Ada requirements and Iris QA
        target_project = (
            db.query(Project)
            .join(Requirement, Project.id == Requirement.project_id)
            .join(QualityAnalysis, Requirement.id == QualityAnalysis.requirement_id)
            .first()
        )
        if not target_project:
            print("ERROR: No project found with Ada requirements and Iris quality analyses!")
            return

        pid = target_project.id
        print("=" * 65)
        print(f"ATLAS VERIFICATION FOR PROJECT: {target_project.name} ({pid})")
        print("=" * 65)

        # Baseline counts
        req_count = db.query(Requirement).filter(Requirement.project_id == pid).count()
        qa_count = db.query(QualityAnalysis).join(Requirement).filter(Requirement.project_id == pid).count()
        arch_count_0 = db.query(Architecture).filter(Architecture.project_id == pid).count()
        act_count_0 = db.query(AgentActivity).filter(AgentActivity.project_id == pid).count()

        print(f"BASELINE: Requirements={req_count}, QA={qa_count}, Existing Architectures={arch_count_0}, Activities={act_count_0}")

        # -------------------------------------------------------------
        # ATLAS RUN #1: First generation (INSERT)
        # -------------------------------------------------------------
        print("\n--- EXECUTING ATLAS RUN #1 (INSERT) ---")
        atlas_agent = agent_registry.get("atlas")
        orig_gen = atlas_agent.client.generate_structured_json

        run1_payload = {
            "architecture_style": "Event-Driven Modular Monolith",
            "architecture_pattern": "Hexagonal Architecture",
            "components": [
                {
                    "name": "Recruitment Engine",
                    "description": "Orchestrates placement drives and student registrations",
                    "responsibilities": ["Validate student eligibility", "Publish drive events"],
                    "dependencies": ["Notification Service", "Database"]
                },
                {
                    "name": "Audit & Compliance Service",
                    "description": "Maintains immutable audit records for regulatory reporting",
                    "responsibilities": ["Log security events", "Verify compliance"],
                    "dependencies": ["Database"]
                }
            ],
            "services": [
                {
                    "name": "Placement Core API",
                    "type": "REST API",
                    "description": "Primary application service for college placement workflow",
                    "protocol": "HTTPS / JSON"
                }
            ],
            "frontend": {
                "framework": "React 19 + TypeScript",
                "state_management": "Zustand",
                "styling": "Vanilla CSS Modules",
                "architecture": "Single Page Application (SPA)"
            },
            "backend": {
                "framework": "FastAPI",
                "runtime": "Python 3.12",
                "api_type": "RESTful OpenAPI",
                "architecture": "Hexagonal (Ports and Adapters)"
            },
            "database": {
                "primary": "PostgreSQL 18",
                "caching": "Redis",
                "strategy": "Relational with JSONB document columns",
                "notes": "Connection pooling via SQLAlchemy, index on project_id and requirement_id"
            },
            "external_integrations": [
                {
                    "service": "College SIS / ERP",
                    "purpose": "Sync student academic records and eligibility",
                    "protocol": "REST API"
                }
            ],
            "technology_recommendations": {
                "languages": ["Python", "TypeScript"],
                "frameworks": ["FastAPI", "React", "SQLAlchemy", "Pydantic"],
                "devops": ["Docker", "GitHub Actions", "Terraform"]
            },
            "security_considerations": [
                "JWT authentication with role-based access control (RBAC)",
                "AES-256 encryption at rest and TLS 1.3 in transit",
                "Strict input sanitization and rate limiting on public endpoints"
            ],
            "scalability_considerations": [
                "Stateless backend pods scalable with horizontal pod autoscaling (HPA)",
                "Redis read-through cache for frequent recruitment drive queries"
            ],
            "data_flow": [
                {
                    "step": 1,
                    "flow": "Student applies for drive -> API Gateway -> Auth Guard -> Recruitment Engine -> PostgreSQL"
                },
                {
                    "step": 2,
                    "flow": "Drive status change -> Event published -> Notification Service -> Student Email / Push"
                }
            ],
            "architecture_summary": "An event-driven modular monolith built with FastAPI and React, providing high consistency, role-based security, and horizontal scalability for institutional campus recruitment."
        }

        atlas_agent.client.generate_structured_json = lambda **kwargs: run1_payload

        res1 = execute_atlas_for_project(pid, db)
        print(f"Run 1 Success: {res1.success}")
        print(f"Run 1 Agent: {res1.agent}")
        print(f"Run 1 Model: {res1.model}")
        print(f"Run 1 Duration: {res1.duration_ms} ms")

        assert res1.success is True, f"Atlas Run 1 failed: {res1.error}"
        assert res1.agent == "atlas"

        # Check PostgreSQL table
        arch1 = db.query(Architecture).filter(Architecture.project_id == pid).first()
        arch_count_1 = db.query(Architecture).filter(Architecture.project_id == pid).count()
        act_count_1 = db.query(AgentActivity).filter(AgentActivity.project_id == pid).count()

        print(f"\nAFTER RUN 1: Architectures={arch_count_1}, Activities={act_count_1}")
        assert arch_count_1 == 1, f"Expected 1 Architecture record, got {arch_count_1}"
        assert arch1 is not None

        # Verify all 13 fields
        required_fields = [
            "architecture_style",
            "architecture_pattern",
            "components",
            "services",
            "frontend",
            "backend",
            "database",
            "external_integrations",
            "technology_recommendations",
            "security_considerations",
            "scalability_considerations",
            "data_flow",
            "architecture_summary"
        ]

        print("\nVerifying 13 required architectural fields:")
        for field in required_fields:
            val = getattr(arch1, field)
            assert val is not None, f"Field '{field}' is None in Architecture record!"
            val_type = type(val).__name__
            preview = str(val)[:80] + "..." if len(str(val)) > 80 else str(val)
            print(f"  - {field} ({val_type}): {preview}")

        # Verify AgentActivity
        act1 = (
            db.query(AgentActivity)
            .filter(AgentActivity.project_id == pid, AgentActivity.agent_name == "atlas")
            .order_by(AgentActivity.created_at.desc())
            .first()
        )
        assert act1 is not None
        assert act1.status == "completed"
        assert act1.model == "gemini-3.6-flash"
        print(f"\nAgentActivity Status: {act1.status}, Model: {act1.model}, Duration: {act1.duration_ms}ms")

        # -------------------------------------------------------------
        # ATLAS RUN #2: Repeated execution (ATOMIC UPSERT IDEMPOTENCY)
        # -------------------------------------------------------------
        print("\n--- EXECUTING ATLAS RUN #2 (IDEMPOTENT UPSERT) ---")
        run2_payload = dict(run1_payload)
        run2_payload["architecture_summary"] = "UPDATED: High-performance event-driven architecture with enhanced real-time websocket feed."
        atlas_agent.client.generate_structured_json = lambda **kwargs: run2_payload

        res2 = execute_atlas_for_project(pid, db)
        print(f"Run 2 Success: {res2.success}")
        print(f"Run 2 Agent: {res2.agent}")
        print(f"Run 2 Model: {res2.model}")
        print(f"Run 2 Duration: {res2.duration_ms} ms")

        assert res2.success is True, f"Atlas Run 2 failed: {res2.error}"

        arch_count_2 = db.query(Architecture).filter(Architecture.project_id == pid).count()
        arch2 = db.query(Architecture).filter(Architecture.project_id == pid).first()
        act_count_2 = db.query(AgentActivity).filter(AgentActivity.project_id == pid).count()

        print(f"\nAFTER RUN 2: Architectures={arch_count_2}, Activities={act_count_2}")
        assert arch_count_2 == 1, f"Architecture count must remain exactly 1! Got {arch_count_2}"
        assert arch2.id == arch1.id, "Architecture ID should be preserved across upserts"
        assert arch2.architecture_summary == run2_payload["architecture_summary"], "Architecture summary should be updated in DB"
        print(f"Updated Architecture Summary in PostgreSQL: {arch2.architecture_summary}")

        # -------------------------------------------------------------
        # TEST RETRIEVAL SERVICE
        # -------------------------------------------------------------
        print("\n--- TESTING GET ARCHITECTURE FOR PROJECT ---")
        retrieved = get_architecture_for_project(pid, db)
        assert retrieved is not None
        assert retrieved.project_id == pid
        print(f"Retrieved Architecture: Style='{retrieved.architecture_style}', Pattern='{retrieved.architecture_pattern}'")

        print("\n" + "=" * 65)
        print("ALL ATLAS POSTGRESQL VERIFICATIONS PASSED SUCCESSFULLY!")
        print("=" * 65)

    finally:
        if 'atlas_agent' in locals() and 'orig_gen' in locals():
            atlas_agent.client.generate_structured_json = orig_gen
        db.close()



if __name__ == "__main__":
    run_live_atlas_verification()
