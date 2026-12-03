import pytest
from app.agents.registry import AgentRegistry, UnknownAgentException, agent_registry
from app.agents.ada import AdaAgent
from app.agents.iris import IrisAgent
from app.agents.atlas import AtlasAgent
from app.agents.nova import NovaAgent
from app.agents.flux import FluxAgent
from app.agents.sentinel import SentinelAgent
from app.agents.orion import OrionAgent
from app.agents.scribe import ScribeAgent


def test_agent_registry_initialization():
    """Verify that Ada, Iris, Atlas, Nova, Flux, Sentinel, Orion, and Scribe are automatically registered."""
    assert agent_registry.is_registered("ada")
    assert agent_registry.is_registered("iris")
    assert agent_registry.is_registered("atlas")
    assert agent_registry.is_registered("nova")
    assert agent_registry.is_registered("flux")
    assert agent_registry.is_registered("sentinel")
    assert agent_registry.is_registered("orion")
    assert agent_registry.is_registered("scribe")


def test_get_registered_agents():
    """Verify retrieving agents by case-insensitive name."""
    ada = agent_registry.get("ADA")
    assert isinstance(ada, AdaAgent)
    assert ada.name == "ada"
    assert ada.role == "Business Analyst / Requirements Engineer"

    iris = agent_registry.get("Iris")
    assert isinstance(iris, IrisAgent)
    assert iris.name == "iris"
    assert iris.role == "Requirement Quality & Ambiguity Engineer"

    atlas = agent_registry.get("Atlas")
    assert isinstance(atlas, AtlasAgent)
    assert atlas.name == "atlas"
    assert atlas.role == "Principal Software Architect"

    nova = agent_registry.get("Nova")
    assert isinstance(nova, NovaAgent)
    assert nova.name == "nova"
    assert nova.role == "Principal Database Design Engineer"

    flux = agent_registry.get("Flux")
    assert isinstance(flux, FluxAgent)
    assert flux.name == "flux"
    assert flux.role == "Principal API Design Engineer"

    sentinel = agent_registry.get("Sentinel")
    assert isinstance(sentinel, SentinelAgent)
    assert sentinel.name == "sentinel"
    assert sentinel.role == "Principal Security Reviewer"

    orion = agent_registry.get("Orion")
    assert isinstance(orion, OrionAgent)
    assert orion.name == "orion"
    assert orion.role == "Principal Project Manager and Agile Delivery Planner"

    scribe = agent_registry.get("Scribe")
    assert isinstance(scribe, ScribeAgent)
    assert scribe.name == "scribe"
    assert scribe.role == "Principal Documentation and SRS Engineer"


def test_get_unknown_agent_raises_exception():
    """Verify that querying an unknown agent raises UnknownAgentException."""
    with pytest.raises(UnknownAgentException) as exc_info:
        agent_registry.get("quantum_architect")
    assert "is not registered" in str(exc_info.value)


def test_list_agents():
    """Verify listing all active registered agents and their metadata."""
    agents = agent_registry.list_agents()
    assert len(agents) >= 8
    names = [a["name"] for a in agents]
    assert "ada" in names
    assert "iris" in names
    assert "atlas" in names
    assert "nova" in names
    assert "flux" in names
    assert "sentinel" in names
    assert "orion" in names
    assert "scribe" in names




