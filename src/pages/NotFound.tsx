import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { LayoutDashboard, ArrowLeft } from 'lucide-react';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center p-6 space-y-6">
      <div className="w-16 h-16 rounded-xl bg-[#5E6AD2]/12 border border-[#5E6AD2]/30 flex items-center justify-center text-[#7170FF] font-mono text-2xl font-bold">
        404
      </div>

      <div className="space-y-2 max-w-md">
        <h1 className="text-2xl font-bold text-[#F7F8F8] font-sans tracking-tight">
          Page Not Found
        </h1>
        <p className="text-xs text-[#8A8F98] leading-relaxed font-sans">
          The requested engineering workspace route could not be resolved. Use the command center navigation or search palette to locate your SDLC artifacts.
        </p>
      </div>

      <div className="flex items-center gap-3 pt-2">
        <Link to="/">
          <Button variant="primary" size="md" leftIcon={<LayoutDashboard className="w-4 h-4" />}>
            Command Center
          </Button>
        </Link>
        <Link to="/projects">
          <Button variant="outline" size="md" leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Projects Directory
          </Button>
        </Link>
      </div>
    </div>
  );
};
