import React from 'react';
import { Breadcrumb } from './Breadcrumb';
import { ProjectSelector } from './ProjectSelector';
import { NotificationsPopover } from './NotificationsPopover';
import { ThemeToggle } from './ThemeToggle';
import { Search, Command, Menu, RotateCcw } from 'lucide-react';
import { useProjectContext } from '../../context/projectContextDef';
import { Link } from 'react-router-dom';

export interface HeaderProps {
  onOpenMobileSidebar?: () => void;
  onOpenCommandPalette?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenMobileSidebar,
  onOpenCommandPalette
}) => {
  const { resetActiveProject, activeState } = useProjectContext();

  return (
    <header className="sticky top-0 z-30 h-14 bg-[#0C0D10]/90 backdrop-blur-md border-b border-[#222328] px-4 sm:px-6 flex items-center justify-between gap-3 transition-colors shadow-xs">
      {/* Left side */}
      <div className="flex items-center gap-3 min-w-0">
        {/* Mobile menu trigger */}
        <button
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1A1B20] transition-colors cursor-pointer shrink-0"
        >
          <Menu className="w-4 h-4" />
        </button>

        {/* Project Selector Dropdown */}
        <div className="hidden sm:block shrink-0">
          <ProjectSelector />
        </div>

        <div className="hidden md:block h-4 w-px bg-[#222328] shrink-0" />

        <div className="min-w-0">
          <Breadcrumb />
        </div>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {/* Command Palette Trigger */}
        <button
          onClick={onOpenCommandPalette}
          className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#141518] hover:bg-[#1A1B20] border border-[#2A2B30] text-slate-300 hover:text-white transition-all text-xs cursor-pointer group shadow-xs"
        >
          <Search className="w-3.5 h-3.5 text-slate-400 group-hover:text-sky-400 transition-colors" />
          <span className="hidden md:inline text-[11px] font-mono">Search commands...</span>
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1 py-0.2 rounded bg-[#1C1D22] border border-[#33343A] font-mono text-[9px] text-slate-400 shadow-xs">
            <Command className="w-2.5 h-2.5" /> K
          </kbd>
        </button>

        {/* System Status: Live Backend — LangGraph Pipeline */}
        <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-950/40 border border-emerald-800/60 text-xs text-emerald-400 shadow-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-mono text-[11px] font-semibold">Live Backend — LangGraph Pipeline</span>
        </div>

        {/* Theme Toggle (Light / Dark / System) */}
        <ThemeToggle />

        {/* Reset Demo Data Quick Action */}
        <button
          onClick={resetActiveProject}
          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-all cursor-pointer"
          title={`Reset ${activeState.projectName} workspace state`}
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        {/* Notifications */}
        <NotificationsPopover />

        <div className="h-5 w-px bg-slate-200 mx-0.5 hidden sm:block" />

        {/* User Profile */}
        <Link
          to="/settings"
          className="flex items-center gap-2 pl-1 pr-1.5 py-1 rounded-lg hover:bg-slate-100 transition-all group cursor-pointer"
        >
          <div className="relative">
            <div className="w-7 h-7 rounded-md bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center font-bold text-[10px] font-mono shadow-sm">
              LX
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 border-2 border-white" />
          </div>
          <div className="hidden xl:block text-left">
            <div className="text-[11px] font-semibold text-slate-800 group-hover:text-indigo-600 transition-colors font-mono">
              Lead Architect
            </div>
          </div>
        </Link>
      </div>
    </header>
  );
};
