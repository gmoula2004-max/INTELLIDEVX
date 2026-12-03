import React from 'react';
import { useProjectContext } from '../context/projectContextDef';
import { AdaRenderer } from '../components/agents/renderers/AdaRenderer';
import { FileText, Play, RotateCw, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export const RequirementsPage: React.FC = () => {
  const { activeState, runSingleAgent, isAnalyzing, currentRunningAgent } = useProjectContext();

  const isRunning = isAnalyzing && currentRunningAgent === 'ada';
  const hasReqs = activeState.requirements.functional.length > 0;

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold bg-gradient-to-r from-orange-500 via-rose-500 to-teal-600 bg-clip-text text-transparent tracking-tight">
              Software Requirements Engineering
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-sky-100 text-sky-800 border border-sky-300">
              ADA — BUSINESS ANALYST
            </span>
          </div>
          <p className="text-sm text-slate-600 mt-1 font-mono">
            Structured functional specifications, quantitative non-functional SLAs, agile user stories, and IEEE-830-style scope models.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <Link
            to="/requirements/quality"
            className="px-3.5 py-1.5 rounded-xl bg-white text-emerald-700 hover:bg-emerald-50 border border-emerald-300 text-xs font-mono font-semibold flex items-center gap-1.5 transition-all shadow-xs"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Inspect Quality (Iris)
          </Link>

          <button
            onClick={() => runSingleAgent('ada')}
            disabled={isAnalyzing}
            className="px-4 py-1.5 rounded-md bg-rose-500 hover:bg-rose-600 text-white font-mono text-xs font-bold transition-all flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
          >
            {isRunning ? (
              <>
                <RotateCw className="w-3.5 h-3.5 animate-spin" />
                Synthesizing...
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                {hasReqs ? 'Re-analyze with Ada' : 'Run Ada Agent'}
              </>
            )}
          </button>
        </div>
      </div>

      {hasReqs ? (
        <AdaRenderer requirements={activeState.requirements} />
      ) : (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-12 text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center bg-sky-50 border border-sky-200 text-sky-600 shadow-xs">
            <FileText className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900">No Requirements Synthesized Yet</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto font-mono">
            Execute Ada to decompose the active project problem statement into testable functional requirements, non-functional SLAs, actors, and user stories.
          </p>
          <button
            onClick={() => runSingleAgent('ada')}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-500 to-indigo-600 text-white font-mono text-xs font-bold hover:opacity-95 shadow-md shadow-sky-500/20 transition-all inline-flex items-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Synthesize Requirements
          </button>
        </div>
      )}
    </div>
  );
};
