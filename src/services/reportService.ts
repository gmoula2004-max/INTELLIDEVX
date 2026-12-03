import { Report } from '../types';
import { storageService } from './projectStorageService';

export const reportService = {
  getReports(): Promise<Report[]> {
    return Promise.resolve(storageService.getReports());
  }
};
