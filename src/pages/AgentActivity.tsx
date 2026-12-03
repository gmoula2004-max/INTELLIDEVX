import React, { useState } from 'react';
import { useProjectContext } from '../context/projectContextDef';
import { AGENT_CONFIGS, ORDERED_AGENTS } from '../config/agentConfig';
import {
  Activity,
  Search
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const AgentActivityPage: React.FC = () => {
  const { activeState } = useProjectContext();

  const [agentFilter, setAgentFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sourceFilter, setSourceFilter] = useState<string>('ALL');
  const [runFilter, setRunFilter] = useState<string>('ALL');
  const [searchFilter, setSearchFilter] = useState('');

  const activities = activeState.agentActivities;

  // Extract unique run IDs
  const uniqueRunIds = Array.from(
    new Set(activities.map((a) => a.workflowRunId).filter(Boolean))
  ) as string[];

  const filteredActivities = activities.filter((act) => {
    const matchesSearch =
      act.agentName.toLowerCase().includes(searchFilter.toLowerCase()) ||
      act.task.toLowerCase().includes(searchFilter.toLowerCase()) ||
      act.detail.toLowerCase().includes(searchFilter.toLowerCase()) ||
      (act.workflowRunId && act.workflowRunId.toLowerCase().includes(searchFilter.toLowerCase()));
    const matchesAgent = agentFilter === 'ALL' || act.agentId === agentFilter;
    const matchesStatus = statusFilter === 'ALL' || act.status === statusFilter;
    const matchesSource = sourceFilter === 'ALL' || act.source === sourceFilter;
    const matchesRun = runFilter === 'ALL' || act.workflowRunId === runFilter;
    return matchesSearch && matchesAgent && matchesStatus && matchesSource && matchesRun;
  });

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shadow-xs">
              <Activity className="w-4 h-4" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Agent Execution & Activity Log</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-sky-50 text-sky-700 border border-sky-200 font-bold">
              {activities.length} LOGS
            </span>
            {uniqueRunIds.length > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-purple-50 text-purple-700 border border-purple-200 font-bold">
                {uniqueRunIds.length} WORKFLOW RUNS
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 mt-1">
            API-backed activity audit trail recording all 8 agent reasoning steps, execution durations, and artifact synthesis events.
          </p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3 shadow-xs">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search activity records, tasks, run IDs..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 font-mono focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto font-mono text-xs">
            {uniqueRunIds.length > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 font-semibold">Run ID:</span>
                <select
                  value={runFilter}
                  onChange={(e) => setRunFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-slate-700 focus:outline-none"
                >
                  <option value="ALL">All Runs</option>
                  {uniqueRunIds.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-semibold">Agent:</span>
              <select
                value={agentFilter}
                onChange={(e) => setAgentFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-slate-700 focus:outline-none"
              >
                <option value="ALL">All Agents</option>
                {ORDERED_AGENTS.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-semibold">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-slate-700 focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="completed">Completed</option>
                <option value="running">Running</option>
                <option value="failed">Failed</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-semibold">Source:</span>
              <select
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-slate-700 focus:outline-none"
              >
                <option value="ALL">All Sources</option>
                <option value="simulated">SIMULATED</option>
                <option value="real_llm">REAL_LLM (Future)</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Activity Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 text-[11px] uppercase font-bold">
                <th className="p-3.5">Run ID</th>
                <th className="p-3.5">Timestamp</th>
                <th className="p-3.5">Agent</th>
                <th className="p-3.5">Task Description</th>
                <th className="p-3.5">Detail / Result</th>
                <th className="p-3.5">Duration</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredActivities.length > 0 ? (
                filteredActivities.map((act) => {
                  const cfg = AGENT_CONFIGS[act.agentId];
                  return (
                    <tr key={act.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded-md text-[10px] bg-sky-50 text-sky-700 border border-sky-200 font-mono font-bold">
                          {act.workflowRunId || 'RUN-INITIAL'}
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-400">{act.timestamp}</td>
                      <td className="p-3.5">
                        <Link
                          to={cfg ? cfg.route : '/dashboard'}
                          className="font-bold hover:underline flex items-center gap-1.5"
                          style={{ color: cfg?.color || '#0284C7' }}
                        >
                          <span
                            className="w-2 h-2 rounded-full inline-block"
                            style={{ backgroundColor: cfg?.color || '#0284C7' }}
                          />
                          {act.agentName}
                        </Link>
                      </td>
                      <td className="p-3.5 text-slate-900 font-bold">{act.task}</td>
                      <td className="p-3.5 text-slate-600 max-w-md truncate">{act.detail}</td>
                      <td className="p-3.5 text-slate-500">{(act.durationMs / 1000).toFixed(2)}s</td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold uppercase">
                          {act.status}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded text-[10px] bg-slate-100 text-slate-600 border border-slate-200 font-semibold">
                          {act.source.toUpperCase()}
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400">
                    No matching activity records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
