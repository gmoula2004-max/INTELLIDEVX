import React from 'react';
import { Card } from '../common/Card';
import { Link } from 'react-router-dom';
import { ArrowRight, Cpu, Layers } from 'lucide-react';
import { useProject } from '../../hooks/useProject';
import { storageService } from '../../services/projectStorageService';

export const DashboardWorkSplit: React.FC = () => {
  const { activeProject } = useProject();
  const reqBundle = storageService.getRequirements(activeProject?.id);
  const sampleReqs = reqBundle.functional.slice(0, 6);

  const agentNodes = [
    {
      callSign: 'Ada',
      role: 'Business Analyst Agent',
      action: 'Extracted 18 Functional Specifications',
      status: 'Completed',
      isLive: false,
      symbol: '✓',
      symbolColor: 'text-[#27A644]',
      time: '2m ago'
    },
    {
      callSign: 'Iris',
      role: 'Requirement Quality Agent',
      action: 'Detected 4 ambiguity issues & suggested rewrites',
      status: 'Live Audited',
      isLive: true,
      symbol: '✓',
      symbolColor: 'text-[#4B9FE1]',
      time: '5m ago'
    },
    {
      callSign: 'Atlas',
      role: 'Software Architect Agent',
      action: 'Synthesized System Architecture Blueprint',
      status: 'Completed',
      isLive: false,
      symbol: '✓',
      symbolColor: 'text-[#27A644]',
      time: '8m ago'
    },
    {
      callSign: 'Nova',
      role: 'Database Design Agent',
      action: 'Formulated 9-Table 3NF Relational Schema',
      status: 'Completed',
      isLive: false,
      symbol: '✓',
      symbolColor: 'text-[#27A644]',
      time: '12m ago'
    },
    {
      callSign: 'Flux',
      role: 'API Design Agent',
      action: 'Synthesized 10 REST Endpoints & OpenAPI 3.1',
      status: 'Completed',
      isLive: false,
      symbol: '✓',
      symbolColor: 'text-[#27A644]',
      time: '15m ago'
    },
    {
      callSign: 'Sentinel',
      role: 'Security Review Agent',
      action: 'Static STRIDE threat model & posture analysis',
      status: 'Completed',
      isLive: false,
      symbol: '✓',
      symbolColor: 'text-[#27A644]',
      time: 'Just now'
    },
    {
      callSign: 'QA Engine',
      role: 'Deterministic QA Engine',
      action: 'Synthesizing test-case specifications and deterministic validation rules',
      status: 'Processing',
      isLive: false,
      symbol: '◉',
      symbolColor: 'text-[#4B9FE1] animate-pulse',
      time: 'Just now'
    },
    {
      callSign: 'Orion',
      role: 'Project Manager Agent',
      action: '4-Sprint Agile Roadmap (142 Story Points) Queued',
      status: 'Queued',
      isLive: false,
      symbol: '○',
      symbolColor: 'text-[#8A8F98]',
      time: 'Pending'
    }
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left: Requirements Work Table (7 cols) */}
      <Card variant="default" className="lg:col-span-7 p-4 sm:p-5 flex flex-col justify-between bg-white border border-slate-200/80 shadow-sm rounded-xl">
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 mb-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-sky-50 text-sky-600 border border-sky-200 shadow-xs">
                <Layers className="w-4 h-4" />
              </div>
              <h3 className="text-xs font-mono uppercase font-bold text-slate-900">
                Tracked Requirements
              </h3>
            </div>
            <Link
              to="/requirements"
              className="text-xs text-indigo-600 hover:text-indigo-800 font-mono flex items-center gap-1 font-semibold"
            >
              <span>View All ({reqBundle.functional.length})</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] font-mono uppercase text-slate-500">
                  <th className="py-2 px-2">ID</th>
                  <th className="py-2 px-2">Requirement</th>
                  <th className="py-2 px-2">Priority</th>
                  <th className="py-2 px-2 text-right">Quality</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sampleReqs.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-2 font-mono text-[11px] font-bold text-sky-700">
                      {req.id}
                    </td>
                    <td className="py-2.5 px-2 font-medium text-slate-900 max-w-xs truncate">
                      {req.title}
                    </td>
                    <td className="py-2.5 px-2">
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-md border font-semibold ${
                          req.priority === 'High' || req.priority === 'Critical'
                            ? 'text-rose-700 bg-rose-50 border-rose-200'
                            : req.priority === 'Medium'
                            ? 'text-amber-700 bg-amber-50 border-amber-200'
                            : 'text-slate-600 bg-slate-100 border-slate-200'
                        }`}
                      >
                        {req.priority}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono text-[11px] font-bold text-emerald-700">
                      {req.qualityScore}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-200/80 mt-3 flex items-center justify-between text-[11px] text-slate-500 font-mono">
          <span>Specification: IEEE-830-Style SRS</span>
          <Link to="/requirements/quality" className="text-indigo-600 hover:text-indigo-800 font-semibold">
            Inspect Quality Analysis →
          </Link>
        </div>
      </Card>

      {/* Right: Agent Monitoring Console (5 cols) */}
      <Card variant="default" className="lg:col-span-5 p-4 sm:p-5 flex flex-col justify-between bg-white border border-slate-200/80 shadow-sm rounded-xl">
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 mb-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-200 shadow-xs">
                <Cpu className="w-4 h-4" />
              </div>
              <h3 className="text-xs font-mono uppercase font-bold text-slate-900">
                Recent Agent Activity
              </h3>
            </div>
            <div className="flex items-center gap-1.5 font-mono text-[10px]">
              <span className="text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200 font-medium">
                Iris — Live
              </span>
              <span className="text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200 font-medium">
                Simulated
              </span>
            </div>
          </div>

          <div className="space-y-2">
            {agentNodes.map((node) => (
              <div
                key={node.callSign}
                className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-200/80 flex items-center justify-between text-xs hover:bg-white hover:border-indigo-200 transition-all shadow-xs"
              >
                <div className="min-w-0 pr-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`font-mono font-bold text-xs ${node.symbolColor}`}>
                      {node.symbol}
                    </span>
                    <strong className="font-bold text-slate-900 font-sans">
                      {node.callSign}
                    </strong>
                    <span className="text-[10px] text-slate-500 font-mono">
                      ({node.role})
                    </span>
                    {node.isLive ? (
                      <span className="text-[9px] font-mono text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200 font-medium">
                        Live
                      </span>
                    ) : (
                      <span className="text-[9px] font-mono text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200 font-medium">
                        Simulated
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-600 truncate mt-0.5 font-sans">
                    {node.action}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-[10px] font-mono text-slate-400 block">
                    {node.time}
                  </span>
                  <span className={`text-[10px] font-mono font-semibold ${node.symbolColor}`}>
                    {node.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-200/80 mt-3 flex items-center justify-between text-[11px] text-slate-500 font-mono">
          <span>8 of 8 Agents Active</span>
          <Link to="/orchestrator" className="text-indigo-600 hover:text-indigo-800 font-semibold">
            Orchestration Pipeline →
          </Link>
        </div>
      </Card>
    </div>
  );
};
