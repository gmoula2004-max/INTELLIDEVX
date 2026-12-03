import React from 'react';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

export const NextActionCard: React.FC = () => {
  return (
    <Card variant="default" className="p-5 sm:p-6 mb-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 rounded-lg bg-[#5E6AD2]/12 border border-[#5E6AD2]/25 text-[#7170FF] shrink-0 mt-0.5">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-[#7170FF] bg-[#5E6AD2]/12 px-2 py-0.5 rounded border border-[#5E6AD2]/25">
                NEXT RECOMMENDED ACTION
              </span>
              <span className="text-xs text-[#8A8F98] font-mono">• Database Schema Ready</span>
            </div>
            <h4 className="text-base font-bold text-[#F7F8F8] font-sans">
              API Design is ready to begin
            </h4>
            <p className="text-xs text-[#8A8F98] mt-1 max-w-2xl leading-relaxed">
              The Database Design Agent has finalized the 8 relational entities. Recommended next step: Generate REST API specifications and OpenAPI contracts.
            </p>
          </div>
        </div>

        <div className="shrink-0">
          <Link to="/api">
            <Button variant="primary" size="md" rightIcon={<ArrowRight className="w-4 h-4" />}>
              Generate API Design →
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
};
