import React from 'react';
import { Card } from '../common/Card';
import { FileText, Database, Code2, Layers, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export const RecentArtifacts: React.FC = () => {
  const artifacts = [
    {
      id: 'art-1',
      title: 'Software Requirements Specification (SRS)',
      type: 'IEEE-830 Style SRS',
      author: 'Scribe Documentation Agent',
      format: 'PDF / Markdown',
      size: '1.4 MB',
      icon: <FileText className="w-4 h-4 text-[#4B9FE1]" />,
      route: '/reports'
    },
    {
      id: 'art-2',
      title: 'PostgreSQL 18 3NF Relational DDL',
      type: 'Database Schema',
      author: 'Database Design Agent',
      format: 'SQL DDL',
      size: '42 KB',
      icon: <Database className="w-4 h-4 text-[#D4A017]" />,
      route: '/database'
    },
    {
      id: 'art-3',
      title: 'OpenAPI 3.1 REST API Catalog',
      type: 'API Contract',
      author: 'API Design Agent',
      format: 'OpenAPI JSON',
      size: '128 KB',
      icon: <Code2 className="w-4 h-4 text-[#4B9FE1]" />,
      route: '/api'
    },
    {
      id: 'art-4',
      title: 'System Architecture & Component Blueprint',
      type: 'Architecture Spec',
      author: 'Software Architect Agent',
      format: 'Markdown / SVG',
      size: '2.1 MB',
      icon: <Layers className="w-4 h-4 text-[#7170FF]" />,
      route: '/architecture'
    }
  ];

  return (
    <Card variant="default" className="p-5 sm:p-6 mb-6 bg-white border border-slate-200/80 shadow-sm">
      <div className="flex items-center justify-between pb-3.5 border-b border-slate-200/80 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-600 shadow-sm">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 uppercase font-mono tracking-wider">
              Recent Generated Artifacts
            </h3>
            <p className="text-xs text-slate-500">Verified SDLC engineering deliverables produced by multi-agent collaboration</p>
          </div>
        </div>

        <Link
          to="/reports"
          className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1 transition-colors font-mono"
        >
          All Reports <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {artifacts.map((art) => (
          <Link
            key={art.id}
            to={art.route}
            className="p-3.5 rounded-xl bg-slate-50/70 hover:bg-white border border-slate-200/80 hover:border-indigo-300 hover:shadow-md transition-all group flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="p-1.5 rounded-lg bg-white border border-slate-200 shadow-xs group-hover:border-indigo-200 transition-colors shrink-0">
                  {art.icon}
                </div>
                <span className="text-[10px] font-mono text-slate-600 bg-white px-2 py-0.5 rounded-md border border-slate-200 shadow-xs font-medium">
                  {art.format}
                </span>
              </div>

              <h4 className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-2 mb-1">
                {art.title}
              </h4>
              <p className="text-[11px] text-slate-500 font-mono truncate">{art.author}</p>
            </div>

            <div className="pt-2.5 border-t border-slate-200/60 mt-3 flex items-center justify-between text-[10px] text-slate-500 font-mono">
              <span>{art.size}</span>
              <span className="text-indigo-600 font-semibold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                View <ArrowRight className="w-3 h-3" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </Card>
  );
};
