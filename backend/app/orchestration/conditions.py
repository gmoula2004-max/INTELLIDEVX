"""
Conditional Edge Routing Logic for IntelliDevX LangGraph SDLC Orchestration.
"""

from typing import Literal
from app.orchestration.state import ProjectState


def check_agent_success(state: ProjectState) -> Literal["continue", "failed"]:
    """
    Evaluates whether the preceding agent succeeded.
    If the workflow status is 'failed', execution routes directly to END.
    """
    if state.get("workflow_status") == "failed":
        return "failed"
    return "continue"


def evaluate_quality_and_revisions(
    state: ProjectState
) -> Literal["pass", "revise", "failed", "blocked"]:
    """
    Evaluates requirement quality after Iris execution against the configured threshold.

    Outcomes:
    - 'failed': Iris execution itself failed.
    - 'pass': Quality score >= threshold -> Proceed to Atlas.
    - 'revise': Quality score < threshold and revisions < max_revisions -> Loop back to Ada.
    - 'blocked': Quality score < threshold and revisions >= max_revisions -> Safe failure stop.
    """
    if state.get("workflow_status") == "failed":
        return "failed"

    quality_score = state.get("quality_score")
    if quality_score is None:
        return "failed"

    threshold = state.get("quality_threshold", 80.0)
    revision_count = state.get("revision_count", 0)
    max_revisions = state.get("max_revisions", 2)

    if quality_score >= threshold:
        return "pass"

    if revision_count < max_revisions:
        return "revise"

    return "blocked"
