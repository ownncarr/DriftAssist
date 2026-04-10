import React, { useEffect, useState } from 'react';
import { metricsService } from '../services/api';
import Sidebar from './Sidebar';
import MetricChart from './MetricChart';
import TimelineStrip from './TimelineStrip';
import EventsPanel from './EventsPanel';
import AIDebugPanel from './AIDebugPanel';
import IngestionForm from './IngestionForm';
import { Server, RefreshCw, Plus, Filter } from 'lucide-react';

import type { Metric, DriftEvent, ModelDef } from '../types';

const Dashboard: React.FC = () => {
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [events, setEvents] = useState<DriftEvent[]>([]);
  const [models, setModels] = useState<ModelDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  
  const [showIngestion, setShowIngestion] = useState(false);
  const [selectedModel, setSelectedModel] = useState<string>('CreditScoringAlpha');
  
  const [selectedEvent, setSelectedEvent] = useState<DriftEvent | null>(null);
  const [aiExplanation, setAiExplanation] = useState<string>('');
  const [aiLoading, setAiLoading] = useState(false);

  const fetchData = React.useCallback(async () => {
    try {
      const [metricsData, eventsData, modelsData] = await Promise.all([
        metricsService.getMetrics(),
        metricsService.getEvents(),
        metricsService.getModels()
      ]);
      
      setModels(modelsData);

      if (modelsData.length > 0 && !modelsData.some((mod: ModelDef) => mod.name === selectedModel)) {
        setSelectedModel(modelsData[0].name);
      }

      const filteredMetrics = metricsData.filter((m: Metric) => 
        !selectedModel || m.model_id === modelsData.find((mod: ModelDef) => mod.name === selectedModel)?.id
      );

      const enrichedMetrics = filteredMetrics.map((m: Metric) => ({
        ...m,
        isAnomaly: eventsData.some((e: DriftEvent) => 
          e.event_type === 'accuracy_anomaly' && 
          Math.abs(new Date(e.timestamp).getTime() - new Date(m.timestamp).getTime()) < 5000
        ),
        isDrift: eventsData.some((e: DriftEvent) => 
          e.event_type === 'feature_drift' && 
          Math.abs(new Date(e.timestamp).getTime() - new Date(m.timestamp).getTime()) < 5000
        )
      }));

      setMetrics(enrichedMetrics);
      setEvents(eventsData.filter((e: DriftEvent) => !selectedModel || e.model_id === modelsData.find((mod: ModelDef) => mod.name === selectedModel)?.id));
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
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
      setAiExplanation(error?.response?.data?.detail || "Failed to connect to the AI explanation service.");
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000); 
    return () => clearInterval(interval);
  }, [fetchData]);

  const latestAccuracy = metrics.length > 0 ? metrics[metrics.length - 1].accuracy : 0;
  
  const hasCritical = events.some(e => e.severity === 'high');
  const hasWarning = events.some(e => e.severity === 'medium');
  
  let statusColor = "text-emerald-500";
  let statusText = "System Healthy";
  let statusBadge = "bg-emerald-500/10 border-emerald-500/20";
  let StatusDot = <div className="w-2 h-2 rounded-full bg-emerald-500"></div>;
  
  if (hasCritical) {
    statusColor = "text-red-500";
    statusText = "Issue Detected";
    statusBadge = "bg-red-500/10 border-red-500/20";
    StatusDot = <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>;
  } else if (hasWarning || latestAccuracy < 0.9) {
    statusColor = "text-amber-500";
    statusText = "Warning State";
    statusBadge = "bg-amber-500/10 border-amber-500/20";
    StatusDot = <div className="w-2 h-2 rounded-full bg-amber-500"></div>;
  }

  return (
    <div className="min-h-screen text-slate-200 bg-[#0b1121] font-sans relative flex">
      <Sidebar />
      
      <div className="flex-1 ml-16 md:ml-20 flex flex-col">
        {/* Debug Drawer */}
        <AIDebugPanel 
          event={selectedEvent}
          explanation={aiExplanation}
          loading={aiLoading}
          onClose={() => setSelectedEvent(null)}
        />
        
        {/* Modals */}
        {showIngestion && (
          <IngestionForm 
            onClose={() => setShowIngestion(false)} 
            onSuccess={fetchData}
          />
        )}

        {/* 🔝 SAAS HEADER STRIP */}
        <header className="bg-[#0f172a] border-b border-slate-800 px-8 py-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 z-10 sticky top-0">
          <div className="flex items-center gap-6">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                DriftAssist
              </h1>
              <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider mt-0.5 flex items-center gap-1.5">
                <Server size={10} className="text-slate-500" />
                Production Operations
              </p>
            </div>
            
            <div className="h-8 w-px bg-slate-800 hidden md:block"></div>

            <div className="flex items-center gap-4">
              <div className="relative group">
                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 transition-colors" size={14} />
                <select 
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                  className="bg-slate-900 border border-slate-700 pl-9 pr-10 py-1.5 rounded-lg text-sm font-medium text-slate-200 focus:outline-none focus:border-blue-500 hover:border-slate-600 appearance-none cursor-pointer transition-colors shadow-sm"
                >
                  {models.map(m => <option key={m.id} value={m.name}>{m.name}</option>)}
                </select>
              </div>

              <div className={`px-3 py-1.5 rounded-md border flex items-center gap-2 ${statusBadge}`}>
                {StatusDot}
                <span className={`text-[11px] font-semibold tracking-wide ${statusColor}`}>
                  {statusText}
                </span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-4">
              <div className="text-right flex flex-col hidden sm:flex">
                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Latest Sync</span>
                <span className="text-xs text-slate-300 font-mono mt-0.5">{lastUpdated.toLocaleTimeString()}</span>
              </div>
              
              <div className="h-8 w-px bg-slate-800 hidden md:block"></div>

              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setShowIngestion(true)}
                  className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 shadow-sm"
                >
                  <Plus size={16} /> Log Telemetry
                </button>

                <button 
                  onClick={fetchData}
                  className={`p-2 rounded-lg bg-slate-800 border border-slate-700 hover:bg-slate-700 hover:border-slate-600 transition-colors shadow-sm ${loading ? 'opacity-50 cursor-not-allowed' : 'text-slate-300'}`}
                  disabled={loading}
                >
                  <RefreshCw size={16} className={loading ? 'animate-spin text-blue-400' : ''} />
                </button>
              </div>
          </div>
        </header>

        {/* 📊 MAIN OPERATIONAL VIEW - Rigid Grid */}
        <div className="flex-1 p-6 md:p-8 max-w-[1800px] w-full mx-auto">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 h-full">
            
            {/* Left Column: Graph & Timeline */}
            <div className="xl:col-span-8 flex flex-col gap-6">
              
              {/* PRIMARY GRAPH CONTAINER */}
              <div className="glass-panel p-6 rounded-xl flex-1 min-h-[450px]">
                 <MetricChart 
                  data={metrics} 
                  events={events} 
                  onEventClick={handleSelectEvent} 
                 />
              </div>

              {/* TIMELINE STRIP CONTAINER */}
              <div className="h-[140px] flex-shrink-0">
                 <TimelineStrip events={events} onSelectEvent={handleSelectEvent} />
              </div>
              
            </div>

            {/* Right Column: Events Panel */}
            <div className="xl:col-span-4 flex flex-col min-h-[600px] xl:h-[calc(100vh-140px)]">
              <EventsPanel events={events} onSelectEvent={handleSelectEvent} />
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
