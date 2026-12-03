import React from 'react';
import { useProjectContext } from '../context/projectContextDef';
import { IrisRenderer } from '../components/agents/renderers/IrisRenderer';
import { ShieldCheck, Play, RotateCw, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';

export const RequirementQualityPage: React.FC = () => {
  const { activeState, runSingleAgent, isAnalyzing, currentRunningAgent, applyQualityFix } = useProjectContext();

  const isRunning = isAnalyzing && currentRunningAgent === 'iris';
  const hasQuality = activeState.qualityReport.overallScore > 0;

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Requirement Quality & Ambiguity Analysis</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-teal-50 text-teal-800 border border-teal-200">
              IRIS — REQUIREMENT QUALITY
            </span>
          </div>
          <p className="text-sm text-slate-600 mt-1 font-mono">
            Evaluates selected software-quality characteristics using rules, metrics, and diagnostics inspired by established software-quality models.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <Link
            to="/architecture"
            className="px-3.5 py-1.5 rounded-xl bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 border border-slate-200 text-xs font-mono font-semibold flex items-center gap-1.5 transition-all shadow-xs"
          >
            <Layers className="w-3.5 h-3.5 text-indigo-600" />
            Architecture (Atlas)
          </Link>

          <button
            onClick={() => runSingleAgent('iris')}
            disabled={isAnalyzing}
            className="px-4 py-1.5 rounded-md bg-[#F97316] text-white font-mono text-xs font-bold hover:bg-[#EA580C] transition-all flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
          >
            {isRunning ? (
              <>
                <RotateCw className="w-3.5 h-3.5 animate-spin" />
                Auditing Quality...
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                {hasQuality ? 'Re-audit Quality' : 'Run Iris Audit'}
              </>
            )}
          </button>
        </div>
      </div>

      {hasQuality ? (
        <IrisRenderer
          qualityReport={activeState.qualityReport}
          onApplyFix={applyQualityFix}
        />
      ) : (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-12 text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center bg-teal-50 border border-teal-200 text-teal-600 shadow-xs">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900">Quality Audit Pending</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto font-mono">
            Execute Iris to inspect the current requirements for passive-voice clauses, untestable metrics, and completeness gaps.
          </p>
          <button
            onClick={() => runSingleAgent('iris')}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-teal-500 via-emerald-500 to-emerald-600 text-white font-mono text-xs font-bold hover:opacity-95 shadow-md shadow-teal-500/20 transition-all inline-flex items-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Audit Requirements Quality
          </button>
        </div>
      )}
    </div>
  );
};
