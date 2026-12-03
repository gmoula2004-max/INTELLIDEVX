import {
  Project,
  RequirementsBundle,
  RequirementQualityEvaluation,
  ArchitectureDesign,
  DatabaseDesignData,
  ApiDesignData,
  TestEngineeringData,
  ProjectPlanningData,
  Agent,
  AgentLogEntry,
  PipelineStage,
  Report,
  AnalyticsData
} from '../types';
import {
  INITIAL_PROJECTS,
  INITIAL_REQUIREMENTS_BUNDLE,
  INITIAL_QUALITY_EVALUATION,
  INITIAL_ARCHITECTURE_DESIGN,
  INITIAL_DATABASE_DESIGN,
  INITIAL_API_DESIGN,
  INITIAL_TEST_ENGINEERING,
  INITIAL_PROJECT_PLANNING,
  INITIAL_AGENTS,
  INITIAL_PIPELINE_STAGES,
  INITIAL_ACTIVITY_LOGS,
  INITIAL_REPORTS,
  INITIAL_ANALYTICS_DATA
} from '../data/mockData';

const KEYS = {
  PROJECTS: 'intellidevx_projects',
  ACTIVE_PROJECT_ID: 'intellidevx_active_project_id',
  REQUIREMENTS: 'intellidevx_requirements_',
  QUALITY: 'intellidevx_quality_',
  ARCHITECTURE: 'intellidevx_architecture_',
  DATABASE: 'intellidevx_database_',
  API_DESIGN: 'intellidevx_api_',
  TESTING: 'intellidevx_testing_',
  PLANNING: 'intellidevx_planning_',
  AGENTS: 'intellidevx_agents',
  PIPELINE: 'intellidevx_pipeline',
  LOGS: 'intellidevx_logs',
  REPORTS: 'intellidevx_reports',
  ANALYTICS: 'intellidevx_analytics'
};

export class ProjectStorageService {
  // --- Projects ---
  getProjects(): Project[] {
    const data = localStorage.getItem(KEYS.PROJECTS);
    if (!data) {
      this.saveProjects(INITIAL_PROJECTS);
      return INITIAL_PROJECTS;
    }
    try {
      return JSON.parse(data);
    } catch {
      return INITIAL_PROJECTS;
    }
  }

  saveProjects(projects: Project[]): void {
    localStorage.setItem(KEYS.PROJECTS, JSON.stringify(projects));
  }

  getActiveProjectId(): string {
    const id = localStorage.getItem(KEYS.ACTIVE_PROJECT_ID);
    if (!id) {
      const defaultId = INITIAL_PROJECTS[0].id;
      this.setActiveProjectId(defaultId);
      return defaultId;
    }
    return id;
  }

  setActiveProjectId(id: string): void {
    localStorage.setItem(KEYS.ACTIVE_PROJECT_ID, id);
  }

  getActiveProject(): Project {
    const projects = this.getProjects();
    const activeId = this.getActiveProjectId();
    return projects.find((p) => p.id === activeId) || projects[0] || INITIAL_PROJECTS[0];
  }

  createProject(newProject: Project): void {
    const projects = this.getProjects();
    projects.unshift(newProject);
    this.saveProjects(projects);
    this.setActiveProjectId(newProject.id);

    // Initialize blank or cloned state for new project
    this.saveRequirements(newProject.id, {
      ...INITIAL_REQUIREMENTS_BUNDLE,
      projectId: newProject.id,
      rawPrompt: newProject.description
    });
  }

  updateProject(updated: Project): void {
    const projects = this.getProjects();
    const idx = projects.findIndex((p) => p.id === updated.id);
    if (idx !== -1) {
      projects[idx] = { ...updated, updatedAt: new Date().toISOString() };
      this.saveProjects(projects);
    }
  }

  // --- Requirements ---
  getRequirements(projectId?: string): RequirementsBundle {
    const pid = projectId || this.getActiveProjectId();
    const data = localStorage.getItem(KEYS.REQUIREMENTS + pid);
    if (!data) {
      return INITIAL_REQUIREMENTS_BUNDLE;
    }
    try {
      return JSON.parse(data);
    } catch {
      return INITIAL_REQUIREMENTS_BUNDLE;
    }
  }

  saveRequirements(projectId: string, bundle: RequirementsBundle): void {
    localStorage.setItem(KEYS.REQUIREMENTS + projectId, JSON.stringify(bundle));
  }

  // --- Quality ---
  getQuality(projectId?: string): RequirementQualityEvaluation {
    const pid = projectId || this.getActiveProjectId();
    const data = localStorage.getItem(KEYS.QUALITY + pid);
    if (!data) {
      return INITIAL_QUALITY_EVALUATION;
    }
    try {
      return JSON.parse(data);
    } catch {
      return INITIAL_QUALITY_EVALUATION;
    }
  }

  saveQuality(projectId: string, quality: RequirementQualityEvaluation): void {
    localStorage.setItem(KEYS.QUALITY + projectId, JSON.stringify(quality));
  }

  // --- Architecture ---
  getArchitecture(projectId?: string): ArchitectureDesign {
    const pid = projectId || this.getActiveProjectId();
    const data = localStorage.getItem(KEYS.ARCHITECTURE + pid);
    if (!data) {
      return INITIAL_ARCHITECTURE_DESIGN;
    }
    try {
      return JSON.parse(data);
    } catch {
      return INITIAL_ARCHITECTURE_DESIGN;
    }
  }

  saveArchitecture(projectId: string, arch: ArchitectureDesign): void {
    localStorage.setItem(KEYS.ARCHITECTURE + projectId, JSON.stringify(arch));
  }

  // --- Database ---
  getDatabase(projectId?: string): DatabaseDesignData {
    const pid = projectId || this.getActiveProjectId();
    const data = localStorage.getItem(KEYS.DATABASE + pid);
    if (!data) {
      return INITIAL_DATABASE_DESIGN;
    }
    try {
      return JSON.parse(data);
    } catch {
      return INITIAL_DATABASE_DESIGN;
    }
  }

  saveDatabase(projectId: string, db: DatabaseDesignData): void {
    localStorage.setItem(KEYS.DATABASE + projectId, JSON.stringify(db));
  }

  // --- API Design ---
  getApiDesign(projectId?: string): ApiDesignData {
    const pid = projectId || this.getActiveProjectId();
    const data = localStorage.getItem(KEYS.API_DESIGN + pid);
    if (!data) {
      return INITIAL_API_DESIGN;
    }
    try {
      return JSON.parse(data);
    } catch {
      return INITIAL_API_DESIGN;
    }
  }

  saveApiDesign(projectId: string, api: ApiDesignData): void {
    localStorage.setItem(KEYS.API_DESIGN + projectId, JSON.stringify(api));
  }

  // --- Testing ---
  getTesting(projectId?: string): TestEngineeringData {
    const pid = projectId || this.getActiveProjectId();
    const data = localStorage.getItem(KEYS.TESTING + pid);
    if (!data) {
      return INITIAL_TEST_ENGINEERING;
    }
    try {
      return JSON.parse(data);
    } catch {
      return INITIAL_TEST_ENGINEERING;
    }
  }

  saveTesting(projectId: string, testData: TestEngineeringData): void {
    localStorage.setItem(KEYS.TESTING + projectId, JSON.stringify(testData));
  }

  // --- Planning ---
  getPlanning(projectId?: string): ProjectPlanningData {
    const pid = projectId || this.getActiveProjectId();
    const data = localStorage.getItem(KEYS.PLANNING + pid);
    if (!data) {
      return INITIAL_PROJECT_PLANNING;
    }
    try {
      return JSON.parse(data);
    } catch {
      return INITIAL_PROJECT_PLANNING;
    }
  }

  savePlanning(projectId: string, plan: ProjectPlanningData): void {
    localStorage.setItem(KEYS.PLANNING + projectId, JSON.stringify(plan));
  }

  // --- Agents & Pipeline ---
  getAgents(): Agent[] {
    const data = localStorage.getItem(KEYS.AGENTS);
    if (!data) return INITIAL_AGENTS;
    try {
      return JSON.parse(data);
    } catch {
      return INITIAL_AGENTS;
    }
  }

  getPipelineStages(): PipelineStage[] {
    const data = localStorage.getItem(KEYS.PIPELINE);
    if (!data) return INITIAL_PIPELINE_STAGES;
    try {
      return JSON.parse(data);
    } catch {
      return INITIAL_PIPELINE_STAGES;
    }
  }

  // --- Activity Logs ---
  getLogs(): AgentLogEntry[] {
    const data = localStorage.getItem(KEYS.LOGS);
    if (!data) return INITIAL_ACTIVITY_LOGS;
    try {
      return JSON.parse(data);
    } catch {
      return INITIAL_ACTIVITY_LOGS;
    }
  }

  addLog(entry: Omit<AgentLogEntry, 'id' | 'timestamp'>): void {
    const logs = this.getLogs();
    const newEntry: AgentLogEntry = {
      ...entry,
      id: 'log-' + Date.now(),
      timestamp: 'Just now'
    };
    logs.unshift(newEntry);
    localStorage.setItem(KEYS.LOGS, JSON.stringify(logs.slice(0, 50)));
  }

  // --- Reports ---
  getReports(): Report[] {
    const data = localStorage.getItem(KEYS.REPORTS);
    if (!data) return INITIAL_REPORTS;
    try {
      return JSON.parse(data);
    } catch {
      return INITIAL_REPORTS;
    }
  }

  // --- Analytics ---
  getAnalytics(): AnalyticsData {
    const data = localStorage.getItem(KEYS.ANALYTICS);
    if (!data) return INITIAL_ANALYTICS_DATA;
    try {
      return JSON.parse(data);
    } catch {
      return INITIAL_ANALYTICS_DATA;
    }
  }

  // --- Reset All Data ---
  resetToDefault(): void {
    localStorage.clear();
    this.saveProjects(INITIAL_PROJECTS);
    this.setActiveProjectId(INITIAL_PROJECTS[0].id);
  }
}

export const storageService = new ProjectStorageService();
