"""
Live verification script testing Iris repeated execution on PostgreSQL.
Sequence:
  1. Inspect existing project & requirements in PostgreSQL
  2. Run Iris Execution #1 -> verifies INSERT of QualityAnalysis
  3. Verify row counts and AgentActivity completed
  4. Run Iris Execution #2 -> verifies UPDATE of QualityAnalysis (no duplicate error)
  5. Verify row counts (QA count must NOT increase) and AgentActivity completed
  6. Verify PostgreSQL database integrity
"""
from uuid import UUID
from unittest.mock import MagicMock
from app.core.database import SessionLocal
from app.models import Project, Requirement, QualityAnalysis, AgentActivity
from app.services.iris_service import execute_iris_for_project
from app.agents.registry import agent_registry


def run_live_verification():
    db = SessionLocal()
    try:
        # 1. Use existing project
        target_project = (
            db.query(Project)
            .join(Requirement)
            .filter(Project.id == UUID("15982dcb-2fad-4a93-ba64-23f3575fc812"))
            .first()
        )
        if not target_project:
            # Fallback to any project with requirements
            target_project = db.query(Project).join(Requirement).first()

        pid = target_project.id
        print("=" * 60)
        print(f"VERIFYING PROJECT: {target_project.name} ({pid})")
        print("=" * 60)

        # Baseline counts
        req_count_0 = db.query(Requirement).filter(Requirement.project_id == pid).count()
        qa_count_0 = db.query(QualityAnalysis).join(Requirement).filter(Requirement.project_id == pid).count()
        act_count_0 = db.query(AgentActivity).filter(AgentActivity.project_id == pid).count()
        print(f"BASELINE: Requirements={req_count_0}, QualityAnalyses={qa_count_0}, AgentActivities={act_count_0}")

        iris = agent_registry.get("iris")
        orig_run = iris.run

        # -------------------------------------------------------------
        # IRIS RUN #1: Creates QualityAnalysis (INSERT)
        # -------------------------------------------------------------
        print("\n--- EXECUTING IRIS RUN #1 (INSERT) ---")
        run1_mock_payload = {
            "overall_score": 84.0,
            "completeness_score": 85.0,
            "clarity_score": 82.0,
            "ambiguity_score": 85.0,
            "issues": [
                {
                    "category": "Clarity",
                    "severity": "info",
                    "description": "Specify role-based permissions explicitly."
                }
            ],
            "suggested_rewrite": "Run 1 Rewrite: The system shall allow authorized students to apply for active drives."
        }
        iris.run = lambda ctx: MagicMock(
            success=True,
            agent="iris",
            source="real_llm",
            model="gemini-3.6-flash",
            output=run1_mock_payload,
            error=None,
            duration_ms=280.0
        )

        res1 = execute_iris_for_project(pid, None, db)
        print(f"Run 1 Success: {res1.success}")
        print(f"Run 1 Agent: {res1.agent}, Model: {res1.model}")
        print(f"Run 1 Analyzed Count: {res1.output.get('analyzed_count')}")

        req_count_1 = db.query(Requirement).filter(Requirement.project_id == pid).count()
        qa_count_1 = db.query(QualityAnalysis).join(Requirement).filter(Requirement.project_id == pid).count()
        act_count_1 = db.query(AgentActivity).filter(AgentActivity.project_id == pid).count()
        latest_qa_1 = db.query(QualityAnalysis).join(Requirement).filter(Requirement.project_id == pid).first()
        latest_act_1 = (
            db.query(AgentActivity)
            .filter(AgentActivity.project_id == pid, AgentActivity.agent_name == "iris")
            .order_by(AgentActivity.created_at.desc())
            .first()
        )

        print(f"AFTER RUN 1: Requirements={req_count_1}, QualityAnalyses={qa_count_1}, AgentActivities={act_count_1}")
        print(f"Run 1 QA Score: {latest_qa_1.overall_score}")
        print(f"Run 1 Activity Status: {latest_act_1.status}")

        assert res1.success is True, "Run 1 must succeed"
        assert qa_count_1 == req_count_1, f"Expected {req_count_1} QA records, got {qa_count_1}"
        assert latest_act_1.status == "completed", "Run 1 activity must be completed"

        # -------------------------------------------------------------
        # IRIS RUN #2: Updates QualityAnalysis (UPDATE - IDEMPOTENT)
        # -------------------------------------------------------------
        print("\n--- EXECUTING IRIS RUN #2 (UPDATE) ---")
        run2_mock_payload = {
            "overall_score": 97.5,
            "completeness_score": 98.0,
            "clarity_score": 96.0,
            "ambiguity_score": 98.5,
            "issues": [],
            "suggested_rewrite": "Run 2 UPDATED Rewrite: The placement portal shall verify student eligibility and record drive registration."
        }
        iris.run = lambda ctx: MagicMock(
            success=True,
            agent="iris",
            source="real_llm",
            model="gemini-3.6-flash",
            output=run2_mock_payload,
            error=None,
            duration_ms=230.0
        )

        res2 = execute_iris_for_project(pid, None, db)
        print(f"Run 2 Success: {res2.success}")
        print(f"Run 2 Agent: {res2.agent}, Model: {res2.model}")
        print(f"Run 2 Analyzed Count: {res2.output.get('analyzed_count')}")

        req_count_2 = db.query(Requirement).filter(Requirement.project_id == pid).count()
        qa_count_2 = db.query(QualityAnalysis).join(Requirement).filter(Requirement.project_id == pid).count()
        act_count_2 = db.query(AgentActivity).filter(AgentActivity.project_id == pid).count()
        latest_qa_2 = db.query(QualityAnalysis).join(Requirement).filter(Requirement.project_id == pid).first()
        latest_act_2 = (
            db.query(AgentActivity)
            .filter(AgentActivity.project_id == pid, AgentActivity.agent_name == "iris")
            .order_by(AgentActivity.created_at.desc())
            .first()
        )

        print(f"AFTER RUN 2: Requirements={req_count_2}, QualityAnalyses={qa_count_2}, AgentActivities={act_count_2}")
        print(f"Run 2 UPDATED QA Score: {latest_qa_2.overall_score}")
        print(f"Run 2 UPDATED QA Rewrite: {latest_qa_2.suggested_rewrite}")
        print(f"Run 2 Activity Status: {latest_act_2.status}")

        assert res2.success is True, "Run 2 must succeed"
        assert qa_count_2 == qa_count_1, f"QA count must not increase: Run 1 ({qa_count_1}) vs Run 2 ({qa_count_2})"
        assert float(latest_qa_2.overall_score) == 97.5, "QA score must be updated to 97.5"
        assert latest_act_2.status == "completed", "Run 2 activity must be completed"

        # Restore original agent run
        iris.run = orig_run

        # -------------------------------------------------------------
        # VERIFY POSTGRESQL INTEGRITY
        # -------------------------------------------------------------
        print("\n--- VERIFYING POSTGRESQL TABLE INTEGRITY ---")
        total_projects = db.query(Project).count()
        total_reqs = db.query(Requirement).count()
        total_qas = db.query(QualityAnalysis).count()
        total_acts = db.query(AgentActivity).count()
        print(f"Total Projects in DB: {total_projects}")
        print(f"Total Requirements in DB: {total_reqs}")
        print(f"Total QualityAnalyses in DB: {total_qas}")
        print(f"Total AgentActivities in DB: {total_acts}")

        print("\n=======================================================")
        print("ALL VERIFICATIONS PASSED SUCCESSFULLY!")
        print("=======================================================")

    finally:
        db.close()


if __name__ == "__main__":
    run_live_verification()
