/**
 * Canonical Domain Blueprint TypeScript Definitions.
 * Mirrors backend Pydantic models from backend/app/schemas/blueprint.py.
 */

export interface BlueprintActor {
  id: string;
  name: string;
  description: string;
  type: 'human' | 'system' | 'external' | 'administrative';
  source?: string;
  confidence?: number;
}

export interface BlueprintGoal {
  id: string;
  name: string;
  description: string;
  source?: string;
  confidence?: number;
}

export interface BlueprintModule {
  id: string;
  name: string;
  description: string;
  responsibilities: string[];
  source?: string;
  confidence?: number;
}

export interface BlueprintEntityAttribute {
  name: string;
  type: string;
  required: boolean;
  description?: string;
}

export interface BlueprintEntity {
  id: string;
  name: string;
  description: string;
  attributes: BlueprintEntityAttribute[];
  source?: string;
  confidence?: number;
}

export interface BlueprintRelationship {
  id: string;
  from_entity: string;
  to_entity: string;
  relationship: string;
  cardinality: '1:1' | '1:N' | 'N:1' | 'M:N';
  description?: string;
  source?: string;
  confidence?: number;
}

export interface BlueprintWorkflow {
  id: string;
  name: string;
  description: string;
  actor: string;
  steps: string[];
  source?: string;
  confidence?: number;
}

export interface BlueprintBusinessRule {
  id: string;
  rule: string;
  description: string;
  source?: string;
  confidence?: number;
}

export interface BlueprintConstraint {
  id: string;
  constraint: string;
  description: string;
  source?: string;
  confidence?: number;
}

export interface DomainBlueprint {
  project_id?: string;
  problem_statement?: string;
  domain: string;
  domain_description: string;
  actors: BlueprintActor[];
  goals: BlueprintGoal[];
  modules: BlueprintModule[];
  entities: BlueprintEntity[];
  relationships: BlueprintRelationship[];
  workflows: BlueprintWorkflow[];
  business_rules: BlueprintBusinessRule[];
  constraints: BlueprintConstraint[];
}

export interface BlueprintValidationResult {
  is_valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface BlueprintResponse {
  blueprint: DomainBlueprint;
  validation?: BlueprintValidationResult;
  generation_source?: string;
  generation_duration_ms?: number;
}
