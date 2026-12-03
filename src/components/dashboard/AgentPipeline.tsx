import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../common/Card';
import { ChevronRight } from 'lucide-react';

export const AgentPipeline: React.FC = () => {
  const stages = [
    {
      id: 'stage-idea',
      name: 'Idea',
      callSign: 'Brief',
      role: 'Project Ingestion',
      status: 'Completed',
      symbol: '✓',
      symbolColor: 'text-emerald-700 bg-emerald-50 border-emerald-200',
      metric: '1 Brief',
      route: '/projects'
    },
    {
      id: 'stage-reqs',
      name: 'Requirements',
      callSign: 'Ada',
      role: 'Business Analyst Agent',
      status: 'Completed',
      symbol: '✓',
      symbolColor: 'text-sky-700 bg-sky-50 border-sky-200',
      metric: '18 Reqs',
      route: '/requirements'
    },
    {
      id: 'stage-quality',
      name: 'Quality',
      callSign: 'Iris',
      role: 'Requirement Quality Agent',
      status: 'Completed',
      symbol: '✓',
      symbolColor: 'text-teal-700 bg-teal-50 border-teal-200',
      metric: '87/100',
      route: '/requirements/quality'
    },
    {
      id: 'stage-arch',
      name: 'Architecture',
      callSign: 'Atlas',
      role: 'Software Architect Agent',
      status: 'Completed',
      symbol: '✓',
      symbolColor: 'text-indigo-700 bg-indigo-50 border-indigo-200',
      metric: '5 Layers',
      route: '/orchestrator'
    },
    {
      id: 'stage-db',
      name: 'Database',
      callSign: 'Nova',
      role: 'Database Design Agent',
      status: 'Completed',
      symbol: '✓',
      symbolColor: 'text-amber-700 bg-amber-50 border-amber-200',
      metric: '9 Tables',
      route: '/orchestrator'
    },
    {
      id: 'stage-api',
      name: 'API',
      callSign: 'Flux',
      role: 'API Design Agent',
      status: 'Completed',
      symbol: '✓',
      symbolColor: 'text-rose-700 bg-rose-50 border-rose-200',
      metric: '10 Endpoints',
      route: '/orchestrator'
    },
    {
      id: 'stage-security',
      name: 'Security',
      callSign: 'Sentinel',
      role: 'Security Review Agent',
      status: 'Completed',
      symbol: '✓',
      symbolColor: 'text-emerald-700 bg-emerald-50 border-emerald-200',
      metric: '5 Threats',
      route: '/security'
    },
    {
      id: 'stage-qa',
      name: 'QA Engine',
      callSign: 'QA Engine',
      role: 'Deterministic QA Engine',
      status: 'Processing',
      symbol: '◉',
      symbolColor: 'text-sky-700 bg-sky-50 border-sky-200 animate-pulse',
      metric: '32 Test Specs',
      route: '/testing'
    },
    {
      id: 'stage-plan',
      name: 'Planning',
      callSign: 'Orion',
      role: 'Project Manager Agent',
      status: 'Pending',
      symbol: '○',
      symbolColor: 'text-slate-500 bg-slate-100 border-slate-200',
      metric: '4 Sprints',
      route: '/orchestrator'
    }
  ];

  return (
    <Card variant="default" className="p-4 sm:p-5 bg-white border border-slate-200/80 shadow-sm rounded-xl">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono uppercase font-bold text-slate-900">
            SDLC Pipeline
          </span>
          <span className="text-[10px] font-mono text-slate-500 hidden sm:inline">
            (Idea → Requirements → Quality → Architecture → Database → API → Testing → Planning)
          </span>
        </div>

        <Link
          to="/orchestrator"
          className="text-xs text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1 font-mono"
        >
          <span>Run Orchestrator</span>
          <ChevronRight className="w-3 h-3" />
        </Link>
      </div>

      {/* Connected 8-Stage Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {stages.map((stage, idx) => (
          <Link key={stage.id} to={stage.route} className="block group">
            <div className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-200/80 hover:border-indigo-300 hover:bg-white hover:shadow-md transition-all flex flex-col justify-between h-full">
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-[10px] font-mono text-slate-400">
                  0{idx + 1}
                </span>
                <span
                  className={`text-[9px] font-mono px-1 py-0.2 rounded border font-semibold ${stage.symbolColor}`}
                >
                  {stage.symbol} {stage.status}
                </span>
              </div>

              <div className="font-semibold text-xs text-slate-900 group-hover:text-indigo-600 transition-colors truncate">
                {stage.name}
              </div>

              <div className="text-[10px] text-slate-500 font-mono flex items-center justify-between mt-1 pt-1 border-t border-slate-100" title={stage.role}>
                <span className="truncate font-semibold text-slate-700">{stage.callSign}</span>
                <span className="font-semibold text-slate-900">{stage.metric}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </Card>
  );
};
