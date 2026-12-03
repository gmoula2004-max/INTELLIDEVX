import React, { useState } from 'react';
import { AtlasArchitecture } from '../../../types';
import { VisualArchitectureDiagram } from '../../architecture/VisualArchitectureDiagram';
import {
  Layers,
  Database,
  Radio,
  Server,
  Network,
  Shield,
  ArrowRight
} from 'lucide-react';

interface AtlasRendererProps {
  architecture: AtlasArchitecture;
}

export const AtlasRenderer: React.FC<AtlasRendererProps> = ({ architecture }) => {
  const [activeTab, setActiveTab] = useState<'topology' | 'components' | 'techStack' | 'patterns' | 'adrs'>('topology');

  const { style, description, components, techRecommendations, designPatterns, adrs } = architecture;

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'Frontend':
        return <Layers className="w-4 h-4 text-sky-400" />;
      case 'Gateway':
        return <Shield className="w-4 h-4 text-emerald-400" />;
      case 'Database':
        return <Database className="w-4 h-4 text-amber-400" />;
      case 'Event Bus':
      case 'Messaging':
        return <Radio className="w-4 h-4 text-purple-400" />;
      default:
        return <Server className="w-4 h-4 text-[#A78BFA]" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-[#121316] border border-[#222328] rounded-2xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono text-slate-400 uppercase font-bold tracking-wider">Architecture Paradigm</span>
          <h3 className="text-lg font-bold text-slate-100 mt-1 flex items-center gap-2 font-mono">
            <Layers className="w-5 h-5 text-indigo-400" />
            {style} Architecture
          </h3>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl font-mono leading-relaxed">{description}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-purple-950/60 text-purple-300 border border-purple-800/60 text-xs font-mono font-bold shadow-sm">
            {components.length} Components
          </span>
          <span className="px-3 py-1 rounded-full bg-amber-950/60 text-amber-300 border border-amber-800/60 text-xs font-mono font-bold shadow-sm">
            {adrs.length} ADRs
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#222328] gap-2 overflow-x-auto text-sm">
        {([
          { id: 'topology', label: 'System Topology & Visual Graph', count: null },
          { id: 'components', label: 'Component Catalog', count: components.length },
          { id: 'techStack', label: 'Technology Stack & Tooling', count: null },
          { id: 'patterns', label: 'Design Patterns', count: designPatterns.length },
          { id: 'adrs', label: 'Architecture Decision Records (ADRs)', count: adrs.length }
        ] as const).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 font-medium transition-all whitespace-nowrap cursor-pointer text-xs font-mono rounded-t-lg ${activeTab === tab.id
                ? 'bg-[#18191D] text-emerald-400 border-b-2 border-emerald-500 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-100 hover:bg-[#15161A]'
              }`}
          >
            {tab.label} {tab.count !== null && <span className="text-slate-500 font-normal">({tab.count})</span>}
          </button>
        ))}
      </div>

      {/* Tab 1: Topology */}
      {activeTab === 'topology' && (
        <div className="space-y-6">
          {/* Connected Architecture Flow Diagram */}
          <VisualArchitectureDiagram architecture={architecture} />

          {/* Component Specifications & Interconnect Matrix */}
          <div className="bg-[#121316] border border-[#222328] rounded-xl p-6 space-y-6 shadow-sm">
            <div className="flex items-center justify-between text-xs font-mono text-slate-400 border-b border-[#222328] pb-3">
              <span className="font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                <Network className="w-4 h-4 text-indigo-400" /> Component Specifications & Interconnect Matrix
              </span>
              <span>Synchronous REST / Asynchronous Event Bus</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 relative">
              {components.map((comp) => (
                <div
                  key={comp.id}
                  className="bg-[#18191D] border border-[#222328] rounded-xl p-4 space-y-3 hover:border-indigo-500/40 hover:bg-[#1E1F25] transition-all shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-[#121316] border border-[#2A2B30] flex items-center justify-center shadow-2xs">
                        {getTypeIcon(comp.type)}
                      </div>
                      <span className="font-mono text-xs font-bold text-slate-100">{comp.name}</span>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[#121316] text-slate-300 border border-[#2A2B30] font-medium">
                      {comp.type}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400 font-mono leading-relaxed bg-[#121316] p-2.5 rounded-lg border border-[#222328]">
                    {comp.description}
                  </p>

                  <div className="space-y-2 pt-2 border-t border-[#222328] text-[11px] font-mono">
                    <div>
                      <span className="text-slate-500 block uppercase text-[10px] font-semibold">Tech:</span>
                      <div className="flex flex-wrap gap-1 mt-0.5">
                        {comp.technologies.map((t, i) => (
                          <span key={i} className="px-1.5 py-0.5 rounded bg-indigo-950/60 text-indigo-300 border border-indigo-800/60 font-medium">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>

                    {comp.connectsTo && comp.connectsTo.length > 0 && (
                      <div>
                        <span className="text-slate-400 block uppercase text-[10px] font-semibold">Connects To:</span>
                        <div className="flex flex-wrap gap-1 mt-0.5">
                          {comp.connectsTo.map((c, i) => (
                            <span key={i} className="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200 flex items-center gap-1 font-medium">
                              <ArrowRight className="w-2.5 h-2.5" /> {c}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Components */}
      {activeTab === 'components' && (
        <div className="space-y-3">
          {components.map((comp) => (
            <div key={comp.id} className="bg-white border border-slate-200/80 rounded-xl p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono text-xs font-bold">
                    {comp.id}
                  </span>
                  <h4 className="text-sm font-bold text-slate-900">{comp.name}</h4>
                </div>
                <span className="text-xs font-mono text-slate-500 font-medium">{comp.type}</span>
              </div>
              <p className="text-xs text-slate-600 font-mono">{comp.description}</p>
              {comp.responsibilities && (
                <div className="space-y-1">
                  <span className="text-[10px] font-mono text-slate-400 uppercase block font-semibold">Key Responsibilities:</span>
                  <ul className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-xs font-mono text-slate-700">
                    {comp.responsibilities.map((r, i) => (
                      <li key={i} className="flex items-center gap-2 bg-slate-50 p-2 rounded-lg border border-slate-200">
                        <span className="text-indigo-600 font-bold">•</span> {r}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: Tech Stack */}
      {activeTab === 'techStack' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.entries(techRecommendations).map(([tier, items]) => (
            <div key={tier} className="bg-white border border-slate-200/80 rounded-xl p-5 space-y-3 shadow-sm">
              <span className="text-xs font-mono font-bold text-indigo-700 uppercase tracking-wider block">
                {tier} Layer
              </span>
              <div className="flex flex-wrap gap-2">
                {items.map((tech, i) => (
                  <span key={i} className="px-2.5 py-1 rounded-md bg-slate-50 text-slate-800 border border-slate-200 text-xs font-mono font-medium">
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 4: Design Patterns */}
      {activeTab === 'patterns' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {designPatterns.map((pat, idx) => (
            <div key={idx} className="bg-white border border-slate-200/80 rounded-xl p-4 space-y-2 shadow-sm">
              <div className="flex items-center justify-between">
                <h5 className="text-sm font-bold text-slate-900 font-mono">{pat.name}</h5>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-slate-100 text-slate-700 border border-slate-200 uppercase font-semibold">
                  {pat.type}
                </span>
              </div>
              <p className="text-xs text-slate-600 font-mono bg-slate-50 p-2.5 rounded-lg border border-slate-200 leading-relaxed">
                {pat.purpose}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Tab 5: ADRs */}
      {activeTab === 'adrs' && (
        <div className="space-y-4">
          {adrs.map((adr) => (
            <div key={adr.id} className="bg-white border border-slate-200/80 rounded-xl p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono text-xs font-bold">
                  {adr.id}
                </span>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase font-semibold">
                  {adr.status}
                </span>
              </div>
              <h4 className="text-sm font-bold text-slate-900">{adr.title}</h4>
              <div className="space-y-2 text-xs font-mono">
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  <strong className="text-slate-500 block mb-0.5 text-[10px] uppercase font-semibold">Decision:</strong>
                  <span className="text-slate-900 font-medium">{adr.decision}</span>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  <strong className="text-slate-500 block mb-0.5 text-[10px] uppercase font-semibold">Context & Rationale:</strong>
                  <span className="text-slate-700">{adr.context}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
