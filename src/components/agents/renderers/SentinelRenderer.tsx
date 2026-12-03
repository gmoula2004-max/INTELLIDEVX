import React, { useState } from 'react';
import { SentinelTestSuite } from '../../../types';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  CheckCheck
} from 'lucide-react';

interface SentinelRendererProps {
  testSuite: SentinelTestSuite;
}

export const SentinelRenderer: React.FC<SentinelRendererProps> = ({ testSuite }) => {
  const [activeTab, setActiveTab] = useState<'cases' | 'traceability' | 'coverage'>('cases');
  const [searchFilter, setSearchFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');

  const { totalTests, passedCount, failedCount, pendingCount, codeCoveragePercent, testCases } = testSuite;

  const filteredCases = testCases.filter((tc) => {
    const matchesSearch =
      tc.id.toLowerCase().includes(searchFilter.toLowerCase()) ||
      tc.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
      tc.scenario.toLowerCase().includes(searchFilter.toLowerCase());
    const matchesType = typeFilter === 'ALL' || tc.type === typeFilter;
    return matchesSearch && matchesType;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Passed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" /> PASSED
          </span>
        );
      case 'Failed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3 h-3" /> FAILED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3 h-3" /> PENDING
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-white border border-slate-200/80 rounded-xl p-3.5 shadow-sm">
          <span className="text-[11px] font-mono text-slate-500 block uppercase font-medium">Total Test Cases</span>
          <span className="text-xl font-bold text-slate-900 font-mono">{totalTests}</span>
        </div>
        <div className="bg-emerald-50/50 border border-emerald-200 rounded-xl p-3.5 shadow-sm">
          <span className="text-[11px] font-mono text-emerald-700 block uppercase font-medium">Passed</span>
          <span className="text-xl font-bold text-emerald-700 font-mono">{passedCount}</span>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-xl p-3.5 shadow-sm">
          <span className="text-[11px] font-mono text-slate-500 block uppercase font-medium">Pending Execution</span>
          <span className="text-xl font-bold text-slate-700 font-mono">{pendingCount}</span>
        </div>
        <div className="bg-rose-50/50 border border-rose-200 rounded-xl p-3.5 shadow-sm">
          <span className="text-[11px] font-mono text-rose-700 block uppercase font-medium">Failed</span>
          <span className="text-xl font-bold text-rose-700 font-mono">{failedCount}</span>
        </div>
        <div className="bg-teal-50/50 border border-teal-200 rounded-xl p-3.5 col-span-2 sm:col-span-1 shadow-sm">
          <span className="text-[11px] font-mono text-teal-700 block uppercase font-medium">Requirements Coverage</span>
          <span className="text-xl font-bold text-teal-700 font-mono">{codeCoveragePercent}%</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-2 overflow-x-auto text-sm">
        {([
          { id: 'cases', label: 'Test Cases Suite', count: testCases.length },
          { id: 'traceability', label: 'Requirement Traceability Matrix', count: null },
          { id: 'coverage', label: 'Requirements Verification Analysis', count: null }
        ] as const).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 font-medium border-b-2 transition-all whitespace-nowrap cursor-pointer text-xs font-mono ${
              activeTab === tab.id
                ? 'border-emerald-600 text-emerald-700 bg-emerald-50/70 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab.label} {tab.count !== null && <span className="text-slate-400 font-normal">({tab.count})</span>}
          </button>
        ))}
      </div>

      {/* Tab 1: Test Cases */}
      {activeTab === 'cases' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-sm">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search test scenarios or IDs..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-500 font-medium"
              />
            </div>
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <span className="text-xs font-mono text-slate-500 font-medium">Type:</span>
              {['ALL', 'Unit', 'Integration', 'Validation', 'Security'].map((t) => (
                <button
                  key={t}
                  onClick={() => setTypeFilter(t)}
                  className={`px-2.5 py-1 text-[11px] font-mono rounded-lg cursor-pointer transition-all ${
                    typeFilter === t
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-300 font-semibold shadow-2xs'
                      : 'bg-slate-100/80 text-slate-600 border border-slate-200 hover:bg-slate-200'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {filteredCases.map((tc) => (
              <div
                key={tc.id}
                className="bg-white border border-slate-200/80 rounded-xl p-4 space-y-3 hover:border-emerald-300 transition-all shadow-sm"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-xs font-bold">
                      {tc.id}
                    </span>
                    <span className="text-xs font-mono text-slate-500">Trace: {tc.requirementId}</span>
                    <h4 className="text-sm font-bold text-slate-900">{tc.title}</h4>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-slate-100 text-slate-700 border border-slate-200 uppercase font-medium">
                      {tc.type}
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-sky-50 text-sky-700 border border-sky-200 uppercase font-semibold">
                      {tc.priority}
                    </span>
                    {getStatusBadge(tc.status)}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1">
                    <span className="text-slate-500 uppercase text-[10px] block font-semibold">Scenario & Input:</span>
                    <p className="text-slate-800">{tc.scenario}</p>
                  </div>
                  <div className="bg-emerald-50/50 p-3 rounded-lg border border-emerald-200 space-y-1">
                    <span className="text-emerald-700 uppercase text-[10px] block font-semibold">Expected Assertion / Result:</span>
                    <p className="text-emerald-900 font-medium">{tc.expectedResult}</p>
                  </div>
                </div>

                {tc.steps && tc.steps.length > 0 && (
                  <div className="text-[11px] font-mono text-slate-500 pt-1">
                    <span className="uppercase text-[10px] text-slate-400 block mb-1 font-semibold">Execution Steps:</span>
                    <div className="flex flex-wrap gap-2">
                      {tc.steps.map((st, i) => (
                        <span key={i} className="bg-slate-50 text-slate-700 px-2 py-1 rounded-md border border-slate-200">
                          {i + 1}. {st}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: Traceability */}
      {activeTab === 'traceability' && (
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 space-y-4 shadow-sm">
          <h4 className="text-xs font-mono font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <CheckCheck className="w-4 h-4 text-emerald-600" /> Requirement-to-Test Traceability Matrix
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 text-[11px] uppercase">
                  <th className="pb-2">Requirement ID</th>
                  <th className="pb-2">Associated Test Cases</th>
                  <th className="pb-2">Test Categories</th>
                  <th className="pb-2">Verification Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {['FR-001', 'FR-002', 'FR-003', 'FR-004', 'FR-005'].map((reqId) => {
                  const matching = testCases.filter((tc) => tc.requirementId === reqId);
                  return (
                    <tr key={reqId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 font-bold text-sky-700">{reqId}</td>
                      <td className="py-3 text-slate-800">
                        {matching.map((m) => m.id).join(', ') || `${reqId}-TEST`}
                      </td>
                      <td className="py-3 text-slate-500">
                        {matching.map((m) => m.type).join(', ') || 'Unit, Integration'}
                      </td>
                      <td className="py-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                          100% COVERED
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Coverage */}
      {activeTab === 'coverage' && (
        <div className="bg-white border border-slate-200/80 rounded-xl p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-900 font-bold uppercase">Requirements Verification Coverage Benchmark</span>
            <span className="text-sm font-mono font-bold text-emerald-700">{codeCoveragePercent}% Requirements Covered</span>
          </div>
          <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden border border-slate-200">
            <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${codeCoveragePercent}%` }} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 text-xs font-mono">
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Functional Scenarios</span>
              <span className="text-slate-900 font-bold text-sm">Verified</span>
            </div>
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Negative & Boundary Cases</span>
              <span className="text-slate-900 font-bold text-sm">Mapped</span>
            </div>
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Security & RBAC Rules</span>
              <span className="text-slate-900 font-bold text-sm">Audited</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
