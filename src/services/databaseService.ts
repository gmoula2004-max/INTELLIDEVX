import { DatabaseDesignData } from '../types';
import { storageService } from './projectStorageService';

export const databaseService = {
  getDatabase(projectId?: string): Promise<DatabaseDesignData> {
    return Promise.resolve(storageService.getDatabase(projectId));
  },
  saveDatabase(projectId: string, db: DatabaseDesignData): Promise<DatabaseDesignData> {
    storageService.saveDatabase(projectId, db);
    return Promise.resolve(db);
  }
};
