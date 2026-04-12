import React, { useState } from "react";
import {
  Database,
  RefreshCw,
  Play,
  CheckCircle2,
  AlertCircle,
  Zap,
  Copy,
  Terminal,
  Wifi,
  Braces,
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
import { Badge } from "@/components/ui/badge";

interface IngestionFormProps {
  onClose: () => void;
  onSuccess: () => void;
  onModeChange?: (mode: IngestionMode) => void;
}

type IngestionMode = "simulation" | "sync";

const IngestionForm: React.FC<IngestionFormProps> = ({ onClose, onSuccess, onModeChange }) => {
  const [mode, setMode] = useState<IngestionMode>("simulation");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<"idle" | "running" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const API_URL = window.location.origin + "/api/log-metrics";

  const handleStartSimulation = async () => {
    setLoading(true);
    setStatus("running");
    setError(null);
    try {
      await metricsService.startSimulation();
      
      // Delay for 1.5s to allow the first simulator payload to hit the DB
      setTimeout(() => {
        setStatus("success");
        onSuccess();
      }, 1500);
    } catch (err: any) {
      console.error("Simulation failed:", err);
      setStatus("error");
      setError(err.response?.data?.detail || "Failed to trigger simulation engine.");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const jsonSnippet = `{
  "model_name": "Model_Alpha_01",
  "model_version": "1.0.0",
  "accuracy": 0.95,
  "feature_stats": [
    {
      "feature_name": "feature_01",
      "mean": 500,
      "std": 50
    }
  ]
}`;

  return (
    <Sheet open={true} onOpenChange={(open: boolean) => !open && onClose()}>
      <SheetContent className="sm:max-w-[540px] flex flex-col p-0 h-full border-l border-white/5 overflow-hidden bg-[#030303]">
        <SheetHeader className="px-6 py-6 border-b border-white/5 bg-black/40 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
               <div className="h-10 w-10 flex items-center justify-center bg-blue-600/10 border border-blue-500/20 rounded-xl">
                  <Database className="text-blue-400" size={20} />
               </div>
               <div>
                  <SheetTitle className="text-lg font-black text-white font-outfit">Telemetry Ingestion</SheetTitle>
                  <SheetDescription className="text-[10px] font-bold uppercase tracking-[0.15em] mt-0.5 text-slate-500">
                     Ingestion Control Panel
                  </SheetDescription>
               </div>
            </div>
            <div className="flex bg-white/5 p-1 rounded-xl border border-white/5">
                <button 
                  onClick={() => { setMode("simulation"); onModeChange?.("simulation"); }}
                  className={`px-3 py-1.5 text-[9px] font-black uppercase tracking-widest rounded-lg transition-all ${mode === 'simulation' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  Simulation
                </button>
                <button 
                  onClick={() => { setMode("sync"); onModeChange?.("sync"); }}
                  className={`px-3 py-1.5 text-[9px] font-black uppercase tracking-widest rounded-lg transition-all ${mode === 'sync' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  Live Sync
                </button>
            </div>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-8">
          {mode === "simulation" ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-8 animate-in fade-in zoom-in duration-300">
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
                    Execute the high-fidelity simulator to populate the dashboard with drift-degraded telemetry patterns.
                  </p>
              </div>

              {status === 'error' && (
                  <Card className="bg-red-500/5 border-red-500/10 rounded-2xl w-full">
                    <CardContent className="p-4 text-xs font-mono text-red-400">
                        Error trace: {error}
                    </CardContent>
                  </Card>
              )}
            </div>
          ) : (
            <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-300">
               <div className="bg-blue-600/5 border border-blue-500/10 rounded-2xl p-6 flex flex-col items-center text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-blue-600/20 flex items-center justify-center relative">
                     <Wifi className="text-blue-400 animate-pulse" size={24} />
                     <div className="absolute inset-0 rounded-full border border-blue-500/30 animate-ping opacity-20" />
                  </div>
                  <div className="space-y-2">
                     <h3 className="text-lg font-black text-white font-outfit uppercase">Broadcast Inbound Logs</h3>
                     <p className="text-xs text-slate-400 font-medium leading-relaxed max-w-[340px]">
                        To stream your training progress live, simply send a POST request to the endpoint below. DriftAssist will automatically detect drift patterns as your logs hit the pipeline.
                     </p>
                  </div>
               </div>

               <div className="space-y-4">
                  <div className="flex items-center gap-2 mb-2">
                     <Terminal className="text-blue-400" size={14} />
                     <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Target Ingestion URL</h4>
                  </div>
                  
                  <div className="bg-white/[0.03] border border-white/5 rounded-xl p-4 flex items-center justify-between group">
                    <code className="text-xs text-blue-400 font-bold">{API_URL}</code>
                    <Button variant="ghost" size="icon" onClick={() => copyToClipboard(API_URL)} className="h-8 w-8 text-slate-600 hover:text-white transition-opacity">
                        <Copy size={14} />
                    </Button>
                  </div>
               </div>

               <div className="space-y-4">
                  <div className="flex items-center justify-between mb-2">
                     <div className="flex items-center gap-2">
                        <Braces size={12} className="text-emerald-400" />
                        <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Required Payload Format</h4>
                     </div>
                     <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[9px] font-black uppercase tracking-widest">JSON</Badge>
                  </div>
                  
                  <div className="bg-black/60 border border-white/5 rounded-2xl overflow-hidden relative group">
                     <pre className="p-5 text-[11px] font-mono text-slate-300 overflow-x-auto leading-relaxed scrollbar-hide">
                        {jsonSnippet}
                     </pre>
                     <Button 
                        onClick={() => copyToClipboard(jsonSnippet)}
                        className="absolute top-3 right-3 h-8 px-3 text-[9px] font-black uppercase bg-white/5 hover:bg-white/10 border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity"
                     >
                        <Copy size={12} className="mr-1.5" /> Copy JSON
                     </Button>
                  </div>
               </div>
            </div>
          )}
        </div>

        <div className="p-6 border-t border-white/5 bg-black/40 backdrop-blur-xl">
           {mode === "simulation" ? (
             <Button 
               onClick={handleStartSimulation}
               disabled={loading || status === 'success'}
               className={`w-full h-14 text-sm font-black uppercase tracking-[0.1em] gap-3 shadow-lg rounded-2xl transition-all ${
                  status === 'success' 
                     ? 'bg-emerald-600 text-white cursor-default' 
                     : 'bg-blue-600 hover:bg-blue-500 text-white active:scale-[0.98]'
               }`}
             >
               {loading ? <RefreshCw className="animate-spin" size={18} /> : status === 'success' ? <CheckCircle2 size={20} /> : <Play size={18} fill="currentColor" />}
               {status === 'running' ? 'Executing Sequence...' : status === 'success' ? 'Push Complete' : 'Start Simulated Run'}
             </Button>
           ) : (
             <div className="bg-blue-600 text-white p-4 rounded-2xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                   <div className="w-2 h-2 rounded-full bg-white animate-ping" />
                   <span className="text-xs font-black uppercase tracking-widest">Dashboard Listening</span>
                </div>
                <span className="text-[10px] font-bold opacity-60 uppercase tracking-tight italic">Waiting for feed...</span>
             </div>
           )}
           
           <Button variant="ghost" onClick={onClose} className="w-full mt-3 text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white">
              Return to Control Panel
           </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default IngestionForm;
