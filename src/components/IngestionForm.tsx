import React, { useState } from "react";
import {
  Database,
  RefreshCw,
  Play,
  CheckCircle2,
  AlertCircle,
  Zap,
} from "lucide-react";
import { metricsService } from "../services/api";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface IngestionFormProps {
  onClose: () => void;
  onSuccess: () => void;
}

const IngestionForm: React.FC<IngestionFormProps> = ({ onClose, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<"idle" | "running" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const handleStartSimulation = async () => {
    setLoading(true);
    setStatus("running");
    setError(null);
    try {
      await metricsService.startSimulation();
      setStatus("success");
      onSuccess();
      // Keep open for a bit to show success, then close automatically if preferred
      // setTimeout(onClose, 2000);
    } catch (err: any) {
      console.error("Simulation failed:", err);
      setStatus("error");
      setError(err.response?.data?.detail || "Failed to trigger simulation engine.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Sheet open={true} onOpenChange={(open: boolean) => !open && onClose()}>
      <SheetContent className="sm:max-w-[500px] flex flex-col p-0 h-full border-l border-white/5 overflow-hidden bg-[#030303]">
        <SheetHeader className="px-6 py-6 border-b border-white/5 bg-black/40 backdrop-blur-xl">
          <div className="flex items-center gap-4">
             <div className="h-10 w-10 flex items-center justify-center bg-blue-600/10 border border-blue-500/20 rounded-xl">
                <Database className="text-blue-400" size={20} />
             </div>
             <div>
                <SheetTitle className="text-lg font-black text-white font-outfit">Telemetry Ingestion</SheetTitle>
                <SheetDescription className="text-[10px] font-bold uppercase tracking-[0.15em] mt-0.5 text-slate-500">
                   Automated Ingestion Engine
                </SheetDescription>
             </div>
          </div>
        </SheetHeader>

        <div className="p-8 flex-1 flex flex-col items-center justify-center text-center space-y-8 overflow-y-auto custom-scrollbar">
           <div className="relative">
              <div className={`w-24 h-24 rounded-full border-2 ${status === 'running' ? 'border-blue-500 animate-pulse' : 'border-white/10'} flex items-center justify-center bg-white/[0.02]`}>
                 {status === 'running' ? (
                    <RefreshCw className="text-blue-400 animate-spin" size={32} />
                 ) : status === 'success' ? (
                    <CheckCircle2 className="text-emerald-400" size={32} />
                 ) : status === 'error' ? (
                    <AlertCircle className="text-red-400" size={32} />
                 ) : (
                    <Zap className="text-blue-400" size={32} />
                 )}
              </div>
              {status === 'running' && (
                 <div className="absolute -inset-4 rounded-full border border-blue-500/20 animate-ping opacity-20" />
              )}
           </div>

           <div className="max-w-[280px] space-y-3">
              <h3 className="text-xl font-black text-white font-outfit uppercase tracking-tight">
                 {status === 'running' ? 'Simulation in Progress' : 'Simulation Ready'}
              </h3>
              <p className="text-sm text-slate-400 font-bold leading-relaxed">
                 {status === 'running' 
                    ? 'The simulation engine is pushing a 12-step telemetry sequence to the production baseline.' 
                    : status === 'success'
                    ? 'Telemetry sequence successfully pushed. Your dashboard will update in real-time as data streams in.'
                    : 'Execute the high-fidelity simulator to populate the dashboard with drift-degraded telemetry patterns.'}
              </p>
           </div>

           {status === 'error' && (
              <Card className="bg-red-500/5 border-red-500/10 rounded-2xl w-full">
                 <CardContent className="p-4 text-xs font-mono text-red-400">
                    Error trace: {error}
                 </CardContent>
              </Card>
           )}

           {status === 'success' && (
              <div className="flex flex-col items-center gap-2">
                 <div className="px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span className="text-[10px] font-black uppercase text-emerald-400 tracking-widest">Sequence Initiated</span>
                 </div>
              </div>
           )}
        </div>

        <div className="p-6 border-t border-white/5 bg-black/40 backdrop-blur-xl">
           <Button 
             onClick={handleStartSimulation}
             disabled={loading || status === 'success'}
             className={`w-full h-14 text-sm font-black uppercase tracking-[0.1em] gap-3 shadow-lg rounded-2xl transition-all ${
                status === 'success' 
                   ? 'bg-emerald-600 text-white cursor-default' 
                   : 'bg-blue-600 hover:bg-blue-500 text-white active:scale-[0.98]'
             }`}
           >
             {loading ? (
                <RefreshCw className="animate-spin" size={18} />
             ) : status === 'success' ? (
                <CheckCircle2 size={20} />
             ) : (
                <Play size={18} fill="currentColor" />
             )}
             {status === 'running' ? 'Executing Sequence...' : status === 'success' ? 'Push Complete' : 'Start Simulated Run'}
           </Button>
           
           <Button 
             variant="ghost" 
             onClick={onClose}
             className="w-full mt-3 text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors"
           >
              Return to Control Panel
           </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default IngestionForm;
