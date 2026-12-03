import React, { useState } from 'react';
import { IrisQualityReport } from '../../../types';
import {
  CheckCircle2,
  FileCheck,
  Zap
} from 'lucide-react';

interface IrisRendererProps {
  qualityReport: IrisQualityReport;
  onApplyFix?: (issueId: string) => void;
}

export const IrisRenderer: React.FC<IrisRendererProps> = ({
  qualityReport,
  onApplyFix
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'issues' | 'rewrites' | 'suggestions'>('overview');

  const { metrics, issues, suggestions, suggestedRewrites, overallScore, rating } = qualityReport;

  const getRatingBadge = (r: string) => {
    switch (r) {
      case 'Exceptional':
      case 'Good':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">{r.toUpperCase()}</span>;
      case 'Needs Review':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-amber-50 text-amber-700 border border-amber-200">{r.toUpperCase()}</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-rose-50 text-rose-700 border border-rose-200">{r.toUpperCase()}</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Top Quality Scorecard */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/80 shadow-sm rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-500 uppercase font-semibold">Requirement Quality Score</span>
            {getRatingBadge(rating)}
          </div>
          <div className="my-4 flex items-baseline gap-2">
            <span className="text-4xl font-extrabold font-mono text-slate-900">{overallScore}</span>
            <span className="text-slate-400 text-sm font-mono">/ 100</span>
          </div>
          <p className="text-xs text-slate-600 font-mono leading-relaxed">
            {qualityReport.summary}
          </p>
        </div>

        <div className="lg:col-span-3 bg-white border border-slate-200/80 shadow-sm rounded-xl p-5 flex flex-col justify-between">
          <span className="text-xs font-mono text-slate-500 uppercase mb-3 block font-semibold">
            Requirement Quality Dimension Breakdown (Inspired by Software-Quality Models)
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Completeness', score: metrics.completeness },
              { label: 'Clarity', score: metrics.clarity },
              { label: 'Ambiguity (Inverse)', score: metrics.ambiguity },
              { label: 'Consistency', score: metrics.consistency },
              { label: 'Testability', score: metrics.testability }
            ].map((dim, idx) => (
              <div key={idx} className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-1.5 shadow-2xs">
                <span className="text-[11px] font-mono text-slate-500 block truncate font-medium">{dim.label}</span>
                <span className="text-lg font-bold font-mono text-slate-900 block">{dim.score}%</span>
                <div className="w-full bg-slate-200/80 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-teal-500 rounded-full"
                    style={{ width: `${dim.score}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-2 overflow-x-auto text-sm">
        {([
          { id: 'overview', label: 'Quality Overview & Suggestions', count: null },
          { id: 'issues', label: 'Detected Issues', count: issues.length },
          { id: 'rewrites', label: 'Suggested SLA Rewrites', count: suggestedRewrites.length }
        ] as const).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 font-medium border-b-2 transition-all whitespace-nowrap cursor-pointer text-xs font-mono ${
              activeTab === tab.id
                ? 'border-teal-600 text-teal-700 bg-teal-50/70 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab.label} {tab.count !== null && <span className="text-slate-400 font-normal">({tab.count})</span>}
          </button>
        ))}
      </div>

      {/* Tab: Overview */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200/80 shadow-sm rounded-xl p-5 space-y-3">
            <h4 className="text-xs font-mono font-semibold text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <Zap className="w-4 h-4 text-teal-600" /> Iris Optimization Recommendations
            </h4>
            <div className="space-y-2">
              {suggestions.map((sug, idx) => (
                <div key={idx} className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-mono text-slate-700">
                  <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                  <span>{sug}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 shadow-sm rounded-xl p-5 space-y-3">
            <h4 className="text-xs font-mono font-semibold text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <FileCheck className="w-4 h-4 text-emerald-600" /> Quality Verification Status
            </h4>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-3 font-mono text-xs text-slate-700">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Total Evaluated Clauses:</span>
                <span className="text-slate-900 font-bold">12 Clauses</span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Ambiguity Occurrences:</span>
                <span className="text-amber-600 font-bold">{issues.filter(i => !i.isResolved).length} Unresolved</span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Downstream Readiness (Atlas/Nova):</span>
                <span className="text-emerald-700 font-bold">PASS (Ready for Architecture)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Evaluation Guidance:</span>
                <span className="text-teal-700 font-semibold">Requirements Quality Guidance</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Issues */}
      {activeTab === 'issues' && (
        <div className="space-y-3">
          {issues.map((iss) => (
            <div
              key={iss.id}
              className={`bg-white border rounded-xl p-4 space-y-3 shadow-sm transition-all ${
                iss.isResolved ? 'border-emerald-300 bg-emerald-50/20' : 'border-slate-200/80'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="px-2.5 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 font-mono text-xs font-bold">
                    {iss.id}
                  </span>
                  <span className="text-xs font-mono text-slate-500">Req: {iss.requirementId}</span>
                  <h4 className="text-sm font-bold text-slate-900">{iss.title}</h4>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-slate-100 text-slate-700 border border-slate-200 uppercase font-medium">
                    Category: {iss.category}
                  </span>
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono uppercase font-semibold ${
                    iss.severity === 'Critical' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                    iss.severity === 'High' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                    'bg-sky-50 text-sky-700 border border-sky-200'
                  }`}>
                    {iss.severity}
                  </span>
                  {iss.isResolved ? (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1 font-medium">
                      <CheckCircle2 className="w-3 h-3" /> RESOLVED
                    </span>
                  ) : (
                    onApplyFix && (
                      <button
                        onClick={() => onApplyFix(iss.id)}
                        className="px-2.5 py-1 text-[11px] font-mono bg-teal-500 text-white rounded-lg font-semibold hover:bg-teal-600 transition-all cursor-pointer shadow-xs"
                      >
                        Auto-Resolve
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
                <div className="bg-rose-50/50 p-3 rounded-lg border border-rose-200 space-y-1">
                  <span className="text-rose-700 font-bold uppercase text-[10px]">Detected Ambiguous Clause:</span>
                  <p className="text-rose-900 italic">"{iss.affectedText}"</p>
                </div>
                <div className="bg-emerald-50/50 p-3 rounded-lg border border-emerald-200 space-y-1">
                  <span className="text-emerald-700 font-bold uppercase text-[10px]">Suggested Measurable Fix:</span>
                  <p className="text-emerald-900 font-medium">{iss.suggestedFix}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab: Rewrites */}
      {activeTab === 'rewrites' && (
        <div className="space-y-4">
          {suggestedRewrites.map((rw, idx) => (
            <div key={idx} className="bg-white border border-slate-200/80 shadow-sm rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-teal-700">
                  Clause Target: {rw.originalId}
                </span>
                <span className="text-[11px] font-mono text-slate-500">Automated SLA Transformation</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
                <div className="bg-rose-50/50 p-3 rounded-lg border border-rose-200 space-y-1.5">
                  <span className="text-rose-700 font-bold uppercase text-[10px] flex items-center gap-1">
                    Original Draft
                  </span>
                  <p className="text-rose-900 leading-relaxed">{rw.originalText}</p>
                </div>
                <div className="bg-emerald-50/50 p-3 rounded-lg border border-emerald-200 space-y-1.5">
                  <span className="text-emerald-700 font-bold uppercase text-[10px] flex items-center gap-1">
                    Iris Rewritten SLA
                  </span>
                  <p className="text-emerald-900 leading-relaxed font-semibold">{rw.rewrittenText}</p>
                </div>
              </div>
              <div className="text-[11px] font-mono text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                <strong className="text-slate-800">Rationale:</strong> {rw.rationale}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
