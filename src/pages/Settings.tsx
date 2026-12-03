import React, { useState } from 'react';
import { PageHeader } from '../components/common/PageHeader';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { showToast } from '../hooks/useToast';
import { useTheme, Theme } from '../hooks/useTheme';
import {
  Save,
  Database,
  User,
  Bell,
  SunMoon,
  Gauge,
  Bot,
  Info,
  Sun,
  Moon,
  Monitor,
  Download
} from 'lucide-react';
import { useProjectContext } from '../context/projectContextDef';

export const SettingsPage: React.FC = () => {
  const { resetActiveProject, activeState } = useProjectContext();
  const { theme, setTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<'general' | 'workspace' | 'appearance' | 'notifications' | 'ai-simulation'>('general');

  // General state
  const [userName, setUserName] = useState('Lead Systems Architect');
  const [userRole, setUserRole] = useState('Principal Software Systems Architect');
  const [userEmail, setUserEmail] = useState('architect@intellidevx.local');
  const [organization, setOrganization] = useState('IntelliDevX Engineering Labs');

  // Appearance state
  const [density, setDensity] = useState<'compact' | 'comfortable'>('compact');

  // Notifications state
  const [notifyAgentEvents, setNotifyAgentEvents] = useState(true);
  const [notifyQualityDrops, setNotifyQualityDrops] = useState(true);

  // AI Simulation state
  const [simulationSpeed, setSimulationSpeed] = useState<'fast' | 'normal' | 'realistic'>('normal');
  const [autoProgressStages, setAutoProgressStages] = useState(true);
  const [showSimulatedBadges, setShowSimulatedBadges] = useState(true);

  const handleSave = () => {
    showToast({
      title: 'Settings Saved Successfully',
      description: 'System preferences, simulation speed, and notification rules have been updated.',
      type: 'success'
    });
  };

  const handleResetWorkspace = () => {
    resetActiveProject();
    showToast({
      title: 'Workspace Reset',
      description: 'Active project workspace reset to baseline template.',
      type: 'info'
    });
  };

  const handleExportData = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(activeState, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `intellidevx_workspace_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast({
      title: 'State Exported',
      description: 'Workspace snapshot downloaded as JSON.',
      type: 'success'
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader
        title="Settings & Preferences"
        subtitle="Configure platform preferences, Light/Dark theme appearance, notifications, and AI simulation parameters."
        badge="System Configuration"
        badgeVariant="purple"
        primaryAction={
          <Button variant="primary" size="md" onClick={handleSave} leftIcon={<Save className="w-4 h-4" />}>
            Save Changes
          </Button>
        }
      />

      {/* Settings Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200/80 pb-2 flex-wrap">
        {([
          { id: 'general', name: 'General', icon: <User className="w-3.5 h-3.5" /> },
          { id: 'workspace', name: 'Workspace', icon: <Database className="w-3.5 h-3.5" /> },
          { id: 'appearance', name: 'Appearance', icon: <SunMoon className="w-3.5 h-3.5" /> },
          { id: 'notifications', name: 'Notifications', icon: <Bell className="w-3.5 h-3.5" /> },
          { id: 'ai-simulation', name: 'AI Simulation', icon: <Bot className="w-3.5 h-3.5" /> }
        ] as const).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            {tab.icon}
            {tab.name}
          </button>
        ))}
      </div>

      <div className="space-y-6">
        {/* TAB 1: GENERAL */}
        {activeTab === 'general' && (
          <Card variant="default" className="p-5 space-y-5 bg-white border border-slate-200/80 rounded-2xl shadow-sm">
            <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-500 to-indigo-600 text-white flex items-center justify-center font-extrabold text-base font-mono shadow-md shadow-sky-500/20">
                IX
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 font-sans tracking-tight">{userName}</h3>
                <p className="text-xs text-indigo-600 font-mono font-medium">{userRole}</p>
                <p className="text-xs text-slate-500">{organization}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono font-medium text-slate-600 mb-1">
                  Full Name:
                </label>
                <input
                  type="text"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-medium text-slate-600 mb-1">
                  Engineering Role:
                </label>
                <input
                  type="text"
                  value={userRole}
                  onChange={(e) => setUserRole(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-medium text-slate-600 mb-1">
                  Work Email:
                </label>
                <input
                  type="email"
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-medium text-slate-600 mb-1">
                  Organization / Team:
                </label>
                <input
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
                />
              </div>
            </div>
          </Card>
        )}

        {/* TAB 2: WORKSPACE */}
        {activeTab === 'workspace' && (
          <Card variant="default" className="p-5 space-y-4 bg-white border border-slate-200/80 rounded-2xl shadow-sm">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">Workspace Data Management</h3>
              </div>
            </div>

            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Reset Active Workspace</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Resets active project artifacts, agent execution states, and requirements back to draft.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleResetWorkspace}
                  className="text-rose-600 border-rose-200 hover:bg-rose-50 cursor-pointer shrink-0"
                >
                  Reset Current Data
                </Button>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Export Raw State JSON</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Download full serialized JSON dump of all 8 agent artifacts and RTM traceability.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportData}
                  leftIcon={<Download className="w-3.5 h-3.5" />}
                  className="cursor-pointer shrink-0"
                >
                  Export JSON
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* TAB 3: APPEARANCE */}
        {activeTab === 'appearance' && (
          <Card variant="default" className="p-5 space-y-5 bg-white border border-slate-200/80 rounded-2xl shadow-sm">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <SunMoon className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">Theme & UI Appearance</h3>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-bold text-slate-700 mb-2">
                  Color Theme:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { id: 'light', name: 'Luminous Light (Default)', desc: 'Clean SaaS white with subtle ambient blur and soft borders', icon: <Sun className="w-4 h-4 text-amber-500" /> },
                    { id: 'dark', name: 'Dark Theme', desc: 'Sleek dark mode without pitch-black murkiness', icon: <Moon className="w-4 h-4 text-indigo-400" /> },
                    { id: 'system', name: 'System Preference', desc: 'Sync automatically with OS light/dark schedule', icon: <Monitor className="w-4 h-4 text-sky-500" /> }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTheme(opt.id as Theme)}
                      className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all flex flex-col justify-between ${
                        theme === opt.id
                          ? 'bg-indigo-50/70 border-indigo-500 text-indigo-950 shadow-xs ring-2 ring-indigo-500/20'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          {opt.icon}
                          <span className="text-xs font-bold font-sans">{opt.name}</span>
                        </div>
                        <input
                          type="radio"
                          name="theme-choice"
                          checked={theme === opt.id}
                          onChange={() => setTheme(opt.id as Theme)}
                          className="accent-indigo-600"
                        />
                      </div>
                      <p className="text-[11px] text-slate-500 leading-relaxed">{opt.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <label className="block text-xs font-mono font-bold text-slate-700 mb-2">
                  Information Density:
                </label>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setDensity('compact')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer border ${
                      density === 'compact'
                        ? 'bg-indigo-50 border-indigo-300 text-indigo-700 font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    Compact (Default)
                  </button>
                  <button
                    onClick={() => setDensity('comfortable')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer border ${
                      density === 'comfortable'
                        ? 'bg-indigo-50 border-indigo-300 text-indigo-700 font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    Comfortable
                  </button>
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* TAB 4: NOTIFICATIONS */}
        {activeTab === 'notifications' && (
          <Card variant="default" className="p-5 space-y-4 bg-white border border-slate-200/80 rounded-2xl shadow-sm">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Bell className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">Notification Preferences</h3>
            </div>

            <div className="space-y-2.5">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-900">Agent Lifecycle Events</div>
                  <div className="text-[11px] text-slate-500">Receive notifications when an agent starts or completes synthesis.</div>
                </div>
                <input
                  type="checkbox"
                  checked={notifyAgentEvents}
                  onChange={(e) => setNotifyAgentEvents(e.target.checked)}
                  className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-900">Quality Drop Alerts</div>
                  <div className="text-[11px] text-slate-500">Trigger warnings if requirement ambiguity exceeds threshold.</div>
                </div>
                <input
                  type="checkbox"
                  checked={notifyQualityDrops}
                  onChange={(e) => setNotifyQualityDrops(e.target.checked)}
                  className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                />
              </div>
            </div>
          </Card>
        )}

        {/* TAB 5: AI SIMULATION */}
        {activeTab === 'ai-simulation' && (
          <div className="space-y-4">
            {/* Technical Honesty Notice */}
            <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100 flex items-start gap-3 text-xs">
              <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-slate-900 mb-0.5">
                  AI Simulation Mode Active (Phase 1)
                </div>
                <p className="text-slate-600 leading-relaxed">
                  Real AI integrations will be connected during the backend/AI phase. All NLP parsing, ambiguity checks, architecture blueprints, 3NF schemas, and test matrices are generated via deterministic simulation services.
                </p>
              </div>
            </div>

            <Card variant="default" className="p-5 space-y-4 bg-white border border-slate-200/80 rounded-2xl shadow-sm">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                <Gauge className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Simulation Speed & Execution Controls
                </h3>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-mono font-medium text-slate-600 mb-2">
                    Simulation Speed:
                  </label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      { id: 'fast', name: 'Fast (200ms)', desc: 'Instant previews' },
                      { id: 'normal', name: 'Normal (500ms)', desc: 'Balanced realism' },
                      { id: 'realistic', name: 'Realistic (1200ms)', desc: 'Demo pacing' }
                    ].map((spd) => (
                      <button
                        key={spd.id}
                        type="button"
                        onClick={() => setSimulationSpeed(spd.id as 'fast' | 'normal' | 'realistic')}
                        className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                          simulationSpeed === spd.id
                            ? 'bg-indigo-50 border-indigo-300 text-indigo-950 font-semibold'
                            : 'bg-slate-50 border-slate-200 text-slate-600'
                        }`}
                      >
                        <div className="text-xs font-bold font-mono">{spd.name}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5">{spd.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-2.5">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div>
                      <div className="text-xs font-bold text-slate-900">Auto-Progress SDLC Workflow Stages</div>
                      <div className="text-[11px] text-slate-500">Automatically step through all 7 agent nodes when running orchestrator.</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={autoProgressStages}
                      onChange={(e) => setAutoProgressStages(e.target.checked)}
                      className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div>
                      <div className="text-xs font-bold text-slate-900">Show "Simulated AI" Visual Badges</div>
                      <div className="text-[11px] text-slate-500">Display transparent simulation markers on AI-generated artifacts.</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={showSimulatedBadges}
                      onChange={(e) => setShowSimulatedBadges(e.target.checked)}
                      className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};
