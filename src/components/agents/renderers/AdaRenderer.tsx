import React, { useState } from 'react';
import { AdaRequirementsBundle } from '../../../types';
import {
  Users,
  Target,
  Shield,
  CheckCircle,
  Search
} from 'lucide-react';

interface AdaRendererProps {
  requirements: AdaRequirementsBundle;
}

export const AdaRenderer: React.FC<AdaRendererProps> = ({ requirements }) => {
  const [activeTab, setActiveTab] = useState<'functional' | 'nonFunctional' | 'stories' | 'rules' | 'scope' | 'actors'>('functional');
  const [searchFilter, setSearchFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');

  const filteredFunctional = requirements.functional.filter((req) => {
    const matchesSearch =
      req.id.toLowerCase().includes(searchFilter.toLowerCase()) ||
      req.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
      req.statement.toLowerCase().includes(searchFilter.toLowerCase());
    const matchesPriority = priorityFilter === 'ALL' || req.priority === priorityFilter;
    return matchesSearch && matchesPriority;
  });

  return (
    <div className="space-y-6">
      {/* Metrics Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-sky-50/70 border border-sky-200 rounded-2xl p-3.5 shadow-xs">
          <span className="text-[11px] font-mono font-bold text-sky-700 block uppercase tracking-wider">Functional Reqs</span>
          <span className="text-2xl font-black text-sky-950 font-mono mt-1 block">{requirements.functional.length}</span>
        </div>
        <div className="bg-teal-50/70 border border-teal-200 rounded-2xl p-3.5 shadow-xs">
          <span className="text-[11px] font-mono font-bold text-teal-700 block uppercase tracking-wider">Non-Functional SLAs</span>
          <span className="text-2xl font-black text-teal-950 font-mono mt-1 block">{requirements.nonFunctional.length}</span>
        </div>
        <div className="bg-violet-50/70 border border-violet-200 rounded-2xl p-3.5 shadow-xs">
          <span className="text-[11px] font-mono font-bold text-violet-700 block uppercase tracking-wider">Actors / Personas</span>
          <span className="text-2xl font-black text-violet-950 font-mono mt-1 block">{requirements.actors.length}</span>
        </div>
        <div className="bg-fuchsia-50/70 border border-fuchsia-200 rounded-2xl p-3.5 shadow-xs">
          <span className="text-[11px] font-mono font-bold text-fuchsia-700 block uppercase tracking-wider">User Stories</span>
          <span className="text-2xl font-black text-fuchsia-950 font-mono mt-1 block">{requirements.userStories.length}</span>
        </div>
        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-3.5 shadow-xs">
          <span className="text-[11px] font-mono font-bold text-amber-700 block uppercase tracking-wider">Business Rules</span>
          <span className="text-2xl font-black text-amber-950 font-mono mt-1 block">{requirements.businessRules.length}</span>
        </div>
        <div className="bg-orange-50/70 border border-orange-200 rounded-2xl p-3.5 shadow-xs">
          <span className="text-[11px] font-mono font-bold text-orange-700 block uppercase tracking-wider">Extracted Entities</span>
          <span className="text-2xl font-black text-orange-950 font-mono mt-1 block">{requirements.extractedConcepts.length}</span>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-slate-200 gap-2 overflow-x-auto text-sm">
        {([
          { id: 'functional', label: 'Functional Requirements', count: requirements.functional.length },
          { id: 'nonFunctional', label: 'Non-Functional SLAs', count: requirements.nonFunctional.length },
          { id: 'stories', label: 'User Stories', count: requirements.userStories.length },
          { id: 'rules', label: 'Business Rules', count: requirements.businessRules.length },
          { id: 'scope', label: 'Project Scope & Assumptions', count: null },
          { id: 'actors', label: 'Actors & Personas', count: requirements.actors.length }
        ] as const).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 font-medium border-b-2 transition-all whitespace-nowrap cursor-pointer text-xs font-mono ${
              activeTab === tab.id
                ? 'border-sky-600 text-sky-700 bg-sky-50/60 rounded-t-lg font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            {tab.label} {tab.count !== null && <span className="text-slate-400 font-normal">({tab.count})</span>}
          </button>
        ))}
      </div>

      {/* Tab 1: Functional Requirements */}
      {activeTab === 'functional' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200/90 shadow-xs">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search requirements..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:border-sky-500"
              />
            </div>
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <span className="text-xs font-mono font-bold text-slate-500">Priority:</span>
              {['ALL', 'Critical', 'High', 'Medium', 'Low'].map((p) => (
                <button
                  key={p}
                  onClick={() => setPriorityFilter(p)}
                  className={`px-2.5 py-1 text-[11px] font-mono font-semibold rounded-lg cursor-pointer transition-all ${
                    priorityFilter === p
                      ? 'bg-sky-500 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {filteredFunctional.map((req, reqIdx) => {
              const pillBg = reqIdx % 3 === 0 ? 'bg-rose-50 text-rose-700 border-rose-200' : reqIdx % 3 === 1 ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-sky-50 text-sky-700 border-sky-200';
              return (
                <div
                  key={req.id}
                  className="bg-white border border-slate-200/90 rounded-2xl p-4.5 hover:border-slate-300 shadow-xs hover:shadow-md transition-all space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className={`px-2.5 py-0.5 rounded-lg border font-mono text-xs font-bold ${pillBg}`}>
                        {req.id}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900">{req.title}</h4>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-mono uppercase font-bold bg-rose-50 text-rose-700 border border-rose-200">
                        {req.priority}
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-mono uppercase font-bold bg-amber-50 text-amber-800 border border-amber-200">
                        Complexity: {req.complexity}
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-mono uppercase font-bold bg-emerald-50 text-emerald-800 border border-emerald-300">
                        {req.status}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-200 font-mono">
                    {req.statement}
                  </p>

                  {req.acceptanceCriteria && req.acceptanceCriteria.length > 0 && (
                    <div className="pt-2 border-t border-slate-100">
                      <span className="text-[11px] font-mono text-slate-500 block mb-1.5 font-bold uppercase">
                        Acceptance Criteria:
                      </span>
                      <ul className="space-y-1">
                        {req.acceptanceCriteria.map((ac, idx) => (
                          <li key={idx} className="text-xs text-slate-700 flex items-start gap-2">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-500 mt-0.5 shrink-0" />
                            <span>{ac}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Non-Functional Requirements */}
      {activeTab === 'nonFunctional' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {requirements.nonFunctional.map((nfr) => (
            <div
              key={nfr.id}
              className="bg-white border border-slate-200/90 rounded-2xl p-4.5 shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 font-mono text-xs font-bold">
                  {nfr.id}
                </span>
                <span className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                  {nfr.category}
                </span>
              </div>
              <p className="text-xs text-slate-700 font-mono leading-relaxed">
                {nfr.statement}
              </p>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs font-mono">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Metric:</span>
                  <span className="text-slate-700 font-semibold">{nfr.metric}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Target SLA:</span>
                  <span className="text-emerald-700 font-bold">{nfr.targetValue}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: User Stories */}
      {activeTab === 'stories' && (
        <div className="space-y-3">
          {requirements.userStories.map((us) => (
            <div
              key={us.id}
              className="bg-white border border-slate-200/90 rounded-2xl p-4.5 shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-xs font-bold">
                    {us.id}
                  </span>
                  <span className="text-xs text-slate-500 font-mono">Role: <strong className="text-slate-900">{us.role}</strong></span>
                </div>
                <span className="px-2.5 py-0.5 rounded-md text-xs font-mono font-bold bg-sky-50 text-sky-700 border border-sky-200">
                  {us.storyPoints} Story Points
                </span>
              </div>
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs font-mono space-y-1 text-slate-800">
                <p><span className="text-sky-600 font-bold">As a</span> {us.role},</p>
                <p><span className="text-sky-600 font-bold">I want to</span> {us.goal},</p>
                <p><span className="text-sky-600 font-bold">So that</span> {us.benefit}.</p>
              </div>
              {us.acceptanceCriteria && (
                <div className="text-xs space-y-1">
                  <span className="text-slate-500 text-[10px] font-mono uppercase font-bold block">Acceptance Criteria:</span>
                  {us.acceptanceCriteria.map((ac, i) => (
                    <div key={i} className="text-slate-700 flex items-center gap-1.5 font-mono text-[11px]">
                      <span className="text-emerald-500 font-bold">•</span> {ac}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Tab 4: Business Rules */}
      {activeTab === 'rules' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {requirements.businessRules.map((rule) => (
            <div
              key={rule.id}
              className="bg-white border border-slate-200/90 rounded-2xl p-4.5 shadow-xs space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 font-mono text-xs font-bold">
                  {rule.id}
                </span>
                <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-mono uppercase font-bold ${
                  rule.enforcement === 'Strict' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}>
                  {rule.enforcement}
                </span>
              </div>
              <h5 className="text-xs font-bold text-slate-900">{rule.name}</h5>
              <p className="text-xs text-slate-700 font-mono leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200">
                {rule.description}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Tab 5: Scope & Assumptions */}
      {activeTab === 'scope' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-emerald-200/80 rounded-2xl p-4.5 shadow-xs space-y-3">
            <h4 className="text-xs font-mono font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 text-emerald-600" /> In-Scope Capabilities
            </h4>
            <ul className="space-y-2 text-xs font-mono text-slate-700">
              {requirements.scope.inScope.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2 bg-emerald-50/70 p-2.5 rounded-xl border border-emerald-200">
                  <span className="text-emerald-600 font-bold">+</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white border border-rose-200/80 rounded-2xl p-4.5 shadow-xs space-y-3">
            <h4 className="text-xs font-mono font-bold text-rose-700 uppercase tracking-wider flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-rose-600" /> Out-of-Scope Boundaries
            </h4>
            <ul className="space-y-2 text-xs font-mono text-slate-700">
              {requirements.scope.outOfScope.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2 bg-rose-50/70 p-2.5 rounded-xl border border-rose-200">
                  <span className="text-rose-600 font-bold">−</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white border border-sky-200/80 rounded-2xl p-4.5 shadow-xs space-y-3">
            <h4 className="text-xs font-mono font-bold text-sky-700 uppercase tracking-wider flex items-center gap-1.5">
              <Target className="w-4 h-4 text-sky-600" /> System Assumptions
            </h4>
            <ul className="space-y-2 text-xs font-mono text-slate-700">
              {requirements.scope.assumptions.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2 bg-sky-50/70 p-2.5 rounded-xl border border-sky-200">
                  <span className="text-sky-600 font-bold">~</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Tab 6: Actors */}
      {activeTab === 'actors' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {requirements.actors.map((actor, idx) => (
            <div key={idx} className="bg-white border border-slate-200/90 rounded-2xl p-4.5 shadow-xs flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 font-mono font-bold shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h5 className="text-sm font-bold text-slate-900">{actor}</h5>
                <p className="text-[11px] text-slate-500 font-mono mt-1">Identified stakeholder & system persona</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
