import { ArchitectureDesign } from '../types';
import { storageService } from './projectStorageService';

export const architectureService = {
  getArchitecture(projectId?: string): Promise<ArchitectureDesign> {
    return Promise.resolve(storageService.getArchitecture(projectId));
  },
  saveArchitecture(projectId: string, arch: ArchitectureDesign): Promise<ArchitectureDesign> {
    storageService.saveArchitecture(projectId, arch);
    return Promise.resolve(arch);
  }
};
