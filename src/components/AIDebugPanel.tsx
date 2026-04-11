import React from "react";
import { ShieldCheck, Terminal, BrainCircuit, Info, RefreshCw } from "lucide-react";
import type { DriftEvent } from "../types";
import { metricsService } from "../services/api";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

interface AIDebugPanelProps {
  event: DriftEvent | null;
  explanation: string;
  onClose: () => void;
  onAcknowledge: (eventId: number) => void;
  loading: boolean;
}

const AIDebugPanel: React.FC<AIDebugPanelProps> = ({
  event,
  explanation,
  onClose,
  onAcknowledge,
  loading,
}) => {
  const [isAckLoading, setIsAckLoading] = React.useState(false);

  if (!event && !loading) return null;

  const handleAcknowledge = async () => {
    if (!event) return;
    setIsAckLoading(true);
    try {
      await metricsService.acknowledgeEvent(event.id);
      onAcknowledge(event.id);
      onClose();
    } catch (error) {
      console.error('Acknowledgment failed:', error);
      alert('Failed to acknowledge incident.');
    } finally {
      setIsAckLoading(false);
    }
  };

  return (
    <Sheet open={!!event || loading} onOpenChange={(open: boolean) => !open && onClose()}>
      <SheetContent className="sm:max-w-[540px] flex flex-col p-0 h-full border-l border-white/5 overflow-hidden bg-[#030303]">
        <SheetHeader className="px-6 py-6 border-b border-white/5 bg-black/40 backdrop-blur-xl">
          <div className="flex items-center gap-4">
             <div className="h-10 w-10 flex items-center justify-center bg-blue-600/10 border border-blue-500/20 rounded-xl">
                <BrainCircuit className="text-blue-400" size={20} />
             </div>
             <div>
                <SheetTitle className="text-lg font-black text-white font-outfit">Deep Logic Analysis</SheetTitle>
                <SheetDescription className="text-[10px] font-bold uppercase tracking-[0.15em] mt-0.5 text-slate-500">
                   AI-Grounded Root Cause Diagnosis
                </SheetDescription>
             </div>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-6 md:p-8 custom-scrollbar">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-full gap-5 opacity-40">
              <div className="relative">
                <div className="w-12 h-12 border-2 border-white/5 border-t-blue-500 rounded-full animate-spin"></div>
                <Terminal size={16} className="absolute inset-0 m-auto text-blue-400" />
              </div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 animate-pulse">
                Synthesizing Incident Context...
              </p>
            </div>
          ) : (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
              {/* Event Metadata Strip */}
              <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                <div className="space-y-1.5 p-4 rounded-2xl bg-white/[0.03] border border-white/5 glass-card">
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block mb-1">
                    Priority
                  </span>
                  <Badge 
                    className={`h-5 text-[8px] px-2 font-black tracking-widest ${
                      event?.severity === "high" ? "bg-red-500/10 text-red-400 border-red-500/20" : "bg-blue-500/10 text-blue-400 border-blue-500/20"
                    }`}
                  >
                    {event?.severity.toUpperCase()} ALERT
                  </Badge>
                </div>
                <div className="space-y-1.5 p-4 rounded-2xl bg-white/[0.03] border border-white/5 glass-card">
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block mb-1">
                    Signal Class
                  </span>
                  <span className="text-[10px] font-black text-white block tracking-tight">
                    {event?.event_type.toUpperCase().replace('_', ' ')}
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                 <div className="flex items-center gap-2">
                    <Info size={14} className="text-blue-400" />
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-400">Technical Summary</h4>
                 </div>
                 <div className="text-[13px] text-slate-300 font-medium leading-relaxed bg-white/[0.02] border border-white/5 p-5 rounded-2xl">
                    {event?.description}
                 </div>
              </div>

              <Separator className="bg-white/5" />

              {/* Explanation format */}
              <div className="space-y-4">
                 <div className="flex items-center gap-2">
                    <Terminal size={14} className="text-blue-400" />
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-400">Diagnostic Narrative</h4>
                 </div>
                 <div className="text-[13px] text-slate-300 font-normal leading-relaxed whitespace-pre-wrap font-sans selection:bg-blue-500/30">
                   {explanation}
                 </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {!loading && (
          <div className="p-6 border-t border-white/5 bg-black/40 backdrop-blur-xl">
            <Button
              onClick={handleAcknowledge}
              disabled={isAckLoading}
              className="w-full h-12 text-sm font-bold gap-3 shadow-lg bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-all"
            >
              {isAckLoading ? <RefreshCw className="animate-spin" size={16} /> : <ShieldCheck size={18} />}
              Acknowledge Diagnosis
            </Button>
            <p className="text-[10px] text-center text-slate-500 mt-4 font-bold uppercase tracking-widest opacity-60">
               Incident Archival Protocol
            </p>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default AIDebugPanel;
