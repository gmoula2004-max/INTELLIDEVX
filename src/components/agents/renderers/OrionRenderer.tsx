import React, { useState } from 'react';
import { OrionProjectPlan } from '../../../types';

interface OrionRendererProps {
  projectPlan: OrionProjectPlan;
}

export const OrionRenderer: React.FC<OrionRendererProps> = ({ projectPlan }) => {
  const [activeTab, setActiveTab] = useState<'sprints' | 'tasks' | 'risks' | 'timeline'>('sprints');
  const [selectedSprintId, setSelectedSprintId] = useState<string>(
    projectPlan.sprints[0]?.id || 'SPRINT-1'
  );

  const { timelineWeeks, totalSprints, totalStoryPoints, sprints, risks } = projectPlan;

  const selectedSprint = sprints.find((s) => s.id === selectedSprintId) || sprints[0];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Done':
        return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">DONE</span>;
      case 'In Progress':
        return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">IN PROGRESS</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-neutral-800 text-neutral-300 border border-neutral-700">TO DO</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-mono text-slate-500 block uppercase font-bold">Estimated Timeline</span>
          <span className="text-2xl font-black text-slate-900 font-mono mt-0.5 block">{timelineWeeks} Weeks</span>
        </div>
        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-mono text-amber-700 block uppercase font-bold">Agile Sprints</span>
          <span className="text-2xl font-black text-amber-950 font-mono mt-0.5 block">{totalSprints} Sprints</span>
        </div>
        <div className="bg-sky-50/70 border border-sky-200 rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-mono text-sky-700 block uppercase font-bold">Total Story Points</span>
          <span className="text-2xl font-black text-sky-950 font-mono mt-0.5 block">{totalStoryPoints} Points</span>
        </div>
        <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-mono text-rose-700 block uppercase font-bold">Identified Risks</span>
          <span className="text-2xl font-black text-rose-950 font-mono mt-0.5 block">{risks.length} Items</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-2 overflow-x-auto text-sm">
        {([
          { id: 'sprints', label: 'Sprint Roadmap & Backlog', count: sprints.length },
          { id: 'tasks', label: 'All Tasks Breakdown (WBS)', count: sprints.flatMap(s => s.tasks).length },
          { id: 'risks', label: 'Delivery Risk Matrix', count: risks.length },
          { id: 'timeline', label: 'Release Milestones', count: null }
        ] as const).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 font-bold border-b-2 transition-all whitespace-nowrap cursor-pointer text-xs font-mono ${
              activeTab === tab.id
                ? 'border-amber-500 text-amber-800 bg-amber-50/70 rounded-t-lg'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab.label} {tab.count !== null && <span className="text-slate-400 font-normal">({tab.count})</span>}
          </button>
        ))}
      </div>

      {/* Tab 1: Sprints */}
      {activeTab === 'sprints' && selectedSprint && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="space-y-2">
            <span className="text-xs font-mono text-slate-500 uppercase block mb-2 font-bold">Select Sprint:</span>
            {sprints.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelectedSprintId(s.id)}
                className={`w-full text-left p-3.5 rounded-xl border font-mono text-xs transition-all flex flex-col gap-1 cursor-pointer shadow-xs ${
                  selectedSprintId === s.id
                    ? 'bg-amber-50 border-amber-300 ring-2 ring-amber-500/15 text-amber-950 font-bold'
                    : 'bg-white border-slate-200/90 text-slate-600 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-black text-slate-900">{s.id}</span>
                  <span className="text-[10px] text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-200 font-bold">{s.totalStoryPoints} pts</span>
                </div>
                <span className="text-[11px] text-slate-600 truncate mt-0.5">{s.name}</span>
              </button>
            ))}
          </div>

          <div className="lg:col-span-3 bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-3 gap-2">
              <div>
                <h4 className="text-base font-bold text-slate-900 font-mono">{selectedSprint.name}</h4>
                <p className="text-xs text-slate-500 font-mono mt-0.5">Goal: {selectedSprint.goal}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-xs font-mono text-slate-700 font-semibold">
                  Duration: {selectedSprint.durationWeeks} Weeks
                </span>
                <span className="px-2.5 py-1 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-xs font-mono font-bold">
                  {selectedSprint.totalStoryPoints} SP
                </span>
              </div>
            </div>

            <div className="space-y-3">
              {selectedSprint.tasks.map((task) => (
                <div
                  key={task.id}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-amber-700 font-bold">{task.id}</span>
                      <h5 className="font-bold text-slate-900">{task.title}</h5>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-slate-500">
                      <span>Assignee: <strong className="text-slate-800">{task.role}</strong></span>
                      <span>Effort: <strong className="text-slate-800">{task.effortHours} hrs</strong></span>
                      <span>Story Points: <strong className="text-sky-700">{task.storyPoints}</strong></span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <span className="px-2 py-0.5 rounded-md text-[10px] bg-white text-slate-700 border border-slate-200 font-semibold shadow-xs">
                      {task.priority}
                    </span>
                    {getStatusBadge(task.status)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: All Tasks */}
      {activeTab === 'tasks' && (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4 shadow-xs">
          <h4 className="text-xs font-mono font-bold text-slate-800 uppercase tracking-wider">
            Consolidated Work Breakdown Structure (WBS)
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 text-[11px] uppercase font-bold">
                  <th className="pb-2">Task ID</th>
                  <th className="pb-2">Sprint</th>
                  <th className="pb-2">Title</th>
                  <th className="pb-2">Role</th>
                  <th className="pb-2">Hours</th>
                  <th className="pb-2">SP</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sprints.flatMap(s => s.tasks).map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 font-bold text-amber-700">{t.id}</td>
                    <td className="py-2.5 text-slate-500 font-semibold">{t.sprintId}</td>
                    <td className="py-2.5 text-slate-900 font-semibold">{t.title}</td>
                    <td className="py-2.5 text-slate-600">{t.role}</td>
                    <td className="py-2.5 text-slate-500">{t.effortHours}h</td>
                    <td className="py-2.5 text-sky-700 font-bold">{t.storyPoints}</td>
                    <td className="py-2.5">{getStatusBadge(t.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Risks */}
      {activeTab === 'risks' && (
        <div className="space-y-3">
          {risks.map((risk) => (
            <div key={risk.id} className="bg-white border border-rose-200/80 rounded-2xl p-4 space-y-3 font-mono text-xs shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 font-bold">
                    {risk.id}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-semibold">
                    {risk.category}
                  </span>
                  <h4 className="text-sm font-bold text-slate-900">{risk.title}</h4>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-500">Prob: <strong className="text-amber-700">{risk.probability}</strong></span>
                  <span className="text-[11px] text-slate-500">Impact: <strong className="text-rose-700">{risk.impact}</strong></span>
                </div>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
                <span className="text-emerald-700 text-[10px] uppercase font-bold block">Mitigation Strategy:</span>
                <p className="text-slate-700 leading-relaxed">{risk.mitigationStrategy}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 4: Timeline */}
      {activeTab === 'timeline' && (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-6 shadow-xs">
          <h4 className="text-xs font-mono font-bold text-slate-800 uppercase tracking-wider">
            Agile Delivery Timeline & Milestones
          </h4>
          <div className="relative border-l-2 border-amber-200 ml-4 pl-6 space-y-6 font-mono text-xs">
            {sprints.map((s, idx) => (
              <div key={s.id} className="relative space-y-1.5">
                <div className="absolute -left-[31px] top-0 w-3.5 h-3.5 rounded-full bg-amber-500 border-4 border-white shadow-xs" />
                <div className="flex items-center gap-2">
                  <span className="text-amber-700 font-bold">Week {idx * 2 + 1} - Week {idx * 2 + 2}</span>
                  <span className="text-slate-900 font-bold">{s.name}</span>
                </div>
                <p className="text-slate-500">{s.goal}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
