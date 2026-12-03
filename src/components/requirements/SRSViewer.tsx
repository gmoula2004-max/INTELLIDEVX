import React, { useState } from 'react';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { RequirementsBundle } from '../../types';
import { FileText, Copy, Check, Printer } from 'lucide-react';
import { showToast } from '../../hooks/useToast';

interface SRSViewerProps {
  bundle: RequirementsBundle;
}

export const SRSViewer: React.FC<SRSViewerProps> = ({ bundle }) => {
  const [isCopied, setIsCopied] = useState(false);

  const handleCopyMarkdown = () => {
    let md = `# Software Requirements Specification (SRS)\n`;
    md += `**Format:** IEEE-830-Style Structured SRS\n`;
    md += `**Project:** IntelliDevX Active Workspace\n`;
    md += `**Version:** 2.4.0 | **Author:** Scribe Documentation Agent\n\n`;
    md += `## 1. Introduction & Project Scope\n${bundle.rawPrompt}\n\n`;
    md += `## 2. Functional Requirements (${bundle.functional.length} Items)\n`;
    bundle.functional.forEach((f) => {
      md += `### [${f.id}] ${f.title}\n`;
      md += `- **Statement:** ${f.statement}\n`;
      md += `- **Priority:** ${f.priority} | **Quality Score:** ${f.qualityScore}%\n`;
      md += `- **Acceptance Criteria:**\n`;
      f.acceptanceCriteria.forEach((ac) => {
        md += `  - ${ac}\n`;
      });
      md += `\n`;
    });
    md += `## 3. Non-Functional Requirements & SLAs (${bundle.nonFunctional.length} Items)\n`;
    bundle.nonFunctional.forEach((n) => {
      md += `### [${n.id}] ${n.title} (${n.category})\n`;
      md += `- **Target SLA:** ${n.targetValue}\n`;
      md += `- **Verification:** ${n.verificationMethod}\n`;
      md += `- **Description:** ${n.description}\n\n`;
    });

    navigator.clipboard.writeText(md);
    setIsCopied(true);
    showToast({
      title: 'SRS Markdown Copied',
      description: 'Structured SRS document copied to clipboard.',
      type: 'success'
    });
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-4">
      {/* Top action bar */}
      <div className="flex items-center justify-between gap-4 p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex-wrap">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-indigo-600" />
          <span className="text-xs font-mono font-bold text-slate-900 uppercase tracking-wider">
            IEEE-830-Style Structured SRS Document
          </span>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
            v2.4.0 Verified
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopyMarkdown}
            leftIcon={isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          >
            {isCopied ? 'Copied Markdown' : 'Copy Markdown'}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={handlePrint}
            leftIcon={<Printer className="w-3.5 h-3.5" />}
          >
            Print / Export PDF
          </Button>
        </div>
      </div>

      {/* SRS Document Body */}
      <Card variant="default" className="p-6 space-y-6 bg-white border border-slate-200/80 rounded-2xl shadow-sm">
        {/* Document Title Header */}
        <div className="border-b border-slate-100 pb-4 text-center space-y-1.5">
          <div className="text-[10px] font-mono text-indigo-600 uppercase tracking-widest font-bold">
            Standard Software Engineering Specification
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 font-sans">
            Software Requirements Specification (SRS)
          </h1>
          <p className="text-xs text-slate-500 font-mono">
            IntelliDevX Workspace • Version 2.4.0 • Verified by Business Analyst Agent
          </p>
        </div>

        {/* Section 1 */}
        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-900 font-sans border-b border-slate-100 pb-1 flex items-center gap-2">
            <span className="text-xs font-mono text-slate-400">1.0</span> Scope & Purpose
          </h2>
          <p className="text-xs text-slate-700 leading-relaxed font-sans">
            {bundle.rawPrompt}
          </p>
        </section>

        {/* Section 2: Functional Requirements */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold text-slate-900 font-sans border-b border-slate-100 pb-1 flex items-center gap-2">
            <span className="text-xs font-mono text-slate-400">2.0</span> Functional Requirements ({bundle.functional.length} Specifications)
          </h2>
          <div className="space-y-2.5">
            {bundle.functional.map((req) => (
              <div key={req.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                      {req.id}
                    </span>
                    <h3 className="text-xs font-bold text-slate-900 font-sans">{req.title}</h3>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-mono">
                    <span className="text-slate-500">Priority: <strong className="text-slate-900">{req.priority}</strong></span>
                    <span>•</span>
                    <span className="text-emerald-600 font-bold">Quality: {req.qualityScore}%</span>
                  </div>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed font-sans">{req.statement}</p>

                <div className="pt-1.5 border-t border-slate-200/60">
                  <div className="text-[10px] font-mono uppercase text-slate-500 font-bold mb-0.5">
                    Acceptance Criteria:
                  </div>
                  <ul className="list-disc list-inside text-xs text-slate-700 space-y-0.5">
                    {req.acceptanceCriteria.map((ac, idx) => (
                      <li key={idx} className="leading-relaxed">{ac}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 3: Non-Functional Requirements */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold text-slate-900 font-sans border-b border-slate-100 pb-1 flex items-center gap-2">
            <span className="text-xs font-mono text-slate-400">3.0</span> Quantitative SLAs & Non-Functional Specifications
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {bundle.nonFunctional.map((nfr) => (
              <div key={nfr.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                    {nfr.id} • {nfr.category}
                  </span>
                  <span className="text-xs font-mono font-bold text-emerald-600">{nfr.targetValue}</span>
                </div>
                <h4 className="text-xs font-bold text-slate-900 font-sans">{nfr.title}</h4>
                <p className="text-xs text-slate-700 leading-relaxed font-sans">{nfr.description}</p>
                <div className="text-[10px] font-mono text-slate-500 pt-1 border-t border-slate-200/60">
                  Verification: {nfr.verificationMethod}
                </div>
              </div>
            ))}
          </div>
        </section>
      </Card>
    </div>
  );
};
