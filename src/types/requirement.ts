export type RequirementPriority = 'Critical' | 'High' | 'Medium' | 'Low' | string;
export type RequirementStatus = 'Approved' | 'In Review' | 'Draft' | 'Needs Clarification' | 'Needs Review' | string;
export type RequirementCategory = 
  | 'Attendance & Access'
  | 'Academic Administration'
  | 'Security & Facilities'
  | 'Grading & Exams'
  | 'Library & Resources'
  | 'Finance & Dining'
  | 'Analytics & Insights'
  | 'User Management'
  | 'Catalog & Search'
  | 'Order Processing'
  | 'Payment & Billing'
  | 'Delivery Logistics'
  | 'Notifications'
  | 'Analytics & Admin'
  | 'Security & Compliance'
  | 'Performance & Reliability'
  | string;

export interface FunctionalRequirement {
  id: string;
  title: string;
  statement: string;
  category: RequirementCategory;
  priority: RequirementPriority;
  status: RequirementStatus;
  complexity?: 'Low' | 'Medium' | 'High' | string;
  qualityScore?: number;
  associatedUserStories?: string[];
  acceptanceCriteria: string[];
  dependencies?: string[];
}

export interface NonFunctionalRequirement {
  id: string;
  title?: string;
  statement?: string;
  category: 'Performance' | 'Scalability' | 'Security' | 'Availability' | 'Maintainability' | 'Usability' | 'Data Integrity' | 'Disaster Recovery' | string;
  metric?: string;
  targetValue: string;
  verificationMethod?: string;
  description?: string;
  priority?: RequirementPriority;
  status?: RequirementStatus;
}

export interface UserStory {
  id: string;
  role: string;
  goal: string;
  benefit: string;
  epic?: string;
  storyPoints: number;
  priority: RequirementPriority;
  status?: RequirementStatus;
  acceptanceCriteria: string[];
  linkedRequirements?: string[];
}

export interface RequirementsBundle {
  projectId: string;
  rawPrompt: string;
  functional: FunctionalRequirement[];
  nonFunctional: NonFunctionalRequirement[];
  userStories: UserStory[];
  lastAnalyzedAt: string;
}
