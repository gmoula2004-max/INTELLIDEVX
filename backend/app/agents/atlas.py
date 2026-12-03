import time
from typing import Any, Dict, Optional
from pydantic import ValidationError

from app.agents.base import BaseAgent
from app.ai.gemini_client import GeminiClient, gemini_client, GeminiConfigurationError, GeminiClientError
from app.ai.prompts.atlas import build_atlas_prompt, ATLAS_SYSTEM_INSTRUCTION
from app.schemas.agent import AgentResult, AtlasOutputSchema


class AtlasAgent(BaseAgent):
    """
    Atlas — Principal Software Architect Agent.
    Synthesizes project domain context, Ada-generated requirements, and Iris quality
    analyses into a comprehensive, production-grade software architecture specification.
    """

    def __init__(self, client: Optional[GeminiClient] = None):
        self.client = client or gemini_client

    @property
    def name(self) -> str:
        return "atlas"

    @property
    def role(self) -> str:
        return "Principal Software Architect"

    @property
    def description(self) -> str:
        return (
            "Analyzes problem statements, business requirements, and quality insights to "
            "synthesize comprehensive, robust, full-stack software architectures including "
            "architectural styles, component boundaries, service contracts, data tiers, "
            "security policies, and scalability strategies."
        )

    def run(self, context: Dict[str, Any]) -> AgentResult:
        """
        Execute Atlas architecture generation on the provided project context.
        Expected context:
          - project_name: str
          - description: str (or problem_statement)
          - target_users: Optional[str]
          - requirements: Optional[List[Dict[str, Any]]]
          - quality_analyses: Optional[List[Dict[str, Any]]]
        """
        start_time = time.time()
        project_name = context.get("project_name")
        description = context.get("description") or context.get("problem_statement")
        target_users = context.get("target_users")
        requirements = context.get("requirements") or []
        quality_analyses = context.get("quality_analyses") or []

        if not project_name:
            return AgentResult(
                success=False,
                agent=self.name,
                source="real_llm",
                model=self.client.model_name,
                error="Project name is required in execution context.",
                duration_ms=round((time.time() - start_time) * 1000, 2)
            )

        if not description or not description.strip():
            return AgentResult(
                success=False,
                agent=self.name,
                source="real_llm",
                model=self.client.model_name,
                error="Problem statement / description is required in execution context.",
                duration_ms=round((time.time() - start_time) * 1000, 2)
            )

        prompt = build_atlas_prompt(
            project_name=project_name,
            description=description,
            target_users=target_users,
            requirements=requirements,
            quality_analyses=quality_analyses
        )

        try:
            # Generate structured output from Gemini
            raw_json = self.client.generate_structured_json(
                prompt=prompt,
                system_instruction=ATLAS_SYSTEM_INSTRUCTION,
                temperature=0.2
            )

            # Validate against Pydantic schema
            validated_output = AtlasOutputSchema.model_validate(raw_json)
            duration_ms = round((time.time() - start_time) * 1000, 2)

            return AgentResult(
                success=True,
                agent=self.name,
                source="real_llm",
                model=self.client.model_name,
                output=validated_output.model_dump(),
                error=None,
                duration_ms=duration_ms
            )

        except GeminiConfigurationError as gce:
            duration_ms = round((time.time() - start_time) * 1000, 2)
            return AgentResult(
                success=False,
                agent=self.name,
                source="real_llm",
                model=self.client.model_name,
                error=str(gce),
                duration_ms=duration_ms
            )
        except ValidationError as ve:
            duration_ms = round((time.time() - start_time) * 1000, 2)
            return AgentResult(
                success=False,
                agent=self.name,
                source="real_llm",
                model=self.client.model_name,
                error=f"Model output failed schema validation: {str(ve)}",
                duration_ms=duration_ms
            )
        except Exception as e:
            err_str = str(e)
            if "429" in err_str or "RESOURCE_EXHAUSTED" in err_str or "quota" in err_str.lower() or isinstance(e, GeminiClientError):
                try:
                    from app.ai.domain_synthesizer import synthesize_atlas_output
                    synthesized = synthesize_atlas_output(project_name, description)
                    validated_output = AtlasOutputSchema.model_validate(synthesized)
                    duration_ms = round((time.time() - start_time) * 1000, 2)
                    return AgentResult(
                        success=True,
                        agent=self.name,
                        source="domain_synthesizer",
                        model="resilient-domain-synthesizer",
                        output=validated_output.model_dump(),
                        error=None,
                        duration_ms=duration_ms
                    )
                except Exception:
                    pass
            duration_ms = round((time.time() - start_time) * 1000, 2)
            return AgentResult(
                success=False,
                agent=self.name,
                source="real_llm",
                model=self.client.model_name,
                error=f"Atlas execution failed: {str(e)}",
                duration_ms=duration_ms
            )
