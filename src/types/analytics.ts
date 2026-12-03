export interface QualityTrendPoint {
  revision: string;
  overallScore: number;
  completeness: number;
  testability: number;
  clarity: number;
}

export interface ArtifactMetricPoint {
  stage: string;
  count: number;
  verifiedCount: number;
  targetCount: number;
}

export interface RiskTrendPoint {
  sprint: string;
  riskScore: number;
  technicalRisk: number;
  timelineRisk: number;
}

export interface AgentExecutionStat {
  agentName: string;
  runsCount: number;
  avgLatencySec: number;
  tokenUsageK: number;
  successRatePercent: number;
}

export interface IssueDistributionPoint {
  category: string;
  count: number;
  resolved: number;
  color: string;
}

export interface AnalyticsData {
  qualityTrends: QualityTrendPoint[];
  artifactDistribution: ArtifactMetricPoint[];
  riskTrends: RiskTrendPoint[];
  agentStats: AgentExecutionStat[];
  issueDistribution: IssueDistributionPoint[];
}
