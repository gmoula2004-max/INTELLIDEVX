import React, { useState, useEffect } from 'react';
import {
  GitCommit,
  Layers,
  Database,
  Code2,
  ShieldAlert,
  TestTube,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  RefreshCw,
  Search,
  ListTodo,
  FileText,
  Table,
  Share2,
  Lightbulb
} from 'lucide-react';
import { FunctionalRequirement, AtlasArchitecture, NovaDatabaseSchema, FluxApiSpecification } from '../../types';
import { apiClient, BackendTestCaseResponse } from '../../services/api/apiClient';
import { TraceabilityMatrixResponse, TraceLink, ValidationStatus } from '../../types/traceability';
import { VisualDependencyGraph } from './VisualDependencyGraph';
import { RemediationDrawer } from './RemediationDrawer';

interface TraceabilityMatrixProps {
  projectId?: string;
  requirements?: FunctionalRequirement[];
  architecture?: AtlasArchitecture;
  databaseSchema?: NovaDatabaseSchema;
  apiSpecification?: FluxApiSpecification;
  testCases?: BackendTestCaseResponse[];
}

export const TraceabilityMatrix: React.FC<TraceabilityMatrixProps> = ({
  projectId,
  requirements = []
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [activeView, setActiveView] = useState<'table' | 'graph'>('table');
  const [isRemediationOpen, setIsRemediationOpen] = useState(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [traceData, setTraceData] = useState<TraceabilityMatrixResponse | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);


  // Fetch PostgreSQL-backed traceability data
  const fetchTraceability = async (showRefreshSpinner = false) => {
    if (!projectId) return;

    if (showRefreshSpinner) setIsRefreshing(true);
    else setIsLoading(true);
    setFetchError(null);

    try {
      const resp = await apiClient.getTraceability<TraceabilityMatrixResponse>(
        projectId,
        statusFilter !== 'ALL' ? statusFilter : undefined
      );
      setTraceData(resp);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to load traceability matrix from backend';
      setFetchError(errorMsg);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleRebuild = async () => {
    if (!projectId) return;
    setIsRefreshing(true);
    setFetchError(null);
    try {
      const resp = await apiClient.buildTraceability<TraceabilityMatrixResponse>(projectId);
      setTraceData(resp);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to re-build traceability';
      setFetchError(errorMsg);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    if (!projectId) return;
    const timer = setTimeout(() => {
      void fetchTraceability();
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, statusFilter]);

  // Determine artifact icon
  const getArtifactIcon = (type: string) => {
    switch (type) {
      case 'architecture_component':
        return <Layers className="w-3.5 h-3.5 text-purple-400 shrink-0" />;
      case 'database_table':
        return <Database className="w-3.5 h-3.5 text-rose-400 shrink-0" />;
      case 'api_endpoint':
        return <Code2 className="w-3.5 h-3.5 text-pink-400 shrink-0" />;
      case 'security_threat':
        return <ShieldAlert className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
      case 'test_case':
        return <TestTube className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
      case 'project_task':
        return <ListTodo className="w-3.5 h-3.5 text-sky-400 shrink-0" />;
      case 'srs_section':
        return <FileText className="w-3.5 h-3.5 text-blue-400 shrink-0" />;
      default:
        return <GitCommit className="w-3.5 h-3.5 text-neutral-400 shrink-0" />;
    }
  };

  // Status badge styling
  const getStatusBadge = (status: ValidationStatus) => {
    switch (status) {
      case 'VALID':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-3 h-3" /> VALID
          </span>
        );
      case 'WARNING':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <AlertTriangle className="w-3 h-3" /> WARNING
          </span>
        );
      case 'ERROR':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <XCircle className="w-3 h-3" /> ERROR
          </span>
        );
      case 'ORPHAN':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/10 text-purple-400 border border-purple-500/20">
            <HelpCircle className="w-3 h-3" /> ORPHAN
          </span>
        );
      default:
        return <span className="text-neutral-400">{status}</span>;
    }
  };

  // Filter links by search query
  const links: TraceLink[] = traceData?.links || [];
  const filteredLinks = links.filter((link) => {
    const q = searchTerm.toLowerCase();
    return (
      (link.source_artifact_name || '').toLowerCase().includes(q) ||
      link.source_artifact_id.toLowerCase().includes(q) ||
      (link.target_artifact_name || '').toLowerCase().includes(q) ||
      link.target_artifact_id.toLowerCase().includes(q) ||
      link.relationship_type.toLowerCase().includes(q) ||
      (link.evidence || '').toLowerCase().includes(q)
    );
  });

  const summary = traceData?.summary || {
    total_requirements: requirements.length,
    mapped_requirements: 0,
    orphan_requirements: requirements.length,
    requirement_traceability_coverage: 0.0,
    status_counts: { VALID: 0, WARNING: 0, ERROR: 0, ORPHAN: requirements.length }
  };

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-5 shadow-sm">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <GitCommit className="w-4 h-4 text-sky-600" />
            <span className="text-xs font-mono text-slate-900 uppercase font-bold tracking-wider">
              Requirement Traceability Matrix (PostgreSQL Authoritative)
            </span>
          </div>
          <p className="text-xs text-slate-500 font-mono mt-1">
            Database-backed bidirectional traceability proving continuous flow from requirements to architecture, data, APIs, security, and tests.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* View Mode Switcher */}
          <div className="flex items-center rounded-xl bg-slate-100 border border-slate-200 p-0.5 text-xs font-mono">
            <button
              onClick={() => setActiveView('table')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                activeView === 'table' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Table className="w-3.5 h-3.5" /> Table View
            </button>
            <button
              onClick={() => setActiveView('graph')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                activeView === 'graph' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Share2 className="w-3.5 h-3.5 text-sky-600" /> Visual Graph
            </button>
          </div>

          {/* Advisory Defect Remediation Drawer Trigger */}
          {projectId && (
            <button
              onClick={() => setIsRemediationOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-xs font-mono text-amber-700 transition-all cursor-pointer shadow-xs font-medium"
            >
              <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
              Advisory Remediation
            </button>
          )}

          {projectId && (
            <button
              onClick={handleRebuild}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-mono text-slate-700 transition-all disabled:opacity-50 cursor-pointer font-medium"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-sky-600' : ''}`} />
              {isRefreshing ? 'Re-analyzing...' : 'Re-Analyze Traceability'}
            </button>
          )}

          {activeView === 'table' && (
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 w-full sm:w-60">
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="text"
                placeholder="Search trace links..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-transparent border-none text-xs font-mono text-slate-800 placeholder-slate-400 focus:outline-none w-full"
              />
            </div>
          )}
        </div>
      </div>


      {/* Coverage & Metric Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 font-mono space-y-1 shadow-2xs">
          <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">
            Total Requirements
          </span>
          <div className="text-lg font-bold text-slate-900">{summary.total_requirements}</div>
          <span className="text-[10px] text-slate-500">Baseline Functional Specs</span>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 font-mono space-y-1 shadow-2xs">
          <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">
            Mapped Requirements
          </span>
          <div className="text-lg font-bold text-emerald-700">{summary.mapped_requirements}</div>
          <span className="text-[10px] text-emerald-600">Linked to downstream code</span>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 font-mono space-y-1 shadow-2xs">
          <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">
            Orphan Requirements
          </span>
          <div className="text-lg font-bold text-purple-700">{summary.orphan_requirements}</div>
          <span className="text-[10px] text-purple-600">Unmapped specs detected</span>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 font-mono space-y-1 shadow-2xs">
          <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">
            Requirement Coverage
          </span>
          <div className="text-lg font-bold text-sky-700">{summary.requirement_traceability_coverage}%</div>
          <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden mt-1">
            <div
              className="bg-sky-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, summary.requirement_traceability_coverage))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 text-xs font-mono">
        {['ALL', 'VALID', 'WARNING', 'ERROR', 'ORPHAN'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1 rounded-lg transition-colors cursor-pointer font-medium ${
              statusFilter === st
                ? 'bg-sky-50 text-sky-700 border border-sky-300 font-bold shadow-2xs'
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {fetchError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono">
          {fetchError}
        </div>
      )}

      {/* Main Relational Content: Graph View or Table View */}
      {activeView === 'graph' ? (
        <VisualDependencyGraph
          projectId={projectId}
          traceLinks={traceData?.links || []}
          orphanRequirements={traceData?.orphan_requirements}
          orphanApis={traceData?.orphan_apis}
          orphanTables={traceData?.orphan_tables}
          orphanTestCases={traceData?.orphan_test_cases}
        />
      ) : statusFilter === 'ORPHAN' && traceData?.orphan_requirements && traceData.orphan_requirements.length > 0 ? (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-purple-50/50 border border-purple-200 space-y-3">
            <span className="text-xs font-mono text-purple-700 font-bold uppercase block">
              Orphan Requirements (Missing Implementation Links)
            </span>
            <div className="space-y-2">
              {traceData.orphan_requirements.map((orq, idx) => (
                <div key={idx} className="p-2.5 rounded-lg bg-white border border-purple-200 text-xs font-mono space-y-1 shadow-2xs">
                  <div className="text-slate-900 font-bold">{orq.text}</div>
                  <div className="text-slate-500 text-[11px]">{orq.reason}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 text-[11px] uppercase tracking-wider">
                <th className="py-2.5 px-3">Requirement</th>
                <th className="py-2.5 px-3">Target Artifact</th>
                <th className="py-2.5 px-3">Relationship</th>
                <th className="py-2.5 px-3">Similarity</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Semantic Evidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    <RefreshCw className="w-4 h-4 animate-spin mx-auto mb-2 text-sky-600" />
                    Loading database-backed traceability links...
                  </td>
                </tr>
              ) : filteredLinks.length > 0 ? (
                filteredLinks.map((link) => (
                  <tr key={link.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3 align-top">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200 mr-2">
                        {link.source_artifact_name || link.source_artifact_id.slice(0, 8)}
                      </span>
                    </td>
                    <td className="py-3 px-3 align-top">
                      <div className="flex items-center gap-1.5 font-bold text-slate-900">
                        {getArtifactIcon(link.target_artifact_type)}
                        <span className="truncate max-w-[180px]">{link.target_artifact_name || link.target_artifact_id}</span>
                      </div>
                      <span className="text-[10px] text-slate-500 block mt-0.5 capitalize">
                        {link.target_artifact_type.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-3 align-top">
                      <span className="px-2 py-0.5 rounded-md text-[10px] bg-slate-100 text-slate-700 border border-slate-200 uppercase font-medium">
                        {link.relationship_type}
                      </span>
                    </td>
                    <td className="py-3 px-3 align-top">
                      <span className="font-bold text-sky-700">
                        {Math.round(link.similarity_score * 100)}%
                      </span>
                    </td>
                    <td className="py-3 px-3 align-top">
                      {getStatusBadge(link.validation_status)}
                    </td>
                    <td className="py-3 px-3 align-top text-slate-600 text-[11px] max-w-sm font-sans">
                      {link.evidence || 'Direct semantic mapping'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 font-sans">
                    No traceability links found for the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Advisory Defect Remediation Drawer */}
      {projectId && (
        <RemediationDrawer
          projectId={projectId}
          isOpen={isRemediationOpen}
          onClose={() => setIsRemediationOpen(false)}
        />
      )}
    </div>
  );
};

