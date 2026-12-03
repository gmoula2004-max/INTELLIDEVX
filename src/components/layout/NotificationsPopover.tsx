import React, { useState } from 'react';
import { Bell, Activity } from 'lucide-react';
import { useProjectContext } from '../../context/projectContextDef';
import { AGENT_CONFIGS } from '../../config/agentConfig';
import { Link } from 'react-router-dom';

export const NotificationsPopover: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { activeState } = useProjectContext();

  const activities = activeState.agentActivities.slice(0, 6);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-all cursor-pointer shadow-xs"
        title="Agent Notifications"
      >
        <Bell className="w-4 h-4" />
        {activities.length > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-sky-500 animate-pulse" />
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-slate-200 shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150 font-mono text-xs">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-sky-500" />
                <span className="text-xs font-bold text-slate-900">Agent Execution Stream</span>
              </div>
              <span className="text-[10px] font-mono text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                SOURCE: SIMULATED
              </span>
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
              {activities.length > 0 ? (
                activities.map((act) => {
                  const cfg = AGENT_CONFIGS[act.agentId];
                  return (
                    <Link
                      key={act.id}
                      to={cfg?.route || '/activity'}
                      onClick={() => setIsOpen(false)}
                      className="flex items-start gap-3 p-3 hover:bg-slate-50 transition-colors group text-left"
                    >
                      <div className="mt-0.5 shrink-0">
                        <div
                          className="w-5 h-5 rounded flex items-center justify-center font-bold text-[10px]"
                          style={{
                            backgroundColor: `${cfg?.color || '#38bdf8'}15`,
                            color: cfg?.color || '#38bdf8',
                            border: `1px solid ${cfg?.color || '#38bdf8'}30`
                          }}
                        >
                          {act.agentName.substring(0, 2).toUpperCase()}
                        </div>
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-semibold text-slate-900 group-hover:text-sky-600 transition-colors">
                            {act.agentName} ({act.agentRole})
                          </span>
                          <span className="text-[10px] text-slate-400">{act.timestamp}</span>
                        </div>
                        <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                          {act.detail}
                        </p>
                      </div>
                    </Link>
                  );
                })
              ) : (
                <div className="p-6 text-center text-slate-400 text-xs">
                  No activity logs recorded yet. Run the SDLC agent pipeline to start.
                </div>
              )}
            </div>

            <div className="p-2.5 border-t border-slate-100 bg-slate-50 text-center">
              <Link
                to="/activity"
                onClick={() => setIsOpen(false)}
                className="text-xs font-semibold text-sky-600 hover:underline transition-colors block py-1 font-mono"
              >
                View Full Activity Audit Log →
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
