import React from 'react';
import { useProjectContext } from '../context/projectContextDef';
import { FluxRenderer } from '../components/agents/renderers/FluxRenderer';
import { Code2, Play, RotateCw, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export const ApiDesignPage: React.FC = () => {
  const { activeState, runSingleAgent, isAnalyzing, currentRunningAgent } = useProjectContext();

  const isRunning = isAnalyzing && currentRunningAgent === 'flux';
  const hasApi = activeState.apiSpecification.endpoints.length > 0;

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">REST API Contracts & OpenAPI 3.1</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-pink-50 text-pink-700 border border-pink-200 font-semibold">
              FLUX — API DESIGNER
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            OpenAPI 3.1 specifications, REST endpoint schemas, request/response models, and Bearer JWT authentication requirements.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <Link
            to="/security"
            className="px-3.5 py-1.5 rounded-lg bg-white text-slate-700 hover:text-slate-900 border border-slate-200 hover:border-slate-300 text-xs font-mono flex items-center gap-1.5 transition-all shadow-xs"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Security Review (Sentinel)
          </Link>

          <button
            onClick={() => runSingleAgent('flux')}
            disabled={isAnalyzing}
            className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 text-white font-mono text-xs font-bold hover:opacity-95 transition-all flex items-center gap-2 shadow-md shadow-pink-500/20 cursor-pointer disabled:opacity-50"
          >
            {isRunning ? (
              <>
                <RotateCw className="w-3.5 h-3.5 animate-spin" />
                Designing Endpoints...
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                {hasApi ? 'Re-generate API Specs' : 'Run Flux Agent'}
              </>
            )}
          </button>
        </div>
      </div>

      {hasApi ? (
        <FluxRenderer apiSpecification={activeState.apiSpecification} />
      ) : (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-12 text-center space-y-4 shadow-xs">
          <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center bg-pink-50 border border-pink-200 text-pink-600 shadow-xs">
            <Code2 className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">No REST Endpoints Synthesized Yet</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto font-mono">
            Execute Flux to formulate OpenAPI 3.1 endpoint schemas, HTTP status codes, and JSON payload contracts.
          </p>
          <button
            onClick={() => runSingleAgent('flux')}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 text-white font-mono text-xs font-bold hover:opacity-95 transition-all inline-flex items-center gap-2 shadow-md shadow-pink-500/20 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Synthesize API Specification
          </button>
        </div>
      )}
    </div>
  );
};
