import React from 'react';
import { useProjectContext } from '../context/projectContextDef';
import { AtlasRenderer } from '../components/agents/renderers/AtlasRenderer';
import { Layers, Play, RotateCw, Database } from 'lucide-react';
import { Link } from 'react-router-dom';

export const ArchitecturePage: React.FC = () => {
  const { activeState, runSingleAgent, isAnalyzing, currentRunningAgent } = useProjectContext();

  const isRunning = isAnalyzing && currentRunningAgent === 'atlas';
  const hasArch = activeState.architecture.components.length > 0;

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#222328] pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-100 tracking-tight">Software Architecture & Topology</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-indigo-950/60 text-indigo-400 border border-indigo-800/60">
              ATLAS — SOFTWARE ARCHITECT
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1 font-mono">
            System architecture blueprints, component boundaries, API gateway topologies, and Architecture Decision Records (ADRs).
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <Link
            to="/database"
            className="px-3 py-1.5 rounded-lg bg-[#121316] text-slate-300 hover:text-white hover:bg-[#18191D] border border-[#222328] text-xs font-mono flex items-center gap-1.5 transition-all shadow-xs"
          >
            <Database className="w-3.5 h-3.5 text-orange-500" />
            Database Design (Nova)
          </Link>

          <button
            onClick={() => runSingleAgent('atlas')}
            disabled={isAnalyzing}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-purple-600 text-white font-mono text-xs font-bold hover:opacity-95 shadow-md shadow-indigo-500/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isRunning ? (
              <>
                <RotateCw className="w-3.5 h-3.5 animate-spin" />
                Synthesizing...
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                {hasArch ? 'Re-synthesize Architecture' : 'Run Atlas Agent'}
              </>
            )}
          </button>
        </div>
      </div>

      {hasArch ? (
        <AtlasRenderer architecture={activeState.architecture} />
      ) : (
        <div className="bg-[#121316] border border-[#222328] rounded-2xl p-12 text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center bg-indigo-950/60 border border-indigo-800/60 text-indigo-400 shadow-xs">
            <Layers className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-semibold text-slate-100">No System Architecture Synthesized Yet</h3>
          <p className="text-sm text-slate-400 max-w-md mx-auto font-mono">
            Execute Atlas to synthesize system architecture blueprints, component boundaries, and technology stack recommendations.
          </p>
          <button
            onClick={() => runSingleAgent('atlas')}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-purple-600 text-white font-mono text-xs font-bold hover:opacity-95 shadow-md shadow-indigo-500/20 transition-all inline-flex items-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Synthesize Architecture
          </button>
        </div>
      )}
    </div>
  );
};
