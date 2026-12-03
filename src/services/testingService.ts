import { TestEngineeringData } from '../types';
import { storageService } from './projectStorageService';

export const testingService = {
  getTesting(projectId?: string): Promise<TestEngineeringData> {
    return Promise.resolve(storageService.getTesting(projectId));
  },
  saveTesting(projectId: string, data: TestEngineeringData): Promise<TestEngineeringData> {
    storageService.saveTesting(projectId, data);
    return Promise.resolve(data);
  }
};
