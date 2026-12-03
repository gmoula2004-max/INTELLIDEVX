import React from 'react';
import { useProjectContext } from '../context/projectContextDef';
import { NovaRenderer } from '../components/agents/renderers/NovaRenderer';
import { Database, Play, RotateCw, Code2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export const DatabaseDesignPage: React.FC = () => {
  const { activeState, runSingleAgent, isAnalyzing, currentRunningAgent } = useProjectContext();

  const isRunning = isAnalyzing && currentRunningAgent === 'nova';
  const hasSchema = activeState.databaseSchema.entities.length > 0;

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Database Schema & Relational Modeling</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-orange-50 text-orange-700 border border-orange-200">
              NOVA — DATABASE DESIGNER
            </span>
          </div>
          <p className="text-sm text-slate-600 mt-1 font-mono">
            Database Design Agent (Nova): Generates relational database schemas, entities, primary/foreign keys, relationships, constraints, indexes, ER modeling, and PostgreSQL-oriented DDL artifacts.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <Link
            to="/api-design"
            className="px-3 py-1.5 rounded-lg bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 border border-slate-200 text-xs font-mono flex items-center gap-1.5 transition-all shadow-xs"
          >
            <Code2 className="w-3.5 h-3.5 text-pink-500" />
            API Design (Flux)
          </Link>

          <button
            onClick={() => runSingleAgent('nova')}
            disabled={isAnalyzing}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-orange-500 via-amber-500 to-amber-600 text-white font-mono text-xs font-bold hover:opacity-95 shadow-md shadow-orange-500/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isRunning ? (
              <>
                <RotateCw className="w-3.5 h-3.5 animate-spin" />
                Engineering Schema...
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                {hasSchema ? 'Re-generate Schema' : 'Run Nova Agent'}
              </>
            )}
          </button>
        </div>
      </div>

      {hasSchema ? (
        <NovaRenderer
          databaseSchema={activeState.databaseSchema}
          onRunNova={() => runSingleAgent('nova')}
          isGenerating={isRunning}
        />
      ) : (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-12 text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center bg-orange-50 border border-orange-200 text-orange-600 shadow-xs">
            <Database className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900">Database Schema Not Generated Yet</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto font-mono">
            Execute Nova to model domain entities, primary and foreign key constraints, and compile PostgreSQL 18 DDL migration scripts.
          </p>
          <button
            onClick={() => runSingleAgent('nova')}
            disabled={isAnalyzing}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-orange-500 via-amber-500 to-amber-600 text-white font-mono text-xs font-bold hover:opacity-95 shadow-md shadow-orange-500/20 transition-all inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Play className="w-4 h-4 fill-current" />
            Run Nova Agent
          </button>
        </div>
      )}
    </div>
  );
};
