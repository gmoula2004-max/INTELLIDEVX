import React, { useState, useRef, useEffect } from 'react';
import { useProjectContext } from '../../context/projectContextDef';
import { FolderKanban, ChevronDown, Check, PlusCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

export const ProjectSelector: React.FC = () => {
  const { projects, activeProjectId, activeState, selectProject } = useProjectContext();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 hover:border-sky-300 text-slate-800 transition-all text-xs font-semibold cursor-pointer max-w-[240px] sm:max-w-[280px] shadow-2xs"
      >
        <div className="w-5 h-5 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 shrink-0">
          <FolderKanban className="w-3 h-3" />
        </div>
        <span className="truncate text-left font-mono font-semibold text-slate-900">
          {activeState.projectName || 'Select Project'}
        </span>
        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${isOpen ? 'rotate-180 text-sky-500' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-1.5 w-72 rounded-2xl bg-white border border-slate-200 shadow-2xl z-50 p-2 divide-y divide-slate-100 animate-in fade-in zoom-in-95 duration-150 font-mono text-xs">
          <div className="px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Workspace Projects ({projects.length})
          </div>

          <div className="py-1 max-h-60 overflow-y-auto space-y-1">
            {projects.map((proj) => {
              const isSelected = proj.id === activeProjectId;
              return (
                <button
                  key={proj.id}
                  onClick={() => {
                    selectProject(proj.id);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left p-2 rounded-xl transition-all flex items-center justify-between gap-2 cursor-pointer ${
                    isSelected
                      ? 'bg-sky-50 border border-sky-200 text-sky-900'
                      : 'hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-xs truncate flex items-center gap-1.5">
                      {proj.name}
                    </div>
                    <div className="text-[10px] text-slate-500 flex items-center gap-2 mt-0.5">
                      <span>{proj.domain || 'Software'}</span>
                      <span>•</span>
                      <span className="text-emerald-600 font-bold uppercase">{proj.status}</span>
                    </div>
                  </div>
                  {isSelected && <Check className="w-3.5 h-3.5 text-sky-600 shrink-0" />}
                </button>
              );
            })}
          </div>

          <div className="pt-1.5 mt-1">
            <Link
              to="/projects/new"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2 p-2 rounded-xl text-xs font-semibold text-sky-600 hover:bg-slate-50 transition-colors"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Create New Project...
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
