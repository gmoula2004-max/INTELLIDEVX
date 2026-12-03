import React from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Compass,
  Users,
  Layers,
  ArrowRight,
  Database,
  ShieldCheck,
  FileText,
  Workflow,
  Sparkles,
  Play,
  RotateCw
} from 'lucide-react';
import { useProjectContext } from '../context/projectContextDef';
import { extractConceptsFromText } from '../utils/conceptExtractor';
import { artifactsApi } from '../services/api/apiClient';
import { DomainBlueprint } from '../types';

export const BlueprintPage: React.FC = () => {
  const { projectId: routeProjectId } = useParams<{ projectId?: string }>();
  const {
    activeProject,
    activeState,
    runFullWorkflow,
    isAnalyzing,
    activeProgressPercent
  } = useProjectContext();

  const [backendBlueprint, setBackendBlueprint] = React.useState<DomainBlueprint | null>(null);
  const [, setBlueprintLoading] = React.useState<boolean>(false);

  const projectName = activeState.projectName || activeProject?.name || 'Software Project';
  const problemStatement = activeState.projectIdea || activeProject?.description || '';
  const targetUsersText = activeProject?.target_users || '';

  // Fetch canonical backend blueprint whenever activeProject or problemStatement changes
  React.useEffect(() => {
    let isCancelled = false;
    const fetchBlueprint = async () => {
      const pid = activeProject?.id || routeProjectId;
      if (pid) {
        try {
          setBlueprintLoading(true);
          const res = await artifactsApi.getBlueprint<{ blueprint: DomainBlueprint }>(pid);
          if (!isCancelled && res && res.blueprint) {
            setBackendBlueprint(res.blueprint);
          }
        } catch {
          // Fall back to generateBlueprint endpoint if project not in DB
          if (problemStatement) {
            try {
              const res = await artifactsApi.generateBlueprint<{ blueprint: DomainBlueprint }>({
                problem_statement: problemStatement,
                project_name: projectName,
                project_id: pid
              });
              if (!isCancelled && res && res.blueprint) {
                setBackendBlueprint(res.blueprint);
              }
            } catch {
              // Graceful local fallback
            }
          }
        } finally {
          if (!isCancelled) setBlueprintLoading(false);
        }
      }
    };
    fetchBlueprint();
    return () => { isCancelled = true; };
  }, [activeProject?.id, routeProjectId, problemStatement, projectName]);

  // Extract dynamic domain concepts as local baseline
  const concepts = extractConceptsFromText(projectName, problemStatement);

  // 1. Actors: Sourced from backend canonical blueprint, then Ada requirements, then concepts
  const actorsList = (backendBlueprint?.actors && backendBlueprint.actors.length > 0)
    ? backendBlueprint.actors.map((a) => a.name)
    : (activeState.requirements.actors && activeState.requirements.actors.length > 0)
    ? activeState.requirements.actors
    : targetUsersText
    ? targetUsersText.split(',').map((s: string) => s.trim()).filter(Boolean)
    : concepts.actors.length > 0
    ? concepts.actors.map((a: string) => a.charAt(0).toUpperCase() + a.slice(1))
    : ['Primary User', 'System Administrator'];

  // 2. Modules: Sourced from backend canonical blueprint, then Atlas architecture, then dynamic concepts
  const modulesList = (backendBlueprint?.modules && backendBlueprint.modules.length > 0)
    ? backendBlueprint.modules.map((m) => ({
        name: m.name,
        type: 'Domain Subsystem',
        description: m.description || m.responsibilities?.join(', ') || 'Core functional subsystem'
      }))
    : (activeState.architecture.components && activeState.architecture.components.length > 0)
    ? activeState.architecture.components.map((c) => ({
        name: c.name,
        type: c.type,
        description: c.description || c.responsibilities?.join(', ') || 'Core functional subsystem'
      }))
    : [
        { name: 'Authentication & Access Control', type: 'Security', description: 'Role-based authorization and session management' },
        { name: `${concepts.primaryEntity || 'Resource'} Management`, type: 'Core Domain', description: `Lifecycle and state maintenance for ${concepts.primaryEntity || 'resources'}` },
        { name: `${concepts.secondaryEntity || 'Transaction'} Engine`, type: 'Business Logic', description: `Transactional processing of ${concepts.secondaryEntity || 'transactions'}` },
        { name: 'Notification & Alerts Dispatcher', type: 'Communication', description: 'Real-time multi-channel messaging and push notifications' },
        { name: 'Analytics & Reporting Subsystem', type: 'Intelligence', description: 'Audit logs, compliance metrics, and operational reports' }
      ];


  // 3. Workflows: Sourced from backend canonical blueprint, then user stories, then dynamic concepts
  const workflows = (backendBlueprint?.workflows && backendBlueprint.workflows.length > 0)
    ? backendBlueprint.workflows.flatMap((wf) =>
        wf.steps.map((step, sIdx) => ({
          step: sIdx + 1,
          title: `${wf.actor} Action`,
          desc: step
        }))
      ).slice(0, 8)
    : (activeState.requirements.userStories && activeState.requirements.userStories.length > 0)
    ? activeState.requirements.userStories.slice(0, 8).map((us, idx) => ({
        step: idx + 1,
        title: `As a ${us.role}`,
        desc: us.goal
      }))
    : [
        { step: 1, title: 'Authentication & Session Onboarding', desc: `User creates verified profile credentials.` },
        { step: 2, title: `${concepts.primaryEntity || 'Resource'} Discovery`, desc: `User browses and queries active domain items.` },
        { step: 3, title: `${concepts.secondaryEntity || 'Transaction'} Initiation`, desc: `User submits operational payload with validation.` },
        { step: 4, title: 'State Transition & Processing', desc: `System processes transaction rules and saves state.` },
        { step: 5, title: 'Notification & Audit Confirmation', desc: `System publishes event alert and records audit log.` }
      ];

  // 4. Domain Entities: Sourced from backend canonical blueprint, then Nova database schema, then concepts
  const entitiesList = (backendBlueprint?.entities && backendBlueprint.entities.length > 0)
    ? backendBlueprint.entities.map((e) => {
        const rels = (backendBlueprint.relationships || [])
          .filter((r) => r.from_entity === e.name || r.to_entity === e.name)
          .map((r) => `${r.cardinality} ${r.from_entity === e.name ? r.to_entity : r.from_entity}`);
        return {
          name: e.name,
          attributes: e.attributes.map((a) => a.name).slice(0, 5),
          relations: rels.length > 0 ? rels : ['1:N Associated Records']
        };
      })
    : (activeState.databaseSchema.entities && activeState.databaseSchema.entities.length > 0)
    ? activeState.databaseSchema.entities.map((e) => ({
        name: e.name,
        attributes: e.attributes.map((a) => a.name).slice(0, 5),
        relations: activeState.databaseSchema.relationships
          .filter((r) => r.sourceEntity === e.name || r.targetEntity === e.name)
          .map((r) => `${r.type} ${r.sourceEntity === e.name ? r.targetEntity : r.sourceEntity}`)
      }))
    : concepts.entities.slice(0, 6).map((ent) => ({
        name: ent,
        attributes: ['id', 'created_at', 'status', 'name'],
        relations: ['1:N Associated Records']
      }));

  // 5. Business Rules: Sourced from backend canonical blueprint, then Ada requirements, then fallback
  const businessRules = (backendBlueprint?.business_rules && backendBlueprint.business_rules.length > 0)
    ? backendBlueprint.business_rules.map((b) => b.rule)
    : (activeState.requirements.businessRules && activeState.requirements.businessRules.length > 0)
    ? activeState.requirements.businessRules
    : [
        `Only authenticated and authorized actors may initiate state transitions.`,
        `All submitted transactions must strictly satisfy domain eligibility criteria before processing.`,
        `Administrative users maintain exclusive permissions to approve operational configurations.`,
        `Audit logging is mandatory for every state change, transaction update, and status selection.`
      ];


  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shadow-xs">
              <Compass className="w-4 h-4" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">System Blueprint</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-sky-50 text-sky-700 border border-sky-200 font-semibold">
              DOMAIN DECOMPOSITION
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Bridging natural-language problem statements into connected SDLC architecture, database entities, and workflows.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/requirements"
            className="px-3.5 py-1.5 rounded-lg bg-white text-slate-700 hover:text-slate-900 border border-slate-200 hover:border-slate-300 text-xs font-mono flex items-center gap-1.5 transition-all shadow-xs"
          >
            <FileText className="w-3.5 h-3.5 text-sky-600" />
            Ada Requirements
          </Link>
          <button
            onClick={() => runFullWorkflow(true)}
            disabled={isAnalyzing}
            className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-sky-500 via-indigo-500 to-indigo-600 text-white font-mono text-xs font-bold hover:opacity-95 transition-all flex items-center gap-2 shadow-md shadow-sky-500/20 cursor-pointer disabled:opacity-50"
          >
            {isAnalyzing ? (
              <>
                <RotateCw className="w-3.5 h-3.5 animate-spin" />
                Pipeline Active ({activeProgressPercent}%)
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                Run 8-Agent Pipeline
              </>
            )}
          </button>
        </div>
      </div>

      {/* A. Project Understanding Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <span className="text-xs font-mono text-slate-800 uppercase font-bold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-sky-600" /> Section A: Project Understanding & Domain Scope
          </span>
          <span className="text-xs font-mono text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 font-semibold">
            UUID: {activeProject?.id || activeState.projectId}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-3">
            <div>
              <span className="text-[11px] font-mono uppercase text-slate-400 block font-semibold">Project Title</span>
              <h2 className="text-lg font-bold text-slate-900 font-mono">{projectName}</h2>
            </div>
            <div>
              <span className="text-[11px] font-mono uppercase text-slate-400 block font-semibold">Problem Being Solved</span>
              <p className="text-xs text-slate-700 font-mono leading-relaxed bg-amber-50/40 p-3.5 rounded-xl border border-amber-200/60">
                {problemStatement || 'No problem statement provided yet.'}
              </p>
            </div>
          </div>

          <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <span className="text-[11px] font-mono uppercase text-slate-500 block font-bold">Domain Category</span>
              <span className="text-xs font-mono text-sky-600 font-bold">
                {backendBlueprint?.domain || activeState.domain || concepts.domainTerm || 'Enterprise Software'}
              </span>
            </div>
            <div>
              <span className="text-[11px] font-mono uppercase text-slate-500 block font-bold">Primary Business Goals</span>
              <ul className="text-xs text-slate-700 font-mono space-y-1 list-disc list-inside mt-1">
                {(backendBlueprint?.goals && backendBlueprint.goals.length > 0)
                  ? backendBlueprint.goals.map((g) => <li key={g.id}>{g.name}</li>)
                  : (
                    <>
                      <li>Automate manual coordination & operations</li>
                      <li>Ensure strict domain criteria verification & governance</li>
                      <li>Deliver real-time visibility for all stakeholders</li>
                      <li>Guarantee transactional integrity & compliance</li>
                    </>
                  )}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* B. Domain Actors */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono text-slate-800 uppercase font-bold flex items-center gap-2">
            <Users className="w-4 h-4 text-purple-600" /> Section B: Domain Actors & Personas ({actorsList.length})
          </span>
          <span className="text-xs font-mono text-slate-400">Derived from problem context & requirements</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {actorsList.map((actor: string, idx: number) => {
            const actorObj = backendBlueprint?.actors?.find((a) => a.name.toLowerCase() === actor.toLowerCase());
            const desc = actorObj?.description || `Primary domain actor interacting with ${actor.toLowerCase()} workflows and notifications.`;
            return (
              <div
                key={idx}
                className="bg-white border border-purple-200/80 rounded-2xl p-4 space-y-2 hover:border-purple-300 shadow-xs hover:shadow-sm transition-all"
              >
                <div className="w-8 h-8 rounded-xl bg-purple-50 border border-purple-200 text-purple-700 flex items-center justify-center font-mono font-bold text-xs">
                  {idx + 1}
                </div>
                <h3 className="text-sm font-bold text-slate-900 font-mono">{actor}</h3>
                <p className="text-[11px] text-slate-500 font-mono leading-relaxed">
                  {desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* C. System Modules */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono text-slate-800 uppercase font-bold flex items-center gap-2">
            <Layers className="w-4 h-4 text-teal-600" /> Section C: System Modules & Functional Boundaries ({modulesList.length})
          </span>
          <span className="text-xs font-mono text-slate-400">Subsystem architecture mapping</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {modulesList.map((mod, idx) => (
            <div
              key={idx}
              className="bg-white border border-teal-200/80 rounded-2xl p-4 space-y-2 hover:border-teal-300 shadow-xs hover:shadow-sm transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 border border-teal-200 font-semibold">
                  {mod.type}
                </span>
                <span className="text-[10px] font-mono text-slate-400 font-semibold">MOD-{idx + 1}</span>
              </div>
              <h4 className="text-sm font-bold text-slate-900 font-mono">{mod.name}</h4>
              <p className="text-xs text-slate-500 font-mono leading-relaxed">
                {mod.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* D. Core Workflows (Visual Flow) */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <span className="text-xs font-mono text-slate-800 uppercase font-bold flex items-center gap-2">
            <Workflow className="w-4 h-4 text-amber-600" /> Section D: Core Sequential Workflows
          </span>
          <span className="text-xs font-mono text-slate-400">End-to-End Operational Lifecycle</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {workflows.map((wf) => (
            <div
              key={wf.step}
              className="bg-amber-50/40 border border-amber-200/70 rounded-xl p-3.5 space-y-2 relative"
            >
              <div className="flex items-center justify-between">
                <span className="w-6 h-6 rounded-full bg-amber-500 text-white font-mono font-bold text-xs flex items-center justify-center shadow-xs">
                  {wf.step}
                </span>
                {wf.step < workflows.length && (
                  <ArrowRight className="w-3.5 h-3.5 text-amber-400 hidden lg:block" />
                )}
              </div>
              <h5 className="text-xs font-bold text-slate-900 font-mono truncate">{wf.title}</h5>
              <p className="text-[11px] text-slate-600 font-mono leading-relaxed line-clamp-3">
                {wf.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* E & F: Domain Entities & Business Rules Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* E. Domain Entities */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <span className="text-xs font-mono text-slate-800 uppercase font-bold flex items-center gap-2">
              <Database className="w-4 h-4 text-orange-600" /> Section E: Domain Entities & Relational Schema
            </span>
            <Link to="/database" className="text-xs font-mono text-orange-600 font-bold hover:underline">
              Inspect ER Diagram
            </Link>
          </div>

          <div className="space-y-3">
            {entitiesList.map((ent, idx) => (
              <div
                key={idx}
                className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-mono space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-slate-900 font-bold">{ent.name}</span>
                  <span className="text-[10px] text-slate-500">
                    {ent.relations.length > 0 ? ent.relations[0] : 'Normalized Table'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {ent.attributes.map((attr, aIdx) => (
                    <span
                      key={aIdx}
                      className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] text-slate-600 shadow-xs"
                    >
                      {attr}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* F. Business Rules */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <span className="text-xs font-mono text-slate-800 uppercase font-bold flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-sky-600" /> Section F: Core Business Rules & Policies
            </span>
            <Link to="/requirements" className="text-xs font-mono text-sky-600 font-bold hover:underline">
              View All Rules
            </Link>
          </div>

          <div className="space-y-2.5">
            {businessRules.map((rule: string | { text?: string; statement?: string; rule?: string }, idx: number) => {
              const ruleText = typeof rule === 'string' ? rule : (rule?.text || rule?.statement || rule?.rule || JSON.stringify(rule));
              return (
                <div
                  key={idx}
                  className="bg-sky-50/50 border border-sky-200/60 rounded-xl p-3 text-xs font-mono flex items-start gap-2.5"
                >
                  <span className="text-sky-600 font-bold shrink-0">BR-{String(idx + 1).padStart(2, '0')}:</span>
                  <span className="text-slate-700 leading-relaxed">{ruleText}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BlueprintPage;
