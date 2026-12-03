import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  RotateCw,
  CheckCircle2,
  ArrowRight,
  Layers,
  FileText,
  ShieldCheck,
  Database,
  Code2,
  CalendarRange,
  BookOpen,
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import { useProjectContext } from '../context/projectContextDef';
import { AGENT_CONFIGS, ORDERED_AGENTS } from '../config/agentConfig';
import { AgentId } from '../types';

export const OrchestratorPage: React.FC = () => {
  const {
    activeState,
    isAnalyzing,
    currentRunningAgent,
    activeStepMessage,
    activeProgressPercent,
    runFullWorkflow,
    runSingleAgent
  } = useProjectContext();

  const [selectedAgentId, setSelectedAgentId] = useState<AgentId | null>(null);
  const [feedbackLoopEnabled, setFeedbackLoopEnabled] = useState(true);

  const selectedAgentConfig = selectedAgentId ? AGENT_CONFIGS[selectedAgentId] : null;

  const getAgentIcon = (id: AgentId) => {
    switch (id) {
      case 'ada': return <FileText className="w-4 h-4" />;
      case 'iris': return <ShieldCheck className="w-4 h-4" />;
      case 'atlas': return <Layers className="w-4 h-4" />;
      case 'nova': return <Database className="w-4 h-4" />;
      case 'flux': return <Code2 className="w-4 h-4" />;
      case 'sentinel': return <CheckCircle2 className="w-4 h-4" />;
      case 'orion': return <CalendarRange className="w-4 h-4" />;
      case 'scribe': return <BookOpen className="w-4 h-4" />;
    }
  };

  const handleTriggerPipeline = () => {
    runFullWorkflow(feedbackLoopEnabled);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Agent Orchestration Graph</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-sky-50 text-sky-700 border border-sky-200">
              SEQUENTIAL PIPELINE + FEEDBACK LOOP
            </span>
          </div>
          <p className="text-sm text-slate-600 mt-1 font-mono">
            Visual execution engine orchestrating 8 specialized AI agents + 1 deterministic QA engine with automated requirement quality feedback loops.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-mono text-slate-700 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-xs cursor-pointer">
            <input
              type="checkbox"
              checked={feedbackLoopEnabled}
              onChange={(e) => setFeedbackLoopEnabled(e.target.checked)}
              className="rounded bg-slate-100 border-slate-300 text-emerald-600 focus:ring-0"
            />
            <span>Enable Iris Quality Feedback Loop</span>
          </label>

          <button
            onClick={handleTriggerPipeline}
            disabled={isAnalyzing}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-500 to-indigo-600 text-white font-mono text-xs font-bold hover:opacity-95 transition-all flex items-center gap-2 shadow-md shadow-sky-500/20 disabled:opacity-50 cursor-pointer"
          >
            {isAnalyzing ? (
              <>
                <RotateCw className="w-4 h-4 animate-spin" />
                Executing Pipeline ({activeProgressPercent}%)
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                Run Full Workflow
              </>
            )}
          </button>
        </div>
      </div>

      {/* Progress Notification Bar */}
      {isAnalyzing && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between font-mono text-xs text-amber-800 shadow-xs">
          <span className="flex items-center gap-2">
            <RotateCw className="w-4 h-4 animate-spin text-amber-600" />
            {activeStepMessage}
          </span>
          <span className="font-bold">{activeProgressPercent}%</span>
        </div>
      )}

      {/* Visual Quality Feedback Loop Diagram */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-4 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <span className="text-xs font-mono text-slate-700 uppercase font-semibold flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-teal-600" /> Requirement Quality Verification & Feedback Loop Model
          </span>
          <span className="text-xs font-mono text-slate-500">Threshold: Score &gt;= 80</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
          <div className="bg-sky-50/70 border border-sky-100 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sky-800">1. Ada Elicitation</span>
              <span className="text-[10px] bg-sky-100 text-sky-700 font-semibold px-1.5 py-0.5 rounded">PRODUCE</span>
            </div>
            <p className="text-slate-600 text-[11px]">
              Ada synthesizes draft functional requirements, non-functional SLAs, and user stories.
            </p>
          </div>

          <div className="bg-teal-50/70 border border-teal-100 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-teal-800">2. Iris Quality Analysis</span>
              <span className="text-[10px] bg-teal-100 text-teal-700 font-semibold px-1.5 py-0.5 rounded">EVALUATE</span>
            </div>
            <p className="text-slate-600 text-[11px]">
              Iris evaluates ambiguity, completeness, and testability using rules inspired by established software-quality models.
            </p>
          </div>

          <div className="bg-emerald-50/70 border border-emerald-100 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-emerald-800">3. Decision & Routing</span>
              <span className="text-[10px] bg-emerald-100 text-emerald-700 font-semibold px-1.5 py-0.5 rounded">BRANCH</span>
            </div>
            <p className="text-slate-600 text-[11px]">
              If issues detected &rarr; Route back to Ada for auto-refinement. If verified &rarr; Release to Atlas.
            </p>
          </div>
        </div>
      </div>

      {/* Main Sequential Workflow Nodes */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono text-slate-700 uppercase font-semibold">
            Pipeline Execution Sequence (Click any node to inspect details)
          </span>
          <span className="text-xs font-mono text-slate-500">8 Stage Topology</span>
        </div>

        {/* Input Start Node */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between font-mono text-xs shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full bg-sky-500 animate-ping" />
            <span className="font-bold text-slate-900 uppercase">PROJECT INPUT BRIEF</span>
            <span className="text-slate-600 truncate max-w-md">— {activeState.projectIdea.slice(0, 60)}...</span>
          </div>
          <span className="text-slate-500 font-semibold">READY</span>
        </div>

        {/* 8 Agent Nodes */}
        <div className="space-y-3">
          {ORDERED_AGENTS.map((agent, index) => {
            const status = activeState.agentStatuses[agent.id];
            const isRun = isAnalyzing && currentRunningAgent === agent.id;
            const isDone = status === 'completed';

            return (
              <div
                key={agent.id}
                onClick={() => setSelectedAgentId(agent.id)}
                className={`border rounded-2xl p-4 transition-all cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs hover:shadow-md ${
                  selectedAgentId === agent.id
                    ? 'border-indigo-500 bg-indigo-50/40 ring-2 ring-indigo-500/20'
                    : isRun
                    ? 'border-amber-400 bg-amber-50/50'
                    : isDone
                    ? 'bg-white border-slate-200/90 hover:border-indigo-300'
                    : 'bg-white/80 border-slate-200/70 opacity-70 hover:opacity-100 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="text-xs font-mono text-slate-400 w-6">0{index + 1}</div>
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center border font-mono font-bold text-sm shrink-0 shadow-xs"
                    style={{
                      backgroundColor: `${agent.color}15`,
                      borderColor: `${agent.color}35`,
                      color: agent.color
                    }}
                  >
                    {getAgentIcon(agent.id)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h4 className="text-sm font-bold text-slate-900 font-mono">{agent.name}</h4>
                      <span className="text-xs text-slate-500 font-mono">— {agent.role}</span>
                    </div>
                    <p className="text-xs text-slate-500 font-mono mt-0.5 line-clamp-1 max-w-2xl">
                      {agent.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 self-start md:self-auto font-mono text-xs">
                  {(() => {
                    const latestAct = activeState.agentActivities.find((a) => a.agentId === agent.id && a.status === 'completed');
                    const src = latestAct?.source;
                    const badgeLabel = src === 'real_llm' ? 'GEMINI LLM' : src === 'domain_synthesizer' ? 'DOMAIN SYNTH' : src === 'real_nlp' ? 'SPACY NLP' : isDone ? 'PERSISTED' : 'READY';
                    return (
                      <span className="text-[10px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                        {badgeLabel}
                      </span>
                    );
                  })()}

                  <span
                    className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase border ${
                      isDone
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : isRun
                        ? 'bg-amber-50 text-amber-700 border-amber-200 animate-pulse'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    {isRun ? 'RUNNING' : status.toUpperCase()}
                  </span>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      runSingleAgent(agent.id);
                    }}
                    disabled={isAnalyzing}
                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border border-slate-200 transition-all cursor-pointer"
                    title={`Run ${agent.name}`}
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>

                  <Link
                    to={agent.route}
                    onClick={(e) => e.stopPropagation()}
                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border border-slate-200 transition-all"
                    title={`Open ${agent.name} Workspace`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {/* Completion End Node */}
        <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 flex items-center justify-between font-mono text-xs shadow-xs">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span className="font-bold text-emerald-950 uppercase">PROJECT SDLC SPECIFICATION COMPLETED</span>
          </div>
          <span className="text-emerald-700 font-bold">{activeState.overallProgress}% MATURITY</span>
        </div>
      </div>

      {/* Selected Agent Inspection Drawer / Panel */}
      {selectedAgentConfig && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-3">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center font-mono font-bold text-xs"
                style={{
                  backgroundColor: `${selectedAgentConfig.color}15`,
                  color: selectedAgentConfig.color
                }}
              >
                {selectedAgentConfig.name.substring(0, 2).toUpperCase()}
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 font-mono">
                  {selectedAgentConfig.name} Configuration & Responsibilities
                </h3>
                <span className="text-xs text-slate-500 font-mono">{selectedAgentConfig.roleTitle}</span>
              </div>
            </div>
            <Link
              to={selectedAgentConfig.route}
              className="px-3.5 py-1.5 rounded-xl font-mono text-xs font-semibold flex items-center gap-1.5 transition-all text-white shadow-xs hover:opacity-95"
              style={{
                backgroundColor: selectedAgentConfig.color
              }}
            >
              Open Dedicated Workspace <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
            <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200 space-y-1.5">
              <span className="text-slate-500 uppercase text-[10px] font-bold block">Key Responsibilities:</span>
              <ul className="space-y-1 text-slate-700">
                {selectedAgentConfig.responsibilities.map((r, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-sky-500">•</span> {r}
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200 space-y-1.5">
              <span className="text-slate-500 uppercase text-[10px] font-bold block">Expected Inputs:</span>
              <ul className="space-y-1 text-slate-700">
                {selectedAgentConfig.expectedInputs.map((inp, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-amber-500">&rarr;</span> {inp}
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200 space-y-1.5">
              <span className="text-slate-500 uppercase text-[10px] font-bold block">Expected Outputs:</span>
              <ul className="space-y-1 text-slate-700">
                {selectedAgentConfig.expectedOutputs.map((out, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-emerald-500">&check;</span> {out}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
