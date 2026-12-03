export type ArchitectureNodeType = 
  | 'gateway' 
  | 'microservice' 
  | 'database' 
  | 'cache' 
  | 'message-broker' 
  | 'auth' 
  | 'external' 
  | 'client'
  | string;

export interface ArchitectureNode {
  id: string;
  name: string;
  type?: ArchitectureNodeType;
  tier: string;
  role?: string;
  description?: string;
  tech: string;
  protocol: string;
  latencyBudget: string;
  technologies?: string[];
  connections?: string[];
  port?: string | number;
  status?: 'Healthy' | 'Active' | 'Planned' | string;
  throughputEstimate?: string;
  responsibilities?: string[];
  databaseAttached?: string;
  position?: { x: number; y: number };
}

export interface TechnologyItem {
  category: 'Frontend' | 'Backend / Services' | 'Database & Storage' | 'Infrastructure & Messaging' | 'Security & Observability' | string;
  name: string;
  version?: string;
  rationale?: string;
  icon?: string;
}

export interface DesignPattern {
  name: string;
  category?: 'Architectural' | 'Integration' | 'Resilience' | 'Data' | string;
  purpose?: string;
  appliedIn?: string;
  description?: string;
  status?: string;
}

export interface ArchitectureDecision {
  id: string;
  title: string;
  status: string;
  context: string;
  decision: string;
  consequences: string;
}

export interface ArchitectureDesign {
  id?: string;
  projectId: string;
  style: string;
  tagline?: string;
  summary: string;
  nodes: ArchitectureNode[];
  technologies?: TechnologyItem[];
  techRecommendations?: {
    frontend: string[];
    backend: string[];
    database: string[];
    messaging: string[];
    infrastructure: string[];
  };
  patterns: DesignPattern[];
  decisions?: ArchitectureDecision[];
  scalabilitySummary?: string;
  securitySummary?: string;
  generatedAt?: string;
}
