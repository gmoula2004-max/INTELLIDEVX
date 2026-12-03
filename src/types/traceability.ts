/**
 * Phase 5 Authoritative Traceability and Cross-Artifact Validation Types.
 * Strictly typed interfaces matching backend FastAPI / PostgreSQL schemas.
 */

export type ValidationStatus = 'VALID' | 'WARNING' | 'ERROR' | 'ORPHAN';

export interface TraceLink {
  id: string;
  project_id: string;
  source_artifact_type: string;
  source_artifact_id: string;
  source_artifact_name?: string;
  target_artifact_type: string;
  target_artifact_id: string;
  target_artifact_name?: string;
  relationship_type: string;
  similarity_score: number;
  evidence?: string;
  validation_status: ValidationStatus;
  created_at: string;
  updated_at: string;
}

export interface TraceabilitySummary {
  total_requirements: number;
  mapped_requirements: number;
  orphan_requirements: number;
  requirement_traceability_coverage: number;
  status_counts: Record<string, number>;
  artifact_counts: Record<string, number>;
  orphan_apis_count: number;
  orphan_tables_count: number;
  orphan_test_cases_count: number;
}

export interface TraceabilityMatrixResponse {
  project_id: string;
  summary: TraceabilitySummary;
  links: TraceLink[];
  orphan_requirements: Array<{
    id: string;
    text: string;
    type: string;
    priority?: string;
    reason: string;
  }>;
  orphan_apis: Array<{
    id: string;
    name: string;
    text: string;
  }>;
  orphan_tables: Array<{
    id: string;
    name: string;
    text: string;
  }>;
  orphan_test_cases: Array<{
    id: string;
    name: string;
    text: string;
  }>;
}

export interface CrossArtifactValidationRecord {
  id: string;
  project_id: string;
  rule_id: string;
  rule_name: string;
  source_artifact_type: string;
  source_artifact_id: string;
  target_artifact_type?: string;
  target_artifact_id?: string;
  status: ValidationStatus;
  reason: string;
  evidence?: string;
  created_at: string;
}

export interface ValidationSummaryResponse {
  project_id: string;
  total_rules_evaluated: number;
  valid_count: number;
  warning_count: number;
  error_count: number;
  orphan_count: number;
  records: CrossArtifactValidationRecord[];
}

export type RemediationSeverity = 'HIGH' | 'MEDIUM' | 'LOW';

export interface DefectRemediation {
  id: string;
  rule_id: string;
  status: ValidationStatus;
  severity: RemediationSeverity;
  source_artifact_type: string;
  source_artifact_id: string;
  source_artifact_name?: string;
  issue_summary: string;
  root_cause_explanation: string;
  suggested_action: string;
  target_agent: string;
  action_type: string;
  action_payload: Record<string, unknown>;
}

export interface RemediationListResponse {
  project_id: string;
  total_defects: number;
  high_priority_count: number;
  medium_priority_count: number;
  low_priority_count: number;
  remediations: DefectRemediation[];
}

