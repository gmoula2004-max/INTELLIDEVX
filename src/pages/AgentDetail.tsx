import React from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { AGENT_CONFIGS } from '../config/agentConfig';
import { AgentId } from '../types';
import { useProjectContext } from '../context/projectContextDef';
import { AgentWorkspace } from '../components/agents/AgentWorkspace';
import { AdaRenderer } from '../components/agents/renderers/AdaRenderer';
import { IrisRenderer } from '../components/agents/renderers/IrisRenderer';
import { AtlasRenderer } from '../components/agents/renderers/AtlasRenderer';
import { NovaRenderer } from '../components/agents/renderers/NovaRenderer';
import { FluxRenderer } from '../components/agents/renderers/FluxRenderer';
import { SentinelRenderer } from '../components/agents/renderers/SentinelRenderer';
import { OrionRenderer } from '../components/agents/renderers/OrionRenderer';
import { ScribeRenderer } from '../components/agents/renderers/ScribeRenderer';

export const AgentDetail: React.FC<{ forcedAgentId?: AgentId }> = ({ forcedAgentId }) => {
  const { agentId: routeAgentId } = useParams<{ agentId: string }>();
  const agentId = (forcedAgentId || routeAgentId) as AgentId;

  const {
    activeState,
    isAnalyzing,
    currentRunningAgent,
    activeStepMessage,
    activeProgressPercent,
    runSingleAgent,
    applyQualityFix
  } = useProjectContext();

  const config = AGENT_CONFIGS[agentId];
  if (!config) {
    return <Navigate to="/dashboard" replace />;
  }

  const status = activeState.agentStatuses[agentId] || 'idle';
  const isThisAgentRunning = isAnalyzing && currentRunningAgent === agentId;

  const handleRun = () => {
    runSingleAgent(agentId);
  };

  const renderArtifacts = () => {
    switch (agentId) {
      case 'ada':
        return activeState.requirements.functional.length > 0 ? (
          <AdaRenderer requirements={activeState.requirements} />
        ) : null;
      case 'iris':
        return activeState.qualityReport.overallScore > 0 ? (
          <IrisRenderer
            qualityReport={activeState.qualityReport}
            onApplyFix={applyQualityFix}
          />
        ) : null;
      case 'atlas':
        return activeState.architecture.components.length > 0 ? (
          <AtlasRenderer architecture={activeState.architecture} />
        ) : null;
      case 'nova':
        return activeState.databaseSchema.entities.length > 0 ? (
          <NovaRenderer databaseSchema={activeState.databaseSchema} />
        ) : null;
      case 'flux':
        return activeState.apiSpecification.endpoints.length > 0 ? (
          <FluxRenderer apiSpecification={activeState.apiSpecification} />
        ) : null;
      case 'sentinel':
        return activeState.testCases.totalTests > 0 ? (
          <SentinelRenderer testSuite={activeState.testCases} />
        ) : null;
      case 'orion':
        return activeState.projectPlan.sprints.length > 0 ? (
          <OrionRenderer projectPlan={activeState.projectPlan} />
        ) : null;
      case 'scribe':
        return activeState.documentation.sections.length > 0 ? (
          <ScribeRenderer documentation={activeState.documentation} />
        ) : null;
      default:
        return null;
    }
  };

  const hasArtifacts = Boolean(renderArtifacts());

  return (
    <AgentWorkspace
      config={config}
      status={status}
      isRunning={isThisAgentRunning}
      onRun={handleRun}
      progressPercent={activeProgressPercent}
      progressMessage={activeStepMessage}
      problemStatement={activeState.projectIdea}
      projectName={activeState.projectName}
      hasArtifacts={hasArtifacts}
      activityLog={activeState.agentActivities}
    >
      {renderArtifacts()}
    </AgentWorkspace>
  );
};
