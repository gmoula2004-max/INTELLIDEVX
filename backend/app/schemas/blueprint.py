"""
Canonical Domain Blueprint Schema for IntelliDevX Multi-Agent Framework.
Provides strongly typed Pydantic models for domain-independent representation
of arbitrary software problem statements.
"""

from typing import List, Optional, Literal
from pydantic import BaseModel, Field


class Actor(BaseModel):
    id: str = Field(..., description="Stable identifier, e.g. ACT-001")
    name: str = Field(..., min_length=1, description="Actor role or persona name")
    description: str = Field(..., description="Actor role description and operational purpose")
    type: Literal["human", "system", "external", "administrative"] = Field(
        default="human",
        description="Classification of the actor"
    )
    source: str = Field(default="blueprint_synthesizer", description="Provenance of this actor")
    confidence: float = Field(default=1.0, ge=0.0, le=1.0, description="Extraction confidence score")


class Goal(BaseModel):
    id: str = Field(..., description="Stable identifier, e.g. GOL-001")
    name: str = Field(..., min_length=1, description="Concise goal or objective title")
    description: str = Field(..., description="Detailed description of business/system goal")
    source: str = Field(default="blueprint_synthesizer", description="Provenance of this goal")
    confidence: float = Field(default=1.0, ge=0.0, le=1.0, description="Extraction confidence score")


class Module(BaseModel):
    id: str = Field(..., description="Stable identifier, e.g. MOD-001")
    name: str = Field(..., min_length=1, description="Functional module or subsystem name")
    description: str = Field(..., description="Module boundary and functional scope")
    responsibilities: List[str] = Field(default_factory=list, description="Key operational responsibilities")
    source: str = Field(default="blueprint_synthesizer", description="Provenance of this module")
    confidence: float = Field(default=1.0, ge=0.0, le=1.0, description="Extraction confidence score")


class EntityAttribute(BaseModel):
    name: str = Field(..., description="Attribute name in snake_case")
    type: str = Field(default="string", description="Logical data type (string, integer, boolean, datetime, uuid, float)")
    required: bool = Field(default=True, description="Whether attribute is mandatory")
    description: Optional[str] = Field(default=None, description="Attribute meaning")


class Entity(BaseModel):
    id: str = Field(..., description="Stable identifier, e.g. ENT-001")
    name: str = Field(..., min_length=1, description="Singular entity name in TitleCase, e.g. Order, Patient")
    description: str = Field(..., description="Entity purpose in business domain")
    attributes: List[EntityAttribute] = Field(default_factory=list, description="Core domain attributes")
    source: str = Field(default="blueprint_synthesizer", description="Provenance of this entity")
    confidence: float = Field(default=1.0, ge=0.0, le=1.0, description="Extraction confidence score")


class Relationship(BaseModel):
    id: str = Field(..., description="Stable identifier, e.g. REL-001")
    from_entity: str = Field(..., description="Source entity name")
    to_entity: str = Field(..., description="Target entity name")
    relationship: str = Field(..., description="Semantic verb or link phrase, e.g. 'places', 'manages'")
    cardinality: Literal["1:1", "1:N", "N:1", "M:N"] = Field(default="1:N", description="Relationship cardinality")
    description: str = Field(..., description="Domain rationale for the relationship")
    source: str = Field(default="blueprint_synthesizer", description="Provenance of this relationship")
    confidence: float = Field(default=1.0, ge=0.0, le=1.0, description="Extraction confidence score")


class Workflow(BaseModel):
    id: str = Field(..., description="Stable identifier, e.g. WF-001")
    name: str = Field(..., min_length=1, description="Workflow journey title")
    description: str = Field(..., description="Summary of end-to-end user/system flow")
    actor: str = Field(..., description="Primary actor executing or initiating this workflow")
    steps: List[str] = Field(..., min_length=1, description="Sequential actions in the journey")
    source: str = Field(default="blueprint_synthesizer", description="Provenance of this workflow")
    confidence: float = Field(default=1.0, ge=0.0, le=1.0, description="Extraction confidence score")


class BusinessRule(BaseModel):
    id: str = Field(..., description="Stable identifier, e.g. BR-001")
    rule: str = Field(..., min_length=1, description="Concise rule statement or constraint invariant")
    description: str = Field(..., description="Elaboration, validation policy, or enforcement trigger")
    source: str = Field(default="blueprint_synthesizer", description="Provenance of this rule")
    confidence: float = Field(default=1.0, ge=0.0, le=1.0, description="Extraction confidence score")


class Constraint(BaseModel):
    id: str = Field(..., description="Stable identifier, e.g. CON-001")
    constraint: str = Field(..., min_length=1, description="Concise architectural, security, or regulatory constraint")
    description: str = Field(..., description="Elaboration and enforcement standard")
    source: str = Field(default="blueprint_synthesizer", description="Provenance of this constraint")
    confidence: float = Field(default=1.0, ge=0.0, le=1.0, description="Extraction confidence score")


class DomainBlueprint(BaseModel):
    """
    The Canonical Domain Blueprint representing the user's software problem statement.
    Transported through ProjectState and shared with downstream agents.
    """
    project_id: Optional[str] = Field(default=None, description="UUID string of associated project")
    problem_statement: str = Field(..., min_length=5, description="Raw or cleaned user problem statement")
    domain: str = Field(..., min_length=1, description="Classified business domain, e.g. 'Healthcare', 'E-Commerce'")
    domain_description: str = Field(..., description="High-level narrative of the solution scope")
    actors: List[Actor] = Field(..., min_length=1, description="Extracted domain actors")
    goals: List[Goal] = Field(..., min_length=1, description="System goals")
    modules: List[Module] = Field(..., min_length=1, description="Functional modules")
    entities: List[Entity] = Field(..., min_length=1, description="Core domain entities")
    relationships: List[Relationship] = Field(default_factory=list, description="Entity relationships")
    workflows: List[Workflow] = Field(..., min_length=1, description="Operational workflows")
    business_rules: List[BusinessRule] = Field(default_factory=list, description="Domain invariants")
    constraints: List[Constraint] = Field(default_factory=list, description="System constraints")


class BlueprintValidationResult(BaseModel):
    is_valid: bool = Field(..., description="Whether blueprint satisfies all integrity rules")
    errors: List[str] = Field(default_factory=list, description="Critical integrity errors")
    warnings: List[str] = Field(default_factory=list, description="Non-critical quality warnings")


class BlueprintResponse(BaseModel):
    blueprint: DomainBlueprint
    validation: BlueprintValidationResult
    generation_source: str = Field(..., description="'gemini' or 'nlp_fallback'")
    generation_duration_ms: float = Field(default=0.0)
