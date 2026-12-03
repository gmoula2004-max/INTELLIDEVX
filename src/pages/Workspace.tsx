import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Briefcase,
  Layers,
  FileText,
  ShieldCheck,
  Database,
  Code2,
  ShieldAlert,
  CheckCircle2,
  CalendarRange,
  BookOpen,
  GitFork,
  Network,
  AlertTriangle,
  RotateCw,
  Play,
  ExternalLink,
  Cpu,
  Clock,
  Check,
  X,
  AlertCircle,
  HelpCircle,
  FolderKanban
} from 'lucide-react';
import { Card } from '../components/common/Card';
import { useProjectContext, isUuid } from '../context/projectContextDef';
import { projectsApi, agentsApi } from '../services/api/apiClient';
import { ProjectSummaryResponse } from '../types/projectSummary';
import { TraceabilityMatrix } from '../components/traceability/TraceabilityMatrix';
import { RemediationDrawer } from '../components/traceability/RemediationDrawer';
import { AgentId } from '../types';

interface HitlModalState {
  isOpen: boolean;
  targetAgent: string;
  actionDescription: string;
  affectedArtifact: string;
}

export const WorkspacePage: React.FC = () => {
  const { projectId: routeProjectId } = useParams<{ projectId?: string }>();
  const navigate = useNavigate();
  const { activeProject, activeState, projects, selectProject, runSingleAgent, refreshArtifacts } = useProjectContext();

  const currentProjectId = routeProjectId || activeProject?.id || (projects.length > 0 ? projects[0].id : null);

  const [summary, setSummary] = useState<ProjectSummaryResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [showVisualGraph, setShowVisualGraph] = useState<boolean>(false);
  const [isRemediationDrawerOpen, setIsRemediationDrawerOpen] = useState<boolean>(false);

  // Human-in-the-loop (HITL) execution modal state
  const [hitlModal, setHitlModal] = useState<HitlModalState>({
    isOpen: false,
    targetAgent: '',
    actionDescription: '',
    affectedArtifact: ''
  });
  const [isExecutingAgent, setIsExecutingAgent] = useState<boolean>(false);
  const [executionMessage, setExecutionMessage] = useState<string | null>(null);

  const buildLocalDraftSummary = useCallback((pid: string): ProjectSummaryResponse => {
    const proj = projects.find(p => p.id === pid) || activeProject;
    const state = activeState;
    const reqFunc = state.requirements?.functional?.length || 0;
    const reqNonFunc = state.requirements?.nonFunctional?.length || 0;
    const reqStories = state.requirements?.userStories?.length || 0;
    const reqTotal = reqFunc + reqNonFunc + reqStories;

    const completedAgents = Object.values(state.agentStatuses || {}).filter(s => s === 'completed').length;
    const workflowPct = Math.round((completedAgents / 8) * 100);

    return {
      project_id: pid,
      project_name: proj?.name || state.projectName || 'Draft Project',
      description: proj?.description || state.projectIdea || '',
      domain: proj?.domain || state.domain || 'Software Engineering',
      status: proj?.status || state.status || 'draft',
      workflow_completion: workflowPct,
      requirements: {
        total: reqTotal,
        functional: reqFunc,
        non_functional: reqNonFunc,
        user_stories: reqStories,
        status: reqTotal > 0 ? 'READY' : 'NOT_STARTED'
      },
      architecture: {
        components: state.architecture?.components?.length || 0,
        patterns: state.architecture?.designPatterns?.length || 0,
        status: (state.architecture?.components?.length || 0) > 0 ? 'READY' : 'NOT_STARTED'
      },
      database: {
        tables: state.databaseSchema?.entities?.length || 0,
        relationships: state.databaseSchema?.relationships?.length || 0,
        status: (state.databaseSchema?.entities?.length || 0) > 0 ? 'READY' : 'NOT_STARTED'
      },
      api: {
        endpoints: state.apiSpecification?.endpoints?.length || 0,
        status: (state.apiSpecification?.endpoints?.length || 0) > 0 ? 'READY' : 'NOT_STARTED'
      },
      security: {
        threats: 0,
        controls: 0,
        security_score: null,
        status: state.agentStatuses?.sentinel === 'completed' ? 'READY' : 'NOT_STARTED'
      },
      testing: {
        test_cases: state.testCases?.totalTests || 0,
        status: (state.testCases?.totalTests || 0) > 0 ? 'READY' : 'NOT_STARTED'
      },
      planning: {
        sprints: state.projectPlan?.sprints?.length || 0,
        tasks: state.projectPlan?.sprints?.reduce((sum, s) => sum + (s.tasks?.length || 0), 0) || 0,
        status: (state.projectPlan?.sprints?.length || 0) > 0 ? 'READY' : 'NOT_STARTED'
      },
      srs: {
        sections: state.documentation?.sections?.length || 0,
        version: state.documentation?.version || '0.1.0-DRAFT',
        status: (state.documentation?.sections?.length || 0) > 0 ? 'READY' : 'NOT_STARTED'
      },
      traceability: {
        coverage: 0,
        valid: 0,
        warning: 0,
        error: 0,
        orphan: 0,
        status: 'NOT_STARTED'
      },
      agents: {
        ada: state.agentStatuses?.ada || 'idle',
        iris: state.agentStatuses?.iris || 'idle',
        atlas: state.agentStatuses?.atlas || 'idle',
        nova: state.agentStatuses?.nova || 'idle',
        flux: state.agentStatuses?.flux || 'idle',
        sentinel: state.agentStatuses?.sentinel || 'idle',
        orion: state.agentStatuses?.orion || 'idle',
        scribe: state.agentStatuses?.scribe || 'idle'
      },
      recent_activities: (state.agentActivities || []).slice(0, 5).map((act, idx) => ({
        id: act.id || `act-${idx}`,
        agent_name: act.agentName || act.agentId?.toUpperCase() || 'AGENT',
        task: act.task || act.detail || 'Execution',
        status: act.status,
        duration_ms: act.durationMs || 0,
        created_at: act.timestamp || new Date().toISOString()
      })),
      created_at: proj?.createdAt || state.createdAt || new Date().toISOString(),
      last_updated: proj?.updatedAt || state.updatedAt || new Date().toISOString()
    };
  }, [projects, activeProject, activeState]);

  const loadSummary = useCallback(async (pid: string) => {
    setIsLoading(true);
    setError(null);
    try {
      if (isUuid(pid)) {
        const data = await projectsApi.getSummary(pid);
        setSummary(data);
      } else {
        setSummary(buildLocalDraftSummary(pid));
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load workspace summary from backend.');
      setSummary(null);
    } finally {
      setIsLoading(false);
    }
  }, [buildLocalDraftSummary]);

  useEffect(() => {
    if (!currentProjectId) return;
    const timer = setTimeout(() => {
      void loadSummary(currentProjectId);
    }, 0);
    return () => clearTimeout(timer);
  }, [currentProjectId, loadSummary]);

  const handleProjectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newId = e.target.value;
    if (newId) {
      selectProject(newId);
    }
    navigate(`/projects/${newId}/workspace`);
  };

  const openHitlModal = (agent: string, action: string, artifact: string) => {
    setHitlModal({
      isOpen: true,
      targetAgent: agent,
      actionDescription: action,
      affectedArtifact: artifact
    });
  };

  const closeHitlModal = () => {
    if (isExecutingAgent) return;
    setHitlModal({
      isOpen: false,
      targetAgent: '',
      actionDescription: '',
      affectedArtifact: ''
    });
    setExecutionMessage(null);
  };

  const handleConfirmExecute = async () => {
    if (!currentProjectId || !hitlModal.targetAgent) return;
    setIsExecutingAgent(true);
    setExecutionMessage(`Executing ${hitlModal.targetAgent.toUpperCase()} agent...`);
    try {
      if (isUuid(currentProjectId)) {
        const result = await agentsApi.run({
          project_id: currentProjectId,
          agent: hitlModal.targetAgent.toLowerCase()
        });
        if (result.success) {
          setExecutionMessage(`${hitlModal.targetAgent.toUpperCase()} agent completed (${result.source}).`);
          await refreshArtifacts(currentProjectId);
          setTimeout(() => {
            closeHitlModal();
            loadSummary(currentProjectId);
          }, 1200);
          return;
        }
      }
      await runSingleAgent(hitlModal.targetAgent.toLowerCase() as AgentId);
      setExecutionMessage(`${hitlModal.targetAgent.toUpperCase()} agent completed successfully.`);
      setTimeout(() => {
        closeHitlModal();
        loadSummary(currentProjectId);
      }, 1200);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Agent execution failed';
      setExecutionMessage(`Error: ${msg}`);
      setIsExecutingAgent(false);
    }
  };

  const getAgentRoleDescription = (agentName: string): string => {
    switch (agentName.toLowerCase()) {
      case 'ada': return 'Ada — Senior Requirement Analyst';
      case 'iris': return 'Iris — Quality Gate Engineer';
      case 'atlas': return 'Atlas — Software Architect';
      case 'nova': return 'Nova — Database Design Engineer';
      case 'flux': return 'Flux — API Design Engineer';
      case 'sentinel': return 'Sentinel — Security & Threat Auditor';
      case 'qa': return 'Deterministic QA Engine';
      case 'orion': return 'Orion — Agile Delivery Manager';
      case 'scribe': return 'Scribe — Documentation & SRS Engineer';
      default: return `${agentName} Agent`;
    }
  };

  const stageCards = summary
    ? [
        {
          id: 'stage-reqs',
          title: 'Requirements Engineering',
          agent: 'Ada',
          icon: <FileText className="w-5 h-5 text-sky-400" />,
          status: summary.requirements.status,
          metric: `${summary.requirements.total} Requirements`,
          subMetric: `${summary.requirements.functional} FR · ${summary.requirements.non_functional} NFR · ${summary.requirements.user_stories} Stories`,
          route: '/requirements',
          actionAgent: 'ada',
          actionDesc: 'Re-analyze and synthesize requirements'
        },
        {
          id: 'stage-quality',
          title: 'Requirement Quality',
          agent: 'Iris',
          icon: <ShieldCheck className="w-5 h-5 text-emerald-400" />,
          status: summary.requirements.total > 0 ? 'READY' : 'NOT_STARTED',
          metric: summary.requirements.total > 0 ? 'Quality Evaluated' : 'Pending',
          subMetric: 'Ambiguity & Completeness Evaluated',
          route: '/requirements/quality',
          actionAgent: 'iris',
          actionDesc: 'Run requirement quality evaluation'
        },
        {
          id: 'stage-blueprint',
          title: 'Canonical Domain Blueprint',
          agent: 'Core NLP',
          icon: <Network className="w-5 h-5 text-indigo-400" />,
          status: summary.domain !== 'UNKNOWN' ? 'READY' : 'NOT_STARTED',
          metric: summary.domain,
          subMetric: 'Domain, Actors, Entities & Constraints',
          route: '/blueprint',
          actionAgent: 'ada',
          actionDesc: 'Re-extract domain blueprint'
        },
        {
          id: 'stage-arch',
          title: 'System Architecture',
          agent: 'Atlas',
          icon: <Layers className="w-5 h-5 text-purple-400" />,
          status: summary.architecture.status,
          metric: `${summary.architecture.components} Components`,
          subMetric: `${summary.architecture.patterns} Architecture Patterns Defined`,
          route: '/architecture',
          actionAgent: 'atlas',
          actionDesc: 'Synthesize enterprise architecture blueprint'
        },
        {
          id: 'stage-db',
          title: 'Database Schema',
          agent: 'Nova',
          icon: <Database className="w-5 h-5 text-amber-400" />,
          status: summary.database.status,
          metric: `${summary.database.tables} Relational Tables`,
          subMetric: `${summary.database.relationships} Foreign Key Relationships`,
          route: '/database',
          actionAgent: 'nova',
          actionDesc: 'Generate relational database schema & DDL'
        },
        {
          id: 'stage-api',
          title: 'RESTful API Design',
          agent: 'Flux',
          icon: <Code2 className="w-5 h-5 text-cyan-400" />,
          status: summary.api.status,
          metric: `${summary.api.endpoints} Endpoints`,
          subMetric: 'OpenAPI 3.0 Contract Specifications',
          route: '/api-design',
          actionAgent: 'flux',
          actionDesc: 'Generate RESTful API endpoints & schemas'
        },
        {
          id: 'stage-sec',
          title: 'Security & Threat Review',
          agent: 'Sentinel',
          icon: <ShieldAlert className="w-5 h-5 text-rose-400" />,
          status: summary.security.status,
          metric: summary.security.security_score !== null ? `Score: ${summary.security.security_score}/100` : 'Pending Audit',
          subMetric: `${summary.security.threats} Threats · ${summary.security.controls} Recommendations`,
          route: '/security',
          actionAgent: 'sentinel',
          actionDesc: 'Run OWASP STRIDE threat model & vulnerability audit'
        },
        {
          id: 'stage-testing',
          title: 'Deterministic QA & Testing',
          agent: 'Deterministic QA Engine',
          icon: <CheckCircle2 className="w-5 h-5 text-teal-400" />,
          status: summary.testing.status,
          metric: `${summary.testing.test_cases} Test Cases`,
          subMetric: 'Rule-Based Verification Engine',
          route: '/testing',
          actionAgent: 'qa',
          actionDesc: 'Synthesize deterministic verification test cases'
        },
        {
          id: 'stage-plan',
          title: 'Agile Delivery Plan',
          agent: 'Orion',
          icon: <CalendarRange className="w-5 h-5 text-orange-400" />,
          status: summary.planning.status,
          metric: `${summary.planning.sprints} Sprints`,
          subMetric: `${summary.planning.tasks} Work Breakdown Tasks`,
          route: '/planning',
          actionAgent: 'orion',
          actionDesc: 'Generate agile delivery roadmap & sprint plan'
        },
        {
          id: 'stage-doc',
          title: 'SRS Documentation',
          agent: 'Scribe',
          icon: <BookOpen className="w-5 h-5 text-blue-400" />,
          status: summary.srs.status,
          metric: summary.srs.version ? `v${summary.srs.version}` : 'Draft',
          subMetric: `${summary.srs.sections} IEEE-830 Standard Sections`,
          route: '/documentation',
          actionAgent: 'scribe',
          actionDesc: 'Generate comprehensive IEEE-830 SRS document'
        }
      ]
    : [];

  const agentGrid = summary
    ? [
        { name: 'ada', role: 'Requirements Analyst', status: summary.agents.ada, isAI: true },
        { name: 'iris', role: 'Quality Gate Reviewer', status: summary.agents.iris, isAI: true },
        { name: 'atlas', role: 'Software Architect', status: summary.agents.atlas, isAI: true },
        { name: 'nova', role: 'Database Engineer', status: summary.agents.nova, isAI: true },
        { name: 'flux', role: 'API Designer', status: summary.agents.flux, isAI: true },
        { name: 'sentinel', role: 'Security Auditor', status: summary.agents.sentinel, isAI: true },
        { name: 'qa', role: 'Deterministic QA Engine', status: summary.testing.status.toLowerCase(), isAI: false },
        { name: 'orion', role: 'Agile Delivery Manager', status: summary.agents.orion, isAI: true },
        { name: 'scribe', role: 'SRS & Doc Engineer', status: summary.agents.scribe, isAI: true }
      ]
    : [];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 font-sans">
      {/* 1. Top Header: Project Selector & Status */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold">
              Phase 7 Unified SDLC Workspace
            </span>
            {summary && (
              <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-sky-50 text-sky-700 border border-sky-200 font-bold">
                Domain: {summary.domain}
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {summary ? summary.project_name : 'Unified Project Workspace'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-3xl mt-1">
            {summary?.description || 'Select a project to inspect its end-to-end SDLC artifacts, multi-agent status, and traceability matrix.'}
          </p>
        </div>

        {/* Project Switcher and Refresh */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 shadow-xs rounded-lg px-2.5 py-1.5">
            <FolderKanban className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={currentProjectId || ''}
              onChange={handleProjectChange}
              className="bg-transparent text-xs text-slate-800 font-mono focus:outline-none cursor-pointer"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id} className="bg-white text-slate-800">
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => currentProjectId && loadSummary(currentProjectId)}
            disabled={isLoading || !currentProjectId}
            className="p-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 hover:text-slate-900 shadow-xs transition-all disabled:opacity-50 cursor-pointer"
            title="Refresh SDLC Workspace"
          >
            <RotateCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-sky-500' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-mono flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 2. Project Health & Lifecycle Progress Bar */}
      {summary && (
        <Card variant="default" className="p-5 bg-white border border-slate-200 shadow-sm rounded-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-100 mb-4">
            <div className="flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-sky-500" />
              <div>
                <h3 className="text-xs font-bold text-slate-800 uppercase font-mono tracking-wider">
                  SDLC Lifecycle Readiness
                </h3>
                <p className="text-xs text-slate-500">
                  Authoritative database metric based on populated artifact tables
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="text-slate-500">Readiness Progress:</span>
              <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded border border-indigo-200">
                {summary.workflow_completion.toFixed(1)}% Complete
              </span>
            </div>
          </div>

          {/* Progress bar */}
          <div className="w-full h-2 rounded-full bg-slate-100 border border-slate-200/80 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-500 via-indigo-500 to-emerald-400 rounded-full transition-all duration-500"
              style={{ width: `${summary.workflow_completion}%` }}
            />
          </div>
        </Card>
      )}

      {/* 3. 10 SDLC Stage Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-slate-800 uppercase font-mono tracking-wider flex items-center gap-2">
            <Layers className="w-4 h-4 text-sky-500" />
            10 SDLC Artifact Stages
          </h2>
          <span className="text-[11px] font-mono text-slate-500">
            {stageCards.filter((s) => s.status === 'READY').length} / 10 Stages Ready
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {stageCards.map((stage) => {
            const isReady = stage.status === 'READY';
            return (
              <Card
                key={stage.id}
                variant="default"
                className="p-4 flex flex-col justify-between bg-white border border-slate-200 hover:border-indigo-300 hover:shadow-md transition-all rounded-xl"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-indigo-600">
                      {stage.icon}
                    </div>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase border ${
                        isReady
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {stage.status}
                    </span>
                  </div>

                  <h3 className="text-xs font-bold text-slate-800 truncate">{stage.title}</h3>
                  <div className="text-[10px] font-mono text-slate-500 truncate mb-2">Agent: {stage.agent}</div>

                  <div className="text-sm font-bold font-mono text-slate-900">{stage.metric}</div>
                  <div className="text-[10px] text-slate-500 truncate mt-0.5">{stage.subMetric}</div>
                </div>

                <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <Link
                    to={stage.route}
                    className="text-[10px] font-mono text-sky-600 hover:text-sky-700 font-medium flex items-center gap-1 transition-colors"
                  >
                    Inspect <ExternalLink className="w-2.5 h-2.5" />
                  </Link>

                  <button
                    onClick={() =>
                      openHitlModal(stage.actionAgent, stage.actionDesc, stage.title)
                    }
                    className="px-2 py-0.5 rounded text-[10px] font-mono bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-xs cursor-pointer transition-colors"
                    title={`Run ${stage.agent}`}
                  >
                    Run Agent
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* 4. Multi-Agent System Grid: 8 AI Agents + 1 Deterministic QA Engine */}
      {/* 4. Multi-Agent System Grid: 8 AI Agents + 1 Deterministic QA Engine */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-slate-800 uppercase font-mono tracking-wider flex items-center gap-2">
            <Cpu className="w-4 h-4 text-emerald-500" />
            8 AI Agents + 1 Deterministic QA Engine Status
          </h2>
          <span className="text-[11px] font-mono text-slate-500">
            Authoritative Execution Grid
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {agentGrid.map((ag) => {
            const isCompleted = ag.status === 'completed' || ag.status === 'ready';
            const isFailed = ag.status === 'failed';
            const isInProgress = ag.status === 'in_progress';

            return (
              <div
                key={ag.name}
                className="p-3.5 rounded-xl bg-white border border-slate-200/80 shadow-xs hover:border-slate-300 transition-all flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      isCompleted
                        ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]'
                        : isFailed
                        ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.5)]'
                        : isInProgress
                        ? 'bg-amber-400 animate-pulse'
                        : 'bg-slate-300'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-900 uppercase font-mono">
                        {ag.name}
                      </span>
                      <span className="text-[9px] px-1 py-0.2 rounded font-mono bg-slate-100 text-slate-600 border border-slate-200">
                        {ag.isAI ? 'AI' : 'Deterministic'}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 truncate">{ag.role}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded border ${
                      isCompleted
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : isFailed
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : isInProgress
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    {ag.status.replace('_', ' ')}
                  </span>

                  <button
                    onClick={() =>
                      openHitlModal(ag.name, `Execute ${ag.role}`, `${ag.name.toUpperCase()} Output`)
                    }
                    className="p-1 rounded bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer transition-colors"
                    title={`Trigger ${ag.name}`}
                  >
                    <Play className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. Traceability & Visual Dependency Graph Section */}
      {summary && (
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <GitFork className="w-4 h-4 text-sky-500" />
              <div>
                <h3 className="text-xs font-bold text-slate-800 uppercase font-mono tracking-wider">
                  Relational Traceability & Verification
                </h3>
                <p className="text-xs text-slate-500">
                  PostgreSQL-backed bidirectional RTM across all SDLC artifacts
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowVisualGraph(!showVisualGraph)}
                className="px-3 py-1.5 rounded text-xs font-mono bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200 cursor-pointer flex items-center gap-1.5 transition-colors font-medium"
              >
                <Network className="w-3.5 h-3.5" />
                {showVisualGraph ? 'Hide Visual Graph' : 'Inspect Visual Graph'}
              </button>

              <button
                onClick={() => setIsRemediationDrawerOpen(true)}
                className="px-3 py-1.5 rounded text-xs font-mono bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 cursor-pointer flex items-center gap-1.5 transition-colors font-medium"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                Defect Remediations
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 font-mono text-center">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 shadow-xs">
              <div className="text-[10px] text-slate-500 uppercase">Coverage</div>
              <div className="text-lg font-bold text-slate-800 mt-1">
                {summary.traceability.coverage.toFixed(1)}%
              </div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200/80 shadow-xs">
              <div className="text-[10px] text-emerald-700 uppercase font-semibold">Valid Links</div>
              <div className="text-lg font-bold text-emerald-700 mt-1">
                {summary.traceability.valid}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/80 shadow-xs">
              <div className="text-[10px] text-amber-700 uppercase font-semibold">Warnings</div>
              <div className="text-lg font-bold text-amber-700 mt-1">
                {summary.traceability.warning}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200/80 shadow-xs">
              <div className="text-[10px] text-rose-700 uppercase font-semibold">Errors</div>
              <div className="text-lg font-bold text-rose-700 mt-1">
                {summary.traceability.error}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-purple-50 border border-purple-200/80 shadow-xs">
              <div className="text-[10px] text-purple-700 uppercase font-semibold">Orphans</div>
              <div className="text-lg font-bold text-purple-700 mt-1">
                {summary.traceability.orphan}
              </div>
            </div>
          </div>

          {showVisualGraph && currentProjectId && (
            <div className="mt-4 pt-4 border-t border-slate-100">
              <TraceabilityMatrix projectId={currentProjectId} />
            </div>
          )}
        </div>
      )}

      {/* 6. Live Activity Timeline */}
      {summary && summary.recent_activities.length > 0 && (
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-800 uppercase font-mono tracking-wider flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-500" />
              Live Project Agent Activity Log
            </h3>
            <span className="text-[10px] font-mono text-slate-500">
              {summary.recent_activities.length} Recorded Events
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {summary.recent_activities.map((act) => (
              <div key={act.id} className="py-2.5 flex items-center justify-between gap-4 font-mono text-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-700 border border-slate-200">
                    {act.agent_name}
                  </span>
                  <span className="text-slate-700 truncate">{act.task}</span>
                </div>

                <div className="flex items-center gap-3 shrink-0 text-slate-500 text-[11px]">
                  {act.duration_ms !== null && <span>{act.duration_ms.toFixed(0)} ms</span>}
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] uppercase font-bold ${
                      act.status === 'completed'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    {act.status}
                  </span>
                  <span>{new Date(act.created_at).toLocaleTimeString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. Remediation Drawer */}
      {currentProjectId && (
        <RemediationDrawer
          projectId={currentProjectId}
          isOpen={isRemediationDrawerOpen}
          onClose={() => setIsRemediationDrawerOpen(false)}
          onRunAgent={(agentId) => {
            setIsRemediationDrawerOpen(false);
            openHitlModal(
              agentId,
              `Execute Defect Remediation for ${agentId.toUpperCase()}`,
              `${agentId.toUpperCase()} Generated Artifact`
            );
          }}
        />
      )}

      {/* 8. Human-in-the-Loop Confirmation Modal */}
      {hitlModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-sky-50 text-sky-600 border border-sky-200">
                  <Play className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 font-mono">
                    Confirm Agent Execution
                  </h3>
                  <p className="text-xs text-slate-500">
                    Human-in-the-loop authorization required
                  </p>
                </div>
              </div>

              <button
                onClick={closeHitlModal}
                disabled={isExecutingAgent}
                className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 font-mono text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Target Agent:</span>
                <span className="font-bold text-slate-900">
                  {getAgentRoleDescription(hitlModal.targetAgent)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Planned Action:</span>
                <span className="text-sky-600 font-medium">{hitlModal.actionDescription}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Affected Artifact:</span>
                <span className="text-slate-700">{hitlModal.affectedArtifact}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Project ID:</span>
                <span className="text-slate-500 truncate max-w-[200px]">{currentProjectId}</span>
              </div>
            </div>

            <div className="text-xs text-slate-600 leading-relaxed flex items-start gap-2">
              <HelpCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <span>
                Executing this agent will invoke the backend service with canonical project context.
                The generated outputs will be persisted to PostgreSQL and the RTM traceability graph will be refreshed.
              </span>
            </div>

            {executionMessage && (
              <div className="p-3 rounded-lg bg-sky-50 border border-sky-200 text-sky-700 font-mono text-xs flex items-center gap-2">
                <RotateCw className={`w-3.5 h-3.5 ${isExecutingAgent ? 'animate-spin' : ''}`} />
                <span>{executionMessage}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                onClick={closeHitlModal}
                disabled={isExecutingAgent}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-mono text-slate-700 cursor-pointer transition-colors"
              >
                Cancel
              </button>

              <button
                onClick={handleConfirmExecute}
                disabled={isExecutingAgent}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-500 to-indigo-600 hover:opacity-95 text-white text-xs font-mono font-semibold cursor-pointer transition-all flex items-center gap-2 shadow-md shadow-sky-500/20 disabled:opacity-50"
              >
                {isExecutingAgent ? (
                  <>
                    <RotateCw className="w-3.5 h-3.5 animate-spin" />
                    Executing...
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Confirm & Execute
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default WorkspacePage;
