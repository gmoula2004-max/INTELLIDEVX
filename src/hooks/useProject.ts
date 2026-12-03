import { useState, useCallback } from 'react';
import { Project } from '../types';
import { storageService } from '../services/projectStorageService';
import { showToast } from './useToast';

export function useProject() {
  const [projects, setProjects] = useState<Project[]>(() => storageService.getProjects());
  const [activeProject, setActiveProjectState] = useState<Project>(() => storageService.getActiveProject());
  const [isLoading] = useState(false);

  const loadProjects = useCallback(() => {
    const list = storageService.getProjects();
    const active = storageService.getActiveProject();
    setProjects(list);
    setActiveProjectState(active);
  }, []);

  const switchProject = useCallback((id: string) => {
    storageService.setActiveProjectId(id);
    const updatedActive = storageService.getActiveProject();
    setActiveProjectState(updatedActive);
    showToast({
      title: 'Workspace Switched',
      description: `Active project set to ${updatedActive.name}`,
      type: 'info'
    });
  }, []);

  const createNewProject = useCallback((project: Project) => {
    storageService.createProject(project);
    loadProjects();
    showToast({
      title: 'Project Created',
      description: `Workspace initialized for ${project.name}`,
      type: 'success'
    });
  }, [loadProjects]);

  const updateActiveProject = useCallback((updated: Project) => {
    storageService.updateProject(updated);
    setActiveProjectState(updated);
    loadProjects();
  }, [loadProjects]);

  const resetAllData = useCallback(() => {
    storageService.resetToDefault();
    loadProjects();
    showToast({
      title: 'Environment Reset',
      description: 'Workspace restored to default SmartFood seed dataset.',
      type: 'warning'
    });
  }, [loadProjects]);

  return {
    projects,
    activeProject,
    isLoading,
    switchProject,
    createNewProject,
    updateActiveProject,
    resetAllData,
    reloadProjects: loadProjects
  };
}
