import React, { useState } from 'react';
import { useTheme, Theme } from '../../hooks/useTheme';
import { Sun, Moon, Monitor, Check } from 'lucide-react';

export const ThemeToggle: React.FC = () => {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-1.5 rounded-lg text-app-muted hover:text-app-primary hover:bg-app-hover transition-colors cursor-pointer flex items-center gap-1 border border-transparent hover:border-app-standard"
        title={`Theme: ${theme.charAt(0).toUpperCase() + theme.slice(1)}`}
      >
        {resolvedTheme === 'dark' ? (
          <Moon className="w-4 h-4 text-indigo-400" />
        ) : (
          <Sun className="w-4 h-4 text-amber-500" />
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 top-full mt-1.5 w-36 rounded-xl bg-app-panel border border-app-standard shadow-xl z-50 py-1 text-xs animate-in fade-in zoom-in-95 duration-100">
            <div className="px-2.5 py-1 text-[10px] font-mono uppercase font-bold text-app-muted">
              Appearance
            </div>
            {[
              { id: 'light', label: 'Light (Pro)', icon: <Sun className="w-3.5 h-3.5 text-amber-500" /> },
              { id: 'dark', label: 'Dark (Slate)', icon: <Moon className="w-3.5 h-3.5 text-indigo-400" /> },
              { id: 'system', label: 'System', icon: <Monitor className="w-3.5 h-3.5 text-sky-400" /> }
            ].map((opt) => (
              <button
                key={opt.id}
                onClick={() => {
                  setTheme(opt.id as Theme);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 transition-colors cursor-pointer text-left ${
                  theme === opt.id
                    ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 font-semibold'
                    : 'text-app-secondary hover:bg-app-hover hover:text-app-primary'
                }`}
              >
                <div className="flex items-center gap-2">
                  {opt.icon}
                  <span>{opt.label}</span>
                </div>
                {theme === opt.id && <Check className="w-3.5 h-3.5" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
