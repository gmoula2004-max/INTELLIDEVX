import React, { useState, useEffect, useCallback, ReactNode } from 'react';
import { ProjectContext, isUuid } from './projectContextDef';
import {
  Project,
  ProjectState,
  AgentId,
  AgentStatus,
  AgentActivity,
  AgentSource,
  AdaRequirementsBundle,
  FunctionalRequirement,
  NonFunctionalRequirement,
  UserStory,
  IrisQualityReport,
  QualityIssue,
  AtlasArchitecture,
  ArchitectureComponent,
  NovaDatabaseSchema,
  DatabaseEntity,
  EntityAttribute,
  DatabaseRelationship,
  FluxApiSpecification,
  ApiEndpoint,
  SentinelTestSuite,
  TestCase,
  OrionProjectPlan,
  SprintPlan,
  ProjectTask,
  ProjectRisk,
  ScribeDocumentation,
  SrsSection
} from '../types';
import { extractConceptsFromText } from '../utils/conceptExtractor';
import {
  projectsApi,
  workflowApi,
  artifactsApi,
  agentsApi,
  BackendProjectResponse,
  BackendWorkflowRunResponse,
  BackendRequirementResponse,
  BackendAgentActivityResponse,
  BackendTestCaseResponse
} from '../services/api/apiClient';

interface RawQualityIssue {
  severity?: string;
  category?: string;
  description?: string;
}

interface RawArchitectureComponent {
  id?: string;
  name?: string;
  type?: string;
  layer?: string;
  responsibility?: string;
  responsibilities?: string[];
  description?: string;
  technology?: string;
  technologies?: string[];
  tech?: string;
  tech_stack?: string[];
  dependencies?: string[];
  connectsTo?: string[];
}

interface RawArchitectureService {
  name?: string;
  type?: string;
  description?: string;
  protocol?: string;
}

interface RawArchitectureData {
  architecture_style?: string;
  architecture_summary?: string;
  components?: RawArchitectureComponent[];
  services?: RawArchitectureService[];
  security_considerations?: string[];
  technology_recommendations?: {
    frontend?: string[];
    backend?: string[];
    database?: string[];
    messaging?: string[];
    devops?: string[];
  };
}

interface RawDbColumn {
  name?: string;
  data_type?: string;
  type?: string;
  primary_key?: boolean;
  unique?: boolean;
  nullable?: boolean;
  default?: string;
  description?: string;
}

interface RawDbForeignKey {
  column?: string;
  references_table?: string;
  references_column?: string;
}

interface RawDbConstraint {
  name?: string;
  expression?: string;
}

interface RawDbTable {
  name: string;
  description?: string;
  columns?: Array<RawDbColumn | string>;
  foreign_keys?: RawDbForeignKey[];
  constraints?: Array<string | RawDbConstraint>;
}

interface RawDbRelationship {
  source_table: string;
  target_table: string;
  relationship_type?: string;
}

interface RawDbIndex {
  table: string;
  columns: string[] | string;
  unique?: boolean;
}

interface RawDatabaseSchemaData {
  sql_ddl?: string;
  database_type?: string;
  tables?: RawDbTable[];
  relationships?: RawDbRelationship[];
  indexes?: RawDbIndex[];
}

interface RawApiEndpoint {
  method?: string;
  path?: string;
  summary?: string;
  description?: string;
  tags?: string[];
  authentication_required?: boolean;
  request_schema?: string;
  response_schema?: string;
  status_codes?: number[];
}

interface RawApiSpecData {
  base_path?: string;
  version?: string;
  authentication?: { mechanism?: string; type?: string };
  endpoints?: RawApiEndpoint[];
}

interface RawThreatItem {
  threat_id?: string;
  category?: string;
  severity?: string;
  description?: string;
  attack_vector?: string;
  affected_component?: string;
  mitigation?: string;
}

interface RawSecurityFinding {
  finding_id?: string;
  title?: string;
  severity?: string;
  description?: string;
  recommendation?: string;
}

interface RawSecurityAuditData {
  security_score?: number | string;
  threat_model?: RawThreatItem[];
  api_security_findings?: RawSecurityFinding[];
}

interface RawProjectTask {
  id?: string;
  task_id?: string;
  title?: string;
  description?: string;
  priority?: string;
  status?: string;
  story_points?: number | string;
  estimated_hours?: number | string;
  assigned_role?: string;
  role?: string;
  dependencies?: string[];
}

interface RawProjectSprint {
  sprint_id?: string;
  name?: string;
  goal?: string;
  total_story_points?: number | string;
  tasks?: Array<RawProjectTask | string>;
}

interface RawProjectRisk {
  risk_id?: string;
  title?: string;
  category?: string;
  probability?: string;
  impact?: string;
  mitigation?: string;
}

interface RawProjectPlanData {
  sprints?: RawProjectSprint[];
  risks?: RawProjectRisk[];
  delivery_metrics?: { total_story_points?: number | string };
}

interface RawSrsSection {
  section_number: number | string;
  title?: string;
  content?: string;
}

interface RawSrsData {
  sections?: RawSrsSection[];
  document_title?: string;
  document_version?: string;
  created_at?: string;
}

const STORAGE_KEYS = {
  PROJECTS: 'intellidevx_projects_v2',
  ACTIVE_ID: 'intellidevx_active_id_v2',
  STATES: 'intellidevx_states_v2'
};

function createInitialEmptyState(id: string, name: string, statement: string): ProjectState {
  const concepts = extractConceptsFromText(name, statement);
  const now = new Date().toISOString();

  return {
    projectId: id,
    projectName: name,
    projectIdea: statement,
    domain: concepts.domainTerm || 'Software Engineering',
    status: 'draft',
    createdAt: now,
    updatedAt: now,
    requirements: {
      functional: [],
      nonFunctional: [],
      actors: [],
      userStories: [],
      businessRules: [],
      scope: { inScope: [], outOfScope: [], assumptions: [] },
      extractedConcepts: concepts.entities
    },
    qualityReport: {
      overallScore: 0,
      rating: 'Needs Review',
      summary: 'Requirement quality review pending execution by Iris.',
      metrics: { completeness: 0, clarity: 0, ambiguity: 0, consistency: 0, testability: 0, overallScore: 0 },
      issues: [],
      suggestions: [],
      suggestedRewrites: [],
      source: 'simulated',
      evaluatedAt: now
    },
    architecture: {
      style: 'Microservices',
      description: 'Pending Atlas architecture synthesis.',
      components: [],
      techRecommendations: { frontend: [], backend: [], database: [], messaging: [], devops: [] },
      designPatterns: [],
      adrs: [],
      source: 'simulated'
    },
    databaseSchema: {
      databaseType: 'PostgreSQL 18 (Relational)',
      entities: [],
      relationships: [],
      sqlDDL: '-- Run Nova agent to generate PostgreSQL 18 database DDL',
      source: 'simulated'
    },
    apiSpecification: {
      openApiVersion: '3.1.0',
      baseUrl: 'https://api.intellidevx.local/v1',
      authType: 'Bearer JWT (OAuth2)',
      endpoints: [],
      totalEndpoints: 0,
      source: 'simulated'
    },
    testCases: {
      totalTests: 0,
      passedCount: 0,
      failedCount: 0,
      pendingCount: 0,
      codeCoveragePercent: 0,
      testCases: [],
      source: 'simulated'
    },
    projectPlan: {
      timelineWeeks: 0,
      totalSprints: 0,
      totalStoryPoints: 0,
      sprints: [],
      risks: [],
      source: 'simulated'
    },
    documentation: {
      title: `SRS - ${name}`,
      version: '0.1.0-DRAFT',
      generatedAt: now,
      standard: 'IEEE/ISO/IEC 29148',
      completenessPercent: 0,
      sections: [],
      source: 'simulated'
    },
    agentStatuses: {
      ada: 'idle',
      iris: 'idle',
      atlas: 'idle',
      nova: 'idle',
      flux: 'idle',
      sentinel: 'idle',
      orion: 'idle',
      scribe: 'idle'
    },
    agentActivities: [],
    workflowStatus: 'idle',
    currentAgent: null,
    overallProgress: 0
  };
}

// Generate pre-populated seed projects if none exist
function createSeedProject(id: string, name: string, statement: string): { project: Project; state: ProjectState } {
  const state = createInitialEmptyState(id, name, statement);
  const concepts = extractConceptsFromText(name, statement);
  const pEntity = concepts.primaryEntity || 'Resource';
  const sEntity = concepts.secondaryEntity || 'Transaction';

  state.architecture = {
    style: 'Modular Monolith',
    description: `Modular Clean Architecture topology for ${name} with decoupled service boundaries, asynchronous event notifications, and relational persistence.`,
    components: [
      {
        id: 'COMP-01',
        name: 'Identity & Access Management Subsystem',
        type: 'Backend Service',
        description: 'Handles authentication, JWT issuance, password hashing, and role-based access control (RBAC).',
        technologies: ['OAuth2', 'JWT', 'Argon2id', 'FastAPI Security'],
        responsibilities: ['Authentication', 'RBAC Enforcement', 'Session Security'],
        connectsTo: ['COMP-04', 'PostgreSQL']
      },
      {
        id: 'COMP-02',
        name: `${pEntity} Management Subsystem`,
        type: 'Backend Service',
        description: `Manages registration, lifecycle attributes, and operational state for ${pEntity} records.`,
        technologies: ['Python 3.12', 'FastAPI', 'SQLAlchemy 2.0'],
        responsibilities: [`${pEntity} CRUD`, 'Attribute Verification', 'State Transitions'],
        connectsTo: ['COMP-04', 'PostgreSQL']
      },
      {
        id: 'COMP-03',
        name: `${sEntity} Processing Engine`,
        type: 'Backend Service',
        description: `Orchestrates business workflows, validation rules, and transactional lifecycle for ${sEntity}.`,
        technologies: ['FastAPI', 'SQLAlchemy 2.0', 'Pydantic v2'],
        responsibilities: [`${sEntity} Orchestration`, 'Business Rules Engine', 'Transactional Integrity'],
        connectsTo: ['COMP-04', 'PostgreSQL']
      },
      {
        id: 'COMP-04',
        name: 'Audit & Event Dispatch Subsystem',
        type: 'Event Bus',
        description: 'Dispatches asynchronous event notifications and maintains immutable compliance audit records.',
        technologies: ['Redis Event Bus', 'Async IO', 'Event Streaming'],
        responsibilities: ['Notification Dispatch', 'Event Publishing', 'Audit Logging'],
        connectsTo: ['COMP-05']
      },
      {
        id: 'COMP-05',
        name: 'Operational Analytics & Reporting Service',
        type: 'Backend Service',
        description: 'Aggregates domain metrics, calculates operational conversion statistics, and generates exportable reports.',
        technologies: ['Pandas', 'SQLAlchemy 2.0', 'FastAPI Worker'],
        responsibilities: ['Metrics Aggregation', 'Operational Analytics', 'Report Generation'],
        connectsTo: ['PostgreSQL']
      }
    ],
    techRecommendations: {
      frontend: ['React 19', 'TypeScript', 'TailwindCSS', 'Vite'],
      backend: ['FastAPI', 'Python 3.12', 'SQLAlchemy 2.0'],
      database: ['PostgreSQL 18 Relational DB'],
      messaging: ['Redis Event Bus', 'Async Event Queue'],
      devops: ['Docker', 'GitHub Actions CI/CD']
    },
    designPatterns: [
      { name: 'Clean Layered Architecture', type: 'Architectural', purpose: 'Decouples domain models from infrastructure and API routes.' },
      { name: 'Transactional Outbox & Event Publishing', type: 'Messaging', purpose: 'Guarantees consistent domain event emission without 2PC locking.' }
    ],
    adrs: [
      {
        id: 'adr-1',
        title: 'ADR-001: Asynchronous Event Bus for Decoupled Notifications',
        status: 'Accepted',
        context: 'Need decoupled non-blocking audit logging and background notifications.',
        decision: 'Adopt Redis pub/sub event bus with asynchronous worker dispatch.',
        consequences: ['Improves system resilience, traceability, and latency isolation.']
      }
    ],
    source: 'simulated'
  };

  const project: Project = {
    id,
    name,
    code: id.toUpperCase().slice(0, 4),
    tagline: statement.slice(0, 80) + '...',
    description: statement,
    domain: state.domain,
    status: 'completed',
    createdAt: new Date(Date.now() - 3600 * 1000 * 24 * 3).toISOString(),
    updatedAt: new Date().toISOString()
  };

  return { project, state };
}

function mapBackendProject(bp: BackendProjectResponse): Project {
  const statement = bp.description || '';
  const concepts = extractConceptsFromText(bp.name, statement);
  return {
    id: bp.id,
    name: bp.name,
    code: concepts.projectAcronym || bp.id.slice(0, 4).toUpperCase(),
    tagline: statement.length > 90 ? statement.slice(0, 90) + '...' : statement,
    description: statement,
    domain: concepts.domainTerm || 'Software Engineering',
    status: bp.status || 'draft',
    createdAt: bp.created_at,
    updatedAt: bp.updated_at
  };
}

// ---------------------------------------------------------------------------
// Backend-to-Frontend Artifact Adapters (Safe, Read-Only Hydration)
// ---------------------------------------------------------------------------

function adaptRequirements(backendReqs: BackendRequirementResponse[], resolvedSource: AgentSource = 'real_llm'): AdaRequirementsBundle {
  const functional: FunctionalRequirement[] = [];
  const nonFunctional: NonFunctionalRequirement[] = [];
  const userStories: UserStory[] = [];

  backendReqs.forEach((r) => {
    const typeLower = (r.type || '').toLowerCase();
    if (typeLower === 'functional') {
      functional.push({
        id: r.id,
        title: r.text.length > 60 ? r.text.slice(0, 60) + '...' : r.text,
        statement: r.text,
        category: 'Functional Specification',
        priority: (r.priority ? (r.priority.charAt(0).toUpperCase() + r.priority.slice(1).toLowerCase()) : 'Medium'),
        status: (r.status ? (r.status.charAt(0).toUpperCase() + r.status.slice(1).toLowerCase()) : 'Approved'),
        qualityScore: r.quality_analysis?.overall_score,
        acceptanceCriteria: [],
        source: resolvedSource
      });
    } else if (typeLower === 'non_functional') {
      nonFunctional.push({
        id: r.id,
        title: r.text.length > 50 ? r.text.slice(0, 50) + '...' : r.text,
        category: 'Performance',
        targetValue: r.text,
        statement: r.text,
        priority: (r.priority ? (r.priority.charAt(0).toUpperCase() + r.priority.slice(1).toLowerCase()) : 'High'),
        status: (r.status ? (r.status.charAt(0).toUpperCase() + r.status.slice(1).toLowerCase()) : 'Approved'),
        source: resolvedSource
      });
    } else if (typeLower === 'user_story') {
      userStories.push({
        id: r.id,
        role: 'User',
        goal: r.text,
        benefit: '',
        storyPoints: 3,
        priority: (r.priority ? (r.priority.charAt(0).toUpperCase() + r.priority.slice(1).toLowerCase()) : 'Medium'),
        status: (r.status ? (r.status.charAt(0).toUpperCase() + r.status.slice(1).toLowerCase()) : 'Approved'),
        acceptanceCriteria: []
      });
    } else {
      functional.push({
        id: r.id,
        title: r.text.length > 60 ? r.text.slice(0, 60) + '...' : r.text,
        statement: r.text,
        category: 'General',
        priority: 'Medium',
        status: 'Approved',
        qualityScore: r.quality_analysis?.overall_score,
        acceptanceCriteria: [],
        source: resolvedSource
      });
    }
  });

  return {
    functional,
    nonFunctional,
    actors: ['End User', 'System Administrator'],
    userStories,
    businessRules: [],
    scope: { inScope: [], outOfScope: [], assumptions: [] },
    extractedConcepts: []
  };
}

function adaptQualityReport(backendReqs: BackendRequirementResponse[], resolvedSource: AgentSource = 'real_llm'): IrisQualityReport {
  const scoredReqs = backendReqs.filter((r) => r.quality_analysis != null);
  if (scoredReqs.length === 0) {
    return {
      overallScore: 0,
      rating: 'Needs Review',
      summary: 'Requirement quality review pending execution by Iris.',
      metrics: { completeness: 0, clarity: 0, ambiguity: 0, consistency: 0, testability: 0, overallScore: 0 },
      issues: [],
      suggestions: [],
      suggestedRewrites: [],
      source: resolvedSource,
      evaluatedAt: new Date().toISOString()
    };
  }

  const avgOverall = Math.round(
    scoredReqs.reduce((sum, r) => sum + (Number(r.quality_analysis!.overall_score) || 0), 0) / scoredReqs.length
  );
  const avgCompleteness = Math.round(
    scoredReqs.reduce((sum, r) => sum + (Number(r.quality_analysis!.completeness_score) || 0), 0) / scoredReqs.length
  );
  const avgClarity = Math.round(
    scoredReqs.reduce((sum, r) => sum + (Number(r.quality_analysis!.clarity_score) || 0), 0) / scoredReqs.length
  );
  const avgAmbiguity = Math.round(
    scoredReqs.reduce((sum, r) => sum + (Number(r.quality_analysis!.ambiguity_score) || 0), 0) / scoredReqs.length
  );

  const issues: QualityIssue[] = [];
  const suggestedRewrites: Array<{ originalId: string; originalText: string; rewrittenText: string; rationale: string }> = [];

  scoredReqs.forEach((r) => {
    const qa = r.quality_analysis!;
    if (qa.suggested_rewrite) {
      suggestedRewrites.push({
        originalId: r.id,
        originalText: r.text,
        rewrittenText: qa.suggested_rewrite,
        rationale: 'Iris automated requirement clarification'
      });
    }

    if (Array.isArray(qa.issues)) {
      qa.issues.forEach((rawIssue: RawQualityIssue, idx: number) => {
        const rawSev = (rawIssue.severity || '').toLowerCase();
        const severity: QualityIssue['severity'] = rawSev.includes('crit')
          ? 'Critical'
          : rawSev.includes('high')
          ? 'High'
          : rawSev.includes('low') || rawSev.includes('info')
          ? 'Low'
          : 'Medium';

        const rawCat = (rawIssue.category || '').toLowerCase();
        const category: QualityIssue['category'] = rawCat.includes('incomplete')
          ? 'Incompleteness'
          : rawCat.includes('untest') || rawCat.includes('test')
          ? 'Untestability'
          : rawCat.includes('inconsist') || rawCat.includes('consist')
          ? 'Inconsistency'
          : rawCat.includes('redund')
          ? 'Redundancy'
          : 'Ambiguity';

        issues.push({
          id: `iss-${r.id}-${idx}`,
          requirementId: r.id,
          title: rawIssue.category || 'Quality Concern',
          description: rawIssue.description || '',
          severity,
          category,
          affectedText: r.text,
          suggestedFix: rawIssue.description || qa.suggested_rewrite || 'Refine phrasing to eliminate ambiguity',
          isResolved: false,
          source: resolvedSource
        });
      });
    }
  });

  return {
    overallScore: avgOverall,
    rating: avgOverall >= 90 ? 'Exceptional' : avgOverall >= 80 ? 'Good' : 'Needs Review',
    summary: `Iris quality evaluation across ${scoredReqs.length} requirement(s). Average score: ${avgOverall}/100.`,
    metrics: {
      completeness: avgCompleteness,
      clarity: avgClarity,
      ambiguity: avgAmbiguity,
      consistency: avgOverall,
      testability: avgCompleteness,
      overallScore: avgOverall
    },
    issues,
    suggestions: ['Ensure all requirements have verifiable acceptance criteria', 'Maintain unambiguous quantitative thresholds'],
    suggestedRewrites,
    source: resolvedSource,
    evaluatedAt: scoredReqs[0]?.quality_analysis?.analyzed_at || new Date().toISOString()
  };
}

function adaptArchitecture(data: RawArchitectureData, resolvedSource: AgentSource = 'real_llm'): AtlasArchitecture {
  const components: ArchitectureComponent[] = (data.components || []).map((c: RawArchitectureComponent, idx: number) => {
    const rawType = (c.type || c.layer || '').toLowerCase();
    const nameLower = (c.name || '').toLowerCase();
    const type: ArchitectureComponent['type'] = rawType.includes('front') || nameLower.includes('front') || nameLower.includes('client')
      ? 'Frontend'
      : rawType.includes('data') || rawType.includes('storage') || nameLower.includes('database') || nameLower.includes('postgres')
      ? 'Database'
      : rawType.includes('cache') || nameLower.includes('cache') || nameLower.includes('redis')
      ? 'Cache'
      : rawType.includes('bus') || rawType.includes('queue') || rawType.includes('event') || rawType.includes('dispatch') || rawType.includes('integration') || nameLower.includes('event') || nameLower.includes('dispatch') || nameLower.includes('bus')
      ? 'Event Bus'
      : rawType.includes('gate') || nameLower.includes('gateway') || nameLower.includes('api layer') || nameLower.includes('backend / api')
      ? 'Gateway'
      : rawType.includes('ext') || nameLower.includes('external')
      ? 'External Integration'
      : 'Backend Service';

    return {
      id: c.id || `comp-${idx + 1}`,
      name: c.name || `Component ${idx + 1}`,
      type,
      description: c.description || '',
      technologies: Array.isArray(c.technologies) ? c.technologies : Array.isArray(c.tech) ? c.tech : [],
      responsibilities: Array.isArray(c.responsibilities) ? c.responsibilities : [],
      connectsTo: Array.isArray(c.dependencies) ? c.dependencies : Array.isArray(c.connectsTo) ? c.connectsTo : []
    };
  });

  const styleRaw = (data.architecture_style || '').toLowerCase();
  const style: AtlasArchitecture['style'] = styleRaw.includes('modular') || styleRaw.includes('monolith')
    ? 'Modular Monolith'
    : styleRaw.includes('serverless') || styleRaw.includes('event')
    ? 'Serverless Event-Driven'
    : styleRaw.includes('cqrs') || styleRaw.includes('sourcing')
    ? 'Event-Sourcing CQRS'
    : 'Microservices';

  const tech = data.technology_recommendations || {};

  return {
    style,
    description: data.architecture_summary || '',
    components,
    techRecommendations: {
      frontend: Array.isArray(tech.frontend) ? tech.frontend : ['React 19', 'TypeScript', 'TailwindCSS'],
      backend: Array.isArray(tech.backend) ? tech.backend : ['FastAPI', 'Python 3.12'],
      database: Array.isArray(tech.database) ? tech.database : ['PostgreSQL 18'],
      messaging: Array.isArray(tech.messaging) ? tech.messaging : ['Redis Event Bus'],
      devops: Array.isArray(tech.devops) ? tech.devops : ['Docker', 'GitHub Actions']
    },
    designPatterns: (data.services || []).map((s: RawArchitectureService) => ({
      name: s.name || 'Service Pattern',
      type: s.type || 'REST API',
      purpose: s.description || s.protocol || ''
    })),
    adrs: (data.security_considerations || []).map((sec: string, idx: number) => ({
      id: `adr-${idx + 1}`,
      title: `Architectural Decision Record ADR-00${idx + 1}`,
      status: 'Accepted' as const,
      context: sec,
      decision: sec,
      consequences: ['Improves system resilience, traceability, and architectural integrity']
    })),
    source: resolvedSource
  };
}

function generatePostgreSqlDDL(data: RawDatabaseSchemaData): string {
  if (typeof data.sql_ddl === 'string' && data.sql_ddl.includes('CREATE TABLE')) {
    return data.sql_ddl;
  }

  const lines: string[] = [
    '-- ============================================================================',
    '-- IntelliDevX Database Schema Design Artifact (Nova Agent)',
    `-- Target Engine: ${data.database_type || 'PostgreSQL 18'} (Relational ACID 3NF)`,
    `-- Generated: ${new Date().toISOString()}`,
    '-- Note: ARTIFACT ONLY - Not executed automatically against PostgreSQL',
    '-- ============================================================================',
    '',
    'CREATE EXTENSION IF NOT EXISTS "uuid-ossp";',
    'CREATE EXTENSION IF NOT EXISTS "pgcrypto";',
    ''
  ];

  const tables = data.tables || [];
  for (const table of tables) {
    lines.push('-- ----------------------------------------------------------------------------');
    lines.push(`-- Table: ${table.name}`);
    if (table.description) {
      lines.push(`-- Description: ${table.description}`);
    }
    lines.push('-- ----------------------------------------------------------------------------');
    lines.push(`CREATE TABLE IF NOT EXISTS ${table.name} (`);

    const definitions: string[] = [];
    for (const col of table.columns || []) {
      if (typeof col === 'string') {
        definitions.push(`    ${col}`);
        continue;
      }
      let def = `    ${col.name} ${col.data_type || 'VARCHAR(255)'}`;
      if (col.primary_key) {
        def += ' PRIMARY KEY';
      }
      if (col.unique && !col.primary_key) {
        def += ' UNIQUE';
      }
      if (col.nullable === false && !col.primary_key) {
        def += ' NOT NULL';
      }
      if (col.default) {
        def += ` DEFAULT ${col.default}`;
      }
      definitions.push(def);
    }

    for (const fk of table.foreign_keys || []) {
      definitions.push(
        `    CONSTRAINT fk_${table.name}_${fk.column} FOREIGN KEY (${fk.column}) REFERENCES ${fk.references_table} (${fk.references_column}) ON DELETE CASCADE`
      );
    }

    for (const c of table.constraints || []) {
      if (typeof c === 'string') {
        definitions.push(`    ${c}`);
      } else if (c && c.expression) {
        definitions.push(`    CONSTRAINT ${c.name || 'chk_' + table.name} ${c.expression}`);
      }
    }

    lines.push(definitions.join(',\n'));
    lines.push(');');
    lines.push('');
  }

  const indexes = data.indexes || [];
  if (indexes.length > 0) {
    lines.push('-- Performance & Unique Indexes');
    for (const idx of indexes) {
      const uniqueStr = idx.unique ? 'UNIQUE ' : '';
      const cols = Array.isArray(idx.columns) ? idx.columns.join(', ') : idx.columns;
      const idxName = `idx_${idx.table}_${Array.isArray(idx.columns) ? idx.columns.join('_') : 'col'}`;
      lines.push(`CREATE ${uniqueStr}INDEX IF NOT EXISTS ${idxName} ON ${idx.table} (${cols});`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

function adaptDatabaseSchema(data: RawDatabaseSchemaData, resolvedSource: AgentSource = 'real_llm'): NovaDatabaseSchema {
  const entities: DatabaseEntity[] = (data.tables || []).map((t: RawDbTable, idx: number) => {
    const rawCols = t.columns || [];
    const attributes: EntityAttribute[] = rawCols.map((col) => {
      let colObj: RawDbColumn;
      if (typeof col === 'string') {
        const nameMatch = col.match(/name=([^;}\s]+)/);
        const typeMatch = col.match(/data_type=([^;}\s]+)/);
        const pkMatch = col.match(/primary_key=([^;}\s]+)/);
        colObj = {
          name: nameMatch ? nameMatch[1] : col,
          data_type: typeMatch ? typeMatch[1] : 'VARCHAR',
          primary_key: pkMatch ? pkMatch[1].toLowerCase() === 'true' : false
        };
      } else {
        colObj = col;
      }
      const fkMatch = Array.isArray(t.foreign_keys) ? t.foreign_keys.find((fk: RawDbForeignKey) => fk.column === colObj.name) : undefined;
      return {
        name: colObj.name || 'column',
        type: colObj.data_type || colObj.type || 'VARCHAR',
        isPrimary: !!colObj.primary_key,
        isForeign: !!fkMatch,
        references: fkMatch ? `${fkMatch.references_table}.${fkMatch.references_column}` : undefined,
        isNullable: colObj.nullable !== false,
        description: colObj.description || (colObj.default ? `Default: ${colObj.default}` : undefined)
      };
    });

    return {
      id: `ent-${idx + 1}`,
      name: t.name,
      tableName: t.name,
      description: t.description || '',
      attributes,
      estimatedRowCount: '10K - 100K'
    };
  });

  const relationships: DatabaseRelationship[] = (data.relationships || []).map((r: RawDbRelationship, idx: number) => {
    const rawRel = (r.relationship_type || '').toLowerCase();
    const type: DatabaseRelationship['type'] = rawRel === 'one_to_one' || rawRel === '1:1'
      ? '1:1'
      : rawRel === 'many_to_many' || rawRel === 'n:m'
      ? 'N:M'
      : '1:N';

    return {
      id: `rel-${idx + 1}`,
      sourceEntity: r.source_table,
      targetEntity: r.target_table,
      type,
      foreignKey: `${r.source_table}_id`
    };
  });

  return {
    databaseType: data.database_type ? `${data.database_type} 18 (Relational)` : 'PostgreSQL 18 (Relational)',
    entities,
    relationships,
    sqlDDL: generatePostgreSqlDDL(data),
    source: resolvedSource
  };
}

function adaptApiSpecification(data: RawApiSpecData, resolvedSource: AgentSource = 'real_llm'): FluxApiSpecification {
  const endpoints: ApiEndpoint[] = (data.endpoints || []).map((ep: RawApiEndpoint, idx: number) => {
    const rawMethod = (ep.method || 'GET').toUpperCase();
    const validMethods: ApiEndpoint['method'][] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
    const method: ApiEndpoint['method'] = validMethods.includes(rawMethod as ApiEndpoint['method'])
      ? (rawMethod as ApiEndpoint['method'])
      : 'GET';

    return {
      id: `ep-${idx + 1}`,
      method,
      path: ep.path || '/api',
      summary: ep.summary || ep.description || 'API Endpoint',
      description: ep.description || ep.summary || '',
      tag: (ep.tags && ep.tags[0]) || 'Core API',
      authRequired: ep.authentication_required !== false,
      requestBodySchema: ep.request_schema,
      responseSchema: ep.response_schema || '{"status": "success"}',
      statusCodes: Array.isArray(ep.status_codes) ? ep.status_codes : [200],
      sampleResponse: '{\n  "status": "success",\n  "code": 200\n}',
      source: resolvedSource
    };
  });

  return {
    openApiVersion: '3.1.0',
    baseUrl: data.base_path || '/api',
    authType: data.authentication?.type || 'Bearer JWT (OAuth2)',
    endpoints,
    totalEndpoints: endpoints.length,
    source: resolvedSource
  };
}

function adaptDbTestCases(dbCases: BackendTestCaseResponse[]): SentinelTestSuite {
  const testCases: TestCase[] = dbCases.map((tc) => {
    const rawSev = (tc.priority || '').toLowerCase();
    const priority: TestCase['priority'] = rawSev === 'high' || rawSev === 'critical' ? 'High' : rawSev === 'low' ? 'Low' : 'Medium';
    const rawType = (tc.test_type || 'Functional').toLowerCase();
    const type: TestCase['type'] =
      rawType.includes('sec') ? 'Security' :
      rawType.includes('int') ? 'Integration' :
      rawType.includes('unit') ? 'Unit' : 'Validation';

    return {
      id: tc.test_case_id,
      requirementId: tc.requirement_id || 'REQ-SYS',
      title: tc.title || tc.test_case_id,
      type,
      priority,
      scenario: tc.scenario || 'Automated Requirement Verification',
      steps: Array.isArray(tc.steps) ? tc.steps : [String(tc.steps || '')],
      expectedResult: tc.expected_result || 'Passes specified verification criteria',
      status: 'Pending' as TestCase['status'],
      source: 'real_nlp'
    };
  });

  return {
    totalTests: testCases.length,
    passedCount: 0,
    failedCount: 0,
    pendingCount: testCases.length,
    codeCoveragePercent: 0,
    testCases,
    source: 'real_nlp'
  };
}

function adaptSecurityAudit(data: RawSecurityAuditData, resolvedSource: AgentSource = 'real_llm'): SentinelTestSuite {
  const testCases: TestCase[] = [];

  (data.threat_model || []).forEach((t: RawThreatItem, idx: number) => {
    const rawSev = (t.severity || '').toLowerCase();
    const priority: TestCase['priority'] = rawSev === 'high' || rawSev === 'critical' ? 'High' : rawSev === 'low' ? 'Low' : 'Medium';

    testCases.push({
      id: t.threat_id || `THR-00${idx + 1}`,
      requirementId: 'REQ-SEC',
      title: `${t.category || 'Threat'}: ${t.threat_id || idx + 1}`,
      type: 'Security',
      priority,
      scenario: t.description || 'STRIDE Security Threat Evaluation',
      steps: [
        `Attack Vector: ${t.attack_vector || 'Network / API Interface'}`,
        `Affected Component: ${t.affected_component || 'Backend Service'}`,
        `Mitigation Control: ${t.mitigation || 'Implement defense-in-depth controls'}`
      ],
      expectedResult: t.mitigation || 'Threat mitigated through security architecture controls',
      status: 'Pending',
      source: resolvedSource
    });
  });

  (data.api_security_findings || []).forEach((f: RawSecurityFinding, idx: number) => {
    const rawSev = (f.severity || '').toLowerCase();
    const priority: TestCase['priority'] = rawSev === 'high' || rawSev === 'critical' ? 'High' : rawSev === 'low' ? 'Low' : 'Medium';

    testCases.push({
      id: f.finding_id || `FIND-00${idx + 1}`,
      requirementId: 'REQ-API',
      title: f.title || `API Security Finding ${idx + 1}`,
      type: 'Validation',
      priority,
      scenario: f.description || '',
      steps: [
        'Perform automated API fuzzing and schema validation',
        `Recommendation: ${f.recommendation || 'Apply OWASP best practices'}`
      ],
      expectedResult: f.recommendation || 'Compliant with security benchmark',
      status: 'Pending',
      source: resolvedSource
    });
  });

  return {
    totalTests: testCases.length,
    passedCount: 0,
    failedCount: 0,
    pendingCount: testCases.length,
    codeCoveragePercent: Math.round(Number(data.security_score) || 0),
    testCases,
    source: resolvedSource
  };
}

function adaptProjectPlan(data: RawProjectPlanData, resolvedSource: AgentSource = 'real_llm'): OrionProjectPlan {
  const sprints: SprintPlan[] = (data.sprints || []).map((s: RawProjectSprint, sIdx: number) => {
    const rawTasks = s.tasks || [];
    const tasks: ProjectTask[] = rawTasks.map((t: RawProjectTask | string, tIdx: number) => {
      const isObj = typeof t === 'object' && t !== null;
      const rawPri = (isObj && t.priority ? String(t.priority).toLowerCase() : 'medium');
      const priority: ProjectTask['priority'] = rawPri.includes('high') || rawPri.includes('crit')
        ? 'High'
        : rawPri.includes('low')
        ? 'Low'
        : 'Medium';

      const rawStat = (isObj && t.status ? String(t.status).toLowerCase() : 'todo');
      const status: ProjectTask['status'] = rawStat === 'done'
        ? 'Done'
        : rawStat === 'in_progress'
        ? 'In Progress'
        : 'To Do';

      return {
        id: (isObj && (t.task_id || t.id)) || `TSK-${sIdx + 1}-${tIdx + 1}`,
        sprintId: s.sprint_id || `SPRINT-${sIdx + 1}`,
        title: isObj ? (t.title || 'Implementation Task') : String(t),
        role: (isObj && (t.assigned_role || t.role)) || 'Full Stack Engineer',
        effortHours: (isObj && Number(t.estimated_hours)) || 8,
        storyPoints: (isObj && Number(t.story_points)) || 3,
        priority,
        status,
        dependencies: (isObj && Array.isArray(t.dependencies)) ? t.dependencies : []
      };
    });

    return {
      id: s.sprint_id || `SPRINT-${sIdx + 1}`,
      name: s.name || `Sprint ${sIdx + 1}`,
      goal: s.goal || 'Sprint deliverables and milestones',
      durationWeeks: 2,
      totalStoryPoints: Number(s.total_story_points) || tasks.reduce((sum, t) => sum + t.storyPoints, 0),
      tasks
    };
  });

  const risks: ProjectRisk[] = (data.risks || []).map((r: RawProjectRisk, rIdx: number) => {
    const rawCat = (r.category || '').toLowerCase();
    const category: ProjectRisk['category'] = rawCat.includes('sec')
      ? 'Security'
      : rawCat.includes('sched')
      ? 'Schedule'
      : rawCat.includes('res')
      ? 'Resource'
      : 'Technical';

    const toScale = (val: string | undefined): 'High' | 'Medium' | 'Low' => {
      const v = (val || '').toLowerCase();
      if (v.includes('high') || v.includes('crit')) return 'High';
      if (v.includes('low')) return 'Low';
      return 'Medium';
    };

    return {
      id: r.risk_id || `RSK-00${rIdx + 1}`,
      title: r.title || 'Identified Delivery Risk',
      category,
      probability: toScale(r.probability),
      impact: toScale(r.impact),
      mitigationStrategy: r.mitigation || ''
    };
  });

  const totalPoints =
    Number(data.delivery_metrics?.total_story_points) ||
    sprints.reduce((sum, s) => sum + s.totalStoryPoints, 0);

  return {
    timelineWeeks: sprints.length * 2,
    totalSprints: sprints.length,
    totalStoryPoints: totalPoints,
    sprints,
    risks,
    source: resolvedSource
  };
}

function adaptSrsDocument(data: RawSrsData, resolvedSource: AgentSource = 'real_llm'): ScribeDocumentation {
  const sections: SrsSection[] = (data.sections || []).map((sec: RawSrsSection) => ({
    id: `SEC-${sec.section_number}`,
    sectionNumber: String(sec.section_number),
    title: sec.title || `Section ${sec.section_number}`,
    content: sec.content || '',
    status: 'Complete' as const
  }));

  return {
    title: data.document_title || 'Software Requirements Specification',
    version: data.document_version || '1.0.0',
    generatedAt: data.created_at || new Date().toISOString(),
    standard: 'IEEE/ISO/IEC 29148',
    completenessPercent: 100,
    sections,
    source: resolvedSource
  };
}

function normalizeAgentSource(rawSource?: string | null): AgentSource {
  if (rawSource === 'real_llm' || rawSource === 'real_nlp' || rawSource === 'real_ml' || rawSource === 'domain_synthesizer') {
    return rawSource;
  }
  return 'simulated';
}

function adaptActivities(acts: BackendAgentActivityResponse[]): AgentActivity[] {
  return acts.map((act) => {
    const rawAgent = (act.agent_name || '').toLowerCase() as AgentId;
    const safeAgentId: AgentId = ['ada', 'iris', 'atlas', 'nova', 'flux', 'sentinel', 'orion', 'scribe'].includes(rawAgent)
      ? rawAgent
      : 'ada';

    let detail = act.task || 'Execution';
    if (act.error) {
      detail = `Error: ${act.error}`;
    } else if (act.output_data) {
      const out = act.output_data;
      if (typeof out.summary === 'string') detail = out.summary;
      else if (typeof out.project_summary === 'string') detail = out.project_summary;
      else if (typeof out.architecture_summary === 'string') detail = out.architecture_summary;
      else if (typeof out.schema_summary === 'string') detail = out.schema_summary;
      else if (typeof out.api_summary === 'string') detail = out.api_summary;
      else if (typeof out.security_summary === 'string') detail = out.security_summary;
      else if (typeof out.roadmap_summary === 'string') detail = out.roadmap_summary;
      else detail = `Completed in ${Math.round(act.duration_ms || 0)}ms.`;
    }

    return {
      id: act.id,
      workflowRunId: act.workflow_run_id || undefined,
      timestamp: new Date(act.created_at).toLocaleTimeString(),
      agentId: safeAgentId,
      agentName: act.agent_name ? act.agent_name.charAt(0).toUpperCase() + act.agent_name.slice(1) : 'Agent',
      agentRole:
        safeAgentId === 'ada'
          ? 'Business Analyst'
          : safeAgentId === 'iris'
          ? 'Requirement Quality'
          : safeAgentId === 'atlas'
          ? 'Software Architect'
          : safeAgentId === 'nova'
          ? 'Database Designer'
          : safeAgentId === 'flux'
          ? 'API Designer'
          : safeAgentId === 'sentinel'
          ? 'Security Review Agent'
          : safeAgentId === 'orion'
          ? 'Project Manager'
          : 'Documentation / SRS Agent',
      task: act.task || `${safeAgentId.toUpperCase()} Execution`,
      detail,
      status: (act.status === 'completed' ? 'completed' : act.status === 'failed' ? 'failed' : 'running') as 'running' | 'completed' | 'failed',
      durationMs: Math.round(act.duration_ms || 0),
      source: normalizeAgentSource(act.source)
    };
  });
}


export const ProjectProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [projects, setProjects] = useState<Project[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.PROJECTS);
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { console.error(e); }
    }
    const seed1 = createSeedProject('proj-skycourier', 'SkyCourier Drone Delivery', 'Automated multi-rotor drone delivery management system with dynamic route re-planning, customer package tracking, and airspace geofencing.');
    const seed2 = createSeedProject('proj-edupath', 'EduPath Placement Platform', 'Campus recruitment portal coordinating student aptitude tests, company interviews, offer generation, and automated eligibility audits.');
    return [seed1.project, seed2.project];
  });

  const [activeProjectId, setActiveProjectId] = useState<string>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.ACTIVE_ID);
    if (saved) return saved;
    return 'proj-skycourier';
  });

  const [states, setStates] = useState<Record<string, ProjectState>>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.STATES);
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { console.error(e); }
    }
    const seed1 = createSeedProject('proj-skycourier', 'SkyCourier Drone Delivery', 'Automated multi-rotor drone delivery management system with dynamic route re-planning, customer package tracking, and airspace geofencing.');
    const seed2 = createSeedProject('proj-edupath', 'EduPath Placement Platform', 'Campus recruitment portal coordinating student aptitude tests, company interviews, offer generation, and automated eligibility audits.');
    return {
      [seed1.project.id]: seed1.state,
      [seed2.project.id]: seed2.state
    };
  });

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentRunningAgent, setCurrentRunningAgent] = useState<AgentId | null>(null);
  const [activeStepMessage, setActiveStepMessage] = useState('');
  const [activeProgressPercent, setActiveProgressPercent] = useState(0);
  const [lastError, setLastError] = useState<string | null>(null);

  const clearError = useCallback(() => setLastError(null), []);

  // Sync to LocalStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects));
  }, [projects]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_ID, activeProjectId);
  }, [activeProjectId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.STATES, JSON.stringify(states));
  }, [states]);

  // Asynchronously hydrate real persisted PostgreSQL artifacts for a given backend project UUID
  const hydrateArtifactsForProject = useCallback(async (projectId: string) => {
    if (!projectId || !isUuid(projectId)) {
      return;
    }

    try {
      const [
        reqsResult,
        archResult,
        dbResult,
        apiResult,
        secResult,
        planResult,
        srsResult,
        actsResult,
        testCasesResult,
        blueprintResult
      ] = await Promise.allSettled([
        artifactsApi.getRequirements(projectId),
        artifactsApi.getArchitecture(projectId),
        artifactsApi.getDatabaseSchema(projectId),
        artifactsApi.getApiSpecification(projectId),
        artifactsApi.getSecurityAudit(projectId),
        artifactsApi.getProjectPlan(projectId),
        artifactsApi.getSrs(projectId),
        artifactsApi.getActivities(projectId),
        artifactsApi.getTestCases(projectId),
        artifactsApi.getBlueprint(projectId)
      ]);

      setStates((prev) => {
        const current = prev[projectId] || createInitialEmptyState(projectId, 'Project', '');
        const nextState: ProjectState = { ...current };

        let adaDone = false;
        let irisDone = false;
        let atlasDone = false;
        let novaDone = false;
        let fluxDone = false;
        let sentinelDone = false;
        let orionDone = false;
        let scribeDone = false;

        // Resolve latest completed source per agent from audit activities
        const sourceByAgent: Partial<Record<AgentId, AgentSource>> = {};
        if (actsResult.status === 'fulfilled' && Array.isArray(actsResult.value)) {
          for (const act of actsResult.value) {
            const key = (act.agent_name || '').toLowerCase() as AgentId;
            if (!sourceByAgent[key] && act.status === 'completed') {
              sourceByAgent[key] = normalizeAgentSource(act.source);
            }
          }
        }

        // 1. Requirements & Quality
        if (reqsResult.status === 'fulfilled' && Array.isArray(reqsResult.value) && reqsResult.value.length > 0) {
          nextState.requirements = adaptRequirements(reqsResult.value, sourceByAgent.ada || 'real_llm');
          nextState.qualityReport = adaptQualityReport(reqsResult.value, sourceByAgent.iris || 'real_llm');
          adaDone = true;
          if (nextState.qualityReport.overallScore > 0) {
            irisDone = true;
          }
        }

        // 2. Architecture
        if (archResult.status === 'fulfilled' && archResult.value && typeof archResult.value === 'object') {
          nextState.architecture = adaptArchitecture(archResult.value, sourceByAgent.atlas || 'real_llm');
          if (nextState.architecture.components.length > 0) {
            atlasDone = true;
          }
        }

        // 3. Database Schema
        if (dbResult.status === 'fulfilled' && dbResult.value && typeof dbResult.value === 'object') {
          nextState.databaseSchema = adaptDatabaseSchema(dbResult.value, sourceByAgent.nova || 'real_llm');
          if (nextState.databaseSchema.entities.length > 0) {
            novaDone = true;
          }
        }

        // 4. API Specification
        if (apiResult.status === 'fulfilled' && apiResult.value && typeof apiResult.value === 'object') {
          nextState.apiSpecification = adaptApiSpecification(apiResult.value, sourceByAgent.flux || 'real_llm');
          if (nextState.apiSpecification.endpoints.length > 0) {
            fluxDone = true;
          }
        }

        // 5. Security Audit / Testing
        if (testCasesResult.status === 'fulfilled' && Array.isArray(testCasesResult.value) && testCasesResult.value.length > 0) {
          nextState.testCases = adaptDbTestCases(testCasesResult.value);
        } else if (secResult.status === 'fulfilled' && secResult.value && typeof secResult.value === 'object') {
          nextState.testCases = adaptSecurityAudit(secResult.value, sourceByAgent.sentinel || 'real_llm');
        }

        if (secResult.status === 'fulfilled' && secResult.value && typeof secResult.value === 'object') {
          sentinelDone = true;
        } else if (nextState.testCases.totalTests > 0) {
          sentinelDone = true;
        }

        // 6. Project Plan
        if (planResult.status === 'fulfilled' && planResult.value && typeof planResult.value === 'object') {
          nextState.projectPlan = adaptProjectPlan(planResult.value, sourceByAgent.orion || 'real_llm');
          if (nextState.projectPlan.sprints.length > 0) {
            orionDone = true;
          }
        }

        // 7. SRS Documentation
        if (srsResult.status === 'fulfilled' && srsResult.value && typeof srsResult.value === 'object') {
          nextState.documentation = adaptSrsDocument(srsResult.value, sourceByAgent.scribe || 'real_llm');
          if (nextState.documentation.sections.length > 0) {
            scribeDone = true;
          }
        }

        // 8. Agent Activities
        if (actsResult.status === 'fulfilled' && Array.isArray(actsResult.value) && actsResult.value.length > 0) {
          nextState.agentActivities = adaptActivities(actsResult.value);
        }

        // 9. Canonical Domain Blueprint
        if (blueprintResult.status === 'fulfilled' && blueprintResult.value) {
          const bpVal = blueprintResult.value as { blueprint?: ProjectState['domain_blueprint'] } & Partial<NonNullable<ProjectState['domain_blueprint']>>;
          nextState.domain_blueprint = bpVal.blueprint || (bpVal as ProjectState['domain_blueprint']);
        }

        // Derive agentStatuses and overallProgress from real artifacts
        const updatedStatuses = { ...nextState.agentStatuses };
        if (adaDone) updatedStatuses.ada = 'completed';
        if (irisDone) updatedStatuses.iris = 'completed';
        if (atlasDone) updatedStatuses.atlas = 'completed';
        if (novaDone) updatedStatuses.nova = 'completed';
        if (fluxDone) updatedStatuses.flux = 'completed';
        if (sentinelDone) updatedStatuses.sentinel = 'completed';
        if (orionDone) updatedStatuses.orion = 'completed';
        if (scribeDone) updatedStatuses.scribe = 'completed';

        const completedCount = Object.values(updatedStatuses).filter((s) => s === 'completed').length;
        const progress = Math.round((completedCount / 8) * 100);

        nextState.agentStatuses = updatedStatuses;
        nextState.overallProgress = progress;
        if (progress === 100) {
          nextState.workflowStatus = 'completed';
          nextState.status = 'completed';
        } else if (completedCount > 0) {
          nextState.status = 'in_progress';
        }

        return {
          ...prev,
          [projectId]: nextState
        };
      });
    } catch (err) {
      console.error(`Failed to hydrate artifacts for project ${projectId}:`, err);
    }
  }, []);

  // Load real projects from backend on mount
  useEffect(() => {
    let isMounted = true;

    async function loadBackendProjects() {
      try {
        const backendProjects = await projectsApi.list(0, 100);
        if (!isMounted) return;

        if (Array.isArray(backendProjects) && backendProjects.length > 0) {
          const mapped = backendProjects.map(mapBackendProject);
          setProjects(mapped);

          // Ensure each loaded backend project has a valid corresponding local ProjectState
          setStates((prev) => {
            const next = { ...prev };
            mapped.forEach((p) => {
              if (!next[p.id]) {
                next[p.id] = createInitialEmptyState(p.id, p.name, p.description);
              }
            });
            return next;
          });

          // Check if activeProjectId is still valid among backend projects
          const activeExists = mapped.some((p) => p.id === activeProjectId);
          const chosenId = activeExists ? activeProjectId : mapped[0].id;
          if (!activeExists) {
            setActiveProjectId(chosenId);
          }

          if (isUuid(chosenId)) {
            hydrateArtifactsForProject(chosenId);
          }
        }
      } catch (err) {
        console.error('Failed to load projects from backend API:', err);
      }
    }

    loadBackendProjects();

    return () => {
      isMounted = false;
    };
    // Run once on initial mount to synchronize PostgreSQL projects
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Automatically hydrate real backend artifacts when activeProjectId changes
  useEffect(() => {
    if (!activeProjectId || !isUuid(activeProjectId)) return;
    const timer = setTimeout(() => {
      void hydrateArtifactsForProject(activeProjectId);
    }, 0);
    return () => clearTimeout(timer);
  }, [activeProjectId, hydrateArtifactsForProject]);

  const activeProject = projects.find((p) => p.id === activeProjectId) || projects[0] || null;
  const activeState: ProjectState = states[activeProjectId] || createInitialEmptyState(activeProjectId, 'Untitled Project', '');

  const selectProject = useCallback((projectId: string) => {
    setLastError(null);
    setActiveProjectId(projectId);
    setStates((prev) => {
      if (!prev[projectId]) {
        const found = projects.find((p) => p.id === projectId);
        if (found) {
          return {
            ...prev,
            [projectId]: createInitialEmptyState(projectId, found.name, found.description)
          };
        }
      }
      return prev;
    });
    if (isUuid(projectId)) {
      hydrateArtifactsForProject(projectId);
    }
  }, [projects, hydrateArtifactsForProject]);

  const createProject = useCallback(async (name: string, problemStatement: string, targetUsers?: string, domain?: string): Promise<string> => {
    const concepts = extractConceptsFromText(name, problemStatement);

    // Call real FastAPI backend: POST /api/projects
    const backendResponse = await projectsApi.create({
      name: name.trim(),
      description: problemStatement.trim(),
      target_users: targetUsers?.trim() || concepts.domainTerm || 'General Users',
      status: 'draft'
    });

    const newProject = mapBackendProject(backendResponse);
    const newState = createInitialEmptyState(newProject.id, newProject.name, newProject.description);
    if (domain?.trim()) {
      newState.domain = domain.trim();
    }

    setProjects((prev) => [newProject, ...prev]);
    setStates((prev) => ({ ...prev, [newProject.id]: newState }));
    setActiveProjectId(newProject.id);

    return newProject.id;
  }, []);

  const deleteProject = useCallback(async (projectId: string) => {
    try {
      await projectsApi.delete(projectId);
    } catch (err) {
      console.error(`Failed to delete project ${projectId} on backend:`, err);
    }
    setProjects((prev) => {
      const filtered = prev.filter((p) => p.id !== projectId);
      if (activeProjectId === projectId && filtered.length > 0) {
        setActiveProjectId(filtered[0].id);
      }
      return filtered;
    });
    setStates((prev) => {
      const copy = { ...prev };
      delete copy[projectId];
      return copy;
    });
  }, [activeProjectId]);

  const resetActiveProject = useCallback(() => {
    if (!activeProject) return;
    const fresh = createInitialEmptyState(activeProject.id, activeProject.name, activeProject.description);
    setStates((prev) => ({ ...prev, [activeProject.id]: fresh }));
    setProjects((prev) =>
      prev.map((p) => (p.id === activeProject.id ? { ...p, status: 'draft', updatedAt: new Date().toISOString() } : p))
    );
  }, [activeProject]);

  // Execute a single agent via real FastAPI backend: POST /api/agents/run
  const runSingleAgent = useCallback(async (agentId: AgentId) => {
    if (!activeProject) return;
    const currentState = states[activeProjectId];
    if (!currentState) return;

    setIsAnalyzing(true);
    setLastError(null);
    setCurrentRunningAgent(agentId);
    setActiveStepMessage(`Initiating execution for ${agentId.toUpperCase()} agent...`);
    setActiveProgressPercent(15);

    const startTime = Date.now();

    // Mark agent running and project in_progress
    setStates((prev) => ({
      ...prev,
      [activeProjectId]: {
        ...prev[activeProjectId],
        status: 'in_progress',
        agentStatuses: { ...prev[activeProjectId].agentStatuses, [agentId]: 'running' },
        currentAgent: agentId,
        workflowStatus: 'running'
      }
    }));

    setProjects((prev) =>
      prev.map((p) =>
        p.id === activeProjectId ? { ...p, status: 'in_progress', updatedAt: new Date().toISOString() } : p
      )
    );

    try {
      // 1. Ensure project has a real backend UUID in PostgreSQL
      let targetProjectId = activeProject.id;
      if (!isUuid(targetProjectId)) {
        setActiveStepMessage('Registering project on FastAPI backend...');
        const created = await projectsApi.create({
          name: activeProject.name || 'Untitled Project',
          description: activeProject.description || currentState.projectIdea || 'Software project',
          target_users: activeProject.target_users || 'General Users',
          status: 'draft'
        });
        targetProjectId = created.id;
        setActiveProjectId(targetProjectId);
        setProjects((prev) =>
          prev.map((p) => (p.id === activeProject.id ? { ...p, id: targetProjectId } : p))
        );
        setStates((prev) => {
          const next = { ...prev };
          next[targetProjectId] = { ...next[activeProject.id], projectId: targetProjectId };
          delete next[activeProject.id];
          return next;
        });
      }

      setActiveStepMessage(`Executing ${agentId.toUpperCase()} agent via POST /api/agents/run...`);
      setActiveProgressPercent(45);

      // 2. Authoritative real backend execution: POST /api/agents/run
      const response = await agentsApi.runAgent(targetProjectId, agentId);

      if (!response || !response.success) {
        const errorMsg = response?.error || `Agent ${agentId} execution failed on backend.`;
        throw new Error(errorMsg);
      }

      // Immediately adapt Nova output if available
      if (agentId === 'nova' && response.output) {
        const adaptedSchema = adaptDatabaseSchema(response.output, normalizeAgentSource(response.source));
        setStates((prev) => {
          const cur = prev[targetProjectId];
          if (!cur) return prev;
          return {
            ...prev,
            [targetProjectId]: {
              ...cur,
              databaseSchema: adaptedSchema,
              agentStatuses: { ...cur.agentStatuses, nova: 'completed' }
            }
          };
        });
      }

      setActiveStepMessage(`Hydrating persisted PostgreSQL artifacts for ${agentId.toUpperCase()}...`);
      setActiveProgressPercent(85);

      // 3. Immediately hydrate real persisted PostgreSQL artifacts from backend
      await hydrateArtifactsForProject(targetProjectId);

      // 4. Update project timestamp
      setProjects((prev) =>
        prev.map((p) =>
          p.id === targetProjectId ? { ...p, updatedAt: new Date().toISOString() } : p
        )
      );
    } catch (err: unknown) {
      console.error(`Error running agent ${agentId}:`, err);
      const errorDetail = err instanceof Error ? err.message : `Agent ${agentId} execution encountered an error.`;
      setLastError(errorDetail);

      const failedActivity: AgentActivity = {
        id: `act-${Date.now()}`,
        timestamp: new Date().toLocaleTimeString(),
        agentId,
        agentName: agentId.charAt(0).toUpperCase() + agentId.slice(1),
        agentRole: agentId === 'ada' ? 'Business Analyst' : agentId === 'iris' ? 'Requirement Quality' : agentId === 'atlas' ? 'Software Architect' : agentId === 'nova' ? 'Database Designer' : agentId === 'flux' ? 'API Designer' : agentId === 'sentinel' ? 'Security Review Agent' : agentId === 'orion' ? 'Project Manager' : 'Documentation / SRS Agent',
        task: `${agentId.toUpperCase()} Execution Failed`,
        detail: errorDetail,
        status: 'failed',
        durationMs: Date.now() - startTime,
        source: 'real_llm'
      };

      setStates((prev) => {
        const p = prev[activeProjectId];
        if (!p) return prev;
        return {
          ...prev,
          [activeProjectId]: {
            ...p,
            status: 'failed',
            agentStatuses: { ...p.agentStatuses, [agentId]: 'failed' },
            workflowStatus: 'failed',
            currentAgent: null,
            agentActivities: [failedActivity, ...(p.agentActivities || [])]
          }
        };
      });

      setProjects((prev) =>
        prev.map((p) => (p.id === activeProjectId ? { ...p, status: 'failed', updatedAt: new Date().toISOString() } : p))
      );
    } finally {
      setIsAnalyzing(false);
      setCurrentRunningAgent(null);
      setActiveStepMessage('');
      setActiveProgressPercent(0);
    }
  }, [activeProject, activeProjectId, states, hydrateArtifactsForProject]);

  // Execute full 8-agent LangGraph SDLC workflow via FastAPI backend
  const runFullWorkflow = useCallback(async (enableFeedbackLoop: boolean = true, projectIdOverride?: string) => {
    const initialTargetId = projectIdOverride || activeProject?.id || activeProjectId;
    const targetProj = projects.find((p) => p.id === initialTargetId) || activeProject;
    if (!initialTargetId) {
      console.warn('runFullWorkflow: No active project available to execute.');
      return;
    }

    // Prevent duplicate workflow execution if already running
    if (isAnalyzing) {
      console.warn('runFullWorkflow: Workflow already in progress. Ignoring duplicate trigger.');
      return;
    }

    const workflowRunId = `RUN-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`;

    setIsAnalyzing(true);
    setLastError(null);
    setActiveStepMessage('LangGraph SDLC Multi-Agent Pipeline executing on backend (Ada → Iris → Atlas → Nova → Flux → Sentinel → Orion → Scribe)...');
    setActiveProgressPercent(15);

    // Set existing workflow/pipeline running state
    setStates((prev) => {
      const existing = prev[initialTargetId];
      if (!existing) return prev;
      return {
        ...prev,
        [initialTargetId]: {
          ...existing,
          status: 'in_progress',
          workflowStatus: 'running',
          overallProgress: 15,
          agentStatuses: {
            ada: 'running',
            iris: 'queued',
            atlas: 'queued',
            nova: 'queued',
            flux: 'queued',
            sentinel: 'queued',
            orion: 'queued',
            scribe: 'queued'
          }
        }
      };
    });

    setProjects((prev) =>
      prev.map((p) =>
        p.id === initialTargetId ? { ...p, status: 'in_progress', updatedAt: new Date().toISOString() } : p
      )
    );

    let targetProjectId = initialTargetId;

    try {
      // Auto-register local seed/draft projects in PostgreSQL before running workflow
      if (!isUuid(targetProjectId)) {
        const draftState = states[targetProjectId];
        const created = await projectsApi.create({
          name: targetProj?.name || 'Untitled Project',
          description: targetProj?.description || draftState?.projectIdea || 'Software engineering project',
          target_users: targetProj?.target_users || 'General Users',
          status: 'draft'
        });
        targetProjectId = created.id;
        setActiveProjectId(targetProjectId);
        setProjects((prev) =>
          prev.map((p) => (p.id === initialTargetId ? { ...p, id: targetProjectId } : p))
        );
        setStates((prev) => {
          const next = { ...prev };
          if (next[initialTargetId]) {
            next[targetProjectId] = { ...next[initialTargetId], projectId: targetProjectId };
            delete next[initialTargetId];
          }
          return next;
        });
      }

      // Execute synchronous LangGraph multi-agent workflow on FastAPI backend
      const response: BackendWorkflowRunResponse = await workflowApi.run({
        project_id: targetProjectId,
        max_revisions: enableFeedbackLoop ? undefined : 0
      });

      if (response.success && response.workflow_status === 'completed') {
        const completedSet = new Set(response.completed_agents || []);
        const newAgentStatuses: Record<AgentId, AgentStatus> = {
          ada: completedSet.has('ada') ? 'completed' : 'idle',
          iris: completedSet.has('iris') ? 'completed' : 'idle',
          atlas: completedSet.has('atlas') ? 'completed' : 'idle',
          nova: completedSet.has('nova') ? 'completed' : 'idle',
          flux: completedSet.has('flux') ? 'completed' : 'idle',
          sentinel: completedSet.has('sentinel') ? 'completed' : 'idle',
          orion: completedSet.has('orion') ? 'completed' : 'idle',
          scribe: completedSet.has('scribe') ? 'completed' : 'idle'
        };

        const workflowActivity: AgentActivity = {
          id: `act-${Date.now()}`,
          workflowRunId,
          timestamp: new Date().toLocaleTimeString(),
          agentId: 'scribe',
          agentName: 'LangGraph Orchestrator',
          agentRole: 'SDLC Multi-Agent Pipeline',
          task: 'Full SDLC Synthesis',
          detail: `Executed ${response.completed_agents.length} agents. Quality Score: ${response.quality_score ?? 'N/A'}. Revisions: ${response.revision_count}.`,
          status: 'completed',
          durationMs: 0,
          source: 'real_llm'
        };

        setStates((prev) => {
          const p = prev[targetProjectId];
          if (!p) return prev;
          return {
            ...prev,
            [targetProjectId]: {
              ...p,
              status: 'completed',
              workflowStatus: 'completed',
              currentAgent: null,
              overallProgress: 100,
              agentStatuses: newAgentStatuses,
              agentActivities: [workflowActivity, ...p.agentActivities],
              qualityReport: {
                ...p.qualityReport,
                overallScore: response.quality_score ?? p.qualityReport.overallScore,
                rating: (response.quality_score ?? 0) >= 90 ? 'Exceptional' : (response.quality_score ?? 0) >= 80 ? 'Good' : 'Needs Review'
              }
            }
          };
        });

        setProjects((prev) =>
          prev.map((p) =>
            p.id === targetProjectId ? { ...p, status: 'completed', updatedAt: new Date().toISOString() } : p
          )
        );

        // Immediately hydrate real persisted PostgreSQL artifacts from backend
        await hydrateArtifactsForProject(targetProjectId);
      } else {
        // Backend returned success: false or workflow_status !== 'completed'
        console.error('LangGraph workflow failed or blocked:', response.errors);
        const errorMsg = response.errors && response.errors.length > 0 ? response.errors.join('; ') : 'Workflow execution did not complete successfully.';
        setLastError(errorMsg);

        setStates((prev) => {
          const p = prev[targetProjectId];
          if (!p) return prev;
          const completedSet = new Set(response.completed_agents || []);
          return {
            ...prev,
            [targetProjectId]: {
              ...p,
              status: 'failed',
              workflowStatus: 'failed',
              currentAgent: (response.current_agent as AgentId) || null,
              agentStatuses: {
                ada: completedSet.has('ada') ? 'completed' : 'idle',
                iris: completedSet.has('iris') ? 'completed' : 'idle',
                atlas: completedSet.has('atlas') ? 'completed' : 'idle',
                nova: completedSet.has('nova') ? 'completed' : 'idle',
                flux: completedSet.has('flux') ? 'completed' : 'idle',
                sentinel: completedSet.has('sentinel') ? 'completed' : 'idle',
                orion: completedSet.has('orion') ? 'completed' : 'idle',
                scribe: completedSet.has('scribe') ? 'completed' : 'idle'
              }
            }
          };
        });

        setProjects((prev) =>
          prev.map((p) =>
            p.id === targetProjectId ? { ...p, status: 'failed', updatedAt: new Date().toISOString() } : p
          )
        );
      }
    } catch (err: unknown) {
      console.error('API / Network error executing LangGraph workflow:', err);
      const errMsg = err instanceof Error ? err.message : 'Network error executing LangGraph workflow.';
      setLastError(errMsg);
      setStates((prev) => {
        const cur = prev[targetProjectId];
        if (!cur) return prev;
        return {
          ...prev,
          [targetProjectId]: {
            ...cur,
            status: 'failed',
            workflowStatus: 'failed',
            currentAgent: null
          }
        };
      });
      setProjects((prev) =>
        prev.map((p) => (p.id === targetProjectId ? { ...p, status: 'failed', updatedAt: new Date().toISOString() } : p))
      );
    } finally {
      setIsAnalyzing(false);
      setCurrentRunningAgent(null);
      setActiveStepMessage('');
      setActiveProgressPercent(0);
    }
  }, [activeProject, activeProjectId, projects, states, isAnalyzing, hydrateArtifactsForProject]);

  const applyQualityFix = useCallback((issueId: string) => {
    setStates((prev) => {
      const p = prev[activeProjectId];
      if (!p) return prev;
      const updatedIssues = p.qualityReport.issues.map((iss) =>
        iss.id === issueId ? { ...iss, isResolved: true } : iss
      );

      return {
        ...prev,
        [activeProjectId]: {
          ...p,
          qualityReport: {
            ...p.qualityReport,
            issues: updatedIssues
          }
        }
      };
    });
  }, [activeProjectId]);

  const refreshArtifacts = useCallback(async (projectId?: string) => {
    const targetId = projectId || activeProjectId;
    if (targetId && isUuid(targetId)) {
      await hydrateArtifactsForProject(targetId);
    }
  }, [activeProjectId, hydrateArtifactsForProject]);

  return (
    <ProjectContext.Provider
      value={{
        projects,
        activeProjectId,
        activeProject,
        activeState,
        isAnalyzing,
        currentRunningAgent,
        activeStepMessage,
        activeProgressPercent,
        lastError,
        clearError,
        createProject,
        selectProject,
        deleteProject,
        runSingleAgent,
        runFullWorkflow,
        applyQualityFix,
        resetActiveProject,
        refreshArtifacts
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
};
