import React from 'react';
import { Link } from 'react-router-dom';
import { SidebarItem } from './SidebarItem';
import { NAVIGATION_SECTIONS } from '../../config/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface SidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onItemClick?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isCollapsed,
  onToggleCollapse,
  onItemClick
}) => {

  return (
    <aside
      className={`h-screen sticky top-0 bg-[#0B132B] border-r border-[#1E293B]/80 flex flex-col transition-all duration-300 z-40 select-none ${
        isCollapsed ? 'w-16' : 'w-60'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#1E293B]/80 shrink-0">
        <Link to="/dashboard" className="flex items-center gap-3 group min-w-0">
          {/* Glowing Purple Logo Box */}
          <div className="relative flex items-center justify-center w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 via-purple-600 to-pink-500 shadow-md shadow-purple-500/30 group-hover:scale-105 transition-all shrink-0">
            <span className="text-white font-black text-sm font-sans tracking-tighter">X</span>
          </div>

          {!isCollapsed && (
            <div className="min-w-0">
              <div className="flex items-center gap-1 leading-none">
                <span className="font-extrabold text-base text-white tracking-tight">
                  IntelliDev<span className="text-[#38BDF8]">X</span>
                </span>
              </div>
              <p className="text-[10px] text-slate-400 truncate mt-1 font-medium tracking-tight">
                Build Smarter. With AI Agents.
              </p>
            </div>
          )}
        </Link>

        {/* Collapse button */}
        <button
          onClick={onToggleCollapse}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation Links Scroll Container */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-4 scrollbar-thin">
        {NAVIGATION_SECTIONS.map((section) => (
          <div key={section.title}>
            {!isCollapsed && section.title && (
              <div className="px-3 mb-1.5 text-[10px] uppercase tracking-wider font-bold text-slate-400/90 font-mono">
                {section.title}
              </div>
            )}
            <div className="space-y-1">
              {section.items.map((item) => (
                <SidebarItem
                  key={item.id}
                  item={item}
                  isCollapsed={isCollapsed}
                  onClick={onItemClick}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
};
