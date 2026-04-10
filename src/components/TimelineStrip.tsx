import React from 'react';
import { GitCommit, AlertTriangle, AlertCircle, ChevronRight } from 'lucide-react';
import type { DriftEvent } from '../types';

interface TimelineStripProps {
  events: DriftEvent[];
  onSelectEvent: (event: DriftEvent) => void;
}

const TimelineStrip: React.FC<TimelineStripProps> = ({ events, onSelectEvent }) => {
  const sortedEvents = [...events].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()).slice(-10);

  if (sortedEvents.length === 0) return null;

  return (
    <div className="w-full h-full glass-panel rounded-xl px-5 py-4 flex flex-col pointer-events-auto">
      <div className="mb-3">
        <h3 className="text-slate-100 text-sm font-semibold">Incident Timeline</h3>
      </div>
      
      <div className="flex-1 flex items-center w-full overflow-x-auto custom-scrollbar gap-2 pb-1">
        {sortedEvents.map((event, index) => {
          const isHigh = event.severity === 'high';
          const isVChange = event.event_type.includes('version');
          
          let Icon = AlertTriangle;
          let iconColor = "text-amber-500";
          let badgeClass = "bg-amber-500/10 border-amber-500/20";
          
          if (isHigh) {
            Icon = AlertCircle;
            iconColor = "text-red-500";
            badgeClass = "bg-red-500/10 border-red-500/20";
          } else if (isVChange) {
            Icon = GitCommit;
            iconColor = "text-blue-500";
            badgeClass = "bg-blue-500/10 border-blue-500/20";
          }

          return (
            <React.Fragment key={event.id}>
              <div 
                onClick={() => onSelectEvent(event)}
                className={`flex-shrink-0 min-w-[160px] px-3 py-2 rounded-lg border cursor-pointer transition-colors ${badgeClass} hover:bg-slate-800 backdrop-blur-none group`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <Icon size={12} className={iconColor} />
                  <span className="text-[10px] text-slate-400 font-mono">
                    {new Date(event.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </span>
                </div>
                <h4 className="text-xs font-semibold text-slate-200 truncate group-hover:text-white transition-colors">
                  {event.event_type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </h4>
              </div>

              {index < sortedEvents.length - 1 && (
                <div className="flex-shrink-0 flex items-center justify-center w-5">
                  <ChevronRight size={14} className="text-slate-600" />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

export default TimelineStrip;
