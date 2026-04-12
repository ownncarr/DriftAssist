import React from "react";
import {
  GitCommit,
  AlertTriangle,
  AlertCircle,
  ChevronRight,
  History,
} from "lucide-react";
import type { DriftEvent } from "../types";
import { Card } from "@/components/ui/card";

interface TimelineStripProps {
  events: DriftEvent[];
  onSelectEvent: (event: DriftEvent) => void;
}

const TimelineStrip: React.FC<TimelineStripProps> = ({
  events,
  onSelectEvent,
}) => {
  const sortedEvents = [...events]
    .sort(
      (a, b) =>
        new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    )
    .slice(-10);

  if (sortedEvents.length === 0) return null;

  return (
    <Card className="w-full h-full bg-black/40 backdrop-blur-xl border-white/5 flex flex-col p-4 glass-card">
      <div className="mb-3 flex items-center gap-2">
        <History size={14} className="text-blue-400" />
        <h3 className="text-white text-[11px] font-black uppercase tracking-[0.2em] font-outfit">
          Chronological Audit
        </h3>
      </div>

      <div className="flex-1 flex items-center w-full overflow-x-auto custom-scrollbar gap-2 pb-1">
        {sortedEvents.map((event, index) => {
          const isAnomaly = event.event_type === "accuracy_anomaly";
          const isDrift = event.event_type === "feature_drift";
          const isVChange = event.event_type.includes("version");

          let Icon = AlertTriangle;
          let iconColor = "text-amber-400";
          let glowColor = "rgba(245, 158, 11, 0.4)";
          let barColor = "bg-amber-500";
          let badgeBorder = "border-white/5 bg-white/[0.03]";

          if (isAnomaly) {
            Icon = AlertCircle;
            iconColor = "text-red-400";
            glowColor = "rgba(239, 68, 68, 0.4)";
            barColor = "bg-red-500";
          } else if (isDrift) {
            Icon = AlertTriangle;
            iconColor = "text-amber-400";
            glowColor = "rgba(245, 158, 11, 0.4)";
            barColor = "bg-amber-500";
          } else if (isVChange) {
            Icon = GitCommit;
            iconColor = "text-blue-400";
            glowColor = "rgba(59, 130, 246, 0.4)";
            barColor = "bg-blue-500";
          }

          return (
            <React.Fragment key={event.id}>
              <button
                onClick={() => onSelectEvent(event)}
                className={`flex-shrink-0 min-w-[150px] px-4 py-3 rounded-2xl border text-left transition-all duration-300 hover:bg-white/[0.08] hover:border-white/10 group relative overflow-hidden ${badgeBorder} ${
                  event.is_acknowledged ? 'opacity-40 grayscale hover:grayscale-0' : ''
                }`}
              >
                {/* Status Bar */}
                <div className={`absolute top-0 left-0 right-0 h-0.5 ${barColor} opacity-70`} />
                
                <div className="flex items-center gap-2 mb-2">
                  <div className={`p-1.5 rounded-lg bg-black/40 border border-white/5 ${iconColor}`} style={{ boxShadow: `0 0 12px ${glowColor}` }}>
                    <Icon size={12} />
                  </div>
                  <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">
                    {new Date(event.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <h4 className="text-[11px] font-bold text-white truncate leading-tight group-hover:text-blue-400 transition-colors">
                  {event.event_type
                    .replace("_", " ")
                    .replace(/\b\w/g, (l) => l.toUpperCase())}
                </h4>
              </button>

              {index < sortedEvents.length - 1 && (
                <div className="flex-shrink-0 flex items-center justify-center w-4">
                  <ChevronRight size={14} className="text-slate-700" />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </Card>
  );
};

export default TimelineStrip;
