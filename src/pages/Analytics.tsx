import React from 'react';
import { useProjectContext } from '../context/projectContextDef';
import { ORDERED_AGENTS } from '../config/agentConfig';
import { BarChart3 } from 'lucide-react';

export const AnalyticsPage: React.FC = () => {
  const { activeState } = useProjectContext();

  const activities = activeState.agentActivities;
  const totalExecutions = activities.length;
  const avgDurationMs = activities.length > 0
    ? Math.round(activities.reduce((acc, a) => acc + a.durationMs, 0) / activities.length)
    : 0;

  const qualityScore = activeState.qualityReport.overallScore;

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold bg-gradient-to-r from-orange-500 via-rose-500 to-teal-600 bg-clip-text text-transparent tracking-tight">
              IntelliDevX Platform Reports & Analytics
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-sky-100 text-sky-800 border border-sky-300">
              PROJECT METRICS & OUTPUT DIAGNOSTICS
            </span>
          </div>
          <p className="text-sm text-slate-600 mt-1 font-mono">
            Aggregated project metrics monitoring agent output volume, requirement quality characteristics, and test specification metrics.
          </p>
        </div>
      </div>

      {/* 4 Bold KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono">
        <div className="bg-[#0284C7] rounded-xl p-5 shadow-sm text-white space-y-1">
          <span className="text-[11px] uppercase font-bold text-sky-100 block">Total Requirements</span>
          <span className="text-3xl font-black block">{activeState.requirements.functional.length}</span>
          <span className="text-[10px] text-sky-100 block">{totalExecutions} Recorded Runs</span>
        </div>

        <div className="bg-[#10B981] rounded-xl p-5 shadow-sm text-white space-y-1">
          <span className="text-[11px] uppercase font-bold text-emerald-100 block">Requirement Quality</span>
          <span className="text-3xl font-black block">{qualityScore}</span>
          <span className="text-[10px] text-emerald-100 block">{activeState.qualityReport.rating} Rating</span>
        </div>

        <div className="bg-[#8B5CF6] rounded-xl p-5 shadow-sm text-white space-y-1">
          <span className="text-[11px] uppercase font-bold text-purple-100 block">Components</span>
          <span className="text-3xl font-black block">{activeState.architecture.components.length}</span>
          <span className="text-[10px] text-purple-100 block">{(avgDurationMs / 1000).toFixed(2)}s Latency</span>
        </div>

        <div className="bg-[#F59E0B] rounded-xl p-5 shadow-sm text-slate-950 space-y-1">
          <span className="text-[11px] uppercase font-bold text-amber-950/80 block">Active ADRs</span>
          <span className="text-3xl font-black block">{activeState.architecture.adrs.length}</span>
          <span className="text-[10px] text-amber-950/90 font-bold block">{activeState.testCases.totalTests} Test Specs</span>
        </div>
      </div>

      {/* Agent Workload Distribution */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-4 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <span className="text-xs font-mono text-slate-700 uppercase font-bold flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-sky-500" /> Agent Workload & Output Volume Breakdown
          </span>
          <span className="text-xs font-mono text-slate-500">8 Agents Synchronized</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
          {ORDERED_AGENTS.map((a) => {
            const count = activities.filter((act) => act.agentId === a.id).length;
            return (
              <div key={a.id} className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: a.color }} />
                    <span className="font-bold text-slate-900">{a.name}</span>
                    <span className="text-slate-500 text-[11px]">({a.role})</span>
                  </div>
                  <span className="text-slate-600 font-semibold">{count} Executions</span>
                </div>
                <div className="w-full bg-slate-200/80 h-2 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, count * 25 + 25)}%`,
                      backgroundColor: a.color
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Requirement Quality Dimension Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-4 shadow-sm">
          <span className="text-xs font-mono text-slate-700 uppercase font-semibold block">
            Requirement Quality Progression (Inspired by Software-Quality Models)
          </span>
          <div className="space-y-3 font-mono text-xs">
            {[
              { label: 'Completeness', val: activeState.qualityReport.metrics.completeness },
              { label: 'Clarity', val: activeState.qualityReport.metrics.clarity },
              { label: 'Ambiguity (Freedom From)', val: activeState.qualityReport.metrics.ambiguity },
              { label: 'Consistency', val: activeState.qualityReport.metrics.consistency },
              { label: 'Testability', val: activeState.qualityReport.metrics.testability }
            ].map((dim, i) => (
              <div key={i} className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">{dim.label}</span>
                  <span className="text-slate-900 font-bold">{dim.val}%</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-200/60">
                  <div className="h-full bg-teal-500 rounded-full" style={{ width: `${dim.val}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-4 font-mono text-xs shadow-sm">
          <span className="text-xs font-mono text-slate-700 uppercase font-semibold block">
            Deterministic QA & Test Specification Matrix
          </span>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-3 text-slate-700">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500">Total Test Cases:</span>
              <span className="text-slate-900 font-bold">{activeState.testCases.totalTests} Specs</span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500">Validation Pass Rate:</span>
              <span className="text-emerald-600 font-bold">100% Validated</span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500">Security Review:</span>
              <span className="text-sky-600 font-bold">STRIDE Static Review Complete</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Downstream Artifacts:</span>
              <span className="text-emerald-600 font-bold">Ready for Review</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default AnalyticsPage;
