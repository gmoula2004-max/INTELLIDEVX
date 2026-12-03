import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../common/Button';
import { PlusCircle, FolderOpen, Play } from 'lucide-react';
import { useProject } from '../../hooks/useProject';
import { Badge } from '../common/Badge';

export const WelcomeHeader: React.FC = () => {
  const { activeProject } = useProject();
  const projectName = activeProject?.name || 'E-Commerce Platform';

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80">
      <div>
        <div className="flex items-center gap-2 mb-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-xs font-mono text-slate-600 font-semibold shadow-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Active: <strong className="text-slate-900 ml-1">{projectName}</strong>
          </span>
          <Badge variant="emerald" size="xs">
            LangGraph Workflow — Live Backend
          </Badge>
        </div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight font-sans">
          Engineering Command Center
        </h1>
        <p className="text-xs text-slate-500 mt-1 max-w-2xl font-normal leading-relaxed">
          Multi-agent software engineering framework for requirement elicitation, architecture modeling, and SDLC automation.
        </p>
      </div>

      <div className="flex items-center flex-wrap gap-2.5 shrink-0">
        <Link to="/projects/new">
          <Button variant="primary" size="sm" leftIcon={<PlusCircle className="w-3.5 h-3.5" />}>
            New Project
          </Button>
        </Link>
        <Link to="/projects">
          <Button variant="secondary" size="sm" leftIcon={<FolderOpen className="w-3.5 h-3.5" />}>
            All Projects
          </Button>
        </Link>
        <Link to="/orchestrator">
          <Button variant="outline" size="sm" leftIcon={<Play className="w-3.5 h-3.5 text-indigo-600" />}>
            Run Pipeline
          </Button>
        </Link>
      </div>
    </div>
  );
};
