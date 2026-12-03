export interface RequirementSummary {
  total: number;
  functional: number;
  non_functional: number;
  user_stories: number;
  status: 'NOT_STARTED' | 'READY' | string;
}

export interface ArchitectureSummary {
  components: number;
  patterns: number;
  status: 'NOT_STARTED' | 'READY' | string;
}

export interface DatabaseSummary {
  tables: number;
  relationships: number;
  status: 'NOT_STARTED' | 'READY' | string;
}

export interface ApiSummary {
  endpoints: number;
  status: 'NOT_STARTED' | 'READY' | string;
}

export interface SecuritySummary {
  threats: number;
  controls: number;
  security_score: number | null;
  status: 'NOT_STARTED' | 'READY' | string;
}

export interface TestingSummary {
  test_cases: number;
  status: 'NOT_STARTED' | 'READY' | string;
}

export interface PlanningSummary {
  sprints: number;
  tasks: number;
  status: 'NOT_STARTED' | 'READY' | string;
}

export interface SrsSummary {
  sections: number;
  version: string | null;
  status: 'NOT_STARTED' | 'READY' | string;
}

export interface TraceabilitySummaryMetrics {
  coverage: number;
  valid: number;
  warning: number;
  error: number;
  orphan: number;
  status: 'NOT_STARTED' | 'READY' | string;
}

export interface AgentStatusSummary {
  ada: 'not_started' | 'in_progress' | 'completed' | 'failed' | string;
  iris: 'not_started' | 'in_progress' | 'completed' | 'failed' | string;
  atlas: 'not_started' | 'in_progress' | 'completed' | 'failed' | string;
  nova: 'not_started' | 'in_progress' | 'completed' | 'failed' | string;
  flux: 'not_started' | 'in_progress' | 'completed' | 'failed' | string;
  sentinel: 'not_started' | 'in_progress' | 'completed' | 'failed' | string;
  orion: 'not_started' | 'in_progress' | 'completed' | 'failed' | string;
  scribe: 'not_started' | 'in_progress' | 'completed' | 'failed' | string;
}

export interface RecentActivityItem {
  id: string;
  agent_name: string;
  task: string;
  status: string;
  duration_ms: number | null;
  created_at: string;
}

export interface ProjectSummaryResponse {
  project_id: string;
  project_name: string;
  description: string | null;
  domain: string;
  status: string;
  workflow_completion: number;
  requirements: RequirementSummary;
  architecture: ArchitectureSummary;
  database: DatabaseSummary;
  api: ApiSummary;
  security: SecuritySummary;
  testing: TestingSummary;
  planning: PlanningSummary;
  srs: SrsSummary;
  traceability: TraceabilitySummaryMetrics;
  agents: AgentStatusSummary;
  recent_activities: RecentActivityItem[];
  created_at: string;
  last_updated: string;
}
