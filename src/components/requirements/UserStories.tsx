import React from 'react';
import { UserStory } from '../../types';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { StatusBadge } from '../common/StatusBadge';
import { CheckCircle2 } from 'lucide-react';

export interface UserStoriesProps {
  stories: UserStory[];
}

export const UserStories: React.FC<UserStoriesProps> = ({ stories }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {stories.map((story) => (
        <Card key={story.id} variant="default" className="p-4.5 flex flex-col justify-between bg-white border border-slate-200/80 rounded-2xl shadow-xs hover:shadow-md hover:border-indigo-200 transition-all">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                {story.id}
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                  {story.storyPoints} SP
                </span>
                <StatusBadge status={story.status || 'Approved'} size="xs" />
              </div>
            </div>

            <div className="space-y-1.5 mb-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 font-sans text-xs">
              <div className="text-slate-900">
                <span className="font-bold text-indigo-600 uppercase font-mono text-[10px] mr-1.5">As a</span>
                <span className="font-semibold">{story.role},</span>
              </div>
              <div className="text-slate-700">
                <span className="font-bold text-sky-600 uppercase font-mono text-[10px] mr-1.5">I want to</span>
                <span>{story.goal},</span>
              </div>
              <div className="text-slate-700">
                <span className="font-bold text-emerald-600 uppercase font-mono text-[10px] mr-1.5">So that</span>
                <span>{story.benefit}.</span>
              </div>
            </div>

            {story.acceptanceCriteria.length > 0 && (
              <div className="space-y-1 mb-2.5">
                <div className="text-[10px] font-bold text-slate-500 uppercase font-mono">
                  Acceptance Criteria:
                </div>
                {story.acceptanceCriteria.map((ac, idx) => (
                  <div key={idx} className="text-xs text-slate-600 flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{ac}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-500 font-mono text-[11px]">Linked Reqs:</span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {(story.linkedRequirements || []).map((reqId) => (
                <Badge key={reqId} variant="purple" size="xs">
                  {reqId}
                </Badge>
              ))}
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
};
