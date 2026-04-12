import React from 'react';
import { AlertCircle, AlertTriangle, GitCommit, ScrollText } from 'lucide-react';
import type { DriftEvent } from '../types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface EventsPanelProps {
  events: DriftEvent[];
  onSelectEvent: (event: DriftEvent) => void;
}

const EventsPanel: React.FC<EventsPanelProps> = ({ events, onSelectEvent }) => {
  return (
    <Card className="h-full flex flex-col bg-black/40 backdrop-blur-xl border-white/5 overflow-hidden glass-card">
      <CardHeader className="px-5 py-5 border-b border-white/5">
        <div className="flex items-center gap-2 mb-1">
           <ScrollText size={16} className="text-blue-400" />
           <CardTitle className="text-sm font-black uppercase tracking-widest text-white font-outfit">Signal Stream</CardTitle>
        </div>
        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em]">Operational Telemetry List</p>
      </CardHeader>

      <CardContent className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
        {events.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-8 opacity-20">
            <ScrollText size={32} className="mb-2 text-slate-500" />
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Zero detections in current window.</p>
          </div>
        ) : (
          events.map((event) => {
            const isAnomaly = event.event_type === 'accuracy_anomaly';
            const isDrift = event.event_type === 'feature_drift';
            const isVChange = event.event_type.includes('version');
            
            let Icon = AlertTriangle;
            let iconColor = "text-amber-400";
            let badgeClass = "bg-amber-500/10 border-amber-500/20 text-amber-500";
            
            if (isAnomaly) {
              Icon = AlertCircle;
              iconColor = "text-red-400";
              badgeClass = "bg-red-500/10 border-red-500/20 text-red-500";
            } else if (isDrift) {
              Icon = AlertTriangle;
              iconColor = "text-amber-400";
              badgeClass = "bg-amber-500/10 border-amber-500/20 text-amber-500";
            } else if (isVChange) {
              Icon = GitCommit;
              iconColor = "text-blue-400";
              badgeClass = "bg-blue-500/10 border-blue-500/20 text-blue-500";
            }

            return (
              <div 
                key={event.id}
                onClick={() => onSelectEvent(event)}
                className={`group flex flex-col p-4 rounded-2xl border border-white/5 transition-all duration-300 cursor-pointer min-w-0 overflow-hidden ${
                  event.is_acknowledged ? 'opacity-50 grayscale hover:grayscale-0' : 'hover:bg-white/[0.04] hover:border-white/10 shadow-lg hover:shadow-blue-500/5'
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg bg-black/40 border border-white/5 shadow-inner ${iconColor}`}>
                       <Icon size={14} />
                    </div>
                    <div>
                      <h4 className="text-[11px] font-bold text-white leading-none mb-1 tracking-tight truncate max-w-[180px]">
                        {event.event_type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </h4>
                      <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">
                         {new Date(event.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </span>
                    </div>
                  </div>
                </div>
                
                <p className="text-[11px] text-slate-400 leading-relaxed mb-4 line-clamp-2">
                  {event.description}
                </p>

                <div className="flex items-center justify-between mt-auto">
                  <Badge className={`text-[8px] font-black uppercase tracking-[0.1em] h-5 px-2 rounded-md ${badgeClass}`}>
                    {isAnomaly ? 'CRITICAL' : isVChange ? 'Deployment' : 'ADVISORY'}
                  </Badge>
                  {event.is_acknowledged && (
                    <span className="text-[8px] font-bold text-emerald-500 tracking-widest uppercase">Resolved</span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
};

export default EventsPanel;
