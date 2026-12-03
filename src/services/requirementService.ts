import { FunctionalRequirement, NonFunctionalRequirement, UserStory, RequirementsBundle } from '../types';
import { storageService } from './projectStorageService';

export const requirementService = {
  getRequirements(projectId?: string): Promise<RequirementsBundle> {
    return Promise.resolve(storageService.getRequirements(projectId));
  },

  saveRequirements(projectId: string, bundle: RequirementsBundle): Promise<RequirementsBundle> {
    storageService.saveRequirements(projectId, bundle);
    return Promise.resolve(bundle);
  },

  addFunctionalRequirement(projectId: string, req: FunctionalRequirement): Promise<RequirementsBundle> {
    const bundle = storageService.getRequirements(projectId);
    bundle.functional.unshift(req);
    storageService.saveRequirements(projectId, bundle);
    return Promise.resolve(bundle);
  },

  updateFunctionalRequirement(projectId: string, req: FunctionalRequirement): Promise<RequirementsBundle> {
    const bundle = storageService.getRequirements(projectId);
    const idx = bundle.functional.findIndex(f => f.id === req.id);
    if (idx !== -1) {
      bundle.functional[idx] = req;
      storageService.saveRequirements(projectId, bundle);
    }
    return Promise.resolve(bundle);
  },

  deleteFunctionalRequirement(projectId: string, reqId: string): Promise<RequirementsBundle> {
    const bundle = storageService.getRequirements(projectId);
    bundle.functional = bundle.functional.filter(f => f.id !== reqId);
    storageService.saveRequirements(projectId, bundle);
    return Promise.resolve(bundle);
  },

  addNonFunctionalRequirement(projectId: string, nfr: NonFunctionalRequirement): Promise<RequirementsBundle> {
    const bundle = storageService.getRequirements(projectId);
    bundle.nonFunctional.unshift(nfr);
    storageService.saveRequirements(projectId, bundle);
    return Promise.resolve(bundle);
  },

  addUserStory(projectId: string, story: UserStory): Promise<RequirementsBundle> {
    const bundle = storageService.getRequirements(projectId);
    bundle.userStories.unshift(story);
    storageService.saveRequirements(projectId, bundle);
    return Promise.resolve(bundle);
  }
};
