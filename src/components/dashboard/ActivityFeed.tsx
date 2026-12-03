import React from 'react';
import { Card } from '../common/Card';
import { Activity, ArrowRight, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';

export const ActivityFeed: React.FC = () => {
  const recentActivities = [
    {
      id: 'act-1',
      time: '2 minutes ago',
      agentName: 'Business Analyst Agent',
      action: 'Requirement analysis completed',
      detail: 'Extracted 18 functional requirements and 5 agile user stories from project brief.',
      status: 'SIMULATED',
      statusColor: 'text-[#8B7FD6] bg-[#8B7FD6]/12 border-[#8B7FD6]/25',
      route: '/requirements'
    },
    {
      id: 'act-2',
      time: '5 minutes ago',
      agentName: 'Requirement Quality Agent',
      action: 'Detected 4 ambiguity issues',
      detail: 'Identified non-measurable performance claims and formulated quantifiable SLA rewrites.',
      status: 'SIMULATED',
      statusColor: 'text-[#8B7FD6] bg-[#8B7FD6]/12 border-[#8B7FD6]/25',
      route: '/requirements/quality'
    },
    {
      id: 'act-3',
      time: '8 minutes ago',
      agentName: 'Software Architect Agent',
      action: 'Architecture draft generated',
      detail: 'Formulated 5-layer topology with Event-Driven Services, Kafka bus, and API gateway.',
      status: 'SIMULATED',
      statusColor: 'text-[#8B7FD6] bg-[#8B7FD6]/12 border-[#8B7FD6]/25',
      route: '/architecture'
    },
    {
      id: 'act-4',
      time: '14 minutes ago',
      agentName: 'Database Design Agent',
      action: '3NF schema synthesized',
      detail: 'Generated 7 relational tables with PostgreSQL 18 DDL, primary keys, and foreign keys.',
      status: 'SIMULATED',
      statusColor: 'text-[#8B7FD6] bg-[#8B7FD6]/12 border-[#8B7FD6]/25',
      route: '/database'
    },
    {
      id: 'act-5',
      time: '21 minutes ago',
      agentName: 'QA Engine',
      action: '32 Test-case specifications synthesized',
      detail: 'Generated test-case specifications and deterministic validation rules.',
      status: 'SIMULATED',
      statusColor: 'text-[#8B7FD6] bg-[#8B7FD6]/12 border-[#8B7FD6]/25',
      route: '/testing'
    }
  ];

  return (
    <Card variant="default" className="p-5 sm:p-6 mb-6 bg-white border border-slate-200/80 shadow-sm rounded-xl">
      <div className="flex items-center justify-between pb-3.5 border-b border-slate-200/80 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-200 shadow-sm">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 uppercase font-mono tracking-wider">
              Recent Agent Activity
            </h3>
            <p className="text-xs text-slate-500">Chronological multi-agent execution and artifact synthesis stream</p>
          </div>
        </div>

        <Link
          to="/agents"
          className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1 transition-colors font-mono"
        >
          All Activity <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="space-y-2.5">
        {recentActivities.map((act) => (
          <Link
            key={act.id}
            to={act.route}
            className="flex items-start justify-between gap-4 p-3 rounded-xl bg-slate-50/70 hover:bg-white border border-slate-200/80 hover:border-indigo-300 hover:shadow-md transition-all group block"
          >
            <div className="flex items-start gap-3 min-w-0">
              <span className="font-mono text-[11px] text-slate-500 bg-white px-2 py-1 rounded-md border border-slate-200 shadow-xs shrink-0 mt-0.5 font-medium">
                {act.time}
              </span>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-0.5">
                  <span className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                    {act.agentName}
                  </span>
                  <span className="text-[10px] font-mono text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded border border-sky-200 font-medium">
                    {act.action}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed truncate">{act.detail}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 pt-0.5">
              <span
                className="text-[10px] font-mono px-2 py-0.5 rounded border font-semibold text-indigo-700 bg-indigo-50 border-indigo-200"
              >
                {act.status}
              </span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 transition-colors" />
            </div>
          </Link>
        ))}
      </div>
    </Card>
  );
};
