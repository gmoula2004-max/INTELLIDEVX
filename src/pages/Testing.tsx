import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  Play,
  RotateCw,
  Search,
  Info,
  AlertCircle
} from 'lucide-react';
import { useProjectContext, isUuid } from '../context/projectContextDef';
import { artifactsApi, BackendTestCaseResponse } from '../services/api/apiClient';

export const TestingPage: React.FC = () => {
  const { activeProject, activeState, isAnalyzing } = useProjectContext();
  const projectId = activeProject?.id || activeState.projectId;

  const [testCases, setTestCases] = useState<BackendTestCaseResponse[]>([]);
  const [, setLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchFilter, setSearchFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');

  useEffect(() => {
    let isMounted = true;
    async function loadTestCases() {
      if (!projectId || !isUuid(projectId)) {
        if (isMounted) {
          setTestCases([]);
          setLoadError(null);
        }
        return;
      }
      try {
        setLoading(true);
        setLoadError(null);
        const data = await artifactsApi.getTestCases(projectId);
        if (isMounted && Array.isArray(data)) {
          setTestCases(data);
        }
      } catch (err) {
        if (isMounted) {
          setTestCases([]);
          setLoadError(err instanceof Error ? err.message : 'Failed to load test cases.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadTestCases();
    return () => {
      isMounted = false;
    };
  }, [projectId, isAnalyzing]);

  const handleGenerate = async () => {
    if (!projectId || !isUuid(projectId)) {
      setLoadError('Create or select a PostgreSQL-backed project before generating test cases.');
      return;
    }
    try {
      setIsGenerating(true);
      setLoadError(null);
      const data = await artifactsApi.generateTestCases(projectId);
      if (Array.isArray(data)) {
        setTestCases(data);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to generate test cases.');
    } finally {
      setIsGenerating(false);
    }
  };

  const filteredCases = testCases.filter((tc) => {
    const query = searchFilter.toLowerCase();
    const matchesSearch =
      tc.test_case_id.toLowerCase().includes(query) ||
      (tc.title && tc.title.toLowerCase().includes(query)) ||
      tc.scenario.toLowerCase().includes(query) ||
      (tc.requirement_id && tc.requirement_id.toLowerCase().includes(query));
    const matchesType = typeFilter === 'ALL' || tc.test_type.toLowerCase() === typeFilter.toLowerCase();
    return matchesSearch && matchesType;
  });

  const functionalCount = testCases.filter((t) => t.test_type.toLowerCase() === 'functional').length;
  const negativeCount = testCases.filter((t) => t.test_type.toLowerCase() === 'negative').length;
  const boundaryCount = testCases.filter((t) => ['boundary', 'validation'].includes(t.test_type.toLowerCase())).length;
  const securityCount = testCases.filter((t) => t.test_type.toLowerCase() === 'security').length;

  const getTypeBadge = (type: string) => {
    const t = type.toLowerCase();
    if (t === 'functional') {
      return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-sky-500/10 text-sky-400 border border-sky-500/20">FUNCTIONAL</span>;
    }
    if (t === 'negative') {
      return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">NEGATIVE</span>;
    }
    if (t === 'security') {
      return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-500/10 text-purple-400 border border-purple-500/20">SECURITY</span>;
    }
    if (t === 'boundary') {
      return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">BOUNDARY</span>;
    }
    return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">VALIDATION</span>;
  };

  const getPriorityBadge = (priority: string) => {
    const p = priority.toLowerCase();
    if (p === 'high') {
      return <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">HIGH</span>;
    }
    if (p === 'low') {
      return <span className="px-1.5 py-0.5 rounded text-[9px] font-mono text-neutral-400 border border-neutral-700">LOW</span>;
    }
    return <span className="px-1.5 py-0.5 rounded text-[9px] font-mono text-amber-400 bg-amber-500/10 border border-amber-500/20">MEDIUM</span>;
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shadow-xs">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">QA Test Suite & Validation</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
              QA SPECIFICATIONS
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            QA Engine: Generates test-case specifications and deterministic validation rules.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <button
            onClick={handleGenerate}
            disabled={isGenerating || isAnalyzing}
            className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white font-mono text-xs font-bold hover:opacity-95 transition-all flex items-center gap-2 shadow-md shadow-amber-500/20 cursor-pointer disabled:opacity-50"
          >
            {isGenerating ? (
              <>
                <RotateCw className="w-3.5 h-3.5 animate-spin" />
                Synthesizing Test Cases...
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                {testCases.length > 0 ? 'Re-generate Test Cases' : 'Generate Test Cases'}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Honest Distinction Banner */}
      <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200 text-xs font-mono text-slate-700 flex items-start gap-3">
        <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
        <p>
          <strong className="text-slate-900">QA Engine (Deterministic Validation Component):</strong> Generates test-case specifications and deterministic validation rules. Deterministic QA/validation component, NOT an AI agent. Does not automatically execute tests against external applications.
        </p>
      </div>

      {loadError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-mono text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {/* Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-mono text-slate-500 block uppercase font-bold">Total Test Cases</span>
          <span className="text-2xl font-black text-slate-900 font-mono mt-0.5 block">{testCases.length}</span>
        </div>
        <div className="bg-sky-50/70 border border-sky-200 rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-mono text-sky-700 block uppercase font-bold">Functional Positive</span>
          <span className="text-2xl font-black text-sky-950 font-mono mt-0.5 block">{functionalCount}</span>
        </div>
        <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-mono text-rose-700 block uppercase font-bold">Negative / Boundary</span>
          <span className="text-2xl font-black text-rose-950 font-mono mt-0.5 block">{negativeCount + boundaryCount}</span>
        </div>
        <div className="bg-purple-50/70 border border-purple-200 rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-mono text-purple-700 block uppercase font-bold">Security & RBAC</span>
          <span className="text-2xl font-black text-purple-950 font-mono mt-0.5 block">{securityCount}</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white border border-slate-200/90 rounded-2xl p-3.5 shadow-xs">
        <div className="flex items-center gap-2 w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            placeholder="Search test cases by ID, scenario, or requirement..."
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            className="w-full bg-transparent border-none text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          {['ALL', 'Functional', 'Negative', 'Boundary', 'Security'].map((type) => (
            <button
              key={type}
              onClick={() => setTypeFilter(type)}
              className={`px-3 py-1 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer whitespace-nowrap ${
                typeFilter === type
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Test Cases List */}
      {filteredCases.length > 0 ? (
        <div className="space-y-4">
          {filteredCases.map((tc) => (
            <div
              key={tc.id}
              className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3 hover:border-slate-300 shadow-xs transition-all"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-sm font-bold text-slate-900 font-mono">{tc.test_case_id}</span>
                  {tc.requirement_id && (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-sky-50 text-sky-700 border border-sky-200 font-bold">
                      Req: {tc.requirement_id}
                    </span>
                  )}
                  {getTypeBadge(tc.test_type)}
                  {getPriorityBadge(tc.priority)}
                </div>
                <span className="text-[10px] font-mono text-slate-400">
                  Created: {new Date(tc.created_at).toLocaleDateString()}
                </span>
              </div>

              {/* Scenario */}
              <div>
                <span className="text-[11px] font-mono text-slate-400 uppercase font-bold block">Scenario</span>
                <p className="text-xs text-slate-900 font-mono mt-0.5 font-bold leading-relaxed">
                  {tc.scenario}
                </p>
              </div>

              {/* Preconditions */}
              {tc.preconditions && (
                <div>
                  <span className="text-[11px] font-mono text-slate-400 uppercase font-semibold block">Preconditions</span>
                  <p className="text-xs text-slate-600 font-mono mt-0.5">
                    {tc.preconditions}
                  </p>
                </div>
              )}

              {/* Steps */}
              {tc.steps && tc.steps.length > 0 && (
                <div>
                  <span className="text-[11px] font-mono text-slate-400 uppercase font-semibold block">Execution Steps</span>
                  <div className="space-y-1 mt-1">
                    {tc.steps.map((step, sIdx) => (
                      <div key={sIdx} className="text-xs text-slate-700 font-mono flex items-start gap-2">
                        <span className="text-amber-500 font-bold shrink-0">•</span>
                        <span>{step}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Expected Result */}
              <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs font-mono">
                <span className="text-emerald-800 font-bold block mb-0.5">Expected Result:</span>
                <span className="text-emerald-950 font-medium">{tc.expected_result}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-12 text-center space-y-4 shadow-xs">
          <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center bg-amber-50 border border-amber-200 text-amber-600 shadow-xs">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">No Test Cases Generated Yet</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto font-mono">
            Execute the test case generator to synthesize functional assertions, boundary tests, and validation matrices from the project requirements.
          </p>
          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white font-mono text-xs font-bold hover:opacity-95 transition-all inline-flex items-center gap-2 shadow-md shadow-amber-500/20 cursor-pointer disabled:opacity-50"
          >
            <Play className="w-4 h-4 fill-current" />
            Synthesize QA Test Cases
          </button>
        </div>
      )}
    </div>
  );
};

export default TestingPage;
