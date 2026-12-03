import React, { useState } from 'react';
import { ScribeDocumentation } from '../../../types';
import { reportsApi } from '../../../services/api/apiClient';
import { useProjectContext } from '../../../context/projectContextDef';
import {
  BookOpen,
  FileDown,
  Copy,
  Check,
  ChevronRight,
  RotateCw
} from 'lucide-react';

interface ScribeRendererProps {
  documentation: ScribeDocumentation;
}

export const ScribeRenderer: React.FC<ScribeRendererProps> = ({ documentation }) => {
  const { activeProject, activeState } = useProjectContext();
  const [selectedSectionId, setSelectedSectionId] = useState<string>(
    documentation.sections[0]?.id || 'SEC-01'
  );
  const [copied, setCopied] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const { title, version, generatedAt, standard, completenessPercent, sections } = documentation;
  const currentProjectId = activeProject?.id || activeState?.projectId;

  const selectedSection = sections.find((s) => s.id === selectedSectionId) || sections[0];

  const handleExportSrs = async () => {
    if (!currentProjectId) {
      setExportError('No active project selected.');
      return;
    }
    setIsExporting(true);
    setExportError(null);
    try {
      await reportsApi.downloadPdf(currentProjectId, 'srs', `${title.replace(/\s+/g, '_')}_v${version}.pdf`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Export failed';
      setExportError(`Export Error: ${msg}`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopySection = () => {
    if (selectedSection) {
      navigator.clipboard.writeText(`${selectedSection.sectionNumber} ${selectedSection.title}\n\n${selectedSection.content}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-6">
      {exportError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between text-xs font-mono text-rose-700">
          <span>{exportError}</span>
          <button
            onClick={() => setExportError(null)}
            className="p-1 hover:bg-rose-100 rounded cursor-pointer transition-colors"
          >
            ✕
          </button>
        </div>
      )}
      {/* Top Banner */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div>
          <span className="text-xs font-mono text-slate-500 uppercase font-bold">Specification Standard: {standard}</span>
          <h3 className="text-lg font-bold text-slate-900 mt-1 flex items-center gap-2 font-mono">
            <BookOpen className="w-5 h-5 text-blue-600" />
            {title}
          </h3>
          <p className="text-xs text-slate-500 mt-1 font-mono">
            Version: <span className="text-blue-700 font-bold">{version}</span> • Generated: {new Date(generatedAt).toLocaleDateString()}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportSrs}
            disabled={isExporting}
            className="px-3.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer transition-all disabled:opacity-50 shadow-xs"
          >
            {isExporting ? (
              <>
                <RotateCw className="w-4 h-4 animate-spin" />
                Generating PDF...
              </>
            ) : (
              <>
                <FileDown className="w-4 h-4" />
                Export SRS (PDF)
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Grid: 11 Sections Navigation + Content Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Table of Contents Sidebar */}
        <div className="lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-4 space-y-2 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2.5 mb-2">
            <span className="text-xs font-mono text-slate-700 uppercase font-bold">Table of Contents</span>
            <span className="text-[10px] font-mono text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              {completenessPercent}% COMPLETE
            </span>
          </div>

          <div className="space-y-1">
            {sections.map((sec) => (
              <button
                key={sec.id}
                onClick={() => setSelectedSectionId(sec.id)}
                className={`w-full text-left p-2.5 rounded-xl font-mono text-xs transition-all flex items-center justify-between cursor-pointer ${
                  selectedSectionId === sec.id
                    ? 'bg-blue-50 text-blue-900 border border-blue-300 font-bold ring-2 ring-blue-500/10 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <span className="text-slate-400 font-semibold shrink-0">{sec.sectionNumber}</span>
                  <span className="truncate">{sec.title}</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              </button>
            ))}
          </div>
        </div>

        {/* Section Content Viewer */}
        {selectedSection && (
          <div className="lg:col-span-8 bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <span className="text-xs font-mono text-blue-600 font-bold">Section {selectedSection.sectionNumber}</span>
                <h4 className="text-lg font-bold text-slate-900 font-mono mt-0.5">{selectedSection.title}</h4>
              </div>
              <button
                onClick={handleCopySection}
                className="px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200 text-xs font-mono flex items-center gap-1.5 cursor-pointer shadow-xs font-semibold"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>

            <div className="prose max-w-none text-xs font-mono text-slate-800 leading-relaxed bg-[#FAF9FC] p-5 rounded-xl border border-slate-200/80 whitespace-pre-line shadow-inner">
              {selectedSection.content}
            </div>

            <div className="flex items-center justify-between pt-2 text-[11px] font-mono text-slate-400">
              <span>Section Status: <strong className="text-emerald-700 font-bold">{selectedSection.status}</strong></span>
              <span className="font-semibold text-slate-500">IEEE-830-Style Structured SRS</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
