import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { ProjectProvider } from './context/ProjectContext';
import { AppLayout } from './components/layout/AppLayout';
import { DashboardPage } from './pages/Dashboard';
import { NewProjectPage } from './pages/NewProject';
import { ProjectsPage } from './pages/Projects';
import { RequirementsPage } from './pages/Requirements';
import { RequirementQualityPage } from './pages/RequirementQuality';
import { ArchitecturePage } from './pages/Architecture';
import { DatabaseDesignPage } from './pages/DatabaseDesign';
import { ApiDesignPage } from './pages/ApiDesign';
import { TestingPage } from './pages/Testing';
import { ProjectPlanningPage } from './pages/ProjectPlanning';
import { DocumentationPage } from './pages/Documentation';
import { AgentActivityPage } from './pages/AgentActivity';
import { OrchestratorPage } from './pages/Orchestrator';
import { AnalyticsPage } from './pages/Analytics';
import { ReportsPage } from './pages/Reports';
import { SettingsPage } from './pages/Settings';
import { HelpPage } from './pages/Help';
import { NotFoundPage } from './pages/NotFound';
import { AgentDetail } from './pages/AgentDetail';
import { BlueprintPage } from './pages/Blueprint';
import { SecurityReviewPage } from './pages/SecurityReview';
import { WorkspacePage } from './pages/Workspace';

export function App() {
  return (
    <ThemeProvider>
      <ProjectProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<AppLayout />}>
              {/* Overview */}
              <Route path="/" element={<DashboardPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/workspace" element={<WorkspacePage />} />
              <Route path="/projects/:projectId/workspace" element={<WorkspacePage />} />
              <Route path="/projects" element={<ProjectsPage />} />
              <Route path="/projects/new" element={<NewProjectPage />} />
              <Route path="/new-project" element={<NewProjectPage />} />

              {/* System Blueprint */}
              <Route path="/blueprint" element={<BlueprintPage />} />
              <Route path="/projects/:projectId/blueprint" element={<BlueprintPage />} />

              {/* SDLC Workspaces */}
              <Route path="/requirements" element={<RequirementsPage />} />
              <Route path="/requirements/quality" element={<RequirementQualityPage />} />
              <Route path="/requirement-quality" element={<Navigate to="/requirements/quality" replace />} />
              <Route path="/quality" element={<Navigate to="/requirements/quality" replace />} />

              <Route path="/architecture" element={<ArchitecturePage />} />
              <Route path="/database" element={<DatabaseDesignPage />} />
              <Route path="/api-design" element={<ApiDesignPage />} />
              <Route path="/api" element={<ApiDesignPage />} />
              <Route path="/security" element={<SecurityReviewPage />} />
              <Route path="/security-review" element={<SecurityReviewPage />} />
              <Route path="/testing" element={<TestingPage />} />
              <Route path="/planning" element={<ProjectPlanningPage />} />
              <Route path="/documentation" element={<DocumentationPage />} />

              {/* AI Workflow */}
              <Route path="/orchestrator" element={<OrchestratorPage />} />
              <Route path="/activity" element={<AgentActivityPage />} />
              <Route path="/agents" element={<AgentActivityPage />} />

              {/* Individual Agent Workspaces */}
              <Route path="/agents/:agentId" element={<AgentDetail />} />
              <Route path="/agents/ada" element={<AgentDetail forcedAgentId="ada" />} />
              <Route path="/agents/iris" element={<AgentDetail forcedAgentId="iris" />} />
              <Route path="/agents/atlas" element={<AgentDetail forcedAgentId="atlas" />} />
              <Route path="/agents/nova" element={<AgentDetail forcedAgentId="nova" />} />
              <Route path="/agents/flux" element={<AgentDetail forcedAgentId="flux" />} />
              <Route path="/agents/sentinel" element={<SecurityReviewPage />} />
              <Route path="/agents/orion" element={<AgentDetail forcedAgentId="orion" />} />
              <Route path="/agents/scribe" element={<AgentDetail forcedAgentId="scribe" />} />

              {/* System */}
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/help" element={<HelpPage />} />

              {/* 404 Route */}
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ProjectProvider>
    </ThemeProvider>
  );
}

export default App;
