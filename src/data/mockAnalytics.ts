import { AnalyticsData } from '../types';

export const INITIAL_ANALYTICS_DATA: AnalyticsData = {
  qualityTrends: [
    { revision: 'Rev 1 (Initial)', overallScore: 64, completeness: 70, testability: 58, clarity: 62 },
    { revision: 'Rev 2 (Refinement)', overallScore: 75, completeness: 82, testability: 71, clarity: 74 },
    { revision: 'Rev 3 (Quality Fixes)', overallScore: 83, completeness: 89, testability: 80, clarity: 81 },
    { revision: 'Rev 4 (Current)', overallScore: 87, completeness: 91, testability: 84, clarity: 86 }
  ],
  artifactDistribution: [
    { stage: 'Requirements', count: 18, verifiedCount: 16, targetCount: 20 },
    { stage: 'Architecture', count: 9, verifiedCount: 9, targetCount: 10 },
    { stage: 'Database', count: 8, verifiedCount: 8, targetCount: 8 },
    { stage: 'API Contracts', count: 14, verifiedCount: 13, targetCount: 15 },
    { stage: 'Test Cases', count: 32, verifiedCount: 29, targetCount: 35 },
    { stage: 'Sprint Tasks', count: 12, verifiedCount: 12, targetCount: 12 }
  ],
  riskTrends: [
    { sprint: 'Sprint 1 (Scaffolding)', riskScore: 32, technicalRisk: 28, timelineRisk: 35 },
    { sprint: 'Sprint 2 (Domain APIs)', riskScore: 24, technicalRisk: 22, timelineRisk: 26 },
    { sprint: 'Sprint 3 (Payments & Map)', riskScore: 18, technicalRisk: 19, timelineRisk: 18 },
    { sprint: 'Sprint 4 (Hardening)', riskScore: 12, technicalRisk: 10, timelineRisk: 14 }
  ],
  agentStats: [
    { agentName: 'Business Analyst', runsCount: 48, avgLatencySec: 2.1, tokenUsageK: 142.8, successRatePercent: 98.6 },
    { agentName: 'Quality Inspector', runsCount: 62, avgLatencySec: 1.4, tokenUsageK: 184.2, successRatePercent: 99.1 },
    { agentName: 'Software Architect', runsCount: 34, avgLatencySec: 3.8, tokenUsageK: 210.4, successRatePercent: 97.8 },
    { agentName: 'Database Designer', runsCount: 41, avgLatencySec: 2.4, tokenUsageK: 135.0, successRatePercent: 99.4 },
    { agentName: 'API Designer', runsCount: 56, avgLatencySec: 1.9, tokenUsageK: 172.6, successRatePercent: 98.9 },
    { agentName: 'QA Engine', runsCount: 78, avgLatencySec: 4.2, tokenUsageK: 198.3, successRatePercent: 98.2 },
    { agentName: 'Project Manager', runsCount: 29, avgLatencySec: 1.8, tokenUsageK: 118.9, successRatePercent: 97.5 }
  ],
  issueDistribution: [
    { category: 'Ambiguity', count: 3, resolved: 2, color: '#00E5FF' },
    { category: 'Untestability', count: 2, resolved: 1, color: '#F59E0B' },
    { category: 'Incompleteness', count: 2, resolved: 1, color: '#8B5CF6' },
    { category: 'Inconsistency', count: 1, resolved: 1, color: '#10B981' },
    { category: 'Redundancy', count: 1, resolved: 1, color: '#64748B' }
  ]
};
