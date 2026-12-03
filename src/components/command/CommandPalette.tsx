import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProjectContext } from '../../context/projectContextDef';
import {
  Search,
  PlusCircle,
  FileText,
  ShieldCheck,
  Layers,
  Sparkles,
  ArrowRight,
  Workflow,
  FolderKanban,
  Database,
  Code2,
  CheckCircle2,
  CalendarRange,
  BookOpen,
  Activity,
  BarChart3,
  FileBarChart
} from 'lucide-react';

export interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onRunAction?: (actionId: string) => void;
}

interface CommandOption {
  id: string;
  title: string;
  category: 'Pages' | 'Projects' | 'Requirements' | 'Agents';
  icon: React.ReactNode;
  route?: string;
  shortcut?: string;
  actionId?: string;
  detail?: string;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  onRunAction
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { projects, activeState, selectProject } = useProjectContext();

  const baseCommands: CommandOption[] = [
    {
      id: 'cmd-dashboard',
      title: 'Dashboard (Command Center)',
      category: 'Pages',
      icon: <Layers className="w-4 h-4 text-sky-400" />,
      route: '/dashboard',
      shortcut: 'D'
    },
    {
      id: 'cmd-projects',
      title: 'Projects Directory',
      category: 'Pages',
      icon: <FolderKanban className="w-4 h-4 text-sky-400" />,
      route: '/projects',
      shortcut: 'P'
    },
    {
      id: 'cmd-new-proj',
      title: 'Create New Project',
      category: 'Pages',
      icon: <PlusCircle className="w-4 h-4 text-sky-400" />,
      route: '/projects/new',
      shortcut: 'N'
    },
    {
      id: 'cmd-requirements',
      title: 'Requirements Specification (Ada)',
      category: 'Pages',
      icon: <FileText className="w-4 h-4 text-[#4FA8FF]" />,
      route: '/requirements',
      shortcut: 'R'
    },
    {
      id: 'cmd-quality',
      title: 'Requirement Quality Audit (Iris)',
      category: 'Pages',
      icon: <ShieldCheck className="w-4 h-4 text-[#2DD4BF]" />,
      route: '/requirements/quality',
      shortcut: 'Q'
    },
    {
      id: 'cmd-architecture',
      title: 'Software Architecture & Topology (Atlas)',
      category: 'Pages',
      icon: <Layers className="w-4 h-4 text-[#A78BFA]" />,
      route: '/architecture'
    },
    {
      id: 'cmd-database',
      title: 'Database Design & DDL (Nova)',
      category: 'Pages',
      icon: <Database className="w-4 h-4 text-[#FB923C]" />,
      route: '/database'
    },
    {
      id: 'cmd-api',
      title: 'API Design & OpenAPI 3.1 (Flux)',
      category: 'Pages',
      icon: <Code2 className="w-4 h-4 text-[#F472B6]" />,
      route: '/api-design'
    },
    {
      id: 'cmd-testing',
      title: 'Testing Suite & Traceability (Sentinel)',
      category: 'Pages',
      icon: <CheckCircle2 className="w-4 h-4 text-[#34D399]" />,
      route: '/testing'
    },
    {
      id: 'cmd-planning',
      title: 'Agile Project Planning (Orion)',
      category: 'Pages',
      icon: <CalendarRange className="w-4 h-4 text-[#FBBF24]" />,
      route: '/planning'
    },
    {
      id: 'cmd-documentation',
      title: 'SRS Documentation (Scribe)',
      category: 'Pages',
      icon: <BookOpen className="w-4 h-4 text-[#60A5FA]" />,
      route: '/documentation'
    },
    {
      id: 'cmd-orchestrator',
      title: 'Agent Orchestration Graph',
      category: 'Pages',
      icon: <Workflow className="w-4 h-4 text-sky-400" />,
      route: '/orchestrator',
      shortcut: 'O'
    },
    {
      id: 'cmd-activity',
      title: 'Agent Activity & Audit Log',
      category: 'Pages',
      icon: <Activity className="w-4 h-4 text-emerald-400" />,
      route: '/activity'
    },
    {
      id: 'cmd-analytics',
      title: 'Performance Telemetry Analytics',
      category: 'Pages',
      icon: <BarChart3 className="w-4 h-4 text-purple-400" />,
      route: '/analytics'
    },
    {
      id: 'cmd-reports',
      title: 'Artifact Reports & Export',
      category: 'Pages',
      icon: <FileBarChart className="w-4 h-4 text-amber-400" />,
      route: '/reports'
    }
  ];

  // Dynamic project options
  const projectCommands: CommandOption[] = projects.map((proj) => ({
    id: `proj-${proj.id}`,
    title: `Switch Workspace: ${proj.name}`,
    detail: proj.description,
    category: 'Projects',
    icon: <FolderKanban className="w-4 h-4 text-sky-400" />,
    actionId: `switch-proj-${proj.id}`,
    route: '/dashboard'
  }));

  // Dynamic requirement options from active project
  const requirementCommands: CommandOption[] = (activeState.requirements.functional || []).map((req) => ({
    id: `req-${req.id}`,
    title: `${req.id}: ${req.title}`,
    detail: req.statement,
    category: 'Requirements',
    icon: <FileText className="w-4 h-4 text-[#4FA8FF]" />,
    route: '/requirements'
  }));

  const allOptions: CommandOption[] = [
    ...baseCommands,
    ...projectCommands,
    ...requirementCommands
  ];

  const filteredCommands = allOptions.filter((cmd) => {
    const q = query.toLowerCase().trim();
    if (!q) return true;
    return (
      cmd.title.toLowerCase().includes(q) ||
      cmd.category.toLowerCase().includes(q) ||
      (cmd.detail && cmd.detail.toLowerCase().includes(q))
    );
  });

  useEffect(() => {
    if (!isOpen) return;
    const t = setTimeout(() => {
      setQuery('');
      setSelectedIndex(0);
      inputRef.current?.focus();
    }, 50);
    return () => clearTimeout(t);
  }, [isOpen]);

  const handleSelect = (cmd: CommandOption) => {
    onClose();
    if (cmd.actionId && cmd.actionId.startsWith('switch-proj-')) {
      const projId = cmd.actionId.replace('switch-proj-', '');
      selectProject(projId);
    }
    if (cmd.actionId && onRunAction) {
      onRunAction(cmd.actionId);
    }
    if (cmd.route) {
      navigate(cmd.route);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filteredCommands.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredCommands.length) % filteredCommands.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredCommands[selectedIndex]) {
        handleSelect(filteredCommands[selectedIndex]);
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 sm:p-6">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Palette Container */}
      <div
        className="relative w-full max-w-xl bg-white border border-slate-200 rounded-2xl shadow-2xl z-10 overflow-hidden animate-in fade-in zoom-in-95 duration-150 font-mono"
        onKeyDown={handleKeyDown}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-100 bg-slate-50/80">
          <Search className="w-4 h-4 text-sky-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder={`Search ${activeState.projectName} artifacts, pages, or commands...`}
            className="flex-1 bg-transparent border-none text-xs text-slate-900 placeholder-slate-400 focus:outline-none"
          />
          <kbd className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] text-slate-500 shadow-2xs">
            ESC
          </kbd>
        </div>

        {/* Command list */}
        <div className="max-h-80 overflow-y-auto p-2 scrollbar-thin text-xs">
          {filteredCommands.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No matching pages, projects, or requirements found for "{query}".
            </div>
          ) : (
            filteredCommands.map((cmd, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={cmd.id}
                  onClick={() => handleSelect(cmd)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer group ${
                    isSelected
                      ? 'bg-sky-50 text-sky-900 border border-sky-200 shadow-2xs'
                      : 'text-slate-700 hover:bg-slate-50 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="shrink-0">{cmd.icon}</span>
                    <div className="truncate min-w-0">
                      <div className="font-medium text-slate-900 truncate">{cmd.title}</div>
                      {cmd.detail ? (
                        <div className="text-[10px] text-slate-500 truncate">{cmd.detail}</div>
                      ) : (
                        <div className="text-[9px] text-slate-400">{cmd.category}</div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    <span className="text-[9px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                      {cmd.category}
                    </span>
                    {cmd.shortcut && (
                      <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[9px] text-slate-500 shadow-2xs">
                        {cmd.shortcut}
                      </kbd>
                    )}
                    {isSelected && <ArrowRight className="w-3.5 h-3.5 text-sky-500" />}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 border-t border-slate-100 text-[10px] text-slate-500">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
            <span>Esc Close</span>
          </div>
          <div className="flex items-center gap-1 text-sky-600 font-medium">
            <Sparkles className="w-3 h-3" />
            <span>IntelliDevX Command Palette</span>
          </div>
        </div>
      </div>
    </div>
  );
};
