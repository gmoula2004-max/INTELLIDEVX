import React, { useState } from 'react';
import { AtlasArchitecture } from '../../types';
import {
  Globe,
  Shield,
  Layers,
  Cpu,
  Bot,
  CheckCircle2,
  Database,
  GitBranch,
  LayoutDashboard,
  FileText,
  ArrowDown,
  Boxes,
  Check
} from 'lucide-react';

interface VisualArchitectureDiagramProps {
  architecture: AtlasArchitecture;
}

interface DiagramNode {
  id: string;
  name: string;
  category: 'client' | 'gateway' | 'semantic' | 'orchestrator' | 'agent' | 'qa' | 'database' | 'traceability' | 'workspace' | 'srs';
  roleTag: string;
  description: string;
  technologies: string[];
  responsibilities?: string[];
}

export const VisualArchitectureDiagram: React.FC<VisualArchitectureDiagramProps> = ({ architecture }) => {
  const [selectedNode, setSelectedNode] = useState<DiagramNode | null>(null);

  const { style, description } = architecture;

  // 1. Client Node
  const clientNode: DiagramNode = {
    id: 'node-client',
    name: 'React Frontend (SPA)',
    category: 'client',
    roleTag: 'CLIENT TIER · SINGLE PAGE APP',
    description: 'Interactive Single Page Application providing role-based artifact workspaces, live application data views, and multi-agent pipeline monitoring.',
    technologies: ['React 19', 'TypeScript', 'Tailwind CSS', 'Vite', 'Lucide Icons'],
    responsibilities: [
      'User interaction and input handling',
      'State management & live project context synchronization',
      'API-backed status tracking & artifact visualization',
      'Direct agent invocation and prompt dispatching'
    ]
  };

  // 2. FastAPI Gateway Node
  const gatewayNode: DiagramNode = {
    id: 'node-gateway',
    name: 'FastAPI Backend / API Layer',
    category: 'gateway',
    roleTag: 'API INGRESS & PIPELINE DISPATCH',
    description: 'High-performance asynchronous API layer handling client request routing, JWT authentication, request validation, and pipeline execution.',
    technologies: ['FastAPI', 'Python 3.12', 'Pydantic v2', 'Uvicorn'],
    responsibilities: [
      'API endpoint routing & request validation',
      'Authentication & request parameter parsing',
      'Pipeline dispatch & background job orchestration',
      'Database session lifecycle & error handling'
    ]
  };

  // 3. Semantic & Blueprint Subsystems
  const semanticSubsystems: DiagramNode[] = [
    {
      id: 'sub-nlp',
      name: 'NLP / Semantic Layer',
      category: 'semantic',
      roleTag: 'NATURAL LANGUAGE UNDERSTANDING',
      description: 'Deconstructs natural language project briefs into structured domain terminology, intent vectors, and entity models.',
      technologies: ['Semantic Embeddings', 'Prompt Templates', 'Tokenizers', 'LangChain'],
      responsibilities: [
        'Natural-language requirement deconstruction',
        'Domain entity and intent classification',
        'Contextual ambiguity detection & term disambiguation',
        'Input normalization for canonical modeling'
      ]
    },
    {
      id: 'sub-blueprint',
      name: 'Canonical Domain Blueprint',
      category: 'semantic',
      roleTag: 'UNIFIED MODEL SCHEMA',
      description: 'Structured domain intermediate representation maintaining consistent entities, relationships, boundaries, and business rules across all agents.',
      technologies: ['Canonical Pydantic Schema', 'Domain Invariants', 'JSON Schema'],
      responsibilities: [
        'Centralized state definition for project artifacts',
        'Schema invariant verification across stages',
        'Elimination of multi-agent hallucination drifts',
        'Shared context baseline for downstream agents'
      ]
    }
  ];

  // 4. LangGraph Multi-Agent Team (8 Agents + 1 Deterministic QA Engine)
  const agentTeam: DiagramNode[] = [
    {
      id: 'agent-ada',
      name: 'Ada — Business Analyst',
      category: 'agent',
      roleTag: 'REQUIREMENTS & USER STORIES',
      description: 'Deconstructs project briefs into structured functional specifications, quantitative non-functional SLAs, actors, and user stories with acceptance criteria.',
      technologies: ['LLM Reasoning', 'Prompt Engineering', 'Pydantic Validation'],
      responsibilities: ['Functional Specifications', 'Non-Functional SLAs', 'User Stories & Personas']
    },
    {
      id: 'agent-iris',
      name: 'Iris — Requirement Quality',
      category: 'agent',
      roleTag: 'REQUIREMENT QUALITY ANALYSIS',
      description: 'Evaluates selected software-quality characteristics using rules, metrics, and diagnostics inspired by established software-quality models.',
      technologies: ['NLP Diagnostics', 'Ambiguity Detection', 'Quality Metric Scoring'],
      responsibilities: ['Ambiguity Detection', 'Completeness & Testability Scoring', 'Actionable Rewrites']
    },
    {
      id: 'agent-atlas',
      name: 'Atlas — Software Architect',
      category: 'agent',
      roleTag: 'SYSTEM ARCHITECTURE',
      description: 'Synthesizes system architecture blueprints, component boundaries, API gateway topologies, and Architecture Decision Records (ADRs).',
      technologies: ['System Modeling', 'Topology Synthesis', 'ADR Generation'],
      responsibilities: ['System Component Boundaries', 'API Gateway Topologies', 'Architecture Decision Records']
    },
    {
      id: 'agent-nova',
      name: 'Nova — Database Design',
      category: 'agent',
      roleTag: '3NF SCHEMA & DDL ARTIFACTS',
      description: 'Generates database design artifacts including relational schemas, entities, primary keys, foreign keys, relationships, constraints, indexes, and PostgreSQL-oriented DDL.',
      technologies: ['Relational Normalization', 'ER Modeling', 'PostgreSQL DDL Generation'],
      responsibilities: ['Entity Relationship Modeling', '3NF Normalization', 'PostgreSQL DDL Artifacts']
    },
    {
      id: 'agent-flux',
      name: 'Flux — API Design',
      category: 'agent',
      roleTag: 'REST & OPENAPI 3.1 SPECS',
      description: 'Formulates OpenAPI 3.1 specifications, REST endpoint schemas, HTTP methods, request/response models, and Bearer JWT security schemes.',
      technologies: ['OpenAPI 3.1', 'REST Routing', 'JSON Schema Models'],
      responsibilities: ['Endpoint Route Specifications', 'Request/Response Payloads', 'Authentication Schemes']
    },
    {
      id: 'agent-sentinel',
      name: 'Sentinel — Security Review',
      category: 'agent',
      roleTag: 'STATIC STRIDE THREAT MODELING',
      description: 'Performs static STRIDE-based threat modeling and defensive security-posture analysis across requirements, database schema, and APIs.',
      technologies: ['STRIDE Threat Modeling', 'Static Posture Review', 'Defensive Rule Audits'],
      responsibilities: ['Static Threat Modeling', 'Authorization Posture Evaluation', 'Remediation Guidelines']
    },
    {
      id: 'agent-orion',
      name: 'Orion — Project Planning',
      category: 'agent',
      roleTag: 'AGILE DELIVERY & SPRINTS',
      description: 'Constructs agile sprints, WBS task assignments, story point estimates, critical path Gantt dependencies, and predictive risk mitigation strategies.',
      technologies: ['Agile WBS', 'Story Point Estimation', 'Critical Path Chaining'],
      responsibilities: ['4-Sprint Delivery Roadmaps', 'Gantt Milestone Tracking', 'Risk Mitigation Plans']
    },
    {
      id: 'agent-scribe',
      name: 'Scribe — Documentation / SRS',
      category: 'agent',
      roleTag: 'IEEE-830 STRUCTURED SRS',
      description: 'Compiles all agent outputs into a unified, IEEE-830-style structured Software Requirements Specification document aligned with established requirements-engineering guidance.',
      technologies: ['IEEE-830 Formatting', 'Markdown Compilation', 'Technical Documentation'],
      responsibilities: ['Formal 11-Section SRS Assembly', 'Artifact Verification', 'Executive Engineering Summary']
    },
    {
      id: 'engine-qa',
      name: 'Deterministic QA Engine',
      category: 'qa',
      roleTag: 'DETERMINISTIC VALIDATION (NOT AI)',
      description: 'Non-generative validation component providing deterministic validation and test-case specification generation according to implemented functionality.',
      technologies: ['Deterministic Rule Evaluator', 'Test Specification Generator', 'Boundary Verifier'],
      responsibilities: ['Positive & Negative Test Cases', 'Boundary & Validation Scenarios', 'Invariant Verification']
    }
  ];

  // 5. Persistence & Traceability Tier
  const persistenceSubsystems: DiagramNode[] = [
    {
      id: 'node-postgres',
      name: 'PostgreSQL Relational Database',
      category: 'database',
      roleTag: 'PERSISTENCE TIER · ACID',
      description: 'Relational ACID storage engine managing normalized 3NF entity tables, project states, agent execution histories, and generated artifacts.',
      technologies: ['PostgreSQL 18', 'SQLAlchemy 2.0', 'ACID Transactions', 'Connection Pooling'],
      responsibilities: [
        'Persistent storage of project states and requirements',
        'Agent activity logging and execution tracking',
        'Relational integrity and concurrency isolation',
        'Artifact repository for generated specifications'
      ]
    },
    {
      id: 'node-traceability',
      name: 'Traceability & Validation Engine',
      category: 'traceability',
      roleTag: 'BIDIRECTIONAL RTM & LINEAGE',
      description: 'Bidirectional Requirement Traceability Matrix (RTM) linking requirements to architecture components, database entities, API endpoints, test cases, and tasks.',
      technologies: ['Bidirectional RTM Matrix', 'Dependency Graph Traverser', 'Coverage Diagnostics'],
      responsibilities: [
        'End-to-end requirement-to-artifact mapping',
        'Orphaned component & unverified requirement detection',
        'Impact analysis for specification changes',
        'Actionable remediation guidance formulation'
      ]
    }
  ];

  // 6. Delivery Tier
  const deliverySubsystems: DiagramNode[] = [
    {
      id: 'node-workspace',
      name: 'Unified Engineering Workspace',
      category: 'workspace',
      roleTag: 'UNIFIED ARTIFACT WORKSPACE',
      description: 'Centralized engineering cockpit presenting cross-agent deliverables, SDLC phase statuses, live inspection tools, and operational controls.',
      technologies: ['Interactive Dashboard', 'Context Providers', 'Tabbed Artifact Viewers'],
      responsibilities: [
        'Multi-agent deliverable consolidation',
        'SDLC phase progress and quality gating visualization',
        'Inspection and editing of generated specifications',
        'Downstream pipeline dispatch'
      ]
    },
    {
      id: 'node-srs',
      name: 'Reports & IEEE-830 SRS Document',
      category: 'srs',
      roleTag: 'DELIVERABLES & SRS SPECIFICATION',
      description: 'IEEE-830-style structured Software Requirements Specification (SRS) and comprehensive engineering reports assembled by the Scribe agent.',
      technologies: ['IEEE-830 SRS Structure', 'Markdown / PDF Export', 'Master Engineering Digest'],
      responsibilities: [
        'Formal 11-section structured SRS compilation',
        'Consolidated executive engineering reports',
        'Exportable deliverables for engineering teams',
        'Complete specification package handoff'
      ]
    }
  ];

  return (
    <div className="bg-[#0C0D10] border border-[#222328] rounded-2xl p-6 pt-7 space-y-6 shadow-2xl relative overflow-hidden text-slate-100">
      {/* Top Multi-color Accent Bar */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 via-teal-500 to-indigo-600 rounded-t-2xl" />

      {/* Background blueprint grid pattern on black */}
      <div
        className="absolute inset-0 opacity-10 pointer-events-none"
        style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)`,
          backgroundSize: '24px 24px'
        }}
      />

      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-950/70 text-indigo-300 border border-indigo-800/60 text-[11px] font-mono font-bold">
              {style || 'IntelliDevX System Architecture'}
            </span>
            <span className="text-xs text-slate-400 font-mono font-semibold">
              8 Specialized AI Agents + 1 Deterministic QA Engine
            </span>
          </div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2 font-mono">
            <Boxes className="w-5 h-5 text-indigo-400" />
            System Topology & Communication Graph
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 font-mono max-w-2xl leading-relaxed">
            {description || 'End-to-end multi-tier pipeline connecting presentation clients, FastAPI ingress, semantic modeling, LangGraph multi-agent execution, deterministic validation, and ACID persistence.'}
          </p>
        </div>

        {/* Legend */}
        <div className="bg-[#121316] border border-[#222328] rounded-xl px-4 py-2.5 flex flex-wrap items-center gap-4 text-xs font-mono shadow-xs">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#8B5CF6] inline-block shadow-[0_0_8px_#8B5CF6]" />
            <span className="text-slate-300 font-semibold">AI Agent</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] inline-block shadow-[0_0_8px_#F59E0B]" />
            <span className="text-amber-300 font-semibold">QA Engine (Deterministic)</span>
          </div>
          <div className="flex items-center gap-1.5 text-sky-400 font-semibold">
            <span className="font-bold text-sm">→</span>
            <span className="text-slate-300">Synchronous REST</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-[#F59E0B] text-slate-950 text-[11px] font-bold shadow-sm">▣ PostgreSQL</span>
          </div>
        </div>
      </div>

      {/* Main Connected Diagram Canvas */}
      <div className="overflow-x-auto pb-4 pt-2">
        <div className="min-w-[760px] max-w-4xl mx-auto flex flex-col items-center space-y-2 relative">

          {/* ------------------------------------------------------------- */}
          {/* TIER 1: FRONTEND / CLIENT LAYER */}
          {/* ------------------------------------------------------------- */}
          <div className="w-full flex justify-center">
            <div
              onClick={() => setSelectedNode(clientNode)}
              className="w-full max-w-md bg-gradient-to-r from-sky-600 to-indigo-600 border-2 border-sky-400 hover:border-sky-300 rounded-2xl p-5 shadow-lg shadow-sky-500/10 transition-all cursor-pointer group hover:scale-[1.01] text-white"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center text-white group-hover:scale-110 transition-transform shadow-inner">
                    <Globe className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-mono text-sm font-bold text-white transition-colors">
                      {clientNode.name}
                    </h3>
                    <span className="text-[10px] font-mono text-sky-200 font-semibold tracking-wide">
                      {clientNode.roleTag}
                    </span>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-lg bg-white/20 text-white text-[10px] font-mono font-bold shadow-xs">
                  Tier 1: Client
                </span>
              </div>

              <p className="text-xs text-sky-100 font-mono mt-2 leading-relaxed line-clamp-2">
                {clientNode.description}
              </p>

              <div className="flex flex-wrap gap-1.5 mt-3 pt-2 border-t border-white/20">
                {clientNode.technologies.map((tech, i) => (
                  <span
                    key={i}
                    className="px-2 py-0.5 rounded-md bg-white/15 text-white border border-white/25 text-[10px] font-mono font-semibold"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* ------------------------------------------------------------- */}
          {/* CONNECTOR 1: REST / HTTPS */}
          {/* ------------------------------------------------------------- */}
          <div className="w-full flex flex-col items-center py-1">
            <div className="h-6 w-0.5 bg-gradient-to-b from-sky-500 to-emerald-500" />
            <div className="px-3.5 py-1 rounded-full bg-[#141518] border border-sky-500/50 shadow-md flex items-center gap-2 text-xs font-mono text-sky-300 -my-1 z-10">
              <span className="w-2 h-2 rounded-full bg-sky-400 animate-ping" />
              <span className="font-bold">REST / HTTPS</span>
              <span className="text-[10px] text-slate-400 font-normal">→ Synchronous JSON / TLS Requests</span>
            </div>
            <div className="h-6 w-0.5 bg-gradient-to-b from-sky-500 to-emerald-500" />
            <ArrowDown className="w-4 h-4 text-emerald-400 -mt-1" />
          </div>

          {/* ------------------------------------------------------------- */}
          {/* TIER 2: API GATEWAY & INGRESS */}
          {/* ------------------------------------------------------------- */}
          <div className="w-full flex justify-center">
            <div
              onClick={() => setSelectedNode(gatewayNode)}
              className="w-full max-w-md bg-[#121316] border-2 border-emerald-500/40 hover:border-emerald-400 rounded-2xl p-5 shadow-lg shadow-emerald-500/5 transition-all cursor-pointer group hover:scale-[1.01]"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-950/60 border border-emerald-800/60 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform shadow-xs">
                    <Shield className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-mono text-sm font-bold text-white group-hover:text-emerald-300 transition-colors">
                      {gatewayNode.name}
                    </h3>
                    <span className="text-[10px] font-mono text-emerald-400 font-semibold tracking-wide">
                      {gatewayNode.roleTag}
                    </span>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-950/60 text-emerald-300 border border-emerald-800/60 text-[10px] font-mono font-bold">
                  Tier 2: API Ingress
                </span>
              </div>

              <p className="text-xs text-slate-300 font-mono mt-2 leading-relaxed line-clamp-2">
                {gatewayNode.description}
              </p>

              <div className="flex flex-wrap gap-1.5 mt-3 pt-2 border-t border-[#222328]">
                {gatewayNode.technologies.map((tech, i) => (
                  <span
                    key={i}
                    className="px-2 py-0.5 rounded-md bg-emerald-950/40 text-emerald-300 border border-emerald-800/40 text-[10px] font-mono font-semibold"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* ------------------------------------------------------------- */}
          {/* CONNECTOR 2: NLP & DOMAIN BLUEPRINT FLOW */}
          {/* ------------------------------------------------------------- */}
          <div className="w-full flex flex-col items-center py-1">
            <div className="h-6 w-0.5 bg-gradient-to-b from-emerald-500 to-teal-500" />
            <div className="px-3.5 py-1 rounded-full bg-[#141518] border border-teal-500/50 shadow-md flex items-center gap-2 text-xs font-mono text-teal-300 -my-1 z-10">
              <span className="w-2 h-2 rounded-full bg-teal-400" />
              <span className="font-bold">Semantic Pipeline</span>
              <span className="text-[10px] text-slate-400 font-normal">→ Entity Extraction & Canonical Domain Blueprint</span>
            </div>
            <div className="h-6 w-0.5 bg-gradient-to-b from-emerald-500 to-teal-500" />
            <ArrowDown className="w-4 h-4 text-teal-400 -mt-1" />
          </div>

          {/* ------------------------------------------------------------- */}
          {/* TIER 3: SEMANTIC PROCESSING & CANONICAL BLUEPRINT */}
          {/* ------------------------------------------------------------- */}
          <div className="w-full bg-[#101114] border border-[#222328] rounded-2xl p-5 space-y-4 relative shadow-md">
            <div className="flex items-center justify-between border-b border-[#222328] pb-2.5">
              <span className="text-xs font-mono text-slate-300 uppercase font-bold flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-teal-400" /> Tier 3: NLP Semantic Layer & Canonical Domain Blueprint
              </span>
              <span className="text-[10px] font-mono text-teal-300 bg-teal-950/60 px-2.5 py-0.5 rounded-full border border-teal-800/60 font-bold">
                2 Foundational Subsystems
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {semanticSubsystems.map((sub) => (
                <div
                  key={sub.id}
                  onClick={() => setSelectedNode(sub)}
                  className="bg-[#141518] border-2 border-teal-500/30 hover:border-teal-400 rounded-xl p-4 shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-teal-400" />
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                          {sub.id.toUpperCase()}
                        </span>
                      </div>
                      <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border text-teal-300 bg-teal-950/60 border-teal-800/60">
                        {sub.roleTag}
                      </span>
                    </div>

                    <h4 className="font-mono text-xs font-bold text-white mt-2 group-hover:text-teal-300 transition-colors">
                      {sub.name}
                    </h4>

                    <p className="text-[11px] text-slate-400 font-mono mt-1.5 leading-relaxed">
                      {sub.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1 mt-3 pt-2 border-t border-[#222328]">
                    {sub.technologies.map((t, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-md bg-[#18191D] text-slate-300 border border-[#2A2B30] text-[9px] font-mono font-semibold"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ------------------------------------------------------------- */}
          {/* CONNECTOR 3: LANGGRAPH STATE GRAPH EXECUTION */}
          {/* ------------------------------------------------------------- */}
          <div className="w-full flex flex-col items-center py-1">
            <div className="h-6 w-0.5 bg-gradient-to-b from-teal-500 to-indigo-500" />
            <div className="px-3.5 py-1 rounded-full bg-[#141518] border border-indigo-500/50 shadow-md flex items-center gap-2 text-xs font-mono text-indigo-300 -my-1 z-10">
              <span className="w-2 h-2 rounded-full bg-indigo-400 animate-ping" />
              <span className="font-bold">LangGraph Orchestrator</span>
              <span className="text-[10px] text-slate-400 font-normal">→ Stateful Multi-Agent Execution & Quality Feedback Loops</span>
            </div>
            <div className="h-6 w-0.5 bg-gradient-to-b from-teal-500 to-indigo-500" />
            <ArrowDown className="w-4 h-4 text-indigo-400 -mt-1" />
          </div>

          {/* ------------------------------------------------------------- */}
          {/* TIER 4: 8 SPECIALIZED AI AGENTS + 1 DETERMINISTIC QA ENGINE */}
          {/* ------------------------------------------------------------- */}
          <div className="w-full bg-[#101114] border border-[#222328] rounded-2xl p-5 space-y-4 relative shadow-md">
            <div className="flex items-center justify-between border-b border-[#222328] pb-2.5">
              <span className="text-xs font-mono text-slate-300 uppercase font-bold flex items-center gap-2">
                <Cpu className="w-3.5 h-3.5 text-indigo-400" /> Tier 4: LangGraph Multi-Agent Team & Deterministic QA Engine
              </span>
              <span className="text-[10px] font-mono text-indigo-300 bg-indigo-950/60 px-2.5 py-0.5 rounded-full border border-indigo-800/60 font-bold">
                8 Specialized AI Agents + 1 Deterministic QA Engine
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {agentTeam.map((agent) => {
                const isQA = agent.category === 'qa';
                const cardBorder = isQA
                  ? 'border-amber-500/50 hover:border-amber-400 bg-amber-950/10'
                  : 'border-indigo-500/30 hover:border-indigo-400 bg-indigo-950/10';
                const tagBadge = isQA
                  ? 'text-amber-300 bg-amber-950/60 border-amber-800/60'
                  : 'text-indigo-300 bg-indigo-950/60 border-indigo-800/60';
                const dotColor = isQA ? 'bg-amber-400' : 'bg-indigo-400';

                return (
                  <div
                    key={agent.id}
                    onClick={() => setSelectedNode(agent)}
                    className={`bg-[#141518] border-2 ${cardBorder} rounded-xl p-4 shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${dotColor}`} />
                          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                            {agent.id.toUpperCase()}
                          </span>
                        </div>
                        <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border ${tagBadge}`}>
                          {agent.roleTag}
                        </span>
                      </div>

                      <h4 className="font-mono text-xs font-bold text-white mt-2 group-hover:text-indigo-300 transition-colors">
                        {agent.name}
                      </h4>

                      <p className="text-[11px] text-slate-400 font-mono mt-1.5 leading-relaxed line-clamp-2">
                        {agent.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1 mt-3 pt-2 border-t border-[#222328]">
                      {agent.technologies.map((t, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-md bg-[#18191D] text-slate-300 border border-[#2A2B30] text-[9px] font-mono font-semibold"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ------------------------------------------------------------- */}
          {/* CONNECTOR 4: PERSISTENCE & TRACEABILITY */}
          {/* ------------------------------------------------------------- */}
          <div className="w-full flex flex-col items-center py-1">
            <div className="h-6 w-0.5 bg-gradient-to-b from-indigo-500 to-amber-500" />
            <div className="px-3.5 py-1 rounded-full bg-[#141518] border border-amber-500/50 shadow-md flex items-center gap-2 text-xs font-mono text-amber-300 -my-1 z-10">
              <span className="px-1.5 py-0.5 rounded bg-amber-950/60 text-amber-300 border border-amber-800/60 text-[10px] font-bold">ACID</span>
              <span className="font-bold">PostgreSQL Persistence & RTM</span>
              <span className="text-[10px] text-slate-400 font-normal">→ Relational Storage & Bidirectional Traceability</span>
            </div>
            <div className="h-6 w-0.5 bg-gradient-to-b from-indigo-500 to-amber-500" />
            <ArrowDown className="w-4 h-4 text-amber-400 -mt-1" />
          </div>

          {/* ------------------------------------------------------------- */}
          {/* TIER 5: PERSISTENCE & TRACEABILITY */}
          {/* ------------------------------------------------------------- */}
          <div className="w-full bg-[#101114] border border-[#222328] rounded-2xl p-5 space-y-4 relative shadow-md">
            <div className="flex items-center justify-between border-b border-[#222328] pb-2.5">
              <span className="text-xs font-mono text-slate-300 uppercase font-bold flex items-center gap-2">
                <Database className="w-3.5 h-3.5 text-amber-400" /> Tier 5: PostgreSQL Database & Traceability Lineage
              </span>
              <span className="text-[10px] font-mono text-amber-300 bg-amber-950/60 px-2.5 py-0.5 rounded-full border border-amber-800/60 font-bold">
                ACID Persistence & Graph Matrix
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {persistenceSubsystems.map((sub) => (
                <div
                  key={sub.id}
                  onClick={() => setSelectedNode(sub)}
                  className="bg-[#141518] border-2 border-amber-500/30 hover:border-amber-400 rounded-xl p-4 shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-amber-400" />
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                          {sub.id.toUpperCase()}
                        </span>
                      </div>
                      <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border text-amber-300 bg-amber-950/60 border-amber-800/60">
                        {sub.roleTag}
                      </span>
                    </div>

                    <h4 className="font-mono text-xs font-bold text-white mt-2 group-hover:text-amber-300 transition-colors">
                      {sub.name}
                    </h4>

                    <p className="text-[11px] text-slate-400 font-mono mt-1.5 leading-relaxed">
                      {sub.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1 mt-3 pt-2 border-t border-[#222328]">
                    {sub.technologies.map((t, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-md bg-[#18191D] text-amber-300 border border-amber-800/40 text-[9px] font-mono font-semibold"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ------------------------------------------------------------- */}
          {/* CONNECTOR 5: DELIVERY FLOW */}
          {/* ------------------------------------------------------------- */}
          <div className="w-full flex flex-col items-center py-1">
            <div className="h-6 w-0.5 bg-gradient-to-b from-amber-500 to-blue-500" />
            <div className="px-3.5 py-1 rounded-full bg-[#141518] border border-blue-500/50 shadow-md flex items-center gap-2 text-xs font-mono text-blue-300 -my-1 z-10">
              <span className="w-2 h-2 rounded-full bg-blue-400" />
              <span className="font-bold">Artifact Consolidation</span>
              <span className="text-[10px] text-slate-400 font-normal">→ Unified Workspace & Structured SRS Specification</span>
            </div>
            <div className="h-6 w-0.5 bg-gradient-to-b from-amber-500 to-blue-500" />
            <ArrowDown className="w-4 h-4 text-blue-400 -mt-1" />
          </div>

          {/* ------------------------------------------------------------- */}
          {/* TIER 6: UNIFIED WORKSPACE & REPORTS / SRS */}
          {/* ------------------------------------------------------------- */}
          <div className="w-full bg-[#101114] border border-[#222328] rounded-2xl p-5 space-y-4 relative shadow-md">
            <div className="flex items-center justify-between border-b border-[#222328] pb-2.5">
              <span className="text-xs font-mono text-slate-300 uppercase font-bold flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-blue-400" /> Tier 6: Unified Workspace & Master Reports / SRS
              </span>
              <span className="text-[10px] font-mono text-blue-300 bg-blue-950/60 px-2.5 py-0.5 rounded-full border border-blue-800/60 font-bold">
                Tier 6: Delivery & Handoff
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {deliverySubsystems.map((sub) => (
                <div
                  key={sub.id}
                  onClick={() => setSelectedNode(sub)}
                  className="bg-[#141518] border-2 border-blue-500/30 hover:border-blue-400 rounded-xl p-4 shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-blue-400" />
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                          {sub.id.toUpperCase()}
                        </span>
                      </div>
                      <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border text-blue-300 bg-blue-950/60 border-blue-800/60">
                        {sub.roleTag}
                      </span>
                    </div>

                    <h4 className="font-mono text-xs font-bold text-white mt-2 group-hover:text-blue-300 transition-colors">
                      {sub.name}
                    </h4>

                    <p className="text-[11px] text-slate-400 font-mono mt-1.5 leading-relaxed">
                      {sub.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1 mt-3 pt-2 border-t border-[#222328]">
                    {sub.technologies.map((t, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-md bg-[#18191D] text-blue-300 border border-blue-800/40 text-[9px] font-mono font-semibold"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>

      {/* Interactive Node Inspection Modal / Drawer */}
      {selectedNode && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-[#121316] border border-[#2A2B30] rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl relative font-sans text-slate-100">
            <div className="flex items-center justify-between border-b border-[#222328] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-950/60 border border-indigo-800/60 flex items-center justify-center text-indigo-400 shadow-2xs font-bold">
                  {selectedNode.category === 'client' && <Globe className="w-4 h-4" />}
                  {selectedNode.category === 'gateway' && <Shield className="w-4 h-4" />}
                  {selectedNode.category === 'semantic' && <Layers className="w-4 h-4" />}
                  {selectedNode.category === 'agent' && <Bot className="w-4 h-4" />}
                  {selectedNode.category === 'qa' && <CheckCircle2 className="w-4 h-4 text-amber-400" />}
                  {selectedNode.category === 'database' && <Database className="w-4 h-4 text-amber-400" />}
                  {selectedNode.category === 'traceability' && <GitBranch className="w-4 h-4 text-blue-400" />}
                  {selectedNode.category === 'workspace' && <LayoutDashboard className="w-4 h-4 text-blue-400" />}
                  {selectedNode.category === 'srs' && <FileText className="w-4 h-4 text-blue-400" />}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">{selectedNode.name}</h3>
                  <span className="text-[10px] text-indigo-400 font-mono font-semibold">{selectedNode.roleTag}</span>
                </div>
              </div>

              <button
                onClick={() => setSelectedNode(null)}
                className="px-2.5 py-1 rounded-lg bg-[#1A1B20] hover:bg-[#222328] text-slate-400 hover:text-white text-xs font-medium cursor-pointer transition-colors"
              >
                ✕ Close
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-[10px] text-slate-400 uppercase block mb-1 font-semibold">Description:</span>
                <p className="text-slate-300 bg-[#18191D] p-3 rounded-xl border border-[#2A2B30] leading-relaxed font-mono">
                  {selectedNode.description}
                </p>
              </div>

              <div>
                <span className="text-[10px] text-slate-400 uppercase block mb-1 font-semibold">Technologies & Tooling:</span>
                <div className="flex flex-wrap gap-1.5 font-mono">
                  {selectedNode.technologies.map((t, idx) => (
                    <span key={idx} className="px-2 py-0.5 rounded-md bg-indigo-950/60 text-indigo-300 border border-indigo-800/60 text-xs font-medium">
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              {selectedNode.responsibilities && selectedNode.responsibilities.length > 0 && (
                <div>
                  <span className="text-[10px] text-slate-400 uppercase block mb-1 font-semibold">Key Responsibilities:</span>
                  <ul className="grid grid-cols-1 gap-1.5 text-slate-300 font-mono">
                    {selectedNode.responsibilities.map((r, idx) => (
                      <li key={idx} className="flex items-start gap-2 bg-[#18191D] p-2.5 rounded-lg border border-[#2A2B30]">
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span className="text-[11px] leading-snug">{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-[#222328] flex justify-end">
              <button
                onClick={() => setSelectedNode(null)}
                className="px-5 py-2 rounded-xl bg-indigo-600 text-white font-semibold text-xs hover:bg-indigo-700 cursor-pointer shadow-md transition-all"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
