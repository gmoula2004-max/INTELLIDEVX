export interface NavItem {
  id: string;
  name: string;
  href: string;
  icon: string;
  badge?: string;
  badgeColor?: string;
  disabled?: boolean;
  phaseTag?: string;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const NAVIGATION_SECTIONS: NavSection[] = [
  {
    title: '',
    items: [
      { id: 'nav-dashboard', name: 'Dashboard', href: '/dashboard', icon: 'LayoutDashboard' },
      { id: 'nav-workspace', name: 'Unified Workspace', href: '/workspace', icon: 'Briefcase' },
      { id: 'nav-projects', name: 'Projects', href: '/projects', icon: 'FolderKanban' }
    ]
  },
  {
    title: 'SDLC',
    items: [
      { id: 'nav-requirements', name: 'Requirements', href: '/requirements', icon: 'FileText' },
      { id: 'nav-quality', name: 'Requirement Quality', href: '/requirements/quality', icon: 'ShieldCheck' },
      { id: 'nav-blueprint', name: 'System Blueprint', href: '/blueprint', icon: 'Compass' },
      { id: 'nav-architecture', name: 'Architecture', href: '/architecture', icon: 'Layers' },
      { id: 'nav-database', name: 'Database Design', href: '/database', icon: 'Database' },
      { id: 'nav-api', name: 'API Design', href: '/api-design', icon: 'Code2' },
      { id: 'nav-security', name: 'Security Review', href: '/security', icon: 'ShieldAlert' },
      { id: 'nav-testing', name: 'Test Cases & QA', href: '/testing', icon: 'CheckCircle2' },
      { id: 'nav-planning', name: 'Planning', href: '/planning', icon: 'CalendarRange' },
      { id: 'nav-documentation', name: 'Documentation', href: '/documentation', icon: 'BookOpen' }
    ]
  },
  {
    title: 'AI WORKFLOW',
    items: [
      { id: 'nav-orchestrator', name: 'Agent Orchestrator', href: '/orchestrator', icon: 'Workflow' },
      { id: 'nav-activity', name: 'Agent Activity', href: '/activity', icon: 'Activity' }
    ]
  },
  {
    title: 'SYSTEM',
    items: [
      { id: 'nav-analytics', name: 'Analytics', href: '/analytics', icon: 'BarChart3' },
      { id: 'nav-reports', name: 'Reports', href: '/reports', icon: 'FileBarChart' }
    ]
  }
];
