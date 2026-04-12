import React, { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Filter,
  Plus,
  RefreshCw,
  Server,
  Target,
  Sparkles,
} from "lucide-react";

import type { DriftEvent, Metric, ModelDef } from "../types";
import { metricsService } from "../services/api";
import AIDebugPanel from "./AIDebugPanel";
import EventsPanel from "./EventsPanel";
import IngestionForm from "./IngestionForm";
import MetricChart from "./MetricChart";
import Sidebar from "./Sidebar";
import TimelineStrip from "./TimelineStrip";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

const Dashboard: React.FC = () => {
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [events, setEvents] = useState<DriftEvent[]>([]);
  const [models, setModels] = useState<ModelDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [showIngestion, setShowIngestion] = useState(false);
  const [selectedModel, setSelectedModel] = useState<string>("Model_Alpha_01");
  const [selectedEvent, setSelectedEvent] = useState<DriftEvent | null>(null);
  const [aiExplanation, setAiExplanation] = useState<string>("");
  const [aiLoading, setAiLoading] = useState(false);
  const [isHighSensitivity, setIsHighSensitivity] = useState(false);

  const fetchData = React.useCallback(async () => {
    try {
      const [metricsData, eventsData, modelsData] = await Promise.all([
        metricsService.getMetrics(),
        metricsService.getEvents(),
        metricsService.getModels(),
      ]);

      setModels(modelsData);

      const nextSelectedModel =
        modelsData.length > 0 &&
        !modelsData.some((mod: ModelDef) => mod.name === selectedModel)
          // Only switch if the current selected model is genuinely missing from a non-empty list
          ? modelsData[0].name
          : selectedModel;

      if (nextSelectedModel !== selectedModel) {
        setSelectedModel(nextSelectedModel);
      }

      const selectedModelId = modelsData.find(
        (mod: ModelDef) => mod.name === nextSelectedModel
      )?.id;

      const filteredMetrics = metricsData.filter(
        (metric: Metric) =>
          !nextSelectedModel || metric.model_id === selectedModelId
      );

      const filteredEvents = eventsData.filter(
        (event: DriftEvent) =>
          !nextSelectedModel || event.model_id === selectedModelId
      );

      const enrichedMetrics = filteredMetrics.map((metric: Metric) => ({
        ...metric,
        isAnomaly: filteredEvents.some(
          (event: DriftEvent) =>
            event.event_type === "accuracy_anomaly" &&
            Math.abs(
              new Date(event.timestamp).getTime() -
                new Date(metric.timestamp).getTime()
            ) < 5000
        ),
        isDrift: filteredEvents.some(
          (event: DriftEvent) =>
            event.event_type === "feature_drift" &&
            Math.abs(
              new Date(event.timestamp).getTime() -
                new Date(metric.timestamp).getTime()
            ) < 5000
        ),
      }));

      setMetrics(enrichedMetrics);
      setEvents(filteredEvents);
      setLastUpdated(new Date());
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  }, [selectedModel]);

  const handleSelectEvent = async (event: DriftEvent) => {
    setSelectedEvent(event);
    setAiLoading(true);
    try {
      const result = await metricsService.explainEvent(event.id);
      setAiExplanation(result.explanation);
    } catch (error: any) {
      setAiExplanation(
        error?.response?.data?.detail ||
          "Failed to connect to the AI explanation service."
      );
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const intervalTime = isHighSensitivity ? 2000 : 5000;
    const interval = setInterval(fetchData, intervalTime);
    return () => clearInterval(interval);
  }, [fetchData, isHighSensitivity]);

  const latestAccuracy =
    metrics.length > 0 ? metrics[metrics.length - 1].accuracy : 0;

  const activeEvents = events.filter((e) => !e.is_acknowledged);
  const hasCritical = activeEvents.some((e) => e.severity === "high");
  const hasWarning = activeEvents.some((e) => e.severity === "medium");

  let statusText = "System Healthy";
  let statusVariant: "default" | "secondary" | "destructive" | "outline" =
    "default";
  let statusColor = "bg-emerald-500";

  if (hasCritical) {
    statusText = "Issue Detected";
    statusVariant = "destructive";
    statusColor = "bg-red-500 animate-pulse";
  } else if (hasWarning || latestAccuracy < 0.9) {
    statusText = "Warning State";
    statusVariant = "secondary";
    statusColor = "bg-amber-500";
  }

  return (
    <div className="flex min-h-screen bg-[#030303] text-[#f8fafc] font-sans selection:bg-blue-500/30 selection:text-white">
      {/* Ambient Background Blobs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="blob-ambient top-[-10%] left-[-10%] w-[500px] h-[500px] bg-blue-600/20" />
        <div className="blob-ambient bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-indigo-600/10" />
      </div>

      <Sidebar />

      <div className="flex-1 ml-16 md:ml-20 flex flex-col relative z-10">
        {/* Overlays / Modals */}
        <AIDebugPanel
          event={selectedEvent}
          explanation={aiExplanation}
          loading={aiLoading}
          onClose={() => setSelectedEvent(null)}
          onAcknowledge={() => fetchData()}
        />

        {showIngestion && (
          <IngestionForm
            onClose={() => {
              setShowIngestion(false);
              setIsHighSensitivity(false);
            }}
            onSuccess={fetchData}
            onModeChange={(mode) => setIsHighSensitivity(mode === "sync")}
          />
        )}

        {/* 🔝 GLOBAL HEADER */}
        <header className="sticky top-0 z-30 w-full bg-black/40 backdrop-blur-xl border-b border-white/5 px-6 py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-6">
            <div>
              <h1 className="text-2xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-indigo-400 font-outfit">DriftAssist</h1>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Sparkles size={10} className="text-blue-400/60" />
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">
                  Intelligent Telemetry
                </span>
              </div>
            </div>

            <Separator orientation="vertical" className="h-8 hidden md:block" />

            <div className="flex items-center gap-3">
              <Select value={selectedModel} onValueChange={setSelectedModel}>
                <SelectTrigger className="w-[200px] h-9 bg-white/5 border-white/10 text-white hover:bg-white/10 transition-colors">
                  <Filter className="w-4 h-4 mr-2 text-slate-400" />
                  <SelectValue placeholder="Select model" />
                </SelectTrigger>
                <SelectContent>
                  {models.map((m) => (
                    <SelectItem key={m.id} value={m.name}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Badge
                variant={statusVariant === "default" ? "outline" : statusVariant}
                className={`py-1 gap-2 border-white/10 bg-white/5 ${
                  statusVariant === "default" ? "text-emerald-400" : ""
                }`}
              >
                <div className={`w-2 h-2 rounded-full ${statusColor} shadow-[0_0_10px_rgba(0,0,0,0.5)]`} />
                <span className="font-bold tracking-tight">{statusText}</span>
              </Badge>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden lg:flex flex-col items-end">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                Telemetry Sync
              </span>
              <span className="text-xs font-mono text-slate-500">
                {lastUpdated.toLocaleTimeString()}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                onClick={() => setShowIngestion(true)}
                className="h-9 gap-2 bg-blue-600 hover:bg-blue-500 text-white font-bold shadow-lg shadow-blue-600/20"
              >
                <Plus size={16} /> Log Metric
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={fetchData}
                disabled={loading}
                className="h-9 w-9 bg-white/5 border-white/10 hover:bg-white/10 text-white"
              >
                <RefreshCw
                  size={16}
                  className={loading ? "animate-spin text-blue-400" : ""}
                />
              </Button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 md:p-8 space-y-6">
          {/* Quick Metrics View */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              label="System Accuracy"
              value={`${(latestAccuracy * 100).toFixed(1)}%`}
              icon={<Target className="text-blue-400" size={16} />}
              trend="+0.2% vs baseline"
              className="glass-card"
            />
            <MetricCard
              label="Active Anomalies"
              value={String(
                activeEvents.filter((e) => e.event_type === "accuracy_anomaly").length
              )}
              icon={<AlertTriangle className="text-red-400" size={16} />}
              trend="Unresolved"
              className="glass-card"
            />
            <MetricCard
              label="Detected Drift"
              value={String(
                activeEvents.filter((e) => e.event_type === "feature_drift").length
              )}
              icon={<Activity className="text-amber-400" size={16} />}
              trend="Unresolved"
              className="glass-card"
            />
            <MetricCard
              label="System Health"
              value="99.9%"
              icon={<Sparkles className="text-indigo-400" size={16} />}
              trend="Service Uptime"
              className="glass-card"
            />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Main Visualizations */}
            <div className="xl:col-span-8 flex flex-col gap-6">
              <Card className="glass-card border-white/5 bg-white/[0.02]">
                <CardContent className="p-6 h-[480px]">
                  <MetricChart
                    data={metrics}
                    events={events}
                    onEventClick={handleSelectEvent}
                  />
                </CardContent>
              </Card>

              <div className="h-[140px]">
                <TimelineStrip
                  events={events}
                  onSelectEvent={handleSelectEvent}
                />
              </div>
            </div>

            {/* Sidebar Signal Stream */}
            <div className="xl:col-span-4 h-full min-h-[600px] xl:h-[calc(100vh-280px)] xl:sticky xl:top-28">
              <EventsPanel events={events} onSelectEvent={handleSelectEvent} />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

interface MetricCardProps {
  label: string;
  value: string;
  icon: React.ReactNode;
  trend: string;
  className?: string;
}

const MetricCard = ({ label, value, icon, trend, className }: MetricCardProps) => (
  <Card className={`border-white/5 transition-all duration-300 hover:border-blue-500/30 group ${className}`}>
    <CardContent className="p-5">
      <div className="flex justify-between items-center mb-4">
        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.15em] group-hover:text-blue-400 transition-colors">
          {label}
        </span>
        <div className="p-2 rounded-lg bg-white/5 border border-white/5 group-hover:bg-blue-500/10 group-hover:border-blue-500/20 transition-all">
          {icon}
        </div>
      </div>
      <div className="flex items-end justify-between">
        <span className="text-3xl font-black tracking-tight text-white font-outfit">
          {value}
        </span>
        <span className="text-[9px] font-bold text-slate-400 bg-white/5 border border-white/5 px-2 py-1 rounded-md leading-none uppercase tracking-wider">
          {trend}
        </span>
      </div>
    </CardContent>
  </Card>
);

export default Dashboard;
