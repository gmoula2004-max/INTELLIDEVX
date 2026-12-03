import { ProjectPlanningData } from '../types';
import { storageService } from './projectStorageService';

export const planningService = {
  getPlanning(projectId?: string): Promise<ProjectPlanningData> {
    return Promise.resolve(storageService.getPlanning(projectId));
  },
  savePlanning(projectId: string, data: ProjectPlanningData): Promise<ProjectPlanningData> {
    storageService.savePlanning(projectId, data);
    return Promise.resolve(data);
  }
};
