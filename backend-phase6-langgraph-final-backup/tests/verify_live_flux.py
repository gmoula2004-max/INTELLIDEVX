"""
Live verification script testing Flux API Design Engineer Agent on PostgreSQL.
Sequence:
  1. Inspect existing project with Ada requirements, Iris QA, Atlas architecture, and Nova database schema in PostgreSQL
  2. Run Flux Execution #1 -> verifies INSERT of ApiSpecification into PostgreSQL
  3. Verify api_style, base_path, version, authentication, authorization, endpoints, request_schemas, response_schemas, error_responses, security_considerations, and summary
  4. Verify AgentActivity logged with status 'completed' and model 'gemini-3.6-flash'
  5. Run Flux Execution #2 -> verifies UPDATE / atomic upsert (no duplicate key error)
  6. Verify ApiSpecification count for project remains strictly 1
  7. Verify get_api_specification_for_project endpoint logic
"""
from uuid import UUID
from app.core.database import SessionLocal
from app.models import (
    Project,
    Requirement,
    QualityAnalysis,
    Architecture,
    DatabaseSchema,
    ApiSpecification,
    AgentActivity
)
from app.services.flux_service import execute_flux_for_project, get_api_specification_for_project
from app.agents.registry import agent_registry


def run_live_flux_verification():
    db = SessionLocal()
    try:
        # 1. Locate project with existing upstream artifacts
        target_project = (
            db.query(Project)
            .join(Requirement, Project.id == Requirement.project_id)
            .join(QualityAnalysis, Requirement.id == QualityAnalysis.requirement_id)
            .join(Architecture, Project.id == Architecture.project_id)
            .join(DatabaseSchema, Project.id == DatabaseSchema.project_id)
            .first()
        )
        if not target_project:
            print("ERROR: No project found with Ada requirements, Iris QA, Atlas architecture, and Nova database schema!")
            return

        pid = target_project.id
        print("=" * 65)
        print(f"FLUX VERIFICATION FOR PROJECT: {target_project.name} ({pid})")
        print("=" * 65)

        # Baseline counts
        req_count = db.query(Requirement).filter(Requirement.project_id == pid).count()
        qa_count = db.query(QualityAnalysis).join(Requirement).filter(Requirement.project_id == pid).count()
        arch_count = db.query(Architecture).filter(Architecture.project_id == pid).count()
        schema_count = db.query(DatabaseSchema).filter(DatabaseSchema.project_id == pid).count()
        spec_count_0 = db.query(ApiSpecification).filter(ApiSpecification.project_id == pid).count()
        act_count_0 = db.query(AgentActivity).filter(AgentActivity.project_id == pid).count()

        print(f"BASELINE: Requirements={req_count}, QA={qa_count}, Architectures={arch_count}, Schemas={schema_count}, Existing Specs={spec_count_0}, Activities={act_count_0}")

        # -------------------------------------------------------------
        # FLUX RUN #1: First generation (INSERT)
        # -------------------------------------------------------------
        print("\n--- EXECUTING FLUX RUN #1 (INSERT) ---")
        flux_agent = agent_registry.get("flux")
        orig_gen = flux_agent.client.generate_structured_json

        run1_payload = {
            "api_style": "REST",
            "base_path": "/api",
            "version": "v1",
            "authentication": {
                "type": "Bearer Token",
                "mechanism": "JWT (JSON Web Token)",
                "header": "Authorization: Bearer <token>"
            },
            "authorization": {
                "model": "Role-Based Access Control (RBAC)",
                "roles": ["admin", "placement_officer", "student", "recruiter"]
            },
            "endpoints": [
                {
                    "method": "GET",
                    "path": "/api/v1/students",
                    "summary": "Retrieve student candidates",
                    "description": "Returns a paginated list of student profiles with eligibility status.",
                    "tags": ["Students"],
                    "authentication_required": True,
                    "authorization": {"roles": ["admin", "placement_officer"]},
                    "request_schema": None,
                    "response_schema": "StudentListResponse",
                    "status_codes": [200, 401, 403]
                },
                {
                    "method": "POST",
                    "path": "/api/v1/students",
                    "summary": "Create student candidate profile",
                    "description": "Registers a new student profile and initializes placement eligibility records.",
                    "tags": ["Students"],
                    "authentication_required": True,
                    "authorization": {"roles": ["admin"]},
                    "request_schema": "CreateStudentRequest",
                    "response_schema": "StudentDetailResponse",
                    "status_codes": [201, 400, 401, 422]
                },
                {
                    "method": "GET",
                    "path": "/api/v1/placement-drives",
                    "summary": "List active campus placement drives",
                    "description": "Retrieves all current and upcoming corporate placement drives.",
                    "tags": ["PlacementDrives"],
                    "authentication_required": True,
                    "authorization": {"roles": ["admin", "placement_officer", "student"]},
                    "request_schema": None,
                    "response_schema": "DriveListResponse",
                    "status_codes": [200, 401]
                },
                {
                    "method": "POST",
                    "path": "/api/v1/placement-drives/{id}/applications",
                    "summary": "Submit application to drive",
                    "description": "Validates candidate CGPA cutoff and records student application.",
                    "tags": ["Applications"],
                    "authentication_required": True,
                    "authorization": {"roles": ["student"]},
                    "request_schema": "SubmitApplicationRequest",
                    "response_schema": "ApplicationDetailResponse",
                    "status_codes": [201, 400, 401, 403, 409]
                }
            ],
            "request_schemas": [
                {
                    "name": "CreateStudentRequest",
                    "description": "Input payload for student registration",
                    "fields": [
                        {"name": "university_reg_no", "type": "string", "required": True},
                        {"name": "full_name", "type": "string", "required": True},
                        {"name": "cgpa", "type": "number", "required": True}
                    ]
                },
                {
                    "name": "SubmitApplicationRequest",
                    "description": "Input payload for submitting placement drive application",
                    "fields": [
                        {"name": "student_id", "type": "string (UUID)", "required": True}
                    ]
                }
            ],
            "response_schemas": [
                {
                    "name": "StudentListResponse",
                    "description": "Paginated array of student summaries",
                    "fields": [
                        {"name": "items", "type": "array of StudentDetailResponse"},
                        {"name": "total", "type": "integer"}
                    ]
                },
                {
                    "name": "StudentDetailResponse",
                    "description": "Single student candidate record",
                    "fields": [
                        {"name": "id", "type": "string (UUID)"},
                        {"name": "university_reg_no", "type": "string"},
                        {"name": "full_name", "type": "string"},
                        {"name": "cgpa", "type": "number"}
                    ]
                },
                {
                    "name": "DriveListResponse",
                    "description": "Array of corporate placement drive entities",
                    "fields": [
                        {"name": "drives", "type": "array of object"},
                        {"name": "count", "type": "integer"}
                    ]
                },
                {
                    "name": "ApplicationDetailResponse",
                    "description": "Application submission receipt",
                    "fields": [
                        {"name": "id", "type": "string (UUID)"},
                        {"name": "drive_id", "type": "string (UUID)"},
                        {"name": "status", "type": "string"},
                        {"name": "created_at", "type": "timestamp"}
                    ]
                }
            ],
            "error_responses": [
                {
                    "status_code": 400,
                    "error": "BAD_REQUEST",
                    "description": "Missing query parameter or malformed request payload"
                },
                {
                    "status_code": 401,
                    "error": "UNAUTHORIZED",
                    "description": "Authentication token missing or expired"
                },
                {
                    "status_code": 403,
                    "error": "FORBIDDEN",
                    "description": "User role lacks required permissions for endpoint"
                },
                {
                    "status_code": 404,
                    "error": "NOT_FOUND",
                    "description": "Referenced resource does not exist"
                },
                {
                    "status_code": 409,
                    "error": "CONFLICT",
                    "description": "Candidate has already applied to this placement drive"
                }
            ],
            "security_considerations": [
                "TLS 1.3 encryption enforced across all API routes.",
                "JWT authentication with role-based claims verification in middleware.",
                "Sliding window rate-limiting: 100 requests per minute per IP on public endpoints."
            ],
            "api_summary": "Comprehensive RESTful API specification for campus placement operations with resource-oriented endpoints, role-based security, and strict referential validation."
        }

        flux_agent.client.generate_structured_json = lambda **kwargs: run1_payload

        res1 = execute_flux_for_project(pid, db)
        print(f"Run 1 Success: {res1.success}")
        print(f"Run 1 Agent: {res1.agent}")
        print(f"Run 1 Model: {res1.model}")
        print(f"Run 1 Duration: {res1.duration_ms} ms")

        assert res1.success is True, f"Flux Run 1 failed: {res1.error}"
        assert res1.agent == "flux"

        # Check PostgreSQL table
        spec1 = db.query(ApiSpecification).filter(ApiSpecification.project_id == pid).first()
        spec_count_1 = db.query(ApiSpecification).filter(ApiSpecification.project_id == pid).count()
        act_count_1 = db.query(AgentActivity).filter(AgentActivity.project_id == pid).count()

        print(f"\nAFTER RUN 1: Specs={spec_count_1}, Activities={act_count_1}")
        assert spec_count_1 == 1, f"Expected 1 ApiSpecification record, got {spec_count_1}"
        assert spec1 is not None

        # Verify fields
        print(f"API Style: {spec1.api_style}")
        print(f"Base Path: {spec1.base_path}")
        print(f"Version: {spec1.version}")
        print(f"Authentication Type: {spec1.authentication.get('type')}")
        print(f"Authorization Model: {spec1.authorization.get('model')}")
        print(f"Endpoints Count: {len(spec1.endpoints)}")
        for ep in spec1.endpoints:
            print(f"  - {ep.get('method')} {ep.get('path')}: {ep.get('summary')}")
        print(f"Request Schemas Count: {len(spec1.request_schemas)}")
        print(f"Response Schemas Count: {len(spec1.response_schemas)}")
        print(f"Error Responses Count: {len(spec1.error_responses)}")
        print(f"Security Considerations Count: {len(spec1.security_considerations)}")
        print(f"Summary: {spec1.api_summary[:90]}...")

        # Verify AgentActivity
        act1 = (
            db.query(AgentActivity)
            .filter(AgentActivity.project_id == pid, AgentActivity.agent_name == "flux")
            .order_by(AgentActivity.created_at.desc())
            .first()
        )
        assert act1 is not None
        assert act1.status == "completed"
        assert act1.model == "gemini-3.6-flash"
        print(f"\nAgentActivity Status: {act1.status}, Model: {act1.model}, Duration: {act1.duration_ms}ms")

        # -------------------------------------------------------------
        # FLUX RUN #2: Repeated execution (ATOMIC UPSERT IDEMPOTENCY)
        # -------------------------------------------------------------
        print("\n--- EXECUTING FLUX RUN #2 (IDEMPOTENT UPSERT) ---")
        run2_payload = dict(run1_payload)
        run2_payload["api_summary"] = "UPDATED: Enhanced RESTful API design with idempotency keys on payment/drive endpoints and webhook event subscriptions."
        flux_agent.client.generate_structured_json = lambda **kwargs: run2_payload

        res2 = execute_flux_for_project(pid, db)
        print(f"Run 2 Success: {res2.success}")
        print(f"Run 2 Agent: {res2.agent}")
        print(f"Run 2 Model: {res2.model}")
        print(f"Run 2 Duration: {res2.duration_ms} ms")

        assert res2.success is True, f"Flux Run 2 failed: {res2.error}"

        spec_count_2 = db.query(ApiSpecification).filter(ApiSpecification.project_id == pid).count()
        spec2 = db.query(ApiSpecification).filter(ApiSpecification.project_id == pid).first()
        act_count_2 = db.query(AgentActivity).filter(AgentActivity.project_id == pid).count()

        print(f"\nAFTER RUN 2: Specs={spec_count_2}, Activities={act_count_2}")
        assert spec_count_2 == 1, f"ApiSpecification count must remain exactly 1! Got {spec_count_2}"
        assert spec2.id == spec1.id, "ApiSpecification ID should be preserved across upserts"
        assert spec2.api_summary == run2_payload["api_summary"], "API summary should be updated in DB"
        print(f"Updated Summary in PostgreSQL: {spec2.api_summary}")

        # -------------------------------------------------------------
        # TEST RETRIEVAL SERVICE
        # -------------------------------------------------------------
        print("\n--- TESTING GET API SPECIFICATION FOR PROJECT ---")
        retrieved = get_api_specification_for_project(pid, db)
        assert retrieved is not None
        assert retrieved.project_id == pid
        print(f"Retrieved API Specification: Style='{retrieved.api_style}', BasePath='{retrieved.base_path}', Endpoints={len(retrieved.endpoints)}")

        print("\n" + "=" * 65)
        print("ALL FLUX POSTGRESQL VERIFICATIONS PASSED SUCCESSFULLY!")
        print("=" * 65)

    finally:
        if 'flux_agent' in locals() and 'orig_gen' in locals():
            flux_agent.client.generate_structured_json = orig_gen
        db.close()


if __name__ == "__main__":
    run_live_flux_verification()
