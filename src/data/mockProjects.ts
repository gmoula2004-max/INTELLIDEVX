import { Project } from '../types';

export const INITIAL_PROJECTS: Project[] = [
  {
    id: 'proj-ecommerce',
    name: 'E-Commerce Platform',
    code: 'ECOM',
    tagline: 'High-concurrency omnichannel marketplace with distributed catalog and order checkout',
    description: 'An enterprise multi-tenant e-commerce system featuring real-time inventory management, PCI-DSS compliant checkout, dynamic discount rules, payment gateway integration, and automated logistics tracking.',
    domain: 'E-Commerce / Delivery',
    status: 'Active',
    createdAt: '2026-08-10T09:00:00.000Z',
    updatedAt: '2026-09-02T14:30:00.000Z',
    config: {
      architectureType: 'Microservices',
      primaryTechStack: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Redis', 'Kafka', 'Docker'],
      databaseType: 'PostgreSQL + Redis Cache',
      securityLevel: 'PCI-DSS Compliant (OAuth2 + Stripe Vault)',
      activeAgentIds: [
        'business-analyst',
        'requirement-quality',
        'software-architect',
        'database-designer',
        'api-designer',
        'testing-agent',
        'project-manager'
      ]
    },
    metrics: {
      qualityScore: 89,
      activeAgents: 7,
      artifactsCount: 74,
      riskScore: 16,
      riskLevel: 'Low',
      requirementsCount: 22,
      endpointsCount: 18,
      testCasesCount: 38,
      entitiesCount: 10
    }
  },
  {
    id: 'proj-hospital',
    name: 'Hospital Management System',
    code: 'HMS',
    tagline: 'Unified clinical workflow, electronic health records (EHR), and telemetry triage',
    description: 'A HIPAA-compliant clinical hospital information system integrating outpatient OPD scheduling, electronic medical records, real-time ICU telemetry ingestion, pharmacy dispensing, and doctor consultation workflows.',
    domain: 'HealthTech / IoT',
    status: 'Active',
    createdAt: '2026-08-15T11:00:00.000Z',
    updatedAt: '2026-09-04T16:15:00.000Z',
    config: {
      architectureType: 'Microservices',
      primaryTechStack: ['React', 'TypeScript', 'Python FastAPI', 'PostgreSQL', 'TimescaleDB', 'Kubernetes'],
      databaseType: 'PostgreSQL 18 + TimescaleDB',
      securityLevel: 'HIPAA & HL7/FHIR Compliant (AES-256 GCM)',
      activeAgentIds: [
        'business-analyst',
        'requirement-quality',
        'software-architect',
        'database-designer',
        'api-designer',
        'testing-agent',
        'project-manager'
      ]
    },
    metrics: {
      qualityScore: 92,
      activeAgents: 7,
      artifactsCount: 82,
      riskScore: 12,
      riskLevel: 'Low',
      requirementsCount: 24,
      endpointsCount: 20,
      testCasesCount: 42,
      entitiesCount: 12
    }
  },
  {
    id: 'proj-learning',
    name: 'Online Learning Platform',
    code: 'OLP',
    tagline: 'Interactive code sandboxing, video lecture delivery, and automated rubric grading',
    description: 'A cloud-native EdTech learning ecosystem supporting live interactive code evaluation sandboxes, multi-tier curriculum enrollments, peer review forums, certificate verification, and automated assignment grading.',
    domain: 'Education / Enterprise',
    status: 'In Review',
    createdAt: '2026-08-20T10:00:00.000Z',
    updatedAt: '2026-09-01T09:45:00.000Z',
    config: {
      architectureType: 'Modular Monolith',
      primaryTechStack: ['React', 'TypeScript', 'Go', 'PostgreSQL', 'Redis', 'Docker'],
      databaseType: 'PostgreSQL 18 Relational',
      securityLevel: 'FERPA & SOC2 Compliant (Role-Based RBAC)',
      activeAgentIds: [
        'business-analyst',
        'requirement-quality',
        'software-architect',
        'database-designer',
        'api-designer',
        'testing-agent'
      ]
    },
    metrics: {
      qualityScore: 86,
      activeAgents: 6,
      artifactsCount: 56,
      riskScore: 20,
      riskLevel: 'Low',
      requirementsCount: 18,
      endpointsCount: 14,
      testCasesCount: 28,
      entitiesCount: 8
    }
  },
  {
    id: 'proj-smartagri',
    name: 'Smart Agriculture Platform',
    code: 'AGRI',
    tagline: 'IoT soil moisture telemetry, weather station ingestion, and predictive irrigation scheduling',
    description: 'An IoT-driven precision agriculture management system aggregating LoRaWAN soil moisture probes, automated drip irrigation valves, crop yield forecasting models, and automated supply chain distribution.',
    domain: 'Autonomous & Robotics',
    status: 'Draft',
    createdAt: '2026-08-25T14:00:00.000Z',
    updatedAt: '2026-08-30T17:20:00.000Z',
    config: {
      architectureType: 'Serverless Event-Driven',
      primaryTechStack: ['React', 'TypeScript', 'Python', 'MQTT', 'TimescaleDB', 'AWS IoT'],
      databaseType: 'Hybrid TimeSeries + SQL',
      securityLevel: 'IoT Mutual TLS & Token Auth',
      activeAgentIds: [
        'business-analyst',
        'requirement-quality',
        'software-architect',
        'database-designer',
        'api-designer'
      ]
    },
    metrics: {
      qualityScore: 84,
      activeAgents: 5,
      artifactsCount: 44,
      riskScore: 22,
      riskLevel: 'Medium',
      requirementsCount: 15,
      endpointsCount: 12,
      testCasesCount: 24,
      entitiesCount: 7
    }
  }
];
