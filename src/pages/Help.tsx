import React from 'react';
import { PageHeader } from '../components/common/PageHeader';
import { Card } from '../components/common/Card';
import {
  Sparkles,
  Workflow
} from 'lucide-react';

export const HelpPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader
        title="Help, Architecture & Documentation"
        subtitle="Comprehensive reference guide for IntelliDevX: A Multi-Agent AI Framework for Intelligent Requirement Engineering and SDLC Automation."
        badge="Documentation v2.4"
        badgeVariant="purple"
      />

      {/* Project Overview Banner */}
      <Card variant="default" className="p-6 bg-white border border-slate-200/80 rounded-2xl shadow-sm">
        <div className="flex items-center gap-3 mb-3">
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200 shadow-2xs">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 font-sans tracking-tight">IntelliDevX Platform Overview</h2>
            <p className="text-xs font-mono text-emerald-600 font-medium">
              Multi-Agent AI Framework for Intelligent Requirement Engineering and SDLC Automation
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed font-sans mb-4">
          <strong className="text-slate-900">IntelliDevX</strong> consists of 8 specialized AI agents + 1 deterministic QA engine coordinated through a LangGraph state-driven workflow. The platform transforms natural-language project ideas into structured requirements, system architecture blueprints, relational 3NF schemas, OpenAPI 3.1 contracts, static threat models, deterministic test-case specifications, agile delivery roadmaps, and IEEE-830-style SRS documentation.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-100 text-xs font-mono">
          <div>
            <span className="text-slate-400 block text-[10px] tracking-wider">ENGINEERING GUIDANCE</span>
            <strong className="text-slate-800">IEEE-830 Style • Quality Models</strong>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px] tracking-wider">ENGINE</span>
            <strong className="text-indigo-600">LangGraph Orchestration</strong>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px] tracking-wider">PERSISTENCE</span>
            <strong className="text-emerald-600">PostgreSQL Backend</strong>
          </div>
        </div>
      </Card>

      {/* Multi-Agent Architecture Collaboration Mesh */}
      <Card variant="default" className="p-6 space-y-4 bg-white border border-slate-200/80 rounded-2xl shadow-sm">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <Workflow className="w-4 h-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900 font-sans tracking-tight">
            8 Specialized AI Agents + 1 Deterministic QA Engine
          </h3>
        </div>

        <div className="space-y-2.5 text-xs">
          {[
            {
              step: '01',
              title: 'Business Analyst Agent (Ada)',
              desc: 'Elicits domain entities, parses functional requirements, and creates agile user stories with testable acceptance criteria.'
            },
            {
              step: '02',
              title: 'Requirement Quality Agent (Iris)',
              desc: 'Evaluates selected software-quality characteristics using rules, metrics, and diagnostics inspired by established software-quality models.'
            },
            {
              step: '03',
              title: 'Software Architect Agent (Atlas)',
              desc: 'Synthesizes system architecture blueprints, component boundaries, API gateway topologies, and technology stack recommendations.'
            },
            {
              step: '04',
              title: 'Database Design Agent (Nova)',
              desc: 'Database Design Agent (Nova): Generates database design artifacts including relational schemas, entities, primary keys, foreign keys, relationships, constraints, indexes, and PostgreSQL-oriented DDL. The generated DDL is an artifact and is not automatically executed against PostgreSQL.'
            },
            {
              step: '05',
              title: 'API Design Agent (Flux)',
              desc: 'Generates RESTful endpoints, OpenAPI 3.1 specifications, request schemas, and Bearer JWT security tagging.'
            },
            {
              step: '06',
              title: 'Security Review Agent (Sentinel)',
              desc: 'Security Review Agent (Sentinel): Performs static STRIDE-based threat modeling and defensive security-posture analysis. It does not perform invasive penetration testing, live network attacks, or automated exploitation.'
            },
            {
              step: 'QA',
              title: 'Deterministic QA Engine (Component, NOT an AI Agent)',
              desc: 'Deterministic QA Engine: Provides deterministic validation and test-case specification generation according to implemented functionality. Does not automatically execute tests against external applications.'
            },
            {
              step: '07',
              title: 'Project Manager Agent (Orion)',
              desc: 'Synthesizes 4-sprint agile delivery roadmaps, story point estimates, Gantt dependencies, and risk mitigation plans.'
            },
            {
              step: '08',
              title: 'Documentation / SRS Agent (Scribe)',
              desc: 'Compiles all agent outputs into a unified, IEEE-830-style structured Software Requirements Specification document aligned with established requirements-engineering guidance.'
            }
          ].map((item) => (
            <div key={item.step} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-3">
              <span className="font-mono text-xs font-bold text-indigo-600 bg-white px-2 py-0.5 rounded-md border border-slate-200 shadow-2xs shrink-0">
                {item.step}
              </span>
              <div>
                <h4 className="font-bold text-slate-900 font-sans">{item.title}</h4>
                <p className="text-slate-600 mt-0.5 leading-relaxed font-sans">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
