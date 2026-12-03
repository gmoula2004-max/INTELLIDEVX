import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { MobileSidebar } from './MobileSidebar';
import { CommandPalette } from '../command/CommandPalette';
import { ToastContainer } from '../common/ToastContainer';
import { useProjectContext } from '../../context/projectContextDef';
import { AlertCircle, X } from 'lucide-react';

export const AppLayout: React.FC = () => {
  const { lastError, clearError } = useProjectContext();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isCommandOpen, setIsCommandOpen] = useState(false);

  // Global Ctrl + K / Cmd + K listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="min-h-screen bg-[#F0F4FA] dark:bg-[#0A0A0B] text-slate-900 dark:text-[#EDEDED] flex flex-row transition-colors relative overflow-hidden">
      {/* Subtle Ambient Background Gradients */}
      <div className="pointer-events-none fixed -top-24 left-1/4 w-[600px] h-[600px] bg-blue-400/5 dark:bg-sky-500/10 rounded-full blur-[140px] -z-0" />
      <div className="pointer-events-none fixed -top-20 right-1/6 w-[650px] h-[650px] bg-purple-400/5 dark:bg-purple-500/10 rounded-full blur-[140px] -z-0" />
      <div className="pointer-events-none fixed bottom-0 right-1/3 w-[450px] h-[450px] bg-indigo-400/5 dark:bg-indigo-500/5 rounded-full blur-[120px] -z-0" />

      {/* Desktop Sidebar */}
      <div className="hidden lg:block shrink-0 relative z-40">
        <Sidebar
          isCollapsed={isCollapsed}
          onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
        />
      </div>

      {/* Mobile Drawer */}
      <MobileSidebar
        isOpen={isMobileOpen}
        onClose={() => setIsMobileOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        <Header
          onOpenMobileSidebar={() => setIsMobileOpen(true)}
          onOpenCommandPalette={() => setIsCommandOpen(true)}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-7xl w-full mx-auto animate-in fade-in duration-150">
          {lastError && (
            <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-mono text-rose-800 flex items-start justify-between gap-3 shadow-xs">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{lastError}</span>
              </div>
              <button
                onClick={clearError}
                className="p-0.5 rounded hover:bg-rose-100 text-rose-600 cursor-pointer shrink-0"
                title="Dismiss error"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <Outlet />
        </main>
      </div>

      {/* Command Palette */}
      <CommandPalette
        isOpen={isCommandOpen}
        onClose={() => setIsCommandOpen(false)}
      />

      {/* Toast Notifications */}
      <ToastContainer />
    </div>
  );
};
