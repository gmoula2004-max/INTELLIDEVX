from abc import ABC, abstractmethod
from typing import Any, Dict, Optional
from app.schemas.agent import AgentResult


class BaseAgent(ABC):
    """
    Abstract Base Class for all IntelliDevX SDLC Agents.
    Enforces a standardized contract across all 8 specialized engineering agents.
    """

    @property
    @abstractmethod
    def name(self) -> str:
        """Unique identifier of the agent (e.g., 'ada', 'iris')."""
        pass

    @property
    @abstractmethod
    def description(self) -> str:
        """Human-readable description of the agent's role and capabilities."""
        pass

    @property
    @abstractmethod
    def role(self) -> str:
        """Formal SDLC engineering title (e.g., 'Business Analyst', 'Quality Engineer')."""
        pass

    @property
    def version(self) -> str:
        """Version of the agent logic."""
        return "1.0.0"

    @abstractmethod
    def run(self, context: Dict[str, Any]) -> AgentResult:
        """
        Execute the agent logic given an execution context dictionary.
        Must return a standardized AgentResult.
        """
        pass
