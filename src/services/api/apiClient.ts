import {
  AgentId,
  AdaRequirementsBundle,
  IrisQualityReport,
  AtlasArchitecture,
  NovaDatabaseSchema,
  FluxApiSpecification,
  SentinelTestSuite,
  OrionProjectPlan,
  ScribeDocumentation
} from '../../types';
import { ProjectSummaryResponse } from '../../types/projectSummary';
import { ReportListResponse } from '../../types/reports';

/**
 * Backend-Ready API Client Contract & Interface Boundary.
 * In production with a FastAPI/Python backend, this service communicates over HTTP/JSON.
 */

export interface ApiExecutionOptions {
  projectId: string;
  projectName: string;
  problemStatement: string;
  agentId: AgentId;
  temperature?: number;
  modelOverride?: string;
  contextArtifacts?: Record<string, unknown>;
}

export interface ApiResponseEnvelope<T> {
  success: boolean;
  data: T;
  source: 'simulated' | 'real_llm' | 'real_nlp' | 'real_ml';
  durationMs: number;
  timestamp: string;
  error?: string;
}

export interface IAgentApiClient {
  executeAda(options: ApiExecutionOptions): Promise<ApiResponseEnvelope<AdaRequirementsBundle>>;
  executeIris(options: ApiExecutionOptions): Promise<ApiResponseEnvelope<IrisQualityReport>>;
  executeAtlas(options: ApiExecutionOptions): Promise<ApiResponseEnvelope<AtlasArchitecture>>;
  executeNova(options: ApiExecutionOptions): Promise<ApiResponseEnvelope<NovaDatabaseSchema>>;
  executeFlux(options: ApiExecutionOptions): Promise<ApiResponseEnvelope<FluxApiSpecification>>;
  executeSentinel(options: ApiExecutionOptions): Promise<ApiResponseEnvelope<SentinelTestSuite>>;
  executeOrion(options: ApiExecutionOptions): Promise<ApiResponseEnvelope<OrionProjectPlan>>;
  executeScribe(options: ApiExecutionOptions): Promise<ApiResponseEnvelope<ScribeDocumentation>>;
}

export const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8001';

// ---------------------------------------------------------------------------
// Backend API Schemas (matching FastAPI / PostgreSQL schemas)
// ---------------------------------------------------------------------------

export interface BackendProjectCreateRequest {
  name: string;
  description?: string;
  target_users?: string;
  status?: string;
}

export interface BackendProjectUpdateRequest {
  name?: string;
  description?: string;
  target_users?: string;
  status?: string;
}

export interface BackendProjectResponse {
  id: string;
  name: string;
  description: string | null;
  target_users: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  requirement_count: number;
}

export interface BackendWorkflowRunRequest {
  project_id: string;
  quality_threshold?: number;
  max_revisions?: number;
}

export interface BackendWorkflowRunResponse {
  success: boolean;
  workflow: string;
  project_id: string;
  completed_agents: string[];
  workflow_status: string;
  current_agent: string | null;
  quality_score: number | null;
  quality_threshold: number;
  revision_count: number;
  errors: string[];
}

export interface BackendAgentRunRequest {
  project_id: string;
  agent: string;
  requirement_id?: string | null;
  parameters?: Record<string, unknown>;
}

export interface BackendAgentRunResponse {
  success: boolean;
  agent: string;
  source: string;
  model: string;
  output: Record<string, unknown> | null;
  error: string | null;
  duration_ms: number | null;
}

export interface BackendAgentListResponse {
  active_agents: Array<{
    name: string;
    description: string;
    capabilities: string[];
  }>;
  roadmap_agents: Array<{
    name: string;
    description: string;
    capabilities: string[];
  }>;
}

export interface BackendRequirementResponse {
  id: string;
  project_id: string;
  text: string;
  type: 'functional' | 'non_functional' | 'user_story' | string;
  priority: string;
  status: string;
  source: string;
  created_at: string;
  quality_analysis?: {
    id: string;
    requirement_id: string;
    overall_score: number;
    completeness_score: number;
    clarity_score: number;
    ambiguity_score: number;
    issues?: Array<Record<string, unknown>>;
    suggested_rewrite?: string | null;
    analyzed_at: string;
  } | null;
}

export interface BackendAgentActivityResponse {
  id: string;
  project_id: string;
  agent_name: string;
  task: string;
  status: string;
  input_data?: Record<string, unknown> | null;
  output_data?: Record<string, unknown> | null;
  start_time: string;
  end_time?: string | null;
  duration_ms?: number | null;
  model?: string | null;
  source: string;
  confidence?: number | null;
  error?: string | null;
  workflow_run_id?: string | null;
  created_at: string;
}

export interface BackendTestCaseResponse {
  id: string;
  project_id: string;
  requirement_id?: string | null;
  test_case_id: string;
  title?: string | null;
  scenario: string;
  preconditions?: string | null;
  steps: string[];
  test_data?: string | null;
  expected_result: string;
  priority: string;
  test_type: string;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Core HTTP Request Abstraction
// ---------------------------------------------------------------------------

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {})
  };

  const config: RequestInit = {
    ...options,
    headers
  };

  const response = await fetch(url, config);

  // Handle 204 No Content
  if (response.status === 204) {
    return null as unknown as T;
  }

  // Handle errors with FastAPI detail parsing
  if (!response.ok) {
    let errorMessage = `HTTP Error ${response.status}: ${response.statusText}`;
    try {
      const errorData = await response.json();
      if (errorData) {
        if (typeof errorData.detail === 'string') {
          errorMessage = errorData.detail;
        } else if (Array.isArray(errorData.detail)) {
          // FastAPI Pydantic validation error list
          errorMessage = errorData.detail.map((err: { msg?: string; loc?: string[] }) => 
            err.msg ? `${err.loc?.join('.') || 'field'}: ${err.msg}` : JSON.stringify(err)
          ).join(', ');
        } else if (errorData.message) {
          errorMessage = errorData.message;
        } else {
          errorMessage = JSON.stringify(errorData);
        }
      }
    } catch {
      // Body is not JSON, fallback to response status text
    }
    throw new Error(errorMessage);
  }

  return (await response.json()) as T;
}

// ---------------------------------------------------------------------------
// Typed API Namespaces
// ---------------------------------------------------------------------------

export const projectsApi = {
  /**
   * Create a new project in PostgreSQL via backend.
   */
  create: (data: BackendProjectCreateRequest): Promise<BackendProjectResponse> =>
    request<BackendProjectResponse>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  /**
   * Retrieve list of projects with requirement counts.
   */
  list: (skip = 0, limit = 100): Promise<BackendProjectResponse[]> =>
    request<BackendProjectResponse[]>(`/api/projects?skip=${skip}&limit=${limit}`, {
      method: 'GET'
    }),

  /**
   * Retrieve a specific project by UUID.
   */
  get: (id: string): Promise<BackendProjectResponse> =>
    request<BackendProjectResponse>(`/api/projects/${id}`, {
      method: 'GET'
    }),

  /**
   * Update a project by UUID.
   */
  update: (id: string, data: BackendProjectUpdateRequest): Promise<BackendProjectResponse> =>
    request<BackendProjectResponse>(`/api/projects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    }),

  /**
   * Delete a project by UUID. Returns 204 No Content.
   */
  delete: (id: string): Promise<void> =>
    request<void>(`/api/projects/${id}`, {
      method: 'DELETE'
    }),

  /**
   * Phase 7: Retrieve full SDLC summary for a project by UUID.
   */
  getSummary: (id: string): Promise<ProjectSummaryResponse> =>
    request<ProjectSummaryResponse>(`/api/projects/${id}/summary`, {
      method: 'GET'
    })
};

export const workflowApi = {
  /**
   * Execute full LangGraph SDLC workflow synchronously:
   * Ada -> Iris -> Quality Gate -> Atlas -> Nova -> Flux -> Sentinel -> Orion -> Scribe.
   */
  run: (data: BackendWorkflowRunRequest): Promise<BackendWorkflowRunResponse> =>
    request<BackendWorkflowRunResponse>('/api/workflows/run', {
      method: 'POST',
      body: JSON.stringify(data)
    })
};

export const agentsApi = {
  /**
   * List available agents from registry.
   */
  list: (): Promise<BackendAgentListResponse> =>
    request<BackendAgentListResponse>('/api/agents', {
      method: 'GET'
    }),

  /**
   * Execute an individual agent for a project.
   */
  run: (data: BackendAgentRunRequest): Promise<BackendAgentRunResponse> =>
    request<BackendAgentRunResponse>('/api/agents/run', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  /**
   * Authoritative helper to execute an individual agent for a project.
   * Calls POST /api/agents/run directly and propagates any backend errors.
   */
  runAgent: (
    projectId: string,
    agentName: string,
    parameters?: Record<string, unknown>,
    requirementId?: string | null
  ): Promise<BackendAgentRunResponse> =>
    request<BackendAgentRunResponse>('/api/agents/run', {
      method: 'POST',
      body: JSON.stringify({
        project_id: projectId,
        agent: agentName,
        parameters: parameters || {},
        requirement_id: requirementId || null
      })
    })
};

export const runAgent = agentsApi.runAgent;

export const artifactsApi = {
  /**
   * Get Ada requirements and Iris quality analyses for a project.
   */
  getRequirements: (projectId: string): Promise<BackendRequirementResponse[]> =>
    request<BackendRequirementResponse[]>(`/api/projects/${projectId}/requirements`, {
      method: 'GET'
    }),

  /**
   * Get an individual requirement by requirement UUID.
   */
  getRequirement: (requirementId: string): Promise<BackendRequirementResponse> =>
    request<BackendRequirementResponse>(`/api/requirements/${requirementId}`, {
      method: 'GET'
    }),

  /**
   * Get Atlas software architecture specification for a project.
   */
  getArchitecture: <T = Record<string, unknown>>(projectId: string): Promise<T> =>
    request<T>(`/api/projects/${projectId}/architecture`, {
      method: 'GET'
    }),

  /**
   * Get Nova relational database schema design for a project.
   */
  getDatabaseSchema: <T = Record<string, unknown>>(projectId: string): Promise<T> =>
    request<T>(`/api/projects/${projectId}/database-schema`, {
      method: 'GET'
    }),

  /**
   * Get Flux RESTful API specification for a project.
   */
  getApiSpecification: <T = Record<string, unknown>>(projectId: string): Promise<T> =>
    request<T>(`/api/projects/${projectId}/api-specification`, {
      method: 'GET'
    }),

  /**
   * Get Sentinel security audit and threat model for a project.
   */
  getSecurityAudit: <T = Record<string, unknown>>(projectId: string): Promise<T> =>
    request<T>(`/api/projects/${projectId}/security-audit`, {
      method: 'GET'
    }),

  /**
   * Get Orion Agile delivery plan, roadmap, and tasks for a project.
   */
  getProjectPlan: <T = Record<string, unknown>>(projectId: string): Promise<T> =>
    request<T>(`/api/projects/${projectId}/project-plan`, {
      method: 'GET'
    }),

  /**
   * Get Scribe complete IEEE 830-aligned Software Requirements Specification (SRS) for a project.
   */
  getSrs: <T = Record<string, unknown>>(projectId: string): Promise<T> =>
    request<T>(`/api/projects/${projectId}/srs`, {
      method: 'GET'
    }),

  /**
   * Get chronological agent execution audit activities for a project.
   */
  getActivities: (projectId: string): Promise<BackendAgentActivityResponse[]> =>
    request<BackendAgentActivityResponse[]>(`/api/projects/${projectId}/activities`, {
      method: 'GET'
    }),

  /**
   * Get QA test cases generated for a project.
   */
  getTestCases: (projectId: string): Promise<BackendTestCaseResponse[]> =>
    request<BackendTestCaseResponse[]>(`/api/projects/${projectId}/test-cases`, {
      method: 'GET'
    }),

  /**
   * Re-generate QA test cases for a project from requirements.
   */
  generateTestCases: (projectId: string): Promise<BackendTestCaseResponse[]> =>
    request<BackendTestCaseResponse[]>(`/api/projects/${projectId}/test-cases/generate`, {
      method: 'POST'
    }),

  /**
   * Get canonical Domain Blueprint for a project.
   */
  getBlueprint: <T = Record<string, unknown>>(projectId: string): Promise<T> =>
    request<T>(`/api/projects/${projectId}/blueprint`, {
      method: 'GET'
    }),

  /**
   * Generate canonical Domain Blueprint for arbitrary problem statement.
   */
  generateBlueprint: <T = Record<string, unknown>>(payload: {
    problem_statement: string;
    project_name?: string;
    project_id?: string;
  }): Promise<T> =>
    request<T>(`/api/projects/blueprint/generate`, {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  /**
   * Get requirement traceability matrix from PostgreSQL for a project.
   */
  getTraceability: <T = Record<string, unknown>>(projectId: string, statusFilter?: string, targetType?: string): Promise<T> => {
    const params = new URLSearchParams();
    if (statusFilter && statusFilter !== 'ALL') params.append('status_filter', statusFilter);
    if (targetType) params.append('target_type', targetType);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return request<T>(`/api/projects/${projectId}/traceability${qs}`, {
      method: 'GET'
    });
  },

  /**
   * Re-build and persist requirement traceability matrix in PostgreSQL.
   */
  buildTraceability: <T = Record<string, unknown>>(projectId: string): Promise<T> =>
    request<T>(`/api/projects/${projectId}/traceability/build`, {
      method: 'POST'
    }),

  /**
   * Get cross-artifact validation report from PostgreSQL for a project.
   */
  getValidation: <T = Record<string, unknown>>(projectId: string): Promise<T> =>
    request<T>(`/api/projects/${projectId}/validation`, {
      method: 'GET'
    }),

  /**
   * Run cross-artifact validation engine and persist records to PostgreSQL.
   */
  runValidation: <T = Record<string, unknown>>(projectId: string): Promise<T> =>
    request<T>(`/api/projects/${projectId}/validation/run`, {
      method: 'POST'
    }),

  /**
   * Get explainable advisory defect remediations for a project.
   */
  getRemediations: <T = Record<string, unknown>>(projectId: string): Promise<T> =>
    request<T>(`/api/projects/${projectId}/remediations`, {
      method: 'GET'
    }),

  /**
   * Get bidirectional trace links for a specific artifact.
   */
  getBidirectionalTrace: <T = Record<string, unknown>>(
    projectId: string,
    artifactType: string,
    artifactId: string
  ): Promise<T> => {
    const params = new URLSearchParams({
      artifact_type: artifactType,
      artifact_id: artifactId
    });
    return request<T>(`/api/projects/${projectId}/traceability/bidirectional?${params.toString()}`, {
      method: 'GET'
    });
  }
};

export const reportsApi = {
  /**
   * List available reports and readiness for a project.
   */
  list: (projectId: string): Promise<ReportListResponse> =>
    request<ReportListResponse>(`/api/projects/${projectId}/reports`, {
      method: 'GET'
    }),

  /**
   * Retrieve structured JSON report data for in-browser preview.
   */
  getReportData: <T = Record<string, unknown>>(projectId: string, reportType: string): Promise<T> =>
    request<T>(`/api/projects/${projectId}/reports/${reportType}?format=json`, {
      method: 'GET'
    }),

  /**
   * Download publication-grade PDF generated by the backend.
   */
  downloadPdf: async (projectId: string, reportType: string, customFilename?: string): Promise<void> => {
    const url = `${API_BASE_URL}/api/projects/${projectId}/reports/${reportType}?format=pdf`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to download report PDF (HTTP ${response.status})`);
    }
    const blob = await response.blob();
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = customFilename || `IntelliDevX_${reportType}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(downloadUrl);
  },

  /**
   * Download Markdown report generated by the backend.
   */
  downloadMarkdown: async (projectId: string, reportType: string, customFilename?: string): Promise<void> => {
    const url = `${API_BASE_URL}/api/projects/${projectId}/reports/${reportType}?format=markdown`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to download report Markdown (HTTP ${response.status})`);
    }
    const blob = await response.blob();
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = customFilename || `IntelliDevX_${reportType}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(downloadUrl);
  }
};

export const apiClient = artifactsApi;


