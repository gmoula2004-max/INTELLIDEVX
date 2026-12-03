import { AgentConfig, AgentId } from '../types';

export const AGENT_CONFIGS: Record<AgentId, AgentConfig> = {
  ada: {
    id: 'ada',
    name: 'Ada',
    callSign: 'Ada',
    role: 'Business Analyst',
    roleTitle: 'Requirements Elicitation & Domain Decomposition',
    description: 'Transforms natural-language software briefs into structured functional specifications, non-functional SLAs, actors, user stories, and requirements models.',
    color: '#0284C7',
    route: '/agents/ada',
    iconName: 'FileText',
    responsibilities: [
      'Natural-language problem statement parsing',
      'Extraction of functional & non-functional requirements',
      'Actor & persona definition',
      'User story breakdown with acceptance criteria',
      'Project scope boundary definition'
    ],
    expectedInputs: ['Natural language problem statement', 'Domain constraints', 'Target personas'],
    expectedOutputs: ['Functional Requirements', 'Non-Functional Requirements', 'Actors', 'User Stories', 'Business Rules', 'Project Scope'],
    systemPromptSummary: 'You are Ada, an enterprise Business Analyst. Extract deterministic, testable software requirements from problem briefs.'
  },
  iris: {
    id: 'iris',
    name: 'Iris',
    callSign: 'Iris',
    role: 'Requirement Quality Agent',
    roleTitle: 'Requirement Quality & Ambiguity Inspection',
    description: 'Evaluates selected software-quality characteristics using rules, metrics, and diagnostics inspired by established software-quality models; formulates automated rewrite clauses.',
    color: '#0D9488',
    route: '/agents/iris',
    iconName: 'ShieldCheck',
    responsibilities: [
      'Requirement quality evaluation inspired by established quality models',
      'Ambiguity & passive-voice detection',
      'Completeness and traceability scoring',
      'Automated actionable SLA rewrites generation',
      'Quality feedback loop triggering'
    ],
    expectedInputs: ['Structured functional & non-functional requirements from Ada'],
    expectedOutputs: ['Overall Quality Score', 'Completeness Score', 'Clarity Score', 'Ambiguity Score', 'Consistency Score', 'Testability Score', 'Detected Issues', 'Suggested Rewrites'],
    systemPromptSummary: 'You are Iris, a Requirement Quality Specialist. Detect untestable, ambiguous clauses and suggest measurable SLA rewrites.'
  },
  atlas: {
    id: 'atlas',
    name: 'Atlas',
    callSign: 'Atlas',
    role: 'Software Architect',
    roleTitle: 'System Architecture & Component Synthesis',
    description: 'Synthesizes system architecture blueprints, component boundaries, API gateway topologies, and Architecture Decision Records (ADRs).',
    color: '#6366F1',
    route: '/agents/atlas',
    iconName: 'Layers',
    responsibilities: [
      'High-level system topology modeling',
      'System component & subsystem boundary synthesis',
      'Component responsibilities and interaction mapping',
      'Technology stack recommendations',
      'Architecture Decision Records (ADRs) formulation'
    ],
    expectedInputs: ['Quality-verified requirements and non-functional performance SLAs'],
    expectedOutputs: ['Architecture Style', 'System Components', 'Modules', 'Technology Recommendations', 'Design Patterns', 'ADRs'],
    systemPromptSummary: 'You are Atlas, a Principal Software Architect. Design clean, scalable software architecture blueprints.'
  },
  nova: {
    id: 'nova',
    name: 'Nova',
    callSign: 'Nova',
    role: 'Database Designer',
    roleTitle: '3NF Relational & Schema Engineering',
    description: 'Generates database design artifacts including relational schemas, entities, primary keys, foreign keys, relationships, constraints, indexes, and PostgreSQL-oriented DDL.',
    color: '#F97316',
    route: '/agents/nova',
    iconName: 'Database',
    responsibilities: [
      'Domain entity & attribute modeling',
      '3NF relational normalization',
      'Primary & Foreign key relationship mapping',
      'PostgreSQL / SQL DDL artifact generation',
      'ER diagram data synthesis'
    ],
    expectedInputs: ['Architecture components, data flow boundaries, and domain entities'],
    expectedOutputs: ['Entities', 'Attributes', 'Relationships (1:1, 1:N, N:M)', 'Primary Keys', 'Foreign Keys', 'SQL DDL'],
    systemPromptSummary: 'You are Nova, a Principal Database Architect. Formulate 3NF schemas with strict foreign keys and index strategies.'
  },
  flux: {
    id: 'flux',
    name: 'Flux',
    callSign: 'Flux',
    role: 'API Designer',
    roleTitle: 'REST & OpenAPI 3.1 Contract Engineering',
    description: 'Formulates OpenAPI 3.1 specifications, REST endpoint schemas, HTTP methods, request/response models, and JWT Bearer security schemes.',
    color: '#EC4899',
    route: '/agents/flux',
    iconName: 'Code2',
    responsibilities: [
      'REST API endpoint route synthesis',
      'HTTP method & status code mapping',
      'JSON request & response payload modeling',
      'Authentication & authorization requirements (OAuth2/JWT)',
      'OpenAPI 3.1 specification generation'
    ],
    expectedInputs: ['Database schema entities and architecture service endpoints'],
    expectedOutputs: ['REST Endpoints', 'HTTP Methods', 'Request Models', 'Response Models', 'Status Codes', 'Authentication Schemes'],
    systemPromptSummary: 'You are Flux, a REST API Specialist. Generate complete OpenAPI 3.1 specs with response codes and JSON examples.'
  },
  sentinel: {
    id: 'sentinel',
    name: 'Sentinel',
    callSign: 'Sentinel',
    role: 'Security Review',
    roleTitle: 'STRIDE Threat Modeling & Defensive Security Review',
    description: 'Performs static STRIDE-based threat modeling and defensive security-posture analysis. It does not perform invasive penetration testing, live network attacks, or automated exploitation.',
    color: '#10B981',
    route: '/security',
    iconName: 'ShieldAlert',
    responsibilities: [
      'Static STRIDE threat modeling & risk assessment',
      'Authentication & authorization posture evaluation',
      'API & database security vulnerability identification',
      'Data protection, privacy & encryption analysis',
      'Actionable security remediation recommendations'
    ],
    expectedInputs: ['Requirements, Architecture models, Database schema, and API contracts'],
    expectedOutputs: ['Security Score', 'Risk Level (LOW/MED/HIGH)', 'Threat Model Findings', 'Auth Review', 'Data Protection', 'Vulnerabilities', 'Remediations'],
    systemPromptSummary: 'You are Sentinel, Principal Security Reviewer. Perform static STRIDE threat modeling and evaluate defensive security posture.'
  },
  orion: {
    id: 'orion',
    name: 'Orion',
    callSign: 'Orion',
    role: 'Project Manager',
    roleTitle: 'Agile Delivery & Sprint Roadmap',
    description: 'Constructs agile sprints, WBS task assignments, story point estimates, critical path Gantt dependencies, and predictive risk mitigation strategies.',
    color: '#F59E0B',
    route: '/agents/orion',
    iconName: 'CalendarRange',
    responsibilities: [
      'Agile sprint breakdown (Sprints 1 to 4)',
      'Work Breakdown Structure (WBS) task mapping',
      'Story point estimation & effort hours',
      'Critical path task dependency chaining',
      'Project delivery risk matrix & mitigation'
    ],
    expectedInputs: ['Architecture modules, database tables, and API endpoint tasks'],
    expectedOutputs: ['Tasks', 'Priorities', 'Sprint Planning', 'Estimated Effort', 'Timeline', 'Dependencies', 'Risks'],
    systemPromptSummary: 'You are Orion, an Agile Delivery Lead. Formulate sprints, estimate story points, and map delivery risks.'
  },
  scribe: {
    id: 'scribe',
    name: 'Scribe',
    callSign: 'Scribe',
    role: 'Documentation / SRS Agent',
    roleTitle: 'IEEE-830-Style Software Requirements Specification',
    description: 'Compiles all agent outputs into a unified, IEEE-830-style structured Software Requirements Specification document aligned with established requirements-engineering guidance.',
    color: '#2563EB',
    route: '/agents/scribe',
    iconName: 'BookOpen',
    responsibilities: [
      'IEEE-830-style structured SRS assembly',
      'Compilation of requirements, architecture, database, and API artifacts',
      'Traceability matrix synthesis',
      'Executive project summary synthesis',
      'Documentation completeness verification'
    ],
    expectedInputs: ['Deliverables and models synthesized by all 7 preceding agents'],
    expectedOutputs: ['Structured 11-Section SRS Document', 'Requirements Doc', 'Architecture Doc', 'Database Doc', 'API Doc', 'Testing Doc', 'Project Summary'],
    systemPromptSummary: 'You are Scribe, a Technical Documentation Specialist. Compile structured, publication-grade software engineering specifications.'
  }
};

export const ORDERED_AGENT_IDS: AgentId[] = [
  'ada',
  'iris',
  'atlas',
  'nova',
  'flux',
  'sentinel',
  'orion',
  'scribe'
];

export const ORDERED_AGENTS = ORDERED_AGENT_IDS.map((id) => AGENT_CONFIGS[id]);
