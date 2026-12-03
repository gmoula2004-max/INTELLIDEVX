import React, { useState, useEffect } from 'react';
import {
  X,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Lightbulb,
  ArrowRight,
  ShieldAlert,
  TestTube,
  Code2,
  Database,
  Layers,
  Sparkles,
  RefreshCw
} from 'lucide-react';
import { apiClient } from '../../services/api/apiClient';
import { RemediationListResponse } from '../../types/traceability';

interface RemediationDrawerProps {
  projectId: string;
  isOpen: boolean;
  onClose: () => void;
  onRunAgent?: (agentId: string) => void;
}

export const RemediationDrawer: React.FC<RemediationDrawerProps> = ({
  projectId,
  isOpen,
  onClose,
  onRunAgent
}) => {
  const [data, setData] = useState<RemediationListResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterSeverity, setFilterSeverity] = useState<string>('ALL');

  const fetchRemediations = async () => {
    if (!projectId) return;
    setIsLoading(true);
    setError(null);
    try {
      const resp = await apiClient.getRemediations<RemediationListResponse>(projectId);
      setData(resp);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch defect remediations';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen || !projectId) return;
    const timer = setTimeout(() => {
      void fetchRemediations();
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, projectId]);

  if (!isOpen) return null;

  const filteredRemediations = data?.remediations.filter((rem) => {
    if (filterSeverity === 'ALL') return true;
    return rem.severity === filterSeverity;
  }) || [];

  const getAgentIcon = (agent: string) => {
    switch (agent.toLowerCase()) {
      case 'qa':
        return <TestTube className="w-3.5 h-3.5 text-amber-400" />;
      case 'flux':
        return <Code2 className="w-3.5 h-3.5 text-sky-400" />;
      case 'sentinel':
        return <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />;
      case 'nova':
        return <Database className="w-3.5 h-3.5 text-emerald-400" />;
      case 'atlas':
        return <Layers className="w-3.5 h-3.5 text-purple-400" />;
      default:
        return <Sparkles className="w-3.5 h-3.5 text-teal-400" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/40 backdrop-blur-xs flex justify-end">
      <div className="w-full max-w-2xl bg-white border-l border-slate-200 h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shadow-2xs">
              <Lightbulb className="w-4 h-4 text-amber-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 font-mono flex items-center gap-2">
                Advisory Defect Remediation
                <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200">
                  Explainable RTM Engine
                </span>
              </h2>
              <p className="text-xs text-slate-500 font-mono">
                Automated root-cause analysis and actionable resolution pathways.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchRemediations}
              disabled={isLoading}
              className="p-1.5 rounded-lg bg-white text-slate-500 hover:text-slate-900 border border-slate-200 hover:bg-slate-50 cursor-pointer shadow-2xs transition-colors"
              title="Refresh remediations"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-white text-slate-500 hover:text-slate-900 border border-slate-200 hover:bg-slate-50 cursor-pointer shadow-2xs transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Advisory Guardrail Banner */}
        <div className="p-3.5 bg-amber-50/80 border-b border-amber-200/80 flex items-start gap-2.5 text-xs font-mono text-amber-900">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="leading-relaxed text-[11px]">
            <strong className="text-amber-800">Advisory Only Guardrail:</strong> Recommendations explain the detected defect and identify the appropriate agent or action. The system does not mutate requirements, tables, or APIs without your confirmation.
          </p>
        </div>

        {/* Severity Metrics & Filter */}
        {data && (
          <div className="p-4 border-b border-slate-200 bg-white flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-mono text-slate-500 font-medium">Severity Filter:</span>
              {(['ALL', 'HIGH', 'MEDIUM', 'LOW'] as const).map((sev) => (
                <button
                  key={sev}
                  onClick={() => setFilterSeverity(sev)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-all cursor-pointer border ${
                    filterSeverity === sev
                      ? sev === 'HIGH'
                        ? 'bg-rose-50 text-rose-700 border-rose-300 font-bold shadow-2xs'
                        : sev === 'MEDIUM'
                        ? 'bg-amber-50 text-amber-700 border-amber-300 font-bold shadow-2xs'
                        : sev === 'LOW'
                        ? 'bg-sky-50 text-sky-700 border-sky-300 font-bold shadow-2xs'
                        : 'bg-slate-900 text-white border-slate-900 font-bold shadow-2xs'
                      : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                  }`}
                >
                  {sev} {sev === 'ALL' ? `(${data.total_defects})` : sev === 'HIGH' ? `(${data.high_priority_count})` : sev === 'MEDIUM' ? `(${data.medium_priority_count})` : `(${data.low_priority_count})`}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* List Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-500 font-mono text-xs gap-3">
              <RefreshCw className="w-5 h-5 animate-spin text-sky-600" />
              <span>Analyzing cross-artifact validation records...</span>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-mono text-xs">
              {error}
            </div>
          ) : filteredRemediations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mb-3 shadow-sm">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 font-mono">Zero Cross-Artifact Defects Detected</h3>
              <p className="text-xs text-slate-500 font-mono mt-1 max-w-sm">
                All functional requirements and downstream implementation artifacts satisfy consistency rules.
              </p>
            </div>
          ) : (
            filteredRemediations.map((rem) => (
              <div
                key={rem.id}
                className="bg-white border border-slate-200/80 rounded-xl p-4 space-y-3 hover:border-indigo-300 shadow-sm transition-all"
              >
                {/* Header row */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200">
                      {rem.id}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase border ${
                      rem.severity === 'HIGH'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : rem.severity === 'MEDIUM'
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-sky-50 text-sky-700 border-sky-200'
                    }`}>
                      {rem.severity} SEVERITY
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-mono uppercase bg-slate-100 text-slate-600 border border-slate-200">
                      {rem.rule_id}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200">
                    {getAgentIcon(rem.target_agent)}
                    <span className="text-slate-700 font-medium capitalize">{rem.target_agent} Agent</span>
                  </div>
                </div>

                {/* Issue Summary */}
                <div>
                  <h4 className="text-xs font-bold text-slate-900 font-mono">{rem.issue_summary}</h4>
                </div>

                {/* Root Cause Explanation */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-[10px] font-mono text-slate-500 uppercase flex items-center gap-1.5 font-bold">
                    <HelpCircle className="w-3 h-3 text-sky-600" /> Explainable Root Cause
                  </span>
                  <p className="text-xs text-slate-700 font-mono leading-relaxed">
                    {rem.root_cause_explanation}
                  </p>
                </div>

                {/* Suggested Action & Action Trigger */}
                <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="flex-1">
                    <span className="text-[10px] font-mono text-slate-400 uppercase block font-semibold">Recommended Action</span>
                    <p className="text-xs font-mono text-emerald-700 font-medium">{rem.suggested_action}</p>
                  </div>

                  {onRunAgent && (
                    <button
                      onClick={() => onRunAgent(rem.target_agent)}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-mono font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0 shadow-sm"
                    >
                      Run {rem.target_agent.toUpperCase()} <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
