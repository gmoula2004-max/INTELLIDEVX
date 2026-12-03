import React from 'react';
import { NavLink } from 'react-router-dom';
import * as LucideIcons from 'lucide-react';
import { NavItem } from '../../config/navigation';

export interface SidebarItemProps {
  item: NavItem;
  isCollapsed: boolean;
  onClick?: () => void;
}

export const SidebarItem: React.FC<SidebarItemProps> = ({ item, isCollapsed, onClick }) => {
  // Dynamically resolve icon from Lucide
  const IconComponent = (LucideIcons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[item.icon] || LucideIcons.CircleDot;

  if (item.disabled) {
    return (
      <div
        className="group relative flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#8A8F98]/50 cursor-not-allowed select-none transition-colors"
        title={isCollapsed ? `${item.name} (${item.phaseTag || 'Phase 2'})` : undefined}
      >
        <IconComponent className="w-4 h-4 shrink-0 text-[#8A8F98]/40" />

        {!isCollapsed && (
          <span className="flex-1 truncate tracking-tight text-[#8A8F98]/60">{item.name}</span>
        )}

        {!isCollapsed && (
          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded border shrink-0 text-slate-400 bg-slate-100 border-slate-200">
            {item.phaseTag || 'Phase 2'}
          </span>
        )}
      </div>
    );
  }

  return (
    <NavLink
      to={item.href}
      onClick={onClick}
      className={({ isActive }) =>
        `group relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
          isActive
            ? 'bg-gradient-to-r from-[#2563EB] to-[#7C3AED] text-white shadow-md shadow-blue-500/25 font-semibold'
            : 'text-[#94A3B8] hover:text-white hover:bg-white/10'
        }`
      }
      title={isCollapsed ? item.name : undefined}
    >
      {({ isActive }) => (
        <>
          <IconComponent
            className={`w-4 h-4 shrink-0 transition-colors ${
              isActive ? 'text-white' : 'text-[#94A3B8] group-hover:text-white'
            }`}
          />

          {!isCollapsed && (
            <span className="flex-1 truncate tracking-tight">{item.name}</span>
          )}

          {!isCollapsed && item.badge && (
            <span
              className={`text-[9px] font-mono px-1.5 py-0.5 rounded border shrink-0 ${
                item.badgeColor
                  ? item.badgeColor
                  : isActive
                  ? 'text-white bg-white/20 border-white/30 font-semibold'
                  : 'text-slate-500 bg-slate-100 border-slate-200'
              }`}
            >
              {item.badge}
            </span>
          )}
        </>
      )}
    </NavLink>
  );
};
