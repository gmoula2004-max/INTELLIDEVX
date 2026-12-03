import React from 'react';
import {
  Play,
  RotateCw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Cpu,
  Sparkles,
  Terminal
} from 'lucide-react';
import { AgentConfig, AgentStatus, AgentActivity } from '../../types';

interface AgentWorkspaceProps {
  config: AgentConfig;
  status: AgentStatus;
  isRunning: boolean;
  onRun: () => void;
  progressPercent?: number;
  progressMessage?: string;
  problemStatement: string;
  projectName: string;
  hasArtifacts: boolean;
  activityLog?: AgentActivity[];
  children?: React.ReactNode;
}

export const AgentWorkspace: React.FC<AgentWorkspaceProps> = ({
  config,
  status,
  isRunning,
  onRun,
  progressPercent = 0,
  progressMessage,
  problemStatement,
  projectName,
  hasArtifacts,
  activityLog = [],
  children
}) => {
  const getStatusBadge = () => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            COMPLETED
          </span>
        );
      case 'running':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-mono font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse">
            <RotateCw className="w-3.5 h-3.5 text-amber-400 animate-spin" />
            RUNNING
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-mono font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
            FAILED
          </span>
        );
      case 'queued':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-mono font-medium bg-sky-500/10 text-sky-400 border border-sky-500/20">
            <Clock className="w-3.5 h-3.5 text-sky-400" />
            QUEUED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-mono font-medium bg-neutral-800 text-neutral-400 border border-neutral-700">
            <Clock className="w-3.5 h-3.5 text-neutral-400" />
            IDLE
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* 1. Agent Header & Metadata */}
      <div className="bg-white border border-slate-200/80 shadow-sm rounded-xl p-6 relative overflow-hidden">
        {/* Color accent line on top */}
        <div
          className="absolute top-0 left-0 right-0 h-1.5"
          style={{ backgroundColor: config.color }}
        />

        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-4">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center border font-mono font-bold text-lg shadow-sm"
              style={{
                backgroundColor: `${config.color}15`,
                borderColor: `${config.color}35`,
                color: config.color
              }}
            >
              {config.name.substring(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                  {config.name} — {config.role}
                </h1>
                {getStatusBadge()}
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono font-medium bg-slate-100 text-slate-600 border border-slate-200">
                  <Cpu className="w-3 h-3 text-slate-400" />
                  SOURCE: SIMULATED
                </span>
              </div>
              <p className="text-sm text-slate-600 mt-1 max-w-3xl">
                {config.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onRun}
              disabled={isRunning}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl font-medium text-sm transition-all shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer font-sans"
              style={{
                backgroundColor: config.color,
                color: '#FFFFFF',
                boxShadow: `0 4px 14px ${config.color}35`
              }}
            >
              {isRunning ? (
                <>
                  <RotateCw className="w-4 h-4 animate-spin" />
                  Simulating Execution...
                </>
              ) : hasArtifacts ? (
                <>
                  <RotateCw className="w-4 h-4" />
                  Re-run {config.name}
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  Run {config.name} Agent
                </>
              )}
            </button>
          </div>
        </div>

        {/* Contract Summary */}
        <div className="mt-5 pt-4 border-t border-slate-200/80 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
          <div>
            <span className="text-slate-500 block mb-1 uppercase tracking-wider font-semibold">
              Expected Inputs:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {config.expectedInputs.map((inp, idx) => (
                <span
                  key={idx}
                  className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200"
                >
                  {inp}
                </span>
              ))}
            </div>
          </div>
          <div>
            <span className="text-slate-500 block mb-1 uppercase tracking-wider font-semibold">
              Expected Outputs:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {config.expectedOutputs.map((out, idx) => (
                <span
                  key={idx}
                  className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200"
                >
                  {out}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Input Context Banner */}
      <div className="bg-white border border-slate-200/80 shadow-sm rounded-xl p-5">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 text-xs font-mono text-slate-500">
            <Terminal className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-semibold text-slate-700">ACTIVE PROJECT CONTEXT:</span>
            <span className="text-slate-900 font-bold">{projectName}</span>
          </div>
          <span className="text-xs text-slate-400 font-mono">ID: {projectName.replace(/\s+/g, '-').toLowerCase()}</span>
        </div>
        <p className="text-sm text-slate-700 bg-slate-50 p-3.5 rounded-lg border border-slate-200 font-mono leading-relaxed">
          {problemStatement || 'No problem statement provided yet.'}
        </p>
      </div>

      {/* 3. Processing State (When running) */}
      {isRunning && (
        <div className="bg-white border border-slate-200/80 shadow-sm rounded-xl p-6 space-y-3">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-slate-700 flex items-center gap-2">
              <RotateCw className="w-3.5 h-3.5 text-amber-500 animate-spin" />
              {progressMessage || 'Processing agent reasoning model...'}
            </span>
            <span className="text-amber-600 font-semibold">{progressPercent}%</span>
          </div>
          <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden border border-slate-200">
            <div
              className="h-full transition-all duration-300 rounded-full"
              style={{
                width: `${Math.max(5, progressPercent)}%`,
                backgroundColor: config.color
              }}
            />
          </div>
          <div className="text-[11px] text-slate-500 font-mono flex items-center justify-between">
            <span>Executing deterministic transformation engine</span>
            <span>SIMULATED AGENT RUNTIME</span>
          </div>
        </div>
      )}

      {/* 4. Output Artifacts Renderer or Empty State */}
      {hasArtifacts ? (
        <div className="space-y-6">{children}</div>
      ) : !isRunning ? (
        <div className="bg-white border border-slate-200/80 shadow-sm rounded-xl p-12 text-center space-y-4">
          <div
            className="w-14 h-14 rounded-full mx-auto flex items-center justify-center border"
            style={{
              backgroundColor: `${config.color}15`,
              borderColor: `${config.color}35`,
              color: config.color
            }}
          >
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">
            No Artifacts Generated Yet for {config.name}
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
            Click the run button above to execute {config.name} and synthesize the SDLC artifacts derived from the current problem statement.
          </p>
          <button
            onClick={onRun}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium text-sm transition-all cursor-pointer shadow-md"
            style={{
              backgroundColor: config.color,
              color: '#FFFFFF'
            }}
          >
            <Play className="w-4 h-4 fill-current" />
            Run {config.name} Now
          </button>
        </div>
      ) : null}

      {/* 5. Agent Activity Log */}
      {activityLog.length > 0 && (
        <div className="bg-white border border-slate-200/80 shadow-sm rounded-xl p-5">
          <h4 className="text-xs font-mono font-semibold text-slate-700 uppercase tracking-wider mb-3 flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            {config.name} Execution History
          </h4>
          <div className="space-y-2 font-mono text-xs">
            {activityLog
              .filter((act) => act.agentId === config.id)
              .map((act) => (
                <div
                  key={act.id}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-slate-400">{act.timestamp}</span>
                    <span className="text-slate-800 font-semibold">{act.task}</span>
                    <span className="text-slate-500 text-[11px] truncate max-w-md">
                      — {act.detail}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-400 text-[11px]">
                      {(act.durationMs / 1000).toFixed(2)}s
                    </span>
                    <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[10px] border border-emerald-200 font-medium">
                      {act.status.toUpperCase()}
                    </span>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};
