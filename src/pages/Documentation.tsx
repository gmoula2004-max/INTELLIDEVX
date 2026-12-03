import React from 'react';
import { useProjectContext } from '../context/projectContextDef';
import { ScribeRenderer } from '../components/agents/renderers/ScribeRenderer';
import { BookOpen, RotateCw, Play } from 'lucide-react';

export const DocumentationPage: React.FC = () => {
  const { activeState, runSingleAgent, isAnalyzing, currentRunningAgent } = useProjectContext();

  const isRunning = isAnalyzing && currentRunningAgent === 'scribe';
  const hasDocs = activeState.documentation.sections.length > 0;

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center shadow-xs">
              <BookOpen className="w-4 h-4" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Software Requirements Specification (SRS)</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-blue-50 text-blue-700 border border-blue-200 font-semibold">
              IEEE-830-STYLE STRUCTURED SRS
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Structured technical specification synthesizing all agent artifacts into a comprehensive 11-section document aligned with requirements-engineering guidance.
          </p>
        </div>

        <button
          onClick={() => runSingleAgent('scribe')}
          disabled={isAnalyzing}
          className="px-4 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-mono text-xs font-bold hover:opacity-95 transition-all flex items-center gap-2 shadow-md shadow-blue-500/20 self-start sm:self-auto cursor-pointer disabled:opacity-50"
        >
          {isRunning ? (
            <>
              <RotateCw className="w-3.5 h-3.5 animate-spin" />
              Compiling Document...
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              {hasDocs ? 'Re-compile SRS' : 'Compile SRS with Scribe'}
            </>
          )}
        </button>
      </div>

      {hasDocs ? (
        <ScribeRenderer documentation={activeState.documentation} />
      ) : (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-12 text-center space-y-4 shadow-xs">
          <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center bg-blue-50 border border-blue-200 text-blue-600 shadow-xs">
            <BookOpen className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">No SRS Documentation Generated Yet</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto font-mono">
            Execute the Scribe documentation agent to compile all requirements, architecture diagrams, database schemas, and API contracts into an IEEE-830-style structured SRS document.
          </p>
          <button
            onClick={() => runSingleAgent('scribe')}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-mono text-xs font-bold hover:opacity-95 transition-all inline-flex items-center gap-2 shadow-md shadow-blue-500/20 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Compile SRS Document
          </button>
        </div>
      )}
    </div>
  );
};
