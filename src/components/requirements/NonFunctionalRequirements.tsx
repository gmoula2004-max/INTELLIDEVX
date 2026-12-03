import React from 'react';
import { NonFunctionalRequirement } from '../../types';
import { Card } from '../common/Card';
import { StatusBadge } from '../common/StatusBadge';
import { Gauge, Shield, Server, Zap, RefreshCw, Cpu } from 'lucide-react';

export interface NonFunctionalRequirementsProps {
  nfrs: NonFunctionalRequirement[];
}

export const NonFunctionalRequirements: React.FC<NonFunctionalRequirementsProps> = ({ nfrs }) => {
  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'Performance':
        return <Zap className="w-3.5 h-3.5 text-[#D4A017]" />;
      case 'Security':
        return <Shield className="w-3.5 h-3.5 text-[#7170FF]" />;
      case 'Availability':
        return <Server className="w-3.5 h-3.5 text-[#27A644]" />;
      case 'Scalability':
        return <Gauge className="w-3.5 h-3.5 text-[#8B7FD6]" />;
      case 'Maintainability':
        return <RefreshCw className="w-3.5 h-3.5 text-[#4B9FE1]" />;
      default:
        return <Cpu className="w-3.5 h-3.5 text-[#8A8F98]" />;
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {nfrs.map((nfr) => (
        <Card key={nfr.id} variant="default" className="p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-[#7170FF] bg-[#5E6AD2]/12 px-2 py-0.5 rounded border border-[#5E6AD2]/25">
                  {nfr.id}
                </span>
                <span className="text-xs font-semibold text-[#F7F8F8] flex items-center gap-1.5">
                  {getCategoryIcon(nfr.category)}
                  {nfr.category}
                </span>
              </div>
              <StatusBadge status={nfr.status || 'Approved'} size="xs" />
            </div>

            <h4 className="text-xs font-bold text-[#F7F8F8] font-sans mb-1.5">{nfr.title}</h4>
            <p className="text-xs text-[#D0D6E0] leading-relaxed font-sans mb-3">{nfr.statement}</p>
          </div>

          <div className="pt-2.5 border-t border-white/[0.08] flex items-center justify-between gap-2 text-xs font-mono">
            <span className="text-[#8A8F98] font-medium">{nfr.metric}:</span>
            <span className="text-[#7170FF] bg-[#5E6AD2]/12 px-2 py-0.5 rounded border border-[#5E6AD2]/25 font-bold text-[11px]">
              {nfr.targetValue}
            </span>
          </div>
        </Card>
      ))}
    </div>
  );
};
