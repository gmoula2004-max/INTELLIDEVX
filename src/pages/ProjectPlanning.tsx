import React from 'react';
import { useProjectContext } from '../context/projectContextDef';
import { OrionRenderer } from '../components/agents/renderers/OrionRenderer';
import { CalendarRange, Play, RotateCw, BookOpen } from 'lucide-react';
import { Link } from 'react-router-dom';

export const ProjectPlanningPage: React.FC = () => {
  const { activeState, runSingleAgent, isAnalyzing, currentRunningAgent } = useProjectContext();

  const isRunning = isAnalyzing && currentRunningAgent === 'orion';
  const hasPlan = activeState.projectPlan.sprints.length > 0;

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Agile Project Planning & Delivery Roadmap</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
              ORION — PROJECT MANAGER
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Agile sprints breakdown, WBS task assignments, story point estimations, and delivery risk matrix.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <Link
            to="/documentation"
            className="px-3.5 py-1.5 rounded-lg bg-white text-slate-700 hover:text-slate-900 border border-slate-200 hover:border-slate-300 text-xs font-mono flex items-center gap-1.5 transition-all shadow-xs"
          >
            <BookOpen className="w-3.5 h-3.5 text-blue-600" />
            Documentation / SRS (Scribe)
          </Link>

          <button
            onClick={() => runSingleAgent('orion')}
            disabled={isAnalyzing}
            className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white font-mono text-xs font-bold hover:opacity-95 transition-all flex items-center gap-2 shadow-md shadow-amber-500/20 cursor-pointer disabled:opacity-50"
          >
            {isRunning ? (
              <>
                <RotateCw className="w-3.5 h-3.5 animate-spin" />
                Planning Sprints...
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                {hasPlan ? 'Re-plan Sprints' : 'Run Orion Agent'}
              </>
            )}
          </button>
        </div>
      </div>

      {hasPlan ? (
        <OrionRenderer projectPlan={activeState.projectPlan} />
      ) : (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-12 text-center space-y-4 shadow-xs">
          <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center bg-amber-50 border border-amber-200 text-amber-600 shadow-xs">
            <CalendarRange className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">No Project Plan Synthesized Yet</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto font-mono">
            Execute Orion to calculate agile sprint milestones, story point velocity, and project risk mitigations.
          </p>
          <button
            onClick={() => runSingleAgent('orion')}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white font-mono text-xs font-bold hover:opacity-95 transition-all inline-flex items-center gap-2 shadow-md shadow-amber-500/20 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Synthesize Agile Plan
          </button>
        </div>
      )}
    </div>
  );
};
