import type { DomainBlueprint } from './blueprint';

export type AgentId =
  | 'ada'
  | 'iris'
  | 'atlas'
  | 'nova'
  | 'flux'
  | 'sentinel'
  | 'orion'
  | 'scribe';

export type AgentStatus = 'idle' | 'queued' | 'running' | 'completed' | 'failed';

export type AgentSource = 'simulated' | 'real_llm' | 'real_nlp' | 'real_ml' | 'domain_synthesizer';

export type ProjectStatus = 'draft' | 'analyzing' | 'in_progress' | 'completed' | 'failed' | 'Active' | 'In Progress' | 'In Review' | 'Draft' | 'Completed' | 'Archived' | string;

export interface AgentConfig {
  id: AgentId;
  name: string;
  callSign: string;
  role: string;
  roleTitle: string;
  description: string;
  color: string;
  route: string;
  iconName: string;
  responsibilities: string[];
  expectedInputs: string[];
  expectedOutputs: string[];
  systemPromptSummary: string;
}

export interface AgentActivity {
  id: string;
  workflowRunId?: string;
  timestamp: string;
  agentId: AgentId;
  agentName: string;
  agentRole: string;
  task: string;
  detail: string;
  status: 'running' | 'completed' | 'failed';
  durationMs: number;
  source: AgentSource;
  targetRoute?: string;
  artifactsCreatedCount?: number;
}

// 1. ADA (Business Analyst) Outputs
export interface FunctionalRequirement {
  id: string;
  title: string;
  statement: string;
  category: string;
  priority: 'High' | 'Medium' | 'Low' | 'Critical' | string;
  status: 'Approved' | 'Draft' | 'Needs Review' | string;
  complexity?: 'Low' | 'Medium' | 'High' | string;
  qualityScore?: number;
  associatedUserStories?: string[];
  acceptanceCriteria: string[];
  dependencies?: string[];
  source?: AgentSource;
}

export interface NonFunctionalRequirement {
  id: string;
  category: 'Performance' | 'Security' | 'Availability' | 'Scalability' | 'Compliance' | 'Maintainability' | string;
  metric?: string;
  targetValue: string;
  statement?: string;
  title?: string;
  description?: string;
  verificationMethod?: string;
  priority?: 'High' | 'Medium' | 'Low' | string;
  status?: string;
  source?: AgentSource;
}

export interface UserStory {
  id: string;
  role: string;
  goal: string;
  benefit: string;
  epic?: string;
  storyPoints: number;
  priority: 'High' | 'Medium' | 'Low' | string;
  status?: string;
  acceptanceCriteria: string[];
  linkedRequirements?: string[];
}

export interface BusinessRule {
  id: string;
  name: string;
  description: string;
  enforcement: 'Strict' | 'Warning' | 'Override with Audit';
}

export interface ProjectScope {
  inScope: string[];
  outOfScope: string[];
  assumptions: string[];
}

export interface AdaRequirementsBundle {
  functional: FunctionalRequirement[];
  nonFunctional: NonFunctionalRequirement[];
  actors: string[];
  userStories: UserStory[];
  businessRules: BusinessRule[];
  scope: ProjectScope;
  extractedConcepts: string[];
}

// 2. IRIS (Requirement Quality) Outputs
export interface QualityIssue {
  id: string;
  requirementId: string;
  title: string;
  description: string;
  severity: 'High' | 'Medium' | 'Low' | 'Critical';
  category: 'Ambiguity' | 'Incompleteness' | 'Untestability' | 'Inconsistency' | 'Redundancy';
  affectedText: string;
  suggestedFix: string;
  isResolved: boolean;
  appliedFix?: string;
  source: AgentSource;
}

export interface QualityMetricsBreakdown {
  completeness: number;
  clarity: number;
  ambiguity: number;
  consistency: number;
  testability: number;
  overallScore: number;
}

export interface IrisQualityReport {
  overallScore: number;
  rating: 'Exceptional' | 'Good' | 'Needs Review' | 'Poor';
  summary: string;
  metrics: QualityMetricsBreakdown;
  issues: QualityIssue[];
  suggestions: string[];
  suggestedRewrites: Array<{
    originalId: string;
    originalText: string;
    rewrittenText: string;
    rationale: string;
  }>;
  source: AgentSource;
  evaluatedAt: string;
}

// 3. ATLAS (Software Architect) Outputs
export interface ArchitectureComponent {
  id: string;
  name: string;
  type: 'Frontend' | 'Backend Service' | 'Database' | 'Cache' | 'Event Bus' | 'Gateway' | 'External Integration';
  description: string;
  technologies: string[];
  responsibilities: string[];
  connectsTo: string[];
}

export interface ArchitectureDesignRecord {
  id: string;
  title: string;
  status: 'Accepted' | 'Proposed';
  context: string;
  decision: string;
  consequences: string[];
}

export interface AtlasArchitecture {
  style: 'Microservices' | 'Modular Monolith' | 'Serverless Event-Driven' | 'Event-Sourcing CQRS';
  description: string;
  components: ArchitectureComponent[];
  techRecommendations: {
    frontend: string[];
    backend: string[];
    database: string[];
    messaging: string[];
    devops: string[];
  };
  designPatterns: Array<{
    name: string;
    type: string;
    purpose: string;
  }>;
  adrs: ArchitectureDesignRecord[];
  source: AgentSource;
}

// 4. NOVA (Database Designer) Outputs
export interface EntityAttribute {
  name: string;
  type: string;
  isPrimary: boolean;
  isForeign: boolean;
  isNullable: boolean;
  references?: string;
  description?: string;
}

export interface DatabaseEntity {
  id: string;
  name: string;
  tableName: string;
  description: string;
  attributes: EntityAttribute[];
  estimatedRowCount?: string;
}

export interface DatabaseRelationship {
  id: string;
  sourceEntity: string;
  targetEntity: string;
  type: '1:1' | '1:N' | 'N:M';
  foreignKey: string;
}

export interface NovaDatabaseSchema {
  databaseType: string;
  entities: DatabaseEntity[];
  relationships: DatabaseRelationship[];
  sqlDDL: string;
  source: AgentSource;
}

// 5. FLUX (API Designer) Outputs
export interface ApiEndpoint {
  id: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  summary: string;
  description: string;
  tag: string;
  authRequired: boolean;
  requestBodySchema?: string;
  responseSchema: string;
  statusCodes: number[];
  sampleRequest?: string;
  sampleResponse: string;
  source: AgentSource;
}

export interface FluxApiSpecification {
  openApiVersion: string;
  baseUrl: string;
  authType: string;
  endpoints: ApiEndpoint[];
  totalEndpoints: number;
  source: AgentSource;
}

// 6. QA Engine Outputs (Deterministic QA Component, NOT an AI agent)
export interface TestCase {
  id: string;
  requirementId: string;
  title: string;
  type: 'Unit' | 'Integration' | 'Validation' | 'Security';
  priority: 'High' | 'Medium' | 'Low';
  scenario: string;
  steps: string[];
  expectedResult: string;
  status: 'Passed' | 'Failed' | 'Pending';
  executionTimeMs?: number;
  source: AgentSource;
}

export interface SentinelTestSuite {
  totalTests: number;
  passedCount: number;
  failedCount: number;
  pendingCount: number;
  codeCoveragePercent: number;
  testCases: TestCase[];
  source: AgentSource;
}

// 7. ORION (Project Manager) Outputs
export interface ProjectTask {
  id: string;
  sprintId: string;
  title: string;
  role: string;
  effortHours: number;
  storyPoints: number;
  priority: 'High' | 'Medium' | 'Low';
  status: 'To Do' | 'In Progress' | 'Done';
  dependencies: string[];
}

export interface SprintPlan {
  id: string;
  name: string;
  goal: string;
  durationWeeks: number;
  totalStoryPoints: number;
  tasks: ProjectTask[];
}

export interface ProjectRisk {
  id: string;
  title: string;
  category: 'Technical' | 'Resource' | 'Security' | 'Schedule';
  probability: 'High' | 'Medium' | 'Low';
  impact: 'High' | 'Medium' | 'Low';
  mitigationStrategy: string;
}

export interface OrionProjectPlan {
  timelineWeeks: number;
  totalSprints: number;
  totalStoryPoints: number;
  sprints: SprintPlan[];
  risks: ProjectRisk[];
  source: AgentSource;
}

// 8. SCRIBE (Documentation / SRS Agent) Outputs
export interface SrsSection {
  id: string;
  sectionNumber: string;
  title: string;
  content: string;
  status: 'Complete' | 'Draft' | 'Pending';
}

export interface ScribeDocumentation {
  title: string;
  version: string;
  generatedAt: string;
  standard: 'IEEE/ISO/IEC 29148';
  completenessPercent: number;
  sections: SrsSection[];
  source: AgentSource;
}

// Central Project State
export interface Project {
  id: string;
  name: string;
  code: string;
  tagline: string;
  description: string;
  target_users?: string;
  domain: string;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
  config?: Record<string, unknown>;
  metrics?: Record<string, unknown>;
}

export interface ProjectState {
  projectId: string;
  projectName: string;
  projectIdea: string;
  domain: string;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;

  // Agent Specific Artifacts
  requirements: AdaRequirementsBundle;
  qualityReport: IrisQualityReport;
  architecture: AtlasArchitecture;
  databaseSchema: NovaDatabaseSchema;
  apiSpecification: FluxApiSpecification;
  testCases: SentinelTestSuite;
  projectPlan: OrionProjectPlan;
  documentation: ScribeDocumentation;

  // Pipeline & Activity
  domain_blueprint?: DomainBlueprint;
  agentStatuses: Record<AgentId, AgentStatus>;
  agentActivities: AgentActivity[];
  workflowStatus: 'idle' | 'running' | 'completed' | 'failed';
  currentAgent: AgentId | null;
  overallProgress: number;
}

// Canonical Domain Blueprint Exports
export * from './blueprint';

// Auxiliary & Compatibility Type Exports
export type { ProjectDomain, ProjectConfig } from './project';
export type { Agent, AgentLogEntry, PipelineStage } from './agent';
export type { RequirementsBundle, RequirementCategory, RequirementPriority, RequirementStatus } from './requirement';
export type { RequirementQualityEvaluation } from './quality';
export type { ArchitectureDesign, ArchitectureNode } from './architecture';
export type { DatabaseDesignData } from './database';
export type { ApiDesignData } from './api';
export type { TestEngineeringData } from './testing';
export type { ProjectPlanningData } from './planning';
export type { Report } from './report';
export type { AnalyticsData } from './analytics';
