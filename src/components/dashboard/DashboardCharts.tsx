import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';
import { ShieldCheck, Activity } from 'lucide-react';
import { Badge } from '../common/Badge';

const qualityTrendData = [
  { stage: 'Draft Brief', clarity: 62, testability: 55, overall: 58 },
  { stage: 'NLP Extraction', clarity: 74, testability: 68, overall: 71 },
  { stage: 'Ambiguity Audit', clarity: 83, testability: 79, overall: 81 },
  { stage: 'SLA Rewrites', clarity: 91, testability: 86, overall: 87 },
  { stage: 'Baseline', clarity: 94, testability: 89, overall: 91 }
];

const agentActivityData = [
  { agent: 'Ada', tasks: 18, label: 'Ada (Business Analyst Agent)' },
  { agent: 'Iris', tasks: 12, label: 'Iris (Requirement Quality Agent)' },
  { agent: 'Atlas', tasks: 9, label: 'Atlas (Software Architect Agent)' },
  { agent: 'Nova', tasks: 7, label: 'Nova (Database Design Agent)' },
  { agent: 'Flux', tasks: 10, label: 'Flux (API Design Agent)' },
  { agent: 'Sentinel', tasks: 12, label: 'Sentinel (Security Review Agent)' },
  { agent: 'QA Engine', tasks: 32, label: 'QA Engine (Deterministic)' },
  { agent: 'Orion', tasks: 14, label: 'Orion (Project Manager Agent)' }
];

export const DashboardCharts: React.FC = () => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Chart 1: Requirement Quality Trend */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4.5 shadow-xs">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-xs font-mono uppercase font-bold text-slate-900">
                Requirement Quality Trend
              </h3>
            </div>
          </div>
          <Badge variant="emerald" size="xs">
            +33% Improvement
          </Badge>
        </div>

        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={qualityTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="qualityGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="clarityGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366F1" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#6366F1" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="stage" stroke="#64748B" fontSize={10} tickLine={false} />
              <YAxis stroke="#64748B" fontSize={10} tickLine={false} domain={[40, 100]} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E2E8F0',
                  borderRadius: '12px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                  fontSize: '11px',
                  color: '#0F172A'
                }}
              />
              <Area
                type="monotone"
                dataKey="overall"
                name="Overall Quality"
                stroke="#10B981"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#qualityGrad)"
              />
              <Area
                type="monotone"
                dataKey="clarity"
                name="Clarity Score"
                stroke="#6366F1"
                strokeWidth={1.5}
                fillOpacity={1}
                fill="url(#clarityGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: Agent Activity Output */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4.5 shadow-xs">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center">
              <Activity className="w-4 h-4 text-indigo-600" />
            </div>
            <div>
              <h3 className="text-xs font-mono uppercase font-bold text-slate-900">
                Agent Workload & Output
              </h3>
            </div>
          </div>
          <Badge variant="purple" size="xs">
            102 Total Tasks
          </Badge>
        </div>

        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={agentActivityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="agent" stroke="#64748B" fontSize={10} tickLine={false} />
              <YAxis stroke="#64748B" fontSize={10} tickLine={false} />
              <Tooltip
                formatter={(value, _name, item) => [
                  `${value ?? 0} artifacts/tasks`,
                  (item?.payload as { label?: string } | undefined)?.label ?? ''
                ]}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E2E8F0',
                  borderRadius: '12px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                  fontSize: '11px',
                  color: '#0F172A'
                }}
              />
              <Bar dataKey="tasks" fill="#6366F1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
