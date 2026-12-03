import React from 'react';
import { Modal } from './Modal';
import { Sparkles, CheckCircle2, Loader2, Cpu } from 'lucide-react';
import { AIStepProgress } from '../../services/mockAIService';

export interface AIProcessingModalProps {
  isOpen: boolean;
  title: string;
  agentName: string;
  progress: AIStepProgress | null;
  onCancel?: () => void;
}

export const AIProcessingModal: React.FC<AIProcessingModalProps> = ({
  isOpen,
  title,
  agentName,
  progress,
  onCancel
}) => {
  const currentStep = progress?.step || 1;
  const totalSteps = progress?.totalSteps || 5;
  const percent = Math.min(100, Math.round((currentStep / totalSteps) * 100));

  return (
    <Modal isOpen={isOpen} onClose={onCancel || (() => {})} showCloseButton={false} maxWidth="lg">
      <div className="text-center py-4">
        {/* Animated AI Brain Node */}
        <div className="relative inline-flex items-center justify-center w-16 h-16 mb-5">
          <div className="absolute inset-0 rounded-full bg-indigo-500/15 animate-ping duration-1000" />
          <div className="relative flex items-center justify-center w-14 h-14 rounded-2xl bg-white border border-indigo-200 shadow-sm">
            <Cpu className="w-7 h-7 text-indigo-600 animate-pulse" />
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-mono font-semibold mb-2">
          <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
          {agentName}
        </div>

        <h3 className="text-lg font-bold text-slate-900 tracking-tight">{title}</h3>
        <p className="text-xs text-slate-500 mt-1">Specialized SDLC agent synthesis in progress (Simulated)...</p>

        {/* Progress Bar */}
        <div className="mt-5 mb-2">
          <div className="flex justify-between text-xs text-slate-500 mb-1.5 font-mono">
            <span>Step {currentStep} of {totalSteps}</span>
            <span className="text-indigo-600 font-semibold">{percent}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden border border-slate-200">
            <div
              className="h-full bg-gradient-to-r from-sky-500 via-indigo-500 to-indigo-600 transition-all duration-300 rounded-full"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>

        {/* Current status message */}
        <div className="mt-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-left flex items-start gap-3">
          <Loader2 className="w-4 h-4 text-indigo-600 animate-spin shrink-0 mt-0.5" />
          <div>
            <div className="text-[11px] font-semibold text-slate-700 uppercase tracking-wider font-mono">Current Operation</div>
            <p className="text-xs text-slate-500 mt-0.5 font-mono">
              {progress?.message || 'Processing engineering pipeline...'}
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-500 font-mono">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          Deterministic quality and engineering constraints enforced
        </div>
      </div>
    </Modal>
  );
};
