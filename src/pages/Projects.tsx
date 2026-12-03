import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PlusCircle,
  Search,
  Trash2,
  ArrowRight
} from 'lucide-react';
import { useProjectContext } from '../context/projectContextDef';

export const ProjectsPage: React.FC = () => {
  const navigate = useNavigate();
  const { projects, activeProjectId, selectProject, deleteProject } = useProjectContext();
  const [searchFilter, setSearchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const filteredProjects = projects.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
      p.description.toLowerCase().includes(searchFilter.toLowerCase()) ||
      p.domain.toLowerCase().includes(searchFilter.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleOpenProject = (id: string) => {
    selectProject(id);
    navigate('/dashboard');
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Project Workspaces</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-sky-50 text-sky-700 border border-sky-200 font-semibold">
              {projects.length} TOTAL
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Manage software problem statements and multi-agent SDLC engineering pipelines.
          </p>
        </div>

        <Link
          to="/projects/new"
          className="px-4 py-2 rounded-lg bg-gradient-to-r from-sky-500 via-indigo-500 to-indigo-600 text-white font-mono text-xs font-bold hover:opacity-95 transition-all flex items-center gap-2 shadow-md shadow-sky-500/20 self-start sm:self-auto cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          Create New Project
        </Link>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search projects or domains..."
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 font-mono focus:outline-none focus:border-sky-500"
          />
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="text-xs font-mono text-slate-500">Status:</span>
          {['ALL', 'completed', 'in_progress', 'draft'].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-2.5 py-1 text-[11px] font-mono rounded-lg cursor-pointer uppercase transition-all ${
                statusFilter === s
                  ? 'bg-sky-500 text-white font-semibold shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredProjects.map((project) => {
          const isActive = project.id === activeProjectId;

          return (
            <div
              key={project.id}
              className={`bg-white border rounded-2xl p-5 flex flex-col justify-between space-y-4 transition-all relative overflow-hidden group shadow-xs hover:shadow-md ${
                isActive
                  ? 'border-sky-500 ring-2 ring-sky-500/10'
                  : 'border-slate-200/90 hover:border-slate-300'
              }`}
            >
              {isActive && (
                <div className="absolute top-0 right-0 bg-gradient-to-r from-sky-500 to-indigo-600 text-white px-3 py-0.5 rounded-bl-lg text-[10px] font-mono font-bold tracking-wider">
                  ACTIVE WORKSPACE
                </div>
              )}

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200 font-mono text-xs font-bold">
                    {project.code || 'SDLC'}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase font-semibold ${
                    project.status === 'completed'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}>
                    {project.status}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-sky-600 transition-colors">
                    {project.name}
                  </h3>
                  <span className="text-xs font-mono text-slate-500 block mt-0.5">
                    Domain: {project.domain || 'Software Engineering'}
                  </span>
                </div>

                <p className="text-xs text-slate-700 font-mono line-clamp-3 bg-slate-50 p-3 rounded-xl border border-slate-200 leading-relaxed">
                  {project.description}
                </p>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span>Updated: {new Date(project.updatedAt).toLocaleDateString()}</span>
                  <span className="text-emerald-700 font-bold">SIMULATED AGENTS</span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={() => handleOpenProject(project.id)}
                    className="flex-1 px-3 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:opacity-95 text-white font-mono text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-all"
                  >
                    Open Workspace <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  {projects.length > 1 && (
                    <button
                      onClick={() => deleteProject(project.id)}
                      title="Delete Project"
                      className="p-2 rounded-xl bg-slate-50 hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200 hover:border-rose-200 transition-all cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
