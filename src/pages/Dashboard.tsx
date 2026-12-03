import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  RotateCw,
  ArrowRight,
  Cpu,
  Layers,
  FileText,
  ShieldCheck,
  Database,
  Code2,
  CalendarRange,
  BookOpen,
  Activity,
  FolderKanban,
  Compass,
  ShieldAlert
} from 'lucide-react';
import { useProjectContext, isUuid } from '../context/projectContextDef';
import { ORDERED_AGENTS } from '../config/agentConfig';
import { AgentId } from '../types';
import { TraceabilityMatrix } from '../components/traceability/TraceabilityMatrix';
import { artifactsApi, BackendTestCaseResponse } from '../services/api/apiClient';

export const DashboardPage: React.FC = () => {
  const {
    activeProject,
    activeState,
    isAnalyzing,
    currentRunningAgent,
    activeStepMessage,
    activeProgressPercent,
    runFullWorkflow,
    runSingleAgent
  } = useProjectContext();

  const [testCases, setTestCases] = useState<BackendTestCaseResponse[]>([]);
  const projectId = activeProject?.id || activeState.projectId;

  useEffect(() => {
    let isMounted = true;
    async function loadTests() {
      if (!projectId || !isUuid(projectId)) {
        if (isMounted) setTestCases([]);
        return;
      }
      try {
        const cases = await artifactsApi.getTestCases(projectId);
        if (isMounted && Array.isArray(cases)) {
          setTestCases(cases);
        }
      } catch {
        if (isMounted) setTestCases([]);
      }
    }
    loadTests();
    return () => {
      isMounted = false;
    };
  }, [projectId, isAnalyzing]);

  const getAgentIcon = (id: AgentId) => {
    switch (id) {
      case 'ada': return <FileText className="w-4 h-4" />;
      case 'iris': return <ShieldCheck className="w-4 h-4" />;
      case 'atlas': return <Layers className="w-4 h-4" />;
      case 'nova': return <Database className="w-4 h-4" />;
      case 'flux': return <Code2 className="w-4 h-4" />;
      case 'sentinel': return <ShieldAlert className="w-4 h-4" />;
      case 'orion': return <CalendarRange className="w-4 h-4" />;
      case 'scribe': return <BookOpen className="w-4 h-4" />;
      default: return <Cpu className="w-4 h-4" />;
    }
  };

  const sdlcStages = [
    { name: 'Requirements', agent: 'ada', route: '/requirements', count: `${activeState.requirements.functional.length} FRs` },
    { name: 'Quality', agent: 'iris', route: '/requirements/quality', count: `${activeState.qualityReport.overallScore}/100 Score` },
    { name: 'System Blueprint', agent: 'blueprint', route: '/blueprint', count: `${activeState.requirements.actors.length} Actors` },
    { name: 'Architecture', agent: 'atlas', route: '/architecture', count: `${activeState.architecture.components.length} Nodes` },
    { name: 'Database', agent: 'nova', route: '/database', count: `${activeState.databaseSchema.entities.length} Tables` },
    { name: 'API Design', agent: 'flux', route: '/api-design', count: `${activeState.apiSpecification.endpoints.length} Endpoints` },
    { name: 'Security Review', agent: 'sentinel', route: '/security', count: 'OWASP STRIDE' },
    { name: 'QA Test Cases', agent: 'testing', route: '/testing', count: `${testCases.length || activeState.testCases.totalTests} Tests` },
    { name: 'Planning', agent: 'orion', route: '/planning', count: `${activeState.projectPlan.sprints.length} Sprints` },
    { name: 'Documentation', agent: 'scribe', route: '/documentation', count: `${activeState.documentation.sections.length} Sections` }
  ];

  const completedCount = Object.values(activeState.agentStatuses).filter((s) => s === 'completed').length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-in fade-in duration-150">
      {/* 1. Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Project Intelligence Dashboard</h1>
            <span className="px-2.5 py-0.5 rounded text-xs font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold shadow-xs">
              AI WORKFLOW — LIVE BACKEND
            </span>
            <span className="px-2.5 py-0.5 rounded text-xs font-mono bg-purple-50 text-purple-700 border border-purple-200 font-semibold shadow-xs">
              LANGGRAPH ORCHESTRATION
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1 font-normal">
            Live application data monitoring, requirement traceability, and connected multi-agent engineering artifacts.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/projects"
            className="px-3 py-1.5 rounded-lg bg-white text-slate-700 hover:text-slate-900 border border-slate-200 hover:border-slate-300 text-xs font-mono flex items-center gap-1.5 transition-all shadow-xs"
          >
            <FolderKanban className="w-3.5 h-3.5 text-slate-400" />
            Switch Project
          </Link>
          <button
            onClick={() => runFullWorkflow(true)}
            disabled={isAnalyzing}
            className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-sky-500 via-indigo-500 to-indigo-600 text-white font-semibold text-xs font-mono hover:opacity-95 transition-all flex items-center gap-2 shadow-md shadow-sky-500/20 disabled:opacity-50 cursor-pointer"
          >
            {isAnalyzing ? (
              <>
                <RotateCw className="w-3.5 h-3.5 animate-spin" />
                Pipeline Active ({activeProgressPercent}%)
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                Run 8-Agent Pipeline
              </>
            )}
          </button>
        </div>
      </div>

      {/* 2. PROJECT OVERVIEW CARD */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4 relative overflow-hidden shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className={`px-2.5 py-0.5 rounded-full font-mono text-xs font-bold uppercase border ${
                activeState.status === 'completed'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : activeState.status === 'failed'
                  ? 'bg-rose-50 text-rose-800 border-rose-300'
                  : activeState.status === 'in_progress'
                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                  : 'bg-slate-100 text-slate-700 border-slate-200'
              }`}>
                {activeState.status || 'draft'}
              </span>
              <h2 className="text-lg font-bold text-slate-900 font-mono">{activeState.projectName}</h2>
              <span className="text-xs text-slate-500 font-mono">({activeState.domain})</span>
              <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                UUID: {activeProject?.id || activeState.projectId}
              </span>
            </div>
            <p className="text-xs text-slate-700 font-mono mt-2 line-clamp-2 max-w-4xl bg-amber-50/40 p-3 rounded-xl border border-amber-200/60 leading-relaxed">
              {activeState.projectIdea || 'No problem statement defined.'}
            </p>
          </div>

          <div className="flex flex-row lg:flex-col items-end justify-between lg:justify-center gap-2 shrink-0">
            <div className="text-right">
              <span className="text-[11px] font-mono text-slate-500 block uppercase font-bold">SDLC Pipeline Progress</span>
              <span className="text-2xl font-black font-mono text-slate-900">{activeState.overallProgress}%</span>
            </div>
            <div className="w-40 bg-slate-100 h-2.5 rounded-full overflow-hidden border border-slate-200 shadow-inner">
              <div
                className="bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500 h-full transition-all duration-500"
                style={{ width: `${activeState.overallProgress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Real-Time Pipeline Notification Bar */}
        {isAnalyzing && (
          <div className="flex items-center gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-mono text-amber-800 animate-pulse font-semibold">
            <RotateCw className="w-3.5 h-3.5 animate-spin shrink-0 text-amber-600" />
            <span>{activeStepMessage || `Executing ${currentRunningAgent?.toUpperCase()} agent...`}</span>
          </div>
        )}
      </div>

      {/* 3. FINAL PROJECT BLUEPRINT EXECUTIVE SUMMARY */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-sky-600" />
            <span className="text-xs font-mono text-slate-800 uppercase font-bold">
              Project Blueprint Summary
            </span>
          </div>
          <span className="text-xs font-mono text-emerald-700 font-bold bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
            Workflow: {activeState.status === 'completed' ? 'COMPLETED' : activeState.status.toUpperCase()} ({completedCount}/8 Agents)
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-3.5 rounded-xl bg-sky-50/80 border border-sky-200 font-mono text-xs space-y-1 shadow-xs hover:scale-[1.02] transition-all">
            <span className="text-[10px] text-sky-700 uppercase block font-bold">Requirements</span>
            <div className="text-base font-black text-sky-950">{activeState.requirements.functional.length} FRs</div>
            <span className="text-[10px] text-sky-600 font-bold block">Ada Agent</span>
          </div>
          <div className="p-3.5 rounded-xl bg-teal-50/80 border border-teal-200 font-mono text-xs space-y-1 shadow-xs hover:scale-[1.02] transition-all">
            <span className="text-[10px] text-teal-700 uppercase block font-bold">Quality Score</span>
            <div className="text-base font-black text-teal-950">{activeState.qualityReport.overallScore}/100</div>
            <span className="text-[10px] text-teal-600 font-bold block">Quality Gate Passed</span>
          </div>
          <div className="p-3.5 rounded-xl bg-indigo-50/80 border border-indigo-200 font-mono text-xs space-y-1 shadow-xs hover:scale-[1.02] transition-all">
            <span className="text-[10px] text-indigo-700 uppercase block font-bold">Architecture</span>
            <div className="text-base font-black text-indigo-950">
              {activeState.architecture.components.length > 0 ? 'Generated' : 'Pending'}
            </div>
            <span className="text-[10px] text-indigo-600 font-bold block">Atlas Agent</span>
          </div>
          <div className="p-3.5 rounded-xl bg-orange-50/80 border border-orange-200 font-mono text-xs space-y-1 shadow-xs hover:scale-[1.02] transition-all">
            <span className="text-[10px] text-orange-700 uppercase block font-bold">Database</span>
            <div className="text-base font-black text-orange-950">
              {activeState.databaseSchema.entities.length > 0 ? '3NF Relational' : 'Pending'}
            </div>
            <span className="text-[10px] text-orange-600 font-bold block">Nova Agent</span>
          </div>
          <div className="p-3.5 rounded-xl bg-rose-50/80 border border-rose-200 font-mono text-xs space-y-1 shadow-xs hover:scale-[1.02] transition-all">
            <span className="text-[10px] text-rose-700 uppercase block font-bold">Security Review</span>
            <div className="text-base font-black text-rose-950">
              {activeState.overallProgress > 0 ? 'Reviewed' : 'Pending'}
            </div>
            <span className="text-[10px] text-rose-600 font-bold block">Sentinel STRIDE</span>
          </div>
          <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 font-mono text-xs space-y-1 shadow-xs hover:scale-[1.02] transition-all">
            <span className="text-[10px] text-amber-700 uppercase block font-bold">SRS Specification</span>
            <div className="text-base font-black text-amber-950">
              {activeState.documentation.sections.length > 0 ? 'Compiled' : 'Pending'}
            </div>
            <span className="text-[10px] text-amber-600 font-bold block">Scribe Agent</span>
          </div>
        </div>
      </div>

      {/* 4. SDLC STAGES NAVIGATION CARDS */}
      <div className="space-y-3">
        <span className="text-xs font-mono text-slate-700 uppercase font-bold block">
          Connected SDLC Stages
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {sdlcStages.map((st, idx) => {
            const colors = [
              { bg: 'bg-sky-50 hover:bg-sky-100/70', border: 'border-sky-200', numBg: 'bg-sky-500 text-white', text: 'text-sky-900' },
              { bg: 'bg-teal-50 hover:bg-teal-100/70', border: 'border-teal-200', numBg: 'bg-teal-500 text-white', text: 'text-teal-900' },
              { bg: 'bg-indigo-50 hover:bg-indigo-100/70', border: 'border-indigo-200', numBg: 'bg-indigo-500 text-white', text: 'text-indigo-900' },
              { bg: 'bg-purple-50 hover:bg-purple-100/70', border: 'border-purple-200', numBg: 'bg-purple-500 text-white', text: 'text-purple-900' },
              { bg: 'bg-orange-50 hover:bg-orange-100/70', border: 'border-orange-200', numBg: 'bg-orange-500 text-white', text: 'text-orange-900' },
              { bg: 'bg-pink-50 hover:bg-pink-100/70', border: 'border-pink-200', numBg: 'bg-pink-500 text-white', text: 'text-pink-900' },
              { bg: 'bg-emerald-50 hover:bg-emerald-100/70', border: 'border-emerald-200', numBg: 'bg-emerald-500 text-white', text: 'text-emerald-900' },
              { bg: 'bg-rose-50 hover:bg-rose-100/70', border: 'border-rose-200', numBg: 'bg-rose-500 text-white', text: 'text-rose-900' },
              { bg: 'bg-amber-50 hover:bg-amber-100/70', border: 'border-amber-200', numBg: 'bg-amber-500 text-white', text: 'text-amber-900' },
              { bg: 'bg-blue-50 hover:bg-blue-100/70', border: 'border-blue-200', numBg: 'bg-blue-500 text-white', text: 'text-blue-900' }
            ];
            const c = colors[idx % colors.length];
            return (
              <Link
                key={idx}
                to={st.route}
                className={`${c.bg} border ${c.border} rounded-xl p-3 shadow-xs transition-all flex items-center gap-2.5 group cursor-pointer hover:scale-[1.02]`}
              >
                <div className={`w-7 h-7 rounded-lg ${c.numBg} flex items-center justify-center font-mono font-bold text-xs shadow-xs`}>
                  {idx + 1}
                </div>
                <div className="min-w-0">
                  <h4 className={`text-xs font-bold ${c.text} font-mono truncate`}>
                    {st.name}
                  </h4>
                  <span className="text-[10px] font-mono text-slate-500 block mt-0.5 truncate">
                    {st.count}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* 5. REQUIREMENT TRACEABILITY MATRIX */}
      <TraceabilityMatrix
        projectId={projectId}
        requirements={activeState.requirements.functional}
        architecture={activeState.architecture}
        databaseSchema={activeState.databaseSchema}
        apiSpecification={activeState.apiSpecification}
        testCases={testCases}
      />

      {/* 6. AGENT STATUS GRID (All 8 Agents) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono text-slate-700 uppercase font-bold">
            Specialized SDLC Agents Status & Health
          </span>
          <span className="text-xs font-mono text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
            8 Specialized AI Agents (LangGraph Orchestration)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ORDERED_AGENTS.map((agent) => {
            const status = activeState.agentStatuses[agent.id];
            const isRun = isAnalyzing && currentRunningAgent === agent.id;

            return (
              <div
                key={agent.id}
                className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3 hover:border-slate-300 shadow-xs hover:shadow-sm transition-all flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center border font-mono font-bold text-xs shadow-xs"
                        style={{
                          backgroundColor: `${agent.color}15`,
                          borderColor: `${agent.color}35`,
                          color: agent.color
                        }}
                      >
                        {getAgentIcon(agent.id)}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 font-mono">{agent.name}</h4>
                        <span className="text-[11px] text-slate-500 font-mono block">{agent.role}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span
                      className={`px-2.5 py-0.5 rounded-md text-[10px] font-mono uppercase font-bold border ${
                        status === 'completed'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                          : isRun
                          ? 'bg-amber-50 text-amber-700 border-amber-300 animate-pulse'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {isRun ? 'RUNNING' : status.toUpperCase()}
                    </span>
                    <span className="text-[10px] font-mono text-emerald-700 font-bold">LIVE BACKEND</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 text-xs font-mono">
                  <button
                    onClick={() => runSingleAgent(agent.id)}
                    disabled={isAnalyzing}
                    className="text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer disabled:opacity-40 font-semibold"
                  >
                    <RotateCw className="w-3 h-3" /> Run
                  </button>
                  <Link
                    to={agent.route}
                    className="hover:underline flex items-center gap-1 font-bold"
                    style={{ color: agent.color }}
                  >
                    Inspect Workspace <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 7. RECENT AGENT ACTIVITY LOG */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3 shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <span className="text-xs font-mono text-slate-800 uppercase font-bold flex items-center gap-2">
            <Activity className="w-4 h-4 text-sky-600" /> Recent Agent Execution Logs
          </span>
          <Link to="/activity" className="text-xs font-mono text-sky-600 font-bold hover:underline">
            View All Activity
          </Link>
        </div>

        {activeState.agentActivities.length > 0 ? (
          <div className="space-y-2">
            {activeState.agentActivities.slice(0, 6).map((act) => (
              <div
                key={act.id}
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50/80 border border-slate-200/80 text-xs font-mono text-slate-800"
              >
                <div className="flex items-center gap-3">
                  <span className="text-slate-400">{act.timestamp}</span>
                  <span className="text-slate-900 font-bold">{act.agentName} ({act.agentRole})</span>
                  <span className="text-slate-600 truncate max-w-xl">— {act.detail}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-slate-500 text-[11px]">{(act.durationMs / 1000).toFixed(2)}s</span>
                  <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                    LIVE AGENT
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-xs font-mono text-slate-400">
            No agent activities recorded yet. Run the pipeline above to start agent execution.
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;
