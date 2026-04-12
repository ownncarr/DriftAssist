import React, { useState } from "react";
import { 
  Trash2, 
  Calendar, 
  Cpu, 
  ShieldAlert,
  ArrowRight
} from "lucide-react";
import type { ModelDef } from "../types";
import { metricsService } from "../services/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ModelsPanelProps {
  models: ModelDef[];
  onRefresh: () => void;
  onSelectModel: (name: string) => void;
}

const ModelsPanel: React.FC<ModelsPanelProps> = ({ models, onRefresh, onSelectModel }) => {
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleDelete = async (id: number) => {
    if (deletingId !== id) {
      setDeletingId(id);
      return;
    }

    setIsProcessing(true);
    try {
      await metricsService.deleteModel(id);
      onRefresh();
      setDeletingId(null);
    } catch (error) {
      console.error("Failed to delete model:", error);
      alert("Failed to delete model. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col gap-1">
        <h2 className="text-3xl font-black text-white font-outfit uppercase tracking-tight">
          Model Inventory
        </h2>
        <p className="text-sm text-slate-500 font-bold uppercase tracking-widest">
          Manage and purge telemetry lineages
        </p>
      </div>

      <Card className="glass-card border-white/5 bg-white/[0.02] overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/5 bg-white/[0.02]">
                  <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Identity</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Registered</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {models.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-6 py-20 text-center">
                       <div className="flex flex-col items-center gap-3">
                          <Cpu className="text-slate-700" size={40} />
                          <p className="text-sm text-slate-500 font-bold">No models identified in current telemetry stream.</p>
                       </div>
                    </td>
                  </tr>
                ) : (
                  models.map((model) => (
                    <tr key={model.id} className="group hover:bg-white/[0.02] transition-colors">
                      <td className="px-6 py-6">
                        <div className="flex items-center gap-4">
                          <div className="h-10 w-10 rounded-xl bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">
                             <Cpu size={20} />
                          </div>
                          <div>
                            <div className="text-sm font-black text-white font-outfit uppercase tracking-wide">
                              {model.name}
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5">
                               <Badge variant="outline" className="text-[8px] font-black h-4 px-1 border-white/10 text-slate-500">
                                 v1.0.0
                               </Badge>
                               <span className="text-[10px] text-slate-600 font-bold uppercase tracking-tighter">Production Stack</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-6">
                        <div className="flex items-center gap-2 text-slate-400">
                          <Calendar size={14} className="text-slate-600" />
                          <span className="text-xs font-mono">
                            {new Date(model.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => onSelectModel(model.name)}
                            className="h-8 gap-2 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-white hover:bg-white/5"
                          >
                            View <ArrowRight size={12} />
                          </Button>
                          
                          <Button 
                            variant={deletingId === model.id ? "destructive" : "ghost"}
                            size="sm"
                            disabled={isProcessing}
                            onClick={() => handleDelete(model.id)}
                            className={`h-8 gap-2 text-[10px] font-black uppercase tracking-widest transition-all ${
                              deletingId === model.id 
                                ? "bg-red-600 hover:bg-red-700 animate-in fade-in zoom-in duration-200" 
                                : "text-slate-500 hover:text-red-400 hover:bg-red-400/10"
                            }`}
                          >
                            {deletingId === model.id ? (
                              <>
                                <ShieldAlert size={12} /> Confirm Purge
                              </>
                            ) : (
                               <>
                                <Trash2 size={12} /> Purge Data
                               </>
                            )}
                          </Button>
                          
                          {deletingId === model.id && (
                             <Button 
                                variant="ghost" 
                                size="sm" 
                                onClick={() => setDeletingId(null)}
                                className="h-8 text-[10px] font-black uppercase text-slate-500"
                             >
                               Cancel
                             </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <div className="p-6 rounded-2xl bg-blue-500/5 border border-blue-500/10 flex items-start gap-4">
        <ShieldAlert className="text-blue-400 mt-1" size={18} />
        <div>
          <h4 className="text-xs font-black text-blue-400 uppercase tracking-widest mb-1">Environmental Control</h4>
          <p className="text-[10px] text-slate-500 font-bold leading-relaxed">
            Deleting a model identity will permanently clear its associated telemetry history, statistical drift events, and ingestion patterns from the global monitor. This action cannot be reversed.
          </p>
        </div>
      </div>
    </div>
  );
};

export default ModelsPanel;
