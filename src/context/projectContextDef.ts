import { createContext, useContext } from 'react';
import { Project, ProjectState, AgentId } from '../types';

export interface ProjectContextType {
  projects: Project[];
  activeProjectId: string;
  activeProject: Project | null;
  activeState: ProjectState;
  isAnalyzing: boolean;
  currentRunningAgent: AgentId | null;
  activeStepMessage: string;
  activeProgressPercent: number;
  lastError: string | null;
  clearError: () => void;
  createProject: (name: string, problemStatement: string, targetUsers?: string, domain?: string) => Promise<string>;
  selectProject: (projectId: string) => void;
  deleteProject: (projectId: string) => void;
  runSingleAgent: (agentId: AgentId) => Promise<void>;
  runFullWorkflow: (enableFeedbackLoop?: boolean, projectIdOverride?: string) => Promise<void>;
  applyQualityFix: (issueId: string) => void;
  resetActiveProject: () => void;
  refreshArtifacts: (projectId?: string) => Promise<void>;
}

export const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(id: string): boolean {
  return UUID_REGEX.test(id);
}

export function useProjectContext(): ProjectContextType {
  const context = useContext(ProjectContext);
  if (!context) {
    throw new Error('useProjectContext must be used within a ProjectProvider');
  }
  return context;
}
