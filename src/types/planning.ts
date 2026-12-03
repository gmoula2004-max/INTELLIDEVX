export type RiskSeverity = 'Low' | 'Medium' | 'High' | 'Critical' | string;
export type SprintStatus = 'Completed' | 'In Progress' | 'Planned' | string;

export interface GanttTask {
  id: string;
  name?: string;
  title?: string;
  sprintId?: string;
  requirementId?: string;
  startWeek?: number;
  durationWeeks?: number;
  progressPercent?: number;
  assignedAgent?: string;
  assignedTeamRole?: string;
  assignee?: string;
  assigneeRole?: string;
  storyPoints?: number;
  priority?: string;
  dependencies?: string[];
  status: 'Done' | 'In Progress' | 'Pending' | 'Backlog' | 'In Review' | string;
}

export interface Sprint {
  id: string;
  number?: number;
  name: string;
  theme?: string;
  goal?: string;
  duration?: string;
  startDate: string;
  endDate: string;
  status: SprintStatus;
  velocity?: number;
  storyPointsTotal?: number;
  storyPointsCompleted?: number;
  goals?: string[];
  deliverables?: string[];
  tasks: GanttTask[];
}

export interface ProjectRisk {
  id: string;
  title: string;
  description?: string;
  category?: 'Technical' | 'Integration' | 'Security' | 'Timeline' | 'Resource' | string;
  probability?: 'Low' | 'Medium' | 'High' | string;
  impact: string;
  severity?: string;
  overallScorePercent?: number;
  mitigationPlan?: string;
  mitigationStrategy?: string;
  owner?: string;
  status?: string;
}

export interface TeamWorkload {
  role: string;
  allocatedPercentage: number;
  assignedTasksCount: number;
  focusArea: string;
}

export interface ProjectPlanningData {
  projectId: string;
  overallRiskPercent: number;
  overallRiskLevel?: 'Low' | 'Medium' | 'High' | string;
  totalDurationWeeks: number;
  totalStoryPoints: number;
  completedStoryPoints?: number;
  estimatedDeliveryDate: string;
  sprints: Sprint[];
  risks: ProjectRisk[];
  workloads?: TeamWorkload[];
  generatedAt?: string;
}
