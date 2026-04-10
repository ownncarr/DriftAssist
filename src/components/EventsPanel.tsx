import React from 'react';
import { AlertCircle, AlertTriangle, GitCommit } from 'lucide-react';
import type { DriftEvent } from '../types';

interface EventsPanelProps {
  events: DriftEvent[];
  onSelectEvent: (event: DriftEvent) => void;
}

const EventsPanel: React.FC<EventsPanelProps> = ({ events, onSelectEvent }) => {
  return (
    <div className="h-full flex flex-col glass-panel rounded-xl overflow-hidden bg-[#0f172a]">
      <div className="px-5 py-4 border-b border-slate-800 bg-[#0f172a]">
        <h3 className="text-slate-100 text-sm font-semibold">Activity Log</h3>
        <p className="text-[11px] text-slate-400 font-medium mt-0.5">Real-time event stream</p>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
        {events.length === 0 ? (
          <div className="p-4 text-center mt-8">
            <p className="text-[11px] text-slate-500 font-medium">No activity detected.</p>
          </div>
        ) : (
          events.map((event) => {
            const isHigh = event.severity === 'high';
            const isVChange = event.event_type.includes('version');
            
            let Icon = AlertTriangle;
            let iconColor = "text-amber-500";
            let badgeBg = "bg-amber-500/10 text-amber-500 border border-amber-500/20";
            
            if (isHigh) {
              Icon = AlertCircle;
              iconColor = "text-red-500";
              badgeBg = "bg-red-500/10 text-red-500 border border-red-500/20";
            } else if (isVChange) {
              Icon = GitCommit;
              iconColor = "text-blue-500";
              badgeBg = "bg-blue-500/10 text-blue-500 border border-blue-500/20";
            }

            return (
              <div 
                key={event.id}
                onClick={() => onSelectEvent(event)}
                className="group flex flex-col p-3 rounded-lg border border-transparent hover:border-slate-700 hover:bg-slate-800/50 cursor-pointer transition-colors"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Icon size={14} className={iconColor} />
                    <span className="text-xs font-semibold text-slate-200">
                      {event.event_type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {new Date(event.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </span>
                </div>
                
                <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed mb-2">
                  {event.description}
                </p>

                <div className="flex items-center">
                  <span className={`text-[9px] px-2 py-0.5 rounded uppercase font-semibold tracking-wide ${badgeBg}`}>
                    {isHigh ? 'High Severity' : isVChange ? 'Info' : 'Medium'}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default EventsPanel;
