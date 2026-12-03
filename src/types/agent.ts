export type AgentId = 
  | 'business-analyst'
  | 'requirement-quality'
  | 'software-architect'
  | 'database-designer'
  | 'api-designer'
  | 'testing-agent'
  | 'project-manager'
  | string;

export type AgentStatus = 'Active' | 'Idle' | 'Processing' | 'Completed' | 'Analyzing' | 'Waiting' | 'Queued' | 'Error';

export interface AgentLogEntry {
  id: string;
  timestamp: string;
  agentId: AgentId;
  agentName: string;
  agentCallSign?: string;
  agentRole?: string;
  action: string;
  detail: string;
  type: 'info' | 'success' | 'warning' | 'artifact_created' | 'analysis_complete' | string;
  targetArtifactId?: string;
  targetRoute?: string;
  source?: 'simulated' | 'real_nlp' | 'live';
}

export interface Agent {
  id: AgentId;
  callSign: string;
  name: string;
  role: string;
  roleTitle: string;
  description: string;
  status: AgentStatus;
  statusType?: 'live' | 'simulated';
  source?: 'simulated' | 'real_nlp' | 'live';
  pipelineOrder?: number;
  iconName?: string;
  colorAccent?: string;
  currentTask?: string;
  lastAction?: string;
  lastExecution?: string;
  processingTimeMs?: number;
  artifactsGeneratedCount?: number;
  tasksCompletedCount?: number;
  artifactsProducedCount?: number;
  accuracyRate?: number;
  confidenceScore?: number;
  memoryUsageMb?: number;
  memoryFootprint?: string;
  tokensProcessed?: string | number;
  model?: string;
  capabilities?: string[];
  systemPrompt?: string;
  systemPromptSummary?: string;
  route?: string;
}

export interface PipelineStage {
  id: AgentId | 'project-idea' | string;
  name: string;
  agentId?: string;
  agentCallSign?: string;
  agentRole?: string;
  subtitle?: string;
  status: 'Completed' | 'Active' | 'In Progress' | 'Pending' | 'Needs Attention' | 'Processing' | 'Queued' | string;
  artifactsCount?: number;
  artifactsSummary?: string;
  iconName?: string;
  route?: string;
  progressPercent?: number;
  order: number;
}

