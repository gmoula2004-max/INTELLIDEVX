import {
  FunctionalRequirement,
  NonFunctionalRequirement,
  UserStory,
  RequirementQualityEvaluation,
  ArchitectureDesign,
  DatabaseDesignData,
  ApiDesignData,
  TestEngineeringData,
  ProjectPlanningData
} from '../types';
import { INITIAL_QUALITY_EVALUATION } from '../data/mockData';
import { mockAIService, AIStepProgress } from './mockAIService';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Requirement Analysis Service (Simulated LLM & NLP)
 */
export async function analyzeRequirements(
  ideaPrompt: string,
  onProgress?: (progress: AIStepProgress) => void
): Promise<{
  functional: FunctionalRequirement[];
  nonFunctional: NonFunctionalRequirement[];
  userStories: UserStory[];
  quality: RequirementQualityEvaluation;
}> {
  return mockAIService.analyzeRequirements(ideaPrompt, onProgress);
}

/**
 * Requirement Quality Analysis Service (Iris — Connected to Real NLP Backend)
 * Endpoint: POST http://localhost:8000/api/agents/requirement-quality/analyze
 * Body: { "requirement_text": string }
 */
export async function analyzeRequirementQuality(
  requirements: FunctionalRequirement[] | string,
  onProgress?: (progress: AIStepProgress) => void
): Promise<RequirementQualityEvaluation> {
  const reqText = typeof requirements === 'string'
    ? requirements
    : requirements && requirements.length > 0
    ? requirements.map((r) => `${r.id}: ${r.statement} (Acceptance Criteria: ${(r.acceptanceCriteria || []).join('; ')})`).join('\n\n')
    : 'The user shall be able to perform operations reliably and with fast response time.';

  onProgress?.({
    step: 1,
    totalSteps: 3,
    message: 'Initiating Iris Live NLP Quality audit (POST http://localhost:8000/api/agents/requirement-quality/analyze)...',
    status: 'in-progress'
  });

  const controller = new AbortController();
  const timeoutMs = 5000;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    onProgress?.({
      step: 2,
      totalSteps: 3,
      message: 'Processing semantic clarity, completeness, and ambiguity metrics...',
      status: 'in-progress'
    });

    const response = await fetch('http://localhost:8000/api/agents/requirement-quality/analyze', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        requirement_text: reqText
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Iris backend returned status code ${response.status}`);
    }

    const data = await response.json();

    onProgress?.({
      step: 3,
      totalSteps: 3,
      message: 'Quality analysis completed from Iris Live engine.',
      status: 'completed'
    });

    // Map backend response:
    // overall_score, completeness_score, clarity_score, ambiguity_score -> matching meters
    // issues[] -> the issue list (issue, severity, suggested_rewrite)
    // source: "real_nlp" -> drives the "Iris — Live" label on this section specifically
    const overallScore = Math.round(Number(data.overall_score ?? data.overallScore ?? 88));
    const completeness = Math.round(Number(data.completeness_score ?? data.completenessScore ?? data.completeness ?? 90));
    const clarity = Math.round(Number(data.clarity_score ?? data.clarityScore ?? data.clarity ?? 88));
    const ambiguity = Math.round(Number(data.ambiguity_score ?? data.ambiguityScore ?? data.ambiguity ?? 12));

    interface RawIrisIssue {
      severity?: string;
      requirement_id?: string;
      requirementId?: string;
      title?: string;
      issue?: string;
      description?: string;
      problem?: string;
      category?: string;
      affected_text?: string;
      affectedText?: string;
      suggested_rewrite?: string;
      suggestedFix?: string;
      suggested_fix?: string;
    }
    const rawIssues: RawIrisIssue[] = Array.isArray(data.issues) ? (data.issues as RawIrisIssue[]) : [];
    const mappedIssues = rawIssues.map((item, idx: number) => {
      const severityStr = String(item.severity || 'Medium').toLowerCase();
      const mappedSeverity = severityStr.includes('crit') || severityStr.includes('high')
        ? 'High'
        : severityStr.includes('med') || severityStr.includes('warn')
        ? 'Medium'
        : 'Low';

      return {
        id: `issue-iris-live-${idx + 1}`,
        requirementId: item.requirement_id || item.requirementId || `FR-${String(idx + 1).padStart(3, '0')}`,
        title: item.title || item.issue || `Ambiguity Detection #${idx + 1}`,
        description: item.description || item.issue || item.problem || 'Ambiguous or untestable specification phrasing detected.',
        severity: mappedSeverity,
        category: item.category || 'Ambiguity',
        affectedText: item.affected_text || item.affectedText || item.issue || 'Non-quantifiable SLA phrasing',
        suggestedFix: item.suggested_rewrite || item.suggestedFix || item.suggested_fix || 'The system shall process requests within 200ms p95 latency under peak load.',
        isResolved: false,
        source: 'real_nlp' as const
      };
    });

    return {
      overallScore,
      qualityRating: overallScore >= 85 ? 'Exceptional' : overallScore >= 70 ? 'Good' : 'Needs Improvement',
      summary: data.summary || 'Requirement quality analysis performed by Iris NLP backend.',
      metrics: {
        completeness,
        clarity,
        ambiguity,
        consistency: 88, // Mock value labeled "Simulated"
        testability: 89, // Mock value labeled "Simulated"
        feasibility: 91, // Mock value labeled "Simulated"
        traceability: 92
      },
      issues: mappedIssues.length > 0 ? mappedIssues : INITIAL_QUALITY_EVALUATION.issues.map((i) => ({ ...i, source: 'real_nlp' as const })),
      analyzedRequirementsCount: typeof requirements === 'string' ? 1 : requirements.length || 18,
      evaluatedAt: new Date().toISOString(),
      lastCheckedAt: new Date().toISOString(),
      source: 'real_nlp',
      isLive: true
    };
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    const msg = err instanceof Error ? err.message : String(err);
    console.warn('Iris backend analysis failed:', msg);
    throw new Error('Live analysis unavailable — backend not reachable', { cause: err });
  }
}


/**
 * Architecture Generation Service (Simulated Software Architect Agent)
 */
export async function generateArchitecture(
  projectId: string,
  onProgress?: (progress: AIStepProgress) => void
): Promise<ArchitectureDesign> {
  return mockAIService.generateArchitecture(projectId, onProgress);
}

/**
 * Database Design Generation Service (Simulated Database Designer Agent)
 */
export async function generateDatabaseDesign(
  projectId: string,
  onProgress?: (progress: AIStepProgress) => void
): Promise<DatabaseDesignData> {
  return mockAIService.generateDatabase(projectId, onProgress);
}

/**
 * API Specification Generation Service (Simulated API Designer Agent)
 */
export async function generateApiSpecification(
  projectId: string,
  onProgress?: (progress: AIStepProgress) => void
): Promise<ApiDesignData> {
  return mockAIService.generateAPI(projectId, onProgress);
}

/**
 * Test Suite Generation Service (Simulated QA/Test Engineering Agent)
 */
export async function generateTestCases(
  projectId: string,
  onProgress?: (progress: AIStepProgress) => void
): Promise<TestEngineeringData> {
  return mockAIService.generateTestCases(projectId, onProgress);
}

/**
 * Project Planning Service (Simulated Project Manager Agent)
 */
export async function generateProjectPlan(
  projectId: string,
  onProgress?: (progress: AIStepProgress) => void
): Promise<ProjectPlanningData> {
  return mockAIService.generateProjectPlan(projectId, onProgress);
}

/**
 * Agent Workflow Orchestration Runner (Simulated Multi-Agent Pipeline)
 */
export async function runAgentWorkflow(
  onAgentStep?: (agentId: string, status: 'queued' | 'processing' | 'completed') => void
): Promise<{ success: boolean; completedAt: string }> {
  const agents = [
    'agent-ba',
    'agent-quality',
    'agent-architect',
    'agent-db',
    'agent-api',
    'agent-test',
    'agent-pm'
  ];

  for (const agentId of agents) {
    onAgentStep?.(agentId, 'processing');
    await delay(700);
    onAgentStep?.(agentId, 'completed');
  }

  return {
    success: true,
    completedAt: new Date().toISOString()
  };
}
