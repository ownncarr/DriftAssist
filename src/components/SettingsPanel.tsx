import React, { useState, useEffect } from "react";
import { 
  Bell, 
  Plus, 
  Trash2, 
  ShieldCheck, 
  Zap, 
  Globe,
  Save,
  CheckCircle2,
  XCircle
} from "lucide-react";
import { metricsService } from "../services/api";
import type { Webhook } from "../types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

const SettingsPanel: React.FC = () => {
  const [webhooks, setWebhooks] = useState<Webhook[]>([]);
  const [newWebhookName, setNewWebhookName] = useState("");
  const [newWebhookUrl, setNewWebhookUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isHighSensitivity, setIsHighSensitivity] = useState(false);
  const [isMLValidated, setIsMLValidated] = useState(true);
  const [baseliningStrategy, setBaseliningStrategy] = useState("auto");
  const [rollingWindowSize, setRollingWindowSize] = useState(20);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "success" | "error">("idle");

  useEffect(() => {
    fetchWebhooks();
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const data = await metricsService.getPlatformSettings();
      setIsHighSensitivity(data.isHighSensitivity);
      setIsMLValidated(data.isMLValidated);
      setBaseliningStrategy(data.baseliningStrategy || "auto");
      setRollingWindowSize(data.rollingWindowSize || 20);
    } catch (error) {
      console.error("Failed to fetch settings:", error);
    }
  };

  const handleSaveSettings = async () => {
    setIsSaving(true);
    setSaveStatus("idle");
    try {
      await metricsService.updatePlatformSettings({
        isHighSensitivity,
        isMLValidated,
        baseliningStrategy,
        rollingWindowSize
      });
      setSaveStatus("success");
      setTimeout(() => setSaveStatus("idle"), 3000);
    } catch (error: any) {
      setSaveStatus("error");
      const errorMsg = error.response?.data?.detail || error.message || "Unknown error";
      console.error("Failed to save settings. Tip: Make sure the 'configuration' table is created in Supabase. Error:", errorMsg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRestoreDefaults = () => {
    setIsHighSensitivity(false);
    setIsMLValidated(true);
    setBaseliningStrategy("auto");
    setRollingWindowSize(20);
  };

  const fetchWebhooks = async () => {
    try {
      const data = await metricsService.getWebhooks();
      setWebhooks(data);
    } catch (error) {
      console.error("Failed to fetch webhooks:", error);
    }
  };

  const handleAddWebhook = async () => {
    if (!newWebhookName || !newWebhookUrl) return;
    setIsLoading(true);
    try {
      await metricsService.addWebhook(newWebhookName, newWebhookUrl);
      setNewWebhookName("");
      setNewWebhookUrl("");
      await fetchWebhooks();
    } catch (error) {
      console.error("Failed to add webhook:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteWebhook = async (id: number) => {
    try {
      await metricsService.deleteWebhook(id);
      await fetchWebhooks();
    } catch (error) {
      console.error("Failed to delete webhook:", error);
    }
  };

  const handleToggleWebhook = async (id: number, active: boolean) => {
    try {
      await metricsService.toggleWebhook(id, !active);
      await fetchWebhooks();
    } catch (error) {
      console.error("Failed to toggle webhook:", error);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
      <div className="flex flex-col gap-1">
        <h2 className="text-3xl font-black text-white font-outfit uppercase tracking-tight">
          Platform Governance
        </h2>
        <p className="text-sm text-slate-500 font-bold uppercase tracking-widest">
          Configure intelligence thresholds and notification loops
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Intelligence Controls */}
        <Card className="glass-card border-white/5 bg-white/[0.02]">
          <CardHeader>
            <div className="flex items-center gap-2 mb-2">
              <Zap className="text-blue-400" size={18} />
              <CardTitle className="text-sm font-black text-white uppercase tracking-widest">Detection Sensitivity</CardTitle>
            </div>
            <CardDescription className="text-xs text-slate-500 font-bold leading-relaxed">
              Fine-tune the ingestion engine's trigger thresholds for accuracy anomalies and feature drifts.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5 group hover:border-blue-500/20 transition-all">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                  <ShieldCheck size={16} />
                </div>
                <div>
                  <p className="text-xs font-black text-white uppercase tracking-wide">High Sensitivity</p>
                  <p className="text-[10px] text-slate-500 font-bold">Alert on 1.5σ deviations (default 2.0σ)</p>
                </div>
              </div>
              <Switch checked={isHighSensitivity} onCheckedChange={setIsHighSensitivity} />
            </div>

            <div className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5 group hover:border-blue-500/20 transition-all">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                  <Zap size={16} />
                </div>
                <div>
                  <p className="text-xs font-black text-white uppercase tracking-wide">ML Validation</p>
                  <p className="text-[10px] text-slate-500 font-bold">Use Isolation Forest to verify signals</p>
                </div>
              </div>
              <Switch checked={isMLValidated} onCheckedChange={setIsMLValidated} />
            </div>
          </CardContent>
        </Card>

        {/* Global Access */}
        <Card className="glass-card border-white/5 bg-white/[0.02]">
          <CardHeader>
             <div className="flex items-center gap-2 mb-2">
              <Globe className="text-emerald-400" size={18} />
              <CardTitle className="text-sm font-black text-white uppercase tracking-widest">Environmental Status</CardTitle>
            </div>
            <CardDescription className="text-xs text-slate-500 font-bold leading-relaxed">
              Current connectivity and synchronization status for global telemetry streams.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
             <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-white/5 pb-3">
                   <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Backend Connection</span>
                   <Badge variant="outline" className="border-emerald-500/20 text-emerald-400 bg-emerald-500/5 text-[9px] font-black">ACTIVE</Badge>
                </div>
                <div className="flex items-center justify-between border-b border-white/5 pb-3">
                   <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Gemini 2.5 Engine</span>
                   <Badge variant="outline" className="border-emerald-500/20 text-emerald-400 bg-emerald-500/5 text-[9px] font-black">ONLINE</Badge>
                </div>
                <div className="flex items-center justify-between">
                   <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Ingestion Throughput</span>
                   <span className="text-xs font-mono text-white">4.2 snapshots/min</span>
                </div>
             </div>
          </CardContent>
        </Card>
      </div>

      {/* Baselining Governance Section */}
      <Card className="glass-card border-white/5 bg-white/[0.02]">
        <CardHeader>
          <div className="flex items-center gap-2 mb-2">
            <Globe className="text-indigo-400" size={18} />
            <CardTitle className="text-sm font-black text-white uppercase tracking-widest">Statistical Baselining</CardTitle>
          </div>
          <CardDescription className="text-xs text-slate-500 font-bold leading-relaxed">
            Configure how the engine identifies "Normal" vs "Anomalous" behavior.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-8 py-6">
          <div className="space-y-4">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Baseline Strategy</label>
            <div className="grid grid-cols-3 gap-2">
              {["static", "rolling", "auto"].map((s) => (
                <button
                  key={s}
                  onClick={() => setBaseliningStrategy(s)}
                  className={`px-3 py-2 rounded-xl border text-[10px] font-black uppercase transition-all ${
                    baseliningStrategy === s 
                    ? "bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/20" 
                    : "bg-white/5 border-white/10 text-slate-400 hover:border-white/20"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            <p className="text-[9px] text-slate-500 italic">
              {baseliningStrategy === "static" && "Compares against high-accuracy historical data."}
              {baseliningStrategy === "rolling" && "Compares against the absolute latest snapshots."}
              {baseliningStrategy === "auto" && "Switches to ROLLING if STATIC history is sparse."}
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Reference Window</label>
              <span className="text-xs font-mono text-indigo-400 font-bold">{rollingWindowSize} snapshots</span>
            </div>
            <input 
              type="range"
              min="5"
              max="100"
              step="5"
              value={rollingWindowSize}
              onChange={(e) => setRollingWindowSize(parseInt(e.target.value))}
              className="w-full h-1.5 bg-white/5 rounded-lg appearance-none cursor-pointer accent-indigo-500"
            />
            <div className="flex justify-between text-[8px] text-slate-600 font-black uppercase">
              <span>Short (5)</span>
              <span>Long (100)</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Webhook Manager */}
      <Card className="glass-card border-white/5 bg-white/[0.02] overflow-hidden">
        <CardHeader className="border-b border-white/5 bg-white/[0.01]">
          <div className="flex justify-between items-center">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Bell className="text-blue-400" size={18} />
                <CardTitle className="text-sm font-black text-white uppercase tracking-widest">Real-Time Webhooks</CardTitle>
              </div>
              <CardDescription className="text-xs text-slate-500 font-bold leading-relaxed">
                Broadcast high-severity drift events to Slack, Teams, or custom API endpoints.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="p-6 bg-white/[0.02] border-b border-white/5">
             <div className="flex flex-col md:flex-row gap-4 items-end">
                <div className="flex-1 space-y-2">
                   <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Friendly Name</label>
                   <Input 
                      placeholder="e.g. Slack Engineering Alert" 
                      value={newWebhookName}
                      onChange={(e) => setNewWebhookName(e.target.value)}
                      className="bg-white/5 border-white/10 h-10 text-xs font-bold focus:ring-blue-500/20 transition-all"
                   />
                </div>
                <div className="flex-[2] space-y-2">
                   <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Payload URL</label>
                   <Input 
                      placeholder="https://hooks.slack.com/services/..." 
                      value={newWebhookUrl}
                      onChange={(e) => setNewWebhookUrl(e.target.value)}
                      className="bg-white/5 border-white/10 h-10 text-xs font-mono focus:ring-blue-500/20 transition-all"
                   />
                </div>
                <Button 
                  onClick={handleAddWebhook}
                  disabled={isLoading || !newWebhookName || !newWebhookUrl}
                  className="bg-blue-600 hover:bg-blue-500 text-white font-black uppercase text-xs tracking-widest px-6 h-10 gap-2"
                >
                  <Plus size={14} /> Add Endpoint
                </Button>
             </div>
          </div>

          <div className="divide-y divide-white/5">
            {webhooks.length === 0 ? (
              <div className="px-6 py-12 text-center">
                 <Bell className="text-slate-800 mx-auto mb-4" size={32} />
                 <p className="text-xs text-slate-600 font-bold uppercase tracking-widest font-outfit">No active notification loops configured.</p>
              </div>
            ) : (
              webhooks.map((hook) => (
                <div key={hook.id} className="px-6 py-4 flex items-center justify-between group hover:bg-white/[0.01] transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`h-8 w-8 rounded-lg ${hook.is_active ? 'bg-blue-600/10' : 'bg-slate-600/10'} border border-white/5 flex items-center justify-center`}>
                       <Globe size={14} className={hook.is_active ? 'text-blue-400' : 'text-slate-600'} />
                    </div>
                    <div>
                       <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-white uppercase tracking-wide">{hook.name}</span>
                          {!hook.is_active && <Badge variant="secondary" className="text-[8px] font-black h-4 px-1 bg-white/5 text-slate-500 uppercase">Disabled</Badge>}
                       </div>
                       <p className="text-[10px] font-mono text-slate-600 mt-0.5 max-w-sm truncate">{hook.url}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button 
                       variant="ghost" 
                       size="icon" 
                       onClick={() => handleToggleWebhook(hook.id, hook.is_active)}
                       className={`h-8 w-8 rounded-lg ${hook.is_active ? 'text-blue-400' : 'text-slate-500'} hover:bg-white/5`}
                    >
                       {hook.is_active ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                    </Button>
                    <Button 
                       variant="ghost" 
                       size="icon" 
                       onClick={() => handleDeleteWebhook(hook.id)}
                       className="h-8 w-8 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-400/10 transition-colors"
                    >
                       <Trash2 size={16} />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3 pt-6 items-center">
         {saveStatus === "success" && (
           <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest flex items-center gap-1 animate-in fade-in slide-in-from-right-1">
             <CheckCircle2 size={12} /> Changes Persisted
           </span>
         )}
         {saveStatus === "error" && (
           <span className="text-[10px] font-black text-red-400 uppercase tracking-widest flex items-center gap-1 animate-in shake">
             <XCircle size={12} /> Save Failed
           </span>
         )}
         <Button 
            variant="ghost" 
            onClick={handleRestoreDefaults}
            className="text-xs font-black uppercase text-slate-500 tracking-widest"
         >
            Restore Defaults
         </Button>
         <Button 
            onClick={handleSaveSettings}
            disabled={isSaving}
            className="bg-blue-600 hover:bg-blue-500 text-white font-black uppercase text-xs tracking-widest px-8 gap-2 shadow-lg shadow-blue-600/20"
         >
            {isSaving ? <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save size={14} />} 
            {isSaving ? "Saving..." : "Commit Changes"}
         </Button>
      </div>
    </div>
  );
};

export default SettingsPanel;
