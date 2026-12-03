import React from 'react';
import { useLocation } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useProjectContext } from '../../context/projectContextDef';

export const Breadcrumb: React.FC = () => {
  const location = useLocation();
  const { activeState } = useProjectContext();

  const getPageTitle = (path: string): string => {
    switch (path) {
      case '/':
      case '/dashboard':
        return 'Dashboard';
      case '/projects':
        return 'Projects';
      case '/projects/new':
      case '/new-project':
        return 'New Project';
      case '/requirements':
        return 'Requirements (Ada)';
      case '/requirements/quality':
        return 'Quality Inspection (Iris)';
      case '/architecture':
        return 'Architecture (Atlas)';
      case '/database':
        return 'Database Design (Nova)';
      case '/api-design':
      case '/api':
        return 'API Design (Flux)';
      case '/testing':
        return 'Testing Suite (Sentinel)';
      case '/planning':
        return 'Project Planning (Orion)';
      case '/documentation':
        return 'SRS Documentation (Scribe)';
      case '/orchestrator':
        return 'Agent Orchestrator';
      case '/activity':
      case '/agents':
        return 'Agent Activity Log';
      case '/analytics':
        return 'Performance Analytics';
      case '/reports':
        return 'Artifact Reports';
      case '/settings':
        return 'Settings';
      case '/help':
        return 'Help & Documentation';
      default:
        if (path.startsWith('/agents/')) {
          const agentId = path.replace('/agents/', '');
          return `Agent — ${agentId.toUpperCase()}`;
        }
        return 'Workspace';
    }
  };

  const pageTitle = getPageTitle(location.pathname);

  return (
    <div className="flex items-center gap-1.5 text-xs font-mono text-neutral-400">
      <span className="text-neutral-500 hover:text-neutral-300 transition-colors">
        {activeState.projectName}
      </span>
      <ChevronRight className="w-3 h-3 text-neutral-600 shrink-0" />
      <span className="text-neutral-200 font-semibold truncate max-w-[200px]">
        {pageTitle}
      </span>
    </div>
  );
};
