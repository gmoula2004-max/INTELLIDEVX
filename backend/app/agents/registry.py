from typing import Dict, List
from app.agents.base import BaseAgent
from app.agents.ada import AdaAgent
from app.agents.iris import IrisAgent
from app.agents.atlas import AtlasAgent
from app.agents.nova import NovaAgent
from app.agents.flux import FluxAgent
from app.agents.sentinel import SentinelAgent
from app.agents.orion import OrionAgent
from app.agents.scribe import ScribeAgent


class UnknownAgentException(Exception):
    """Raised when an unregistered agent name is requested."""
    pass


class AgentRegistry:
    """
    Central Registry for managing and discovering IntelliDevX SDLC Agents.
    Supports dynamic registration and retrieval of agent instances.
    """

    def __init__(self):
        self._agents: Dict[str, BaseAgent] = {}
        # Automatically register verified agents
        self.register(AdaAgent())
        self.register(IrisAgent())
        self.register(AtlasAgent())
        self.register(NovaAgent())
        self.register(FluxAgent())
        self.register(SentinelAgent())
        self.register(OrionAgent())
        self.register(ScribeAgent())




    def register(self, agent: BaseAgent) -> None:
        """Register a new agent instance."""
        self._agents[agent.name.lower()] = agent

    def get(self, name: str) -> BaseAgent:
        """Retrieve an agent instance by name (case-insensitive)."""
        agent_key = name.strip().lower()
        if agent_key not in self._agents:
            registered_names = list(self._agents.keys())
            raise UnknownAgentException(
                f"Agent '{name}' is not registered. Currently available agents: {registered_names}"
            )
        return self._agents[agent_key]

    def is_registered(self, name: str) -> bool:
        """Check if an agent is registered."""
        return name.strip().lower() in self._agents

    def list_agents(self) -> List[Dict[str, str]]:
        """List metadata for all currently registered agents."""
        return [
            {
                "name": agent.name,
                "role": agent.role,
                "description": agent.description,
                "version": agent.version
            }
            for agent in self._agents.values()
        ]


# Global singleton registry
agent_registry = AgentRegistry()
