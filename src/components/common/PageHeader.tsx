import React from 'react';
import { Badge } from './Badge';

export interface PageHeaderProps {
  title: string;
  subtitle: string;
  badge?: string;
  badgeVariant?: 'cyan' | 'emerald' | 'amber' | 'purple';
  primaryAction?: React.ReactNode;
  secondaryActions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  badge,
  badgeVariant = 'purple',
  primaryAction,
  secondaryActions
}) => {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/[0.08] mb-6">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#F7F8F8]">
            {title}
          </h1>
          {badge && <Badge variant={badgeVariant} size="xs">{badge}</Badge>}
        </div>
        <p className="text-xs text-[#8A8F98] mt-1 max-w-3xl leading-relaxed">
          {subtitle}
        </p>
      </div>
      <div className="flex items-center flex-wrap gap-2 shrink-0">
        {secondaryActions}
        {primaryAction}
      </div>
    </div>
  );
};
