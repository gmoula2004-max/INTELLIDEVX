import { Project } from '../types';
import { storageService } from './projectStorageService';

export const projectService = {
  getAllProjects(): Promise<Project[]> {
    return Promise.resolve(storageService.getProjects());
  },
  
  getActiveProject(): Promise<Project> {
    return Promise.resolve(storageService.getActiveProject());
  },

  setActiveProject(id: string): Promise<Project> {
    storageService.setActiveProjectId(id);
    return Promise.resolve(storageService.getActiveProject());
  },

  createProject(project: Project): Promise<Project> {
    storageService.createProject(project);
    return Promise.resolve(project);
  },

  updateProject(project: Project): Promise<Project> {
    storageService.updateProject(project);
    return Promise.resolve(project);
  },

  resetAll(): Promise<void> {
    storageService.resetToDefault();
    return Promise.resolve();
  }
};
