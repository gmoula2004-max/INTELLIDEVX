import React, { useState } from 'react';
import { NovaDatabaseSchema } from '../../../types';
import { ERDiagram } from '../../database/ERDiagram';
import {
  Database,
  KeyRound,
  Link,
  Code2,
  Check,
  Copy,
  ArrowRight
} from 'lucide-react';

interface NovaRendererProps {
  databaseSchema: NovaDatabaseSchema;
  onRunNova?: () => void;
  isGenerating?: boolean;
}

export const NovaRenderer: React.FC<NovaRendererProps> = ({
  databaseSchema,
  onRunNova,
  isGenerating = false
}) => {
  const [activeTab, setActiveTab] = useState<'erDiagram' | 'tables' | 'relationships' | 'ddl'>('erDiagram');
  const [copied, setCopied] = useState(false);
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(
    databaseSchema.entities[0]?.id || null
  );

  const { databaseType, entities, relationships, sqlDDL } = databaseSchema;

  const handleCopyDDL = () => {
    navigator.clipboard.writeText(sqlDDL);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const selectedEntity = entities.find((e) => e.id === selectedEntityId) || entities[0];

  return (
    <div className="space-y-6">
      {/* 3 Bold Stat Cards from Photo 4 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono">
        <div className="bg-[#F59E0B] rounded-xl p-5 shadow-sm text-slate-950">
          <span className="text-xs font-bold uppercase tracking-wider block text-slate-900/80">Total Tables:</span>
          <span className="text-4xl font-black block mt-1">{entities.length}</span>
        </div>
        <div className="bg-[#10B981] rounded-xl p-5 shadow-sm text-slate-950">
          <span className="text-xs font-bold uppercase tracking-wider block text-slate-900/80">Total Relations:</span>
          <span className="text-4xl font-black block mt-1">{relationships.length}</span>
        </div>
        <div className="bg-[#0284C7] rounded-xl p-5 shadow-sm text-white">
          <span className="text-xs font-bold uppercase tracking-wider block text-sky-100">Current Size:</span>
          <span className="text-4xl font-black block mt-1">1.2 GB</span>
        </div>
      </div>

      {/* Action Bar from Photo 4 */}
      <div className="flex items-center gap-2.5 flex-wrap">
        <button
          onClick={() => setActiveTab('tables')}
          className="px-4 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white font-mono text-xs font-bold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
        >
          + New Table
        </button>
        <button
          onClick={() => setActiveTab('ddl')}
          className="px-4 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-mono text-xs font-bold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
        >
          Import SQL
        </button>
        <button
          onClick={onRunNova}
          disabled={isGenerating}
          className="px-4 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white font-mono text-xs font-bold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <Check className="w-3.5 h-3.5" />
          Validate Schema
        </button>
      </div>

      {/* Top Banner */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono text-slate-500 uppercase font-bold">Database Engine & Topology</span>
          <h3 className="text-lg font-bold text-slate-900 mt-1 flex items-center gap-2 font-mono">
            <Database className="w-5 h-5 text-[#F97316]" />
            {databaseType || 'PostgreSQL 18'}
          </h3>
          <p className="text-xs text-slate-500 mt-1 font-mono">
            Database Design Agent (Nova): Generates relational database schemas, entities, primary/foreign keys, relationships, constraints, indexes, ER modeling, and PostgreSQL-oriented DDL artifacts.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setActiveTab('ddl')}
            className="px-3.5 py-1.5 rounded-xl bg-white text-slate-700 hover:text-slate-900 border border-slate-200 hover:border-slate-300 text-xs font-mono flex items-center gap-1.5 cursor-pointer shadow-xs font-semibold"
          >
            <Code2 className="w-3.5 h-3.5 text-[#F97316]" />
            View SQL
          </button>
          <button
            onClick={handleCopyDDL}
            className="px-3.5 py-1.5 rounded-xl bg-orange-50 text-orange-700 hover:bg-orange-100 border border-orange-200 text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-xs"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy SQL'}
          </button>
          <span className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 dark:bg-neutral-800 dark:text-neutral-300 border border-slate-200 dark:border-neutral-700 text-xs font-mono font-bold">
            {entities.length} Tables
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-2 overflow-x-auto text-sm">
        {([
          { id: 'erDiagram', label: 'ER Schema Visualizer', count: null },
          { id: 'tables', label: 'Entity Data Dictionaries', count: entities.length },
          { id: 'relationships', label: 'Foreign Key Relationships', count: relationships.length },
          { id: 'ddl', label: 'PostgreSQL DDL Scripts', count: null }
        ] as const).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 font-medium border-b-2 transition-all whitespace-nowrap cursor-pointer text-xs font-mono ${
              activeTab === tab.id
                ? 'border-[#F97316] text-[#F97316] font-bold'
                : 'border-transparent text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200'
            }`}
          >
            {tab.label} {tab.count !== null && <span className="text-slate-400 dark:text-neutral-500 font-normal">({tab.count})</span>}
          </button>
        ))}
      </div>

      {/* Tab 1: Interactive ER Schema Visualizer */}
      {activeTab === 'erDiagram' && (
        <ERDiagram
          schema={databaseSchema}
          onRunNova={onRunNova}
          isGenerating={isGenerating}
        />
      )}

      {/* Tab 2: Tables & Dictionary */}
      {activeTab === 'tables' && selectedEntity && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="space-y-2">
            <span className="text-xs font-mono text-slate-500 uppercase block mb-2 font-bold">Select Table:</span>
            {entities.map((e) => (
              <button
                key={e.id}
                onClick={() => setSelectedEntityId(e.id)}
                className={`w-full text-left p-3.5 rounded-xl border font-mono text-xs transition-all flex items-center justify-between cursor-pointer shadow-xs ${
                  selectedEntityId === e.id
                    ? 'bg-orange-50 border-orange-300 ring-2 ring-orange-500/15 text-orange-950 font-bold'
                    : 'bg-white border-slate-200/90 text-slate-600 hover:border-slate-300'
                }`}
              >
                <span>{e.tableName}</span>
                <span className="text-[10px] text-slate-400 font-semibold">{e.attributes.length} cols</span>
              </button>
            ))}
          </div>

          <div className="lg:col-span-3 bg-white border border-slate-200/80 rounded-xl p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h4 className="text-base font-bold text-slate-900 font-mono">{selectedEntity.tableName}</h4>
                <p className="text-xs text-slate-500 font-mono mt-0.5">{selectedEntity.description}</p>
              </div>
              <span className="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-xs font-mono text-slate-700 font-semibold">
                Entity: {selectedEntity.name}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-[11px] uppercase">
                    <th className="pb-2">Column Name</th>
                    <th className="pb-2">Data Type</th>
                    <th className="pb-2">Constraints</th>
                    <th className="pb-2">References</th>
                    <th className="pb-2">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedEntity.attributes.map((attr, i) => (
                    <tr key={i} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 font-bold text-slate-900 flex items-center gap-1.5">
                        {attr.isPrimary && <KeyRound className="w-3 h-3 text-amber-500" />}
                        {attr.isForeign && <Link className="w-3 h-3 text-[#FB923C]" />}
                        {attr.name}
                      </td>
                      <td className="py-2.5 text-orange-600 font-semibold">{attr.type}</td>
                      <td className="py-2.5">
                        <div className="flex gap-1">
                          {attr.isPrimary && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 text-[10px] border border-amber-200 font-bold">PK</span>
                          )}
                          {attr.isForeign && (
                            <span className="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 text-[10px] border border-sky-200 font-bold">FK</span>
                          )}
                          {!attr.isNullable && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] border border-slate-200 font-semibold">NOT NULL</span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 text-slate-500">{attr.references || '—'}</td>
                      <td className="py-2.5 text-slate-600 text-[11px]">{attr.description || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Relationships */}
      {activeTab === 'relationships' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {relationships.map((rel) => (
            <div key={rel.id} className="bg-white border border-slate-200/80 rounded-xl p-4 space-y-3 font-mono text-xs shadow-sm">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200 font-semibold">
                  {rel.id}
                </span>
                <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 font-bold">
                  {rel.type} Cardinality
                </span>
              </div>
              <div className="flex items-center justify-between bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div className="text-slate-900 font-bold">{rel.sourceEntity}</div>
                <ArrowRight className="w-4 h-4 text-[#FB923C]" />
                <div className="text-slate-900 font-bold">{rel.targetEntity}</div>
              </div>
              <div className="text-[11px] text-slate-500">
                <strong className="text-slate-700">Foreign Key:</strong> {rel.foreignKey}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 4: DDL */}
      {activeTab === 'ddl' && (
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 space-y-3 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <span className="text-xs font-mono text-slate-700 font-semibold flex items-center gap-2">
              <Code2 className="w-4 h-4 text-[#FB923C]" /> PostgreSQL 18 DDL Schema Script
            </span>
            <button
              onClick={handleCopyDDL}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-mono flex items-center gap-1.5 cursor-pointer font-medium"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy DDL'}
            </button>
          </div>
          <pre className="text-xs font-mono text-slate-800 p-4 bg-slate-50 rounded-xl border border-slate-200 overflow-x-auto leading-relaxed">
            {sqlDDL}
          </pre>
        </div>
      )}
    </div>
  );
};
