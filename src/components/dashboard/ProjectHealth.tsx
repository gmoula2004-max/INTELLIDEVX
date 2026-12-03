import React from 'react';
import { Card } from '../common/Card';
import { Activity } from 'lucide-react';
import { useProjectContext } from '../../context/projectContextDef';
import { ProjectSummaryResponse } from '../../types/projectSummary';

interface ProjectHealthProps {
  summary?: ProjectSummaryResponse;
}

export const ProjectHealth: React.FC<ProjectHealthProps> = ({ summary }) => {
  const { activeState } = useProjectContext();

  const reqPercent = summary
    ? (summary.requirements.status === 'READY' ? 100 : 0)
    : (activeState.requirements.functional.length > 0 ? 100 : 0);

  const archPercent = summary
    ? (summary.architecture.status === 'READY' ? 100 : 0)
    : (activeState.architecture.components.length > 0 ? 100 : 0);

  const dbPercent = summary
    ? (summary.database.status === 'READY' ? 100 : 0)
    : (activeState.databaseSchema.entities.length > 0 ? 100 : 0);

  const apiPercent = summary
    ? (summary.api.status === 'READY' ? 100 : 0)
    : (activeState.apiSpecification.endpoints.length > 0 ? 100 : 0);

  const testPercent = summary
    ? (summary.testing.status === 'READY' ? 100 : 0)
    : (activeState.testCases.testCases.length > 0 ? 100 : 0);

  const healthMetrics = [
    { label: 'Requirements', percent: reqPercent, color: 'bg-[#27A644]' },
    { label: 'Architecture', percent: archPercent, color: 'bg-[#7170FF]' },
    { label: 'Database Design', percent: dbPercent, color: 'bg-[#D4A017]' },
    { label: 'API Design', percent: apiPercent, color: 'bg-[#4B9FE1]' },
    { label: 'Testing Suite', percent: testPercent, color: 'bg-[#8B7FD6]' }
  ];

  const overallProgress = summary
    ? Math.round(summary.workflow_completion)
    : Math.round(
        (reqPercent + archPercent + dbPercent + apiPercent + testPercent) / 5
      );

  return (
    <Card variant="default" className="p-5 sm:p-6 mb-6 bg-white border border-slate-200/80 rounded-2xl shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-100 mb-4">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-indigo-600" />
          <div>
            <h3 className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider">
              Project SDLC Health & Completion
            </h3>
            <p className="text-xs text-slate-500">
              Dynamic readiness calculated from database-backed artifact models
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="text-slate-500">Overall SDLC Progress:</span>
          <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-lg border border-indigo-200">
            {overallProgress}% Complete
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {healthMetrics.map((item) => (
          <div key={item.label} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 shadow-2xs">
            <div className="flex justify-between items-center text-xs font-mono mb-2">
              <span className="text-slate-700 font-medium">{item.label}</span>
              <span className="font-bold text-slate-900">{item.percent}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-200/80 overflow-hidden border border-slate-200">
              <div
                className={`h-full ${item.color} rounded-full transition-all duration-500`}
                style={{ width: `${item.percent}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
};
export default ProjectHealth;
