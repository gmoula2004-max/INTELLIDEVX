export type IssueSeverity = 'Critical' | 'Warning' | 'Suggestion' | 'High' | 'Medium' | 'Low' | string;
export type IssueCategory = 'Ambiguity' | 'Incompleteness' | 'Untestability' | 'Inconsistency' | 'Redundancy' | 'ambiguity' | 'incompleteness' | 'untestability' | 'consistency' | string;

export interface RequirementIssue {
  id: string;
  requirementId: string;
  requirementSnippet?: string;
  title?: string;
  severity: IssueSeverity;
  category?: IssueCategory;
  type?: string;
  description: string;
  problem?: string;
  why?: string;
  affectedText?: string;
  suggestedFix: string;
  recommendation?: string;
  isResolved: boolean;
  isIgnored?: boolean;
  appliedFix?: string;
  source?: 'real_nlp' | 'simulated';
}

export type QualityIssue = RequirementIssue;
export type QualityMetric = QualityMetricBreakdown;

export interface QualityMetricBreakdown {
  completeness: number;
  consistency: number;
  testability: number;
  clarity: number;
  ambiguity: number;
  traceability: number;
  feasibility?: number;
}

export interface RequirementQualityEvaluation {
  projectId?: string;
  overallScore: number;
  qualityRating: 'Exceptional' | 'Good Requirement Quality' | 'Good' | 'Moderate Quality' | 'Needs Improvement' | string;
  summary?: string;
  metrics: QualityMetricBreakdown;
  issues: RequirementIssue[];
  analyzedRequirementsCount?: number;
  criticalIssuesCount?: number;
  warningsCount?: number;
  suggestionsCount?: number;
  evaluatedAt?: string;
  lastCheckedAt?: string;
  source?: 'real_nlp' | 'simulated';
  isLive?: boolean;
}

