export interface ReportMetadata {
  project_id: string;
  project_name: string;
  domain: string;
  report_type: string;
  intellidevx_version: string;
  generated_at: string;
  status: 'READY' | 'NOT_STARTED';
}

export interface ReportListItem {
  id: string;
  title: string;
  description: string;
  agent_or_subsystem: string;
  status: 'READY' | 'NOT_STARTED';
  export_formats: string[];
}

export interface ReportListResponse {
  project_id: string;
  project_name: string;
  domain: string;
  reports: ReportListItem[];
}

export interface RequirementItem {
  id: string;
  text: string;
  type: string;
  priority: string;
  status: string;
}

export interface RequirementsReportData {
  metadata: ReportMetadata;
  total_requirements: number;
  functional_requirements: RequirementItem[];
  non_functional_requirements: RequirementItem[];
  user_stories: RequirementItem[];
  summary: string;
}

export interface ArchitectureReportData {
  metadata: ReportMetadata;
  architecture_style: string;
  architecture_pattern: string;
  architecture_summary: string;
  components: Array<{
    id: string;
    name: string;
    responsibility: string;
    technology: string;
  }>;
}

export interface DatabaseReportData {
  metadata: ReportMetadata;
  database_type: string;
  schema_summary: string;
  tables: Array<{
    name: string;
    description: string;
    columns: Array<{
      name: string;
      type: string;
      primary_key: boolean;
      nullable: boolean;
    }>;
  }>;
  generated_ddl_artifact?: string | null;
}

export interface ApiReportData {
  metadata: ReportMetadata;
  api_style: string;
  base_path: string;
  version: string;
  api_summary: string;
  endpoints: Array<{
    method: string;
    path: string;
    summary: string;
    description: string;
    auth_required: boolean;
  }>;
}

export interface SecurityReportData {
  metadata: ReportMetadata;
  security_score: number | null;
  risk_level: string;
  security_summary: string;
  threat_model: Array<{
    threat_id: string;
    category: string;
    description: string;
    severity: string;
    mitigation: string;
  }>;
}

export interface TestingReportData {
  metadata: ReportMetadata;
  qa_engine: string;
  total_tests: number;
  test_cases: Array<{
    test_case_id: string;
    requirement_id?: string | null;
    title?: string | null;
    scenario: string;
    expected_result: string;
    priority: string;
    test_type: string;
  }>;
}

export interface TraceabilityReportData {
  metadata: ReportMetadata;
  coverage_percent: number;
  total_requirements: number;
  mapped_requirements: number;
  valid_links: number;
  warning_links: number;
  error_links: number;
  orphan_requirements: number;
}

export interface CompleteProjectReportData {
  metadata: ReportMetadata;
  requirements: RequirementsReportData;
  architecture: ArchitectureReportData;
  database: DatabaseReportData;
  api: ApiReportData;
  security: SecurityReportData;
  testing: TestingReportData;
  traceability: TraceabilityReportData;
  workflow_completion: number;
}
