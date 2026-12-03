"""
LangGraph SDLC Workflow Graph Builder.
Coordinates Ada, Iris, Atlas, Nova, Flux, Sentinel, Orion, and Scribe.
"""

from langgraph.graph import StateGraph, START, END

from app.orchestration.state import ProjectState
from app.orchestration.nodes import (
    ada_node,
    iris_node,
    quality_failure_node,
    atlas_node,
    nova_node,
    flux_node,
    sentinel_node,
    orion_node,
    scribe_node,
)
from app.orchestration.conditions import (
    check_agent_success,
    evaluate_quality_and_revisions,
)


def build_sdlc_graph():
    """
    Constructs and compiles the full IntelliDevX SDLC multi-agent state graph.
    
    Flow:
        START -> Ada -> Iris -> [Quality Gate]
                                  |-- (pass) ----> Atlas -> Nova -> Flux -> Sentinel -> Orion -> Scribe -> END
                                  |-- (revise) --> Ada (up to MAX_REQUIREMENT_REVISIONS)
                                  |-- (blocked) -> quality_failure -> END
                                  +-- (failed) --> END
    """
    builder = StateGraph(ProjectState)

    # 1. Add agent and control nodes
    builder.add_node("ada", ada_node)
    builder.add_node("iris", iris_node)
    builder.add_node("quality_failure", quality_failure_node)
    builder.add_node("atlas", atlas_node)
    builder.add_node("nova", nova_node)
    builder.add_node("flux", flux_node)
    builder.add_node("sentinel", sentinel_node)
    builder.add_node("orion", orion_node)
    builder.add_node("scribe", scribe_node)

    # 2. Add edges & conditional gates
    builder.add_edge(START, "ada")

    # Ada -> Iris or Failure
    builder.add_conditional_edges(
        "ada",
        check_agent_success,
        {
            "continue": "iris",
            "failed": END
        }
    )

    # Iris -> Quality Gate: Loop back to Ada, proceed to Atlas, or halt
    builder.add_conditional_edges(
        "iris",
        evaluate_quality_and_revisions,
        {
            "pass": "atlas",
            "revise": "ada",
            "blocked": "quality_failure",
            "failed": END
        }
    )

    builder.add_edge("quality_failure", END)

    # Atlas -> Nova or Failure
    builder.add_conditional_edges(
        "atlas",
        check_agent_success,
        {
            "continue": "nova",
            "failed": END
        }
    )

    # Nova -> Flux or Failure
    builder.add_conditional_edges(
        "nova",
        check_agent_success,
        {
            "continue": "flux",
            "failed": END
        }
    )

    # Flux -> Sentinel or Failure
    builder.add_conditional_edges(
        "flux",
        check_agent_success,
        {
            "continue": "sentinel",
            "failed": END
        }
    )

    # Sentinel -> Orion or Failure
    builder.add_conditional_edges(
        "sentinel",
        check_agent_success,
        {
            "continue": "orion",
            "failed": END
        }
    )

    # Orion -> Scribe or Failure
    builder.add_conditional_edges(
        "orion",
        check_agent_success,
        {
            "continue": "scribe",
            "failed": END
        }
    )

    # Scribe -> END
    builder.add_edge("scribe", END)

    return builder.compile()
