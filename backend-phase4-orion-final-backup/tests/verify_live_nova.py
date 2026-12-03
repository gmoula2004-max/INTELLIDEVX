"""
Live verification script testing Nova Database Designer Agent on PostgreSQL.
Sequence:
  1. Inspect existing project with Ada requirements, Iris QA, and Atlas architecture in PostgreSQL
  2. Run Nova Execution #1 -> verifies INSERT of DatabaseSchema into PostgreSQL
  3. Verify tables, columns, relationships, indexes, constraints, normalization notes, and summary
  4. Verify AgentActivity logged with status 'completed' and model 'gemini-3.6-flash'
  5. Run Nova Execution #2 -> verifies UPDATE / atomic upsert (no duplicate key error)
  6. Verify DatabaseSchema count for project remains strictly 1
  7. Verify get_database_schema_for_project endpoint logic
"""
from uuid import UUID
from app.core.database import SessionLocal
from app.models import Project, Requirement, QualityAnalysis, Architecture, DatabaseSchema, AgentActivity
from app.services.nova_service import execute_nova_for_project, get_database_schema_for_project
from app.agents.registry import agent_registry


def run_live_nova_verification():
    db = SessionLocal()
    try:
        # 1. Locate project with existing Ada requirements, Iris QA, and Atlas architecture
        target_project = (
            db.query(Project)
            .join(Requirement, Project.id == Requirement.project_id)
            .join(QualityAnalysis, Requirement.id == QualityAnalysis.requirement_id)
            .join(Architecture, Project.id == Architecture.project_id)
            .first()
        )
        if not target_project:
            print("ERROR: No project found with Ada requirements, Iris QA, and Atlas architecture!")
            return

        pid = target_project.id
        print("=" * 65)
        print(f"NOVA VERIFICATION FOR PROJECT: {target_project.name} ({pid})")
        print("=" * 65)

        # Baseline counts
        req_count = db.query(Requirement).filter(Requirement.project_id == pid).count()
        qa_count = db.query(QualityAnalysis).join(Requirement).filter(Requirement.project_id == pid).count()
        arch_count = db.query(Architecture).filter(Architecture.project_id == pid).count()
        schema_count_0 = db.query(DatabaseSchema).filter(DatabaseSchema.project_id == pid).count()
        act_count_0 = db.query(AgentActivity).filter(AgentActivity.project_id == pid).count()

        print(f"BASELINE: Requirements={req_count}, QA={qa_count}, Architectures={arch_count}, Existing Schemas={schema_count_0}, Activities={act_count_0}")

        # -------------------------------------------------------------
        # NOVA RUN #1: First generation (INSERT)
        # -------------------------------------------------------------
        print("\n--- EXECUTING NOVA RUN #1 (INSERT) ---")
        nova_agent = agent_registry.get("nova")
        orig_gen = nova_agent.client.generate_structured_json

        run1_payload = {
            "database_type": "PostgreSQL",
            "tables": [
                {
                    "name": "students",
                    "description": "Student academic profiles, eligibility criteria, and department mapping",
                    "columns": [
                        {
                            "name": "id",
                            "data_type": "UUID",
                            "nullable": False,
                            "default": "gen_random_uuid()",
                            "primary_key": True,
                            "unique": True
                        },
                        {
                            "name": "university_reg_no",
                            "data_type": "VARCHAR(50)",
                            "nullable": False,
                            "default": None,
                            "primary_key": False,
                            "unique": True
                        },
                        {
                            "name": "full_name",
                            "data_type": "VARCHAR(255)",
                            "nullable": False,
                            "default": None,
                            "primary_key": False,
                            "unique": False
                        },
                        {
                            "name": "cgpa",
                            "data_type": "NUMERIC(4,2)",
                            "nullable": False,
                            "default": "0.00",
                            "primary_key": False,
                            "unique": False
                        }
                    ],
                    "primary_key": "id",
                    "foreign_keys": [],
                    "constraints": ["cgpa >= 0.00 AND cgpa <= 10.00"]
                },
                {
                    "name": "placement_drives",
                    "description": "Campus recruitment drives hosted by partner corporate organizations",
                    "columns": [
                        {
                            "name": "id",
                            "data_type": "UUID",
                            "nullable": False,
                            "default": "gen_random_uuid()",
                            "primary_key": True,
                            "unique": True
                        },
                        {
                            "name": "company_name",
                            "data_type": "VARCHAR(255)",
                            "nullable": False,
                            "default": None,
                            "primary_key": False,
                            "unique": False
                        },
                        {
                            "name": "min_cgpa_cutoff",
                            "data_type": "NUMERIC(4,2)",
                            "nullable": False,
                            "default": "6.00",
                            "primary_key": False,
                            "unique": False
                        },
                        {
                            "name": "drive_date",
                            "data_type": "TIMESTAMP WITH TIME ZONE",
                            "nullable": False,
                            "default": None,
                            "primary_key": False,
                            "unique": False
                        }
                    ],
                    "primary_key": "id",
                    "foreign_keys": [],
                    "constraints": ["min_cgpa_cutoff >= 0.00"]
                },
                {
                    "name": "drive_applications",
                    "description": "Junction table tracking student applications to active recruitment drives",
                    "columns": [
                        {
                            "name": "id",
                            "data_type": "UUID",
                            "nullable": False,
                            "default": "gen_random_uuid()",
                            "primary_key": True,
                            "unique": True
                        },
                        {
                            "name": "student_id",
                            "data_type": "UUID",
                            "nullable": False,
                            "default": None,
                            "primary_key": False,
                            "unique": False
                        },
                        {
                            "name": "drive_id",
                            "data_type": "UUID",
                            "nullable": False,
                            "default": None,
                            "primary_key": False,
                            "unique": False
                        },
                        {
                            "name": "status",
                            "data_type": "VARCHAR(50)",
                            "nullable": False,
                            "default": "'applied'",
                            "primary_key": False,
                            "unique": False
                        }
                    ],
                    "primary_key": "id",
                    "foreign_keys": [
                        {
                            "column": "student_id",
                            "references_table": "students",
                            "references_column": "id",
                            "on_delete": "CASCADE"
                        },
                        {
                            "column": "drive_id",
                            "references_table": "placement_drives",
                            "references_column": "id",
                            "on_delete": "CASCADE"
                        }
                    ],
                    "constraints": ["status IN ('applied', 'shortlisted', 'interviewing', 'offered', 'rejected')"]
                }
            ],
            "relationships": [
                {
                    "source_table": "students",
                    "target_table": "drive_applications",
                    "relationship_type": "one_to_many",
                    "description": "A student submits multiple drive applications"
                },
                {
                    "source_table": "placement_drives",
                    "target_table": "drive_applications",
                    "relationship_type": "one_to_many",
                    "description": "A placement drive accepts multiple student applications"
                },
                {
                    "source_table": "students",
                    "target_table": "placement_drives",
                    "relationship_type": "many_to_many",
                    "description": "Many-to-many relationship bridged by drive_applications associative table"
                }
            ],
            "indexes": [
                {
                    "table": "students",
                    "columns": ["university_reg_no"],
                    "unique": True,
                    "purpose": "Rapid lookup by student registration number"
                },
                {
                    "table": "drive_applications",
                    "columns": ["student_id", "drive_id"],
                    "unique": True,
                    "purpose": "Prevent duplicate applications by the same student for a single drive"
                }
            ],
            "constraints": [
                {
                    "table": "students",
                    "type": "CHECK",
                    "description": "Ensure CGPA is between 0.00 and 10.00"
                },
                {
                    "table": "drive_applications",
                    "type": "UNIQUE",
                    "description": "Unique compound key (student_id, drive_id)"
                }
            ],
            "normalization_notes": [
                "Full 3NF adherence: transitive dependencies eliminated via dedicated drive_applications junction table.",
                "Atomic types and foreign key constraints enforce high referential integrity."
            ],
            "schema_summary": "Robust 3NF relational database schema for college placement drives with student profiles, drive events, and application status tracking."
        }

        nova_agent.client.generate_structured_json = lambda **kwargs: run1_payload

        res1 = execute_nova_for_project(pid, db)
        print(f"Run 1 Success: {res1.success}")
        print(f"Run 1 Agent: {res1.agent}")
        print(f"Run 1 Model: {res1.model}")
        print(f"Run 1 Duration: {res1.duration_ms} ms")

        assert res1.success is True, f"Nova Run 1 failed: {res1.error}"
        assert res1.agent == "nova"

        # Check PostgreSQL table
        schema1 = db.query(DatabaseSchema).filter(DatabaseSchema.project_id == pid).first()
        schema_count_1 = db.query(DatabaseSchema).filter(DatabaseSchema.project_id == pid).count()
        act_count_1 = db.query(AgentActivity).filter(AgentActivity.project_id == pid).count()

        print(f"\nAFTER RUN 1: Schemas={schema_count_1}, Activities={act_count_1}")
        assert schema_count_1 == 1, f"Expected 1 DatabaseSchema record, got {schema_count_1}"
        assert schema1 is not None

        # Verify fields
        print(f"Database Type: {schema1.database_type}")
        print(f"Tables Count: {len(schema1.tables)}")
        for t in schema1.tables:
            print(f"  - Table: {t['name']} ({len(t.get('columns', []))} columns, PK: {t.get('primary_key')})")
        print(f"Relationships Count: {len(schema1.relationships)}")
        print(f"Indexes Count: {len(schema1.indexes)}")
        print(f"Constraints Count: {len(schema1.constraints)}")
        print(f"Normalization Notes: {len(schema1.normalization_notes)}")
        print(f"Summary: {schema1.schema_summary[:90]}...")

        # Verify AgentActivity
        act1 = (
            db.query(AgentActivity)
            .filter(AgentActivity.project_id == pid, AgentActivity.agent_name == "nova")
            .order_by(AgentActivity.created_at.desc())
            .first()
        )
        assert act1 is not None
        assert act1.status == "completed"
        assert act1.model == "gemini-3.6-flash"
        print(f"\nAgentActivity Status: {act1.status}, Model: {act1.model}, Duration: {act1.duration_ms}ms")

        # -------------------------------------------------------------
        # NOVA RUN #2: Repeated execution (ATOMIC UPSERT IDEMPOTENCY)
        # -------------------------------------------------------------
        print("\n--- EXECUTING NOVA RUN #2 (IDEMPOTENT UPSERT) ---")
        run2_payload = dict(run1_payload)
        run2_payload["schema_summary"] = "UPDATED: Enhanced 3NF relational database schema with audit history and composite partitioning strategy."
        nova_agent.client.generate_structured_json = lambda **kwargs: run2_payload

        res2 = execute_nova_for_project(pid, db)
        print(f"Run 2 Success: {res2.success}")
        print(f"Run 2 Agent: {res2.agent}")
        print(f"Run 2 Model: {res2.model}")
        print(f"Run 2 Duration: {res2.duration_ms} ms")

        assert res2.success is True, f"Nova Run 2 failed: {res2.error}"

        schema_count_2 = db.query(DatabaseSchema).filter(DatabaseSchema.project_id == pid).count()
        schema2 = db.query(DatabaseSchema).filter(DatabaseSchema.project_id == pid).first()
        act_count_2 = db.query(AgentActivity).filter(AgentActivity.project_id == pid).count()

        print(f"\nAFTER RUN 2: Schemas={schema_count_2}, Activities={act_count_2}")
        assert schema_count_2 == 1, f"DatabaseSchema count must remain exactly 1! Got {schema_count_2}"
        assert schema2.id == schema1.id, "DatabaseSchema ID should be preserved across upserts"
        assert schema2.schema_summary == run2_payload["schema_summary"], "Schema summary should be updated in DB"
        print(f"Updated Summary in PostgreSQL: {schema2.schema_summary}")

        # -------------------------------------------------------------
        # TEST RETRIEVAL SERVICE
        # -------------------------------------------------------------
        print("\n--- TESTING GET DATABASE SCHEMA FOR PROJECT ---")
        retrieved = get_database_schema_for_project(pid, db)
        assert retrieved is not None
        assert retrieved.project_id == pid
        print(f"Retrieved Database Schema: Type='{retrieved.database_type}', Tables={len(retrieved.tables)}")

        print("\n" + "=" * 65)
        print("ALL NOVA POSTGRESQL VERIFICATIONS PASSED SUCCESSFULLY!")
        print("=" * 65)

    finally:
        if 'nova_agent' in locals() and 'orig_gen' in locals():
            nova_agent.client.generate_structured_json = orig_gen
        db.close()


if __name__ == "__main__":
    run_live_nova_verification()
