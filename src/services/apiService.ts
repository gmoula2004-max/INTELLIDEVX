import { ApiDesignData } from '../types';
import { storageService } from './projectStorageService';

export const apiService = {
  getApiDesign(projectId?: string): Promise<ApiDesignData> {
    return Promise.resolve(storageService.getApiDesign(projectId));
  },
  saveApiDesign(projectId: string, api: ApiDesignData): Promise<ApiDesignData> {
    storageService.saveApiDesign(projectId, api);
    return Promise.resolve(api);
  }
};
