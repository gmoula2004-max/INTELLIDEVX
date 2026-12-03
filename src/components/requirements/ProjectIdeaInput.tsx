import React, { useState } from 'react';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Sparkles, Trash2, BookOpen, Wand2 } from 'lucide-react';

export interface ProjectIdeaInputProps {
  initialPrompt: string;
  onAnalyze: (prompt: string) => void;
  isLoading: boolean;
}

const TEMPLATES = [
  {
    title: 'E-Commerce Platform',
    prompt: 'Build an enterprise-grade omnichannel e-commerce platform with real-time inventory reservation, sub-50ms product catalog lookups, distributed shopping carts, and automated order fulfillment routing.'
  },
  {
    title: 'Smart Campus Management',
    prompt: 'Build an enterprise-grade Smart Campus Management System integrating biometric RFID attendance tracking, automated course prerequisite registration, dynamic timetable scheduling, and cafeteria NFC micro-payments.'
  },
  {
    title: 'FinTech NeoBank',
    prompt: 'Build a high-security mobile digital bank supporting multi-currency accounts, real-time peer-to-peer payments, automated savings pots, virtual debit card issuance, and instant KYC verification.'
  },
  {
    title: 'HealthTrack IoT',
    prompt: 'Build a HIPAA-compliant remote patient monitoring cloud platform ingesting real-time wearable telemetry (heart rate, blood pressure), ML anomaly detection, and clinician triage video consultations.'
  }
];

export const ProjectIdeaInput: React.FC<ProjectIdeaInputProps> = ({
  initialPrompt,
  onAnalyze,
  isLoading
}) => {
  const [prompt, setPrompt] = useState(initialPrompt);

  return (
    <Card variant="default" className="p-5 mb-6 bg-white border border-slate-200/80 rounded-2xl shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-600 shadow-2xs">
            <Wand2 className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 font-sans">
              Describe your software project
            </h2>
            <p className="text-xs text-slate-500">
              Provide natural language ideas, user goals, and domain constraints for simulated requirement extraction
            </p>
          </div>
        </div>

        {/* Quick sample template selector */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] text-slate-500 font-mono flex items-center gap-1">
            <BookOpen className="w-3 h-3 text-slate-400" /> Sample Briefs:
          </span>
          {TEMPLATES.map((tmpl) => (
            <button
              key={tmpl.title}
              onClick={() => setPrompt(tmpl.prompt)}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 hover:text-slate-900 transition-colors cursor-pointer shadow-2xs"
            >
              {tmpl.title}
            </button>
          ))}
        </div>
      </div>

      {/* Main Textarea */}
      <div className="relative mb-4">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Example: Build an online food delivery platform where customers can browse restaurants, order food, make payments and track deliveries..."
          rows={4}
          className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white p-3 text-xs text-slate-900 placeholder-slate-400 leading-relaxed resize-y font-sans transition-all focus:outline-none"
        />
        <div className="absolute right-2.5 bottom-2.5 text-[10px] font-mono text-slate-500 bg-white px-2 py-0.5 rounded-md border border-slate-200 shadow-2xs">
          {prompt.length} characters
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
          <span>Business Analyst Agent transforms input into structured functional specifications</span>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPrompt('')}
            disabled={!prompt || isLoading}
            leftIcon={<Trash2 className="w-3.5 h-3.5" />}
          >
            Clear
          </Button>

          <Button
            variant="primary"
            size="md"
            onClick={() => onAnalyze(prompt)}
            isLoading={isLoading}
            disabled={!prompt.trim()}
            leftIcon={<Sparkles className="w-4 h-4" />}
          >
            Analyze Requirements
          </Button>
        </div>
      </div>
    </Card>
  );
};
