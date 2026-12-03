export type ProjectDomain = 
  | 'Education / Enterprise'
  | 'E-Commerce / Delivery'
  | 'FinTech & Banking'
  | 'HealthTech / IoT'
  | 'DevOps / Cloud SaaS'
  | 'EdTech & Learning'
  | 'Robotics & IoT'
  | 'Enterprise ERP'
  | string;

export type ProjectStatus = 'draft' | 'analyzing' | 'in_progress' | 'completed' | 'failed' | 'Draft' | 'In Progress' | 'Active' | 'In Review' | 'Completed' | 'Archived' | string;

export interface ProjectConfig {
  architectureType: 'Microservices' | 'Modular Monolith' | 'Serverless Event-Driven' | 'Hexagonal' | string;
  primaryTechStack: string[];
  databaseType: string;
  securityLevel: string;
  activeAgentIds: string[];
}

export interface Project {
  id: string;
  name: string;
  code: string;
  tagline: string;
  description: string;
  target_users?: string;
  domain: ProjectDomain;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
  config: ProjectConfig;
  metrics: {
    qualityScore: number;
    activeAgents: number;
    artifactsCount: number;
    riskScore: number;
    riskLevel: 'Low' | 'Medium' | 'High' | string;
    requirementsCount: number;
    endpointsCount: number;
    testCasesCount: number;
    entitiesCount: number;
  };
}
