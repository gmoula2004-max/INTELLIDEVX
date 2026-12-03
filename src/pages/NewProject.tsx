import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Save,
  AlertCircle,
  Users,
  Compass,
  Tag,
  Lightbulb,
  ArrowRight
} from 'lucide-react';
import { useProjectContext } from '../context/projectContextDef';
import { ORDERED_AGENTS } from '../config/agentConfig';

export const NewProjectPage: React.FC = () => {
  const navigate = useNavigate();
  const { createProject, runFullWorkflow } = useProjectContext();

  const [projectName, setProjectName] = useState('');
  const [problemStatement, setProblemStatement] = useState('');
  const [targetUsers, setTargetUsers] = useState('');
  const [domain, setDomain] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Quick Preset Sample Statements
  const presets = [
    {
      label: 'College Placement Management',
      name: 'College Placement Management System',
      users: 'Student, Company / Recruiter, Placement Officer, Administrator',
      domain: 'Higher Education & Recruitment',
      statement: 'Develop a web-based College Placement Management System that helps students register and maintain their profiles, allows placement officers to create and manage placement drives, enables companies to post job opportunities and define eligibility criteria, allows eligible students to apply for placement drives, and supports shortlisting, interview scheduling, selection tracking, notifications, and placement reports.'
    },
    {
      label: 'Healthcare Drone Logistics',
      name: 'SkyPulse Healthcare Drone Fleet',
      users: 'Hospital Dispatcher, Flight Operator, Trauma Physician, Fleet Admin',
      domain: 'Healthcare & Autonomous Aviation',
      statement: 'Develop an autonomous emergency medical drone dispatch platform coordinating immediate delivery of blood units and organs between regional trauma centers. Must include dynamic weather geofencing, real-time GPS telemetry streaming via WebSockets, cold-chain temperature monitoring, sub-100ms API response time, and HIPAA-compliant audit trails.'
    },
    {
      label: 'Telehealth Scheduling Portal',
      name: 'MedSchedule Synchronized Telehealth',
      users: 'Patient, Specialist Physician, Clinic Coordinator, Billing Admin',
      domain: 'Telemedicine & Health IT',
      statement: 'Develop a secure telehealth appointment booking platform allowing patients to search licensed physicians by insurance network, schedule WebRTC video consultations, manage electronic prescriptions with pharmacy integration, and process co-pay payments under strict HIPAA data protection guidelines.'
    }
  ];

  const handleApplyPreset = (preset: typeof presets[0]) => {
    setProjectName(preset.name);
    setProblemStatement(preset.statement);
    setTargetUsers(preset.users);
    setDomain(preset.domain);
    setValidationError(null);
  };

  const validate = (): boolean => {
    if (!projectName.trim()) {
      setValidationError('Project name is required.');
      return false;
    }
    if (projectName.trim().length < 3) {
      setValidationError('Project name must be at least 3 characters long.');
      return false;
    }
    if (!problemStatement.trim()) {
      setValidationError('Problem statement is required.');
      return false;
    }
    if (problemStatement.trim().length < 25) {
      setValidationError('Problem statement must be at least 25 characters to allow agents to derive meaningful domain models.');
      return false;
    }
    setValidationError(null);
    return true;
  };

  const handleGenerateBlueprint = async () => {
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      // 1. Create real project in PostgreSQL via backend
      const newProjectId = await createProject(
        projectName,
        problemStatement,
        targetUsers.trim() || undefined,
        domain.trim() || undefined
      );

      // 2. Navigate to the newly created Project's System Blueprint
      navigate(`/projects/${newProjectId}/blueprint`);

      // 3. Initiate the live LangGraph SDLC workflow for the newly created project
      runFullWorkflow(true, newProjectId);
    } catch (err) {
      console.error(err);
      setValidationError('Failed to initialize project in PostgreSQL.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const newProjectId = await createProject(
        projectName,
        problemStatement,
        targetUsers.trim() || undefined,
        domain.trim() || undefined
      );
      navigate(`/projects/${newProjectId}/blueprint`);
    } catch (err) {
      console.error(err);
      setValidationError('Failed to save project draft.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="border-b border-slate-200/80 pb-5">
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Create New Software Project</h1>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            LANGGRAPH SDLC PIPELINE
          </span>
        </div>
        <p className="text-sm text-slate-600 mt-1">
          Provide a real-world software problem statement. IntelliDevX understands the domain, analyzes requirements with Ada & Iris, designs architecture with Atlas, generates 3NF relational schemas with Nova, defines OpenAPI 3.1 contracts with Flux, verifies security with Sentinel, plans sprints with Orion, and compiles structured IEEE-830-style SRS documentation with Scribe.
        </p>
      </div>

      {/* Validation Banner */}
      {validationError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}

      {/* Quick Presets */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4.5 space-y-2 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-mono text-slate-600 font-semibold">
          <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
          <span>QUICK LOAD SAMPLE DOMAIN PROMPTS:</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {presets.map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleApplyPreset(p)}
              className="px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-slate-900 border border-slate-200 text-xs font-mono transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
            >
              <span>{p.label}</span>
              <ArrowRight className="w-3 h-3 text-slate-400" />
            </button>
          ))}
        </div>
      </div>

      {/* Main Form */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-6 shadow-sm">
        {/* Field 1: Project Name */}
        <div className="space-y-1.5">
          <label className="block text-xs font-mono uppercase font-semibold text-slate-700">
            Project Name <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            placeholder="e.g. College Placement Management System"
            value={projectName}
            onChange={(e) => {
              setProjectName(e.target.value);
              if (validationError) setValidationError(null);
            }}
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 font-mono focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
          />
        </div>

        {/* Field 2: Problem Statement Textarea */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-mono uppercase font-semibold text-slate-700">
              Project Description / Problem Statement <span className="text-rose-500">*</span>
            </label>
            <span className="text-[11px] font-mono text-slate-400">
              {problemStatement.length} chars (min 25)
            </span>
          </div>
          <textarea
            rows={6}
            placeholder="Describe the software problem statement in natural language... Example: Develop a web-based College Placement Management System that helps students register and maintain profiles, allows placement officers to manage drives, enables companies to post jobs, and supports shortlisting, interview scheduling, and placement reports."
            value={problemStatement}
            onChange={(e) => {
              setProblemStatement(e.target.value);
              if (validationError) setValidationError(null);
            }}
            className="w-full px-3.5 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 font-mono focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors leading-relaxed"
          />
          <p className="text-[11px] font-mono text-slate-400">
            The agents extract domain actors, business entities, transactional workflows, and non-functional requirements directly from this statement.
          </p>
        </div>

        {/* Field 3: Target Users */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-mono uppercase font-semibold text-slate-700 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-sky-500" />
              Target Users / Personas
            </label>
            <input
              type="text"
              placeholder="e.g. Student, Company, Placement Officer, Admin"
              value={targetUsers}
              onChange={(e) => setTargetUsers(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 font-mono focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
            />
          </div>

          {/* Field 4: Optional Domain / Category */}
          <div className="space-y-1.5">
            <label className="block text-xs font-mono uppercase font-semibold text-slate-700 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-purple-500" />
              Domain / Category (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Higher Education & Recruitment"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 font-mono focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
            />
          </div>
        </div>

        {/* 8 Agent Pipeline Preview */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <span className="text-xs font-mono uppercase font-semibold text-slate-600 block">
            Connected 8-Agent LangGraph Pipeline to Execute:
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ORDERED_AGENTS.map((ag) => (
              <div
                key={ag.id}
                className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2 font-mono text-xs shadow-2xs"
              >
                <div
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: ag.color }}
                />
                <div className="truncate">
                  <span className="text-slate-900 font-bold">{ag.name}</span>
                  <span className="text-[10px] text-slate-500 block truncate">{ag.role}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-xs font-mono text-slate-500">
            Persistence: <strong className="text-emerald-600">PostgreSQL (UUID Auth)</strong>
          </span>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={isSubmitting}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-mono text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              Save Draft
            </button>

            <button
              type="button"
              onClick={handleGenerateBlueprint}
              disabled={isSubmitting}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-500 to-indigo-600 hover:opacity-95 text-white font-mono text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-sky-500/20 disabled:opacity-50"
            >
              <Compass className="w-4 h-4 text-white" />
              Generate SDLC Blueprint
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NewProjectPage;
