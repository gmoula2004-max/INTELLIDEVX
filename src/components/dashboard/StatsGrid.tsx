import React from 'react';
import { Card } from '../common/Card';
import { ShieldCheck, Cpu, Layers, TrendingUp, FolderKanban } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useProjectContext } from '../../context/projectContextDef';

export const StatsGrid: React.FC = () => {
  const { activeProject, projects, activeState } = useProjectContext();

  const reqCount = Number(activeProject?.metrics?.requirementsCount ?? 0) || activeState?.requirements?.functional?.length || 0;
  const qualityScore = Number(activeProject?.metrics?.qualityScore ?? 0) || (activeState?.qualityReport?.overallScore > 0 ? activeState.qualityReport.overallScore : undefined);
  const progressPercent = activeState?.overallProgress ?? 0;

  const statCards = [
    {
      id: 'stat-projects',
      title: 'Active Projects',
      value: String(projects.length),
      statusText: 'Multi-Agent Workspaces',
      statusColor: 'text-[#5E6AD2]',
      icon: <FolderKanban className="w-4 h-4 text-[#7170FF]" />,
      route: '/projects'
    },
    {
      id: 'stat-requirements',
      title: 'Requirements Tracked',
      value: String(reqCount),
      statusText: reqCount > 0 ? `${reqCount} Functional Requirements` : 'No Requirements Yet',
      statusColor: 'text-[#4B9FE1]',
      icon: <Layers className="w-4 h-4 text-[#4B9FE1]" />,
      route: '/requirements'
    },
    {
      id: 'stat-quality',
      title: 'Avg Quality Score',
      value: qualityScore ? `${qualityScore}/100` : 'Pending',
      statusText: 'Requirement Quality Analysis',
      statusColor: 'text-[#27A644]',
      icon: <ShieldCheck className="w-4 h-4 text-[#27A644]" />,
      route: '/requirements/quality'
    },
    {
      id: 'stat-agents',
      title: 'Active Agents',
      value: '8 / 8',
      statusText: '8 Agents + 1 QA Engine',
      statusColor: 'text-emerald-400',
      icon: <Cpu className="w-4 h-4 text-emerald-400" />,
      route: '/orchestrator'
    },
    {
      id: 'stat-sdlc',
      title: 'SDLC Progress',
      value: `${progressPercent}%`,
      statusText: progressPercent === 100 ? 'Pipeline Complete' : 'Pipeline Tracking',
      statusColor: 'text-[#7170FF]',
      icon: <TrendingUp className="w-4 h-4 text-[#7170FF]" />,
      route: '/orchestrator'
    }
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {statCards.map((stat) => (
        <Link key={stat.id} to={stat.route} className="block group">
          <Card
            variant="interactive"
            className="p-3.5 flex flex-col justify-between h-full bg-white border border-slate-200/80 hover:border-indigo-300 shadow-xs hover:shadow-md transition-all rounded-xl"
          >
            <div className="flex items-center justify-between gap-1.5 mb-1.5">
              <span className="text-[10px] font-mono font-semibold text-slate-500 uppercase tracking-wider truncate">
                {stat.title}
              </span>
              <div className="p-1.5 rounded-lg bg-slate-50 border border-slate-200/80 shrink-0 group-hover:bg-indigo-50 group-hover:border-indigo-200 transition-colors">
                {stat.icon}
              </div>
            </div>

            <div className="flex items-baseline gap-1 my-1">
              <span className="text-xl font-bold font-mono text-slate-900 tracking-tight">
                {stat.value}
              </span>
            </div>

            <div className="text-[10px] text-slate-500 font-mono truncate pt-1.5 border-t border-slate-100">
              {stat.statusText}
            </div>
          </Card>
        </Link>
      ))}
    </div>
  );
};
