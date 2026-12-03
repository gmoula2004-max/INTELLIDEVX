import React, { useState, useEffect } from 'react';
import { useProjectContext } from '../context/projectContextDef';
import {
  FileText,
  Download,
  Eye,
  CheckCircle2,
  BookOpen,
  Layers,
  Database,
  Code2,
  CalendarRange,
  ShieldAlert,
  ShieldCheck,
  GitFork,
  AlertTriangle,
  FolderKanban,
  RotateCw,
  X,
  Sparkles
} from 'lucide-react';
import { reportsApi } from '../services/api/apiClient';
import { ReportListItem } from '../types/reports';

export const ReportsPage: React.FC = () => {
  const { activeProject, projects, selectProject } = useProjectContext();
  const currentProjectId = activeProject?.id || (projects.length > 0 ? projects[0].id : null);

  const [reportsList, setReportsList] = useState<ReportListItem[]>([]);
  const [domain, setDomain] = useState<string>('General Software');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadFormat, setDownloadFormat] = useState<'pdf' | 'markdown' | null>(null);
  const [previewData, setPreviewData] = useState<{ title: string; data: Record<string, unknown> } | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState<boolean>(false);

  const loadReports = async (pid: string) => {
    setIsLoading(true);
    try {
      const resp = await reportsApi.list(pid);
      setReportsList(resp.reports);
      setDomain(resp.domain);
    } catch {
      // Fallback gracefully
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!currentProjectId) return;
    const timer = setTimeout(() => {
      void loadReports(currentProjectId);
    }, 0);
    return () => clearTimeout(timer);
  }, [currentProjectId]);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleDownloadPdf = async (reportId: string, _title?: string) => {
    void _title;
    if (!currentProjectId) return;
    setDownloadingId(reportId);
    setDownloadFormat('pdf');
    setErrorMessage(null);
    try {
      await reportsApi.downloadPdf(currentProjectId, reportId);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Download failed';
      setErrorMessage(`PDF Export Error: ${msg}`);
    } finally {
      setDownloadingId(null);
      setDownloadFormat(null);
    }
  };

  const handleDownloadMarkdown = async (reportId: string) => {
    if (!currentProjectId) return;
    setDownloadingId(reportId);
    setDownloadFormat('markdown');
    setErrorMessage(null);
    try {
      await reportsApi.downloadMarkdown(currentProjectId, reportId);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Download failed';
      setErrorMessage(`Markdown Export Error: ${msg}`);
    } finally {
      setDownloadingId(null);
      setDownloadFormat(null);
    }
  };

  const handlePreview = async (reportId: string, title: string) => {
    if (!currentProjectId) return;
    setIsPreviewLoading(true);
    setErrorMessage(null);
    try {
      const data = await reportsApi.getReportData<Record<string, unknown>>(currentProjectId, reportId);
      setPreviewData({ title, data });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load report preview';
      setErrorMessage(msg);
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const getReportIcon = (id: string) => {
    switch (id) {
      case 'requirements': return <FileText className="w-5 h-5 text-sky-400" />;
      case 'quality': return <ShieldCheck className="w-5 h-5 text-emerald-400" />;
      case 'architecture': return <Layers className="w-5 h-5 text-purple-400" />;
      case 'database': return <Database className="w-5 h-5 text-amber-400" />;
      case 'api': return <Code2 className="w-5 h-5 text-cyan-400" />;
      case 'security': return <ShieldAlert className="w-5 h-5 text-rose-400" />;
      case 'testing': return <CheckCircle2 className="w-5 h-5 text-teal-400" />;
      case 'planning': return <CalendarRange className="w-5 h-5 text-orange-400" />;
      case 'srs': return <BookOpen className="w-5 h-5 text-blue-400" />;
      case 'traceability': return <GitFork className="w-5 h-5 text-indigo-400" />;
      case 'validation': return <AlertTriangle className="w-5 h-5 text-yellow-400" />;
      case 'complete': return <Sparkles className="w-5 h-5 text-sky-400" />;
      default: return <FileText className="w-5 h-5 text-neutral-400" />;
    }
  };

  const completeReport = reportsList.find((r) => r.id === 'complete');
  const standardReports = reportsList.filter((r) => r.id !== 'complete');

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-16 font-sans">
      {/* 1. Header & Project Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold">
              Phase 8 Publication & Reporting Center
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase bg-sky-50 text-sky-700 border border-sky-200 font-bold">
              Domain: {domain}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Professional SDLC Artifact Export
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-3xl mt-1">
            Generate and download publication-grade PDF and Markdown specifications directly from live PostgreSQL project tables.
          </p>
        </div>

        {/* Project Switcher */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-3 py-1.5 shadow-xs">
            <FolderKanban className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={currentProjectId || ''}
              onChange={(e) => selectProject(e.target.value)}
              className="bg-transparent text-xs text-slate-800 font-mono focus:outline-none cursor-pointer"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id} className="bg-white text-slate-800">
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => currentProjectId && loadReports(currentProjectId)}
            disabled={isLoading || !currentProjectId}
            className="p-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 hover:text-slate-900 transition-all disabled:opacity-50 cursor-pointer shadow-xs"
            title="Refresh Reports"
          >
            <RotateCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-sky-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between text-xs font-mono text-rose-700">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            className="p-1 hover:bg-rose-100 rounded cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 2. Featured Complete SDLC Report Card */}
      {completeReport && (
        <div className="p-6 rounded-2xl border border-sky-200 bg-linear-to-br from-sky-50/60 via-indigo-50/40 to-white shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase bg-sky-500 text-white font-bold shadow-xs">
                  Comprehensive Publication
                </span>
                <span className="text-xs font-mono text-slate-500 font-semibold">
                  All 10 SDLC Chapters Compiled
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-900 font-mono flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-sky-600" />
                {completeReport.title}
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Aggregates Requirements, Quality Analysis, Architecture Topology, Relational Database DDL, RESTful APIs, STRIDE Security, QA Verification Test Cases, Agile Roadmap, IEEE-830 SRS, and Bidirectional Traceability into a single master engineering document.
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                onClick={() => handlePreview('complete', completeReport.title)}
                disabled={isPreviewLoading}
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-mono font-semibold flex items-center gap-1.5 cursor-pointer transition-all shadow-xs"
              >
                <Eye className="w-3.5 h-3.5 text-slate-500" />
                Preview JSON
              </button>

              <button
                onClick={() => handleDownloadPdf('complete', completeReport.title)}
                disabled={downloadingId === 'complete'}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-500 to-indigo-600 hover:opacity-95 text-white text-xs font-mono font-bold flex items-center gap-2 shadow-md shadow-sky-500/20 transition-all cursor-pointer disabled:opacity-50"
              >
                {downloadingId === 'complete' && downloadFormat === 'pdf' ? (
                  <>
                    <RotateCw className="w-3.5 h-3.5 animate-spin" />
                    Generating PDF...
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    Download Complete PDF
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Standard Artifact Reports Grid */}
      <div className="space-y-3">
        <h2 className="text-xs font-bold text-slate-800 uppercase font-mono tracking-wider flex items-center gap-2">
          <Layers className="w-4 h-4 text-sky-600" />
          SDLC Stage Reports & Specifications ({standardReports.length})
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {standardReports.map((rep) => {
            const isReady = rep.status === 'READY';
            const isDownloadingThis = downloadingId === rep.id;

            return (
              <div
                key={rep.id}
                className="p-5 flex flex-col justify-between rounded-2xl bg-white border border-slate-200/90 hover:border-slate-300 shadow-xs hover:shadow-sm transition-all"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 shadow-xs">
                      {getReportIcon(rep.id)}
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase border ${
                        isReady
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {rep.status}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-900 truncate">{rep.title}</h3>
                    <p className="text-[10px] font-mono text-slate-500 truncate mt-0.5 font-semibold">
                      Subsystem: {rep.agent_or_subsystem}
                    </p>
                  </div>

                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {rep.description}
                  </p>
                </div>

                <div className="pt-3.5 mt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => handlePreview(rep.id, rep.title)}
                    disabled={isPreviewLoading}
                    className="text-[11px] font-mono text-sky-600 hover:text-sky-700 font-bold flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Eye className="w-3 h-3" /> Preview
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleDownloadMarkdown(rep.id)}
                      disabled={isDownloadingThis}
                      className="px-2.5 py-1 rounded-lg text-[10px] font-mono bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 cursor-pointer transition-all disabled:opacity-50 font-semibold"
                      title="Download Markdown"
                    >
                      MD
                    </button>

                    <button
                      onClick={() => handleDownloadPdf(rep.id, rep.title)}
                      disabled={isDownloadingThis}
                      className="px-3 py-1 rounded-lg text-[11px] font-mono font-bold bg-sky-50 hover:bg-sky-500 hover:text-white text-sky-700 border border-sky-200 flex items-center gap-1.5 cursor-pointer transition-all disabled:opacity-50 shadow-xs"
                    >
                      {isDownloadingThis && downloadFormat === 'pdf' ? (
                        <>
                          <RotateCw className="w-3 h-3 animate-spin" /> PDF
                        </>
                      ) : (
                        <>
                          <Download className="w-3 h-3" /> PDF
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. In-Browser Preview Modal */}
      {previewData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-4xl max-h-[85vh] rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl flex flex-col space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200 shrink-0">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase bg-sky-50 text-sky-700 border border-sky-200 font-bold">
                    Authoritative PostgreSQL Data Preview
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 font-mono mt-1">
                  {previewData.title}
                </h3>
              </div>

              <button
                onClick={() => setPreviewData(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-auto bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs font-mono text-slate-800">
              <pre className="whitespace-pre-wrap leading-relaxed">
                {JSON.stringify(previewData.data, null, 2)}
              </pre>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-200 shrink-0">
              <span className="text-[11px] font-mono text-slate-500">
                Read-only payload retrieved from backend service
              </span>
              <button
                onClick={() => setPreviewData(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-mono text-slate-800 font-semibold cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default ReportsPage;
