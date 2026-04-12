import React, { useState, useMemo } from 'react';
import { 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  ReferenceLine, Scatter, ComposedChart, Cell, Area, Line
} from 'recharts';
import { LineChart } from 'lucide-react';

import type { Metric, DriftEvent } from '../types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface MetricChartProps {
  data: Metric[];
  onEventClick?: (event: DriftEvent) => void;
  events?: DriftEvent[];
}

const CustomTooltip: React.FC<any> = ({ active, payload, label, selectedMetric }) => {
  if (active && payload && payload.length) {
    const pld = payload.find((p: any) => p.dataKey === 'displayMetric');
    const data = pld ? pld.payload : payload[0].payload;
    const value = pld ? pld.value : 0;
    
    return (
      <div className="bg-black/90 backdrop-blur-xl p-4 rounded-2xl border border-white/10 shadow-2xl min-w-[220px] animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between mb-3 border-b border-white/5 pb-2">
           <span className="text-[9px] font-black text-slate-500 uppercase tracking-[0.2em]">v{data.model_version}</span>
           <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">
             {label ? new Date(label).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ''}
           </span>
        </div>
        <div className="space-y-3">
          <div>
            <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest">{selectedMetric}</span>
            <div className="flex items-center justify-between mt-1">
              <div className={`w-2.5 h-2.5 rounded-full ${selectedMetric === 'accuracy' ? 'bg-emerald-400' : 'bg-blue-400'} shadow-[0_0_10px_rgba(0,0,0,0.5)]`}></div>
              <span className="text-xl font-black text-white font-outfit tracking-tighter">
                {selectedMetric === 'accuracy' ? `${(value * 100).toFixed(1)}%` : value.toLocaleString(undefined, {maximumFractionDigits: 2})}
              </span>
            </div>
          </div>

          {data.assocEvent?.metadata?.ml_confidence_score !== undefined && (
            <div className="pt-2 border-t border-white/5">
              <div className="flex justify-between items-center mb-1">
                <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">ML Confidence</span>
                <span className="text-[10px] font-mono text-indigo-400 font-bold">{data.assocEvent.metadata.ml_confidence_score}%</span>
              </div>
              <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-indigo-500" 
                  style={{ width: `${data.assocEvent.metadata.ml_confidence_score}%` }}
                />
              </div>
            </div>
          )}

          {data.assocEvent?.metadata?.details && (
            <div className="pt-2 border-t border-white/5">
              <span className="text-[9px] font-black text-red-400 uppercase tracking-widest mb-1 block">Root Cause Evidence</span>
              <div className="text-[9px] font-bold text-slate-400 leading-relaxed bg-red-400/5 p-1.5 rounded-lg border border-red-500/10">
                {data.assocEvent.metadata.details.split(' | ').map((detail: string, i: number) => (
                  <div key={i} className="flex items-start gap-1 pb-1 last:pb-0">
                    <div className="w-1 h-1 rounded-full bg-red-500 mt-1 flex-shrink-0" />
                    <span>{detail}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }
  return null;
};

const MetricChart: React.FC<MetricChartProps> = ({ data, onEventClick, events = [] }) => {
  const [selectedMetric, setSelectedMetric] = useState<string>('accuracy');
  const [timeRange, setTimeRange] = useState<string>('24h');

  const getAvailableFeatures = () => {
    if (data.length === 0) return [];
    const last = data[data.length - 1];
    if (!last.feature_stats) return [];
    return last.feature_stats.map(f => f.feature_name);
  };

  const filteredData = useMemo(() => {
    if (timeRange === '7d') return data; // Assume full data set is within 7 days for now

    const durationMs = timeRange === '1h' ? 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
    const now = new Date().getTime();
    
    return data.filter(d => {
      const timestamp = new Date(d.timestamp).getTime();
      return now - timestamp <= durationMs;
    });
  }, [data, timeRange]);
  
  const chartData = filteredData.map((d, index) => {
    const prev = index > 0 ? filteredData[index - 1] : null;
    const isVersionChange = prev && d.model_version !== prev.model_version;
    
    let type = 0;
    let assocEvent = null;
    if (d.isAnomaly) {
      type = 1;
      assocEvent = events.find(e => e.event_type === 'accuracy_anomaly' && Math.abs(new Date(e.timestamp).getTime() - new Date(d.timestamp).getTime()) < 5000);
    } else if (d.isDrift) {
      type = 2;
      assocEvent = events.find(e => e.event_type === 'feature_drift' && Math.abs(new Date(e.timestamp).getTime() - new Date(d.timestamp).getTime()) < 5000);
    } else if (isVersionChange) {
       type = 3;
    }

    let val = 0;
    if (selectedMetric === 'accuracy') {
      val = d.accuracy;
    } else {
      val = d.feature_stats?.find(f => f.feature_name === selectedMetric)?.mean || 0;
    }

    return {
      ...d,
      displayMetric: val,
      type,
      assocEvent,
      displayPoint: type !== 0 ? val : null
    };
  });

  const activeColor = selectedMetric === 'accuracy' ? '#3b82f6' : '#6366f1';
  
  const handlePointClick = (data: any) => {
    if (data && data.payload && data.payload.assocEvent && onEventClick) {
      onEventClick(data.payload.assocEvent);
    }
  };

  return (
    <div className="h-full w-full flex flex-col">
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center mb-8 gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
             <LineChart size={16} className="text-blue-400" />
             <h3 className="text-sm font-black text-white uppercase tracking-widest font-outfit">Signal Analysis</h3>
          </div>
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em]">Telemetry Timeline</p>
        </div>
        
        <div className="flex items-center gap-3 flex-wrap">
          <Select value={selectedMetric} onValueChange={setSelectedMetric}>
            <SelectTrigger className="w-[160px] h-9 bg-white/5 border-white/10 text-white font-bold text-[11px] hover:bg-white/10 transition-all rounded-xl">
               <SelectValue placeholder="Metric" />
            </SelectTrigger>
            <SelectContent className="bg-slate-900 border-white/10 text-white">
              <SelectItem value="accuracy" className="text-[11px] font-bold">Accuracy</SelectItem>
              {getAvailableFeatures().map(f => (
                <SelectItem key={f} value={f} className="text-[11px] font-bold">{f}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/5 flex-wrap">
            {['1h', '24h', '7d'].map(range => (
              <button 
                key={range}
                onClick={() => setTimeRange(range)}
                className={`px-3 py-1.5 text-[10px] font-black rounded-lg uppercase transition-all duration-300 ${timeRange === range ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-white'}`}
              >
                {range}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-[320px] min-w-0 pr-4">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="colorMetric" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={activeColor} stopOpacity={0.2}/>
                <stop offset="95%" stopColor={activeColor} stopOpacity={0.0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
            <XAxis dataKey="timestamp" hide />
            <YAxis 
              domain={selectedMetric === 'accuracy' ? ['auto', 'auto'] : ['auto', 'auto']} 
              stroke="#475569" 
              fontSize={10}
              fontWeight={700}
              tickFormatter={(val) => {
                if (selectedMetric === 'accuracy' || selectedMetric.includes('acc')) {
                  return `${(val * 100).toFixed(0)}%`;
                }
                return val.toLocaleString(undefined, { maximumFractionDigits: 2 });
              }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip 
              content={<CustomTooltip selectedMetric={selectedMetric} />} 
              cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 1, strokeDasharray: '4 4' }} 
            />
            
            {selectedMetric === 'accuracy' && (
              <ReferenceLine y={0.9} stroke="#ef4444" strokeDasharray="3 3" strokeOpacity={0.3} label={{ position: 'right', value: 'ALERT', fill: '#ef4444', fontSize: 9, fontWeight: 'black', letterSpacing: '0.1em' }} />
            )}

            <Area type="monotone" dataKey="displayMetric" stroke="none" fillOpacity={1} fill="url(#colorMetric)" isAnimationActive={false} />

            <Line 
              type="monotone" 
              dataKey="displayMetric" 
              stroke={activeColor} 
              strokeWidth={3} 
              dot={false}
              activeDot={{ r: 6, fill: activeColor, stroke: '#FFFFFF', strokeWidth: 2 }}
              isAnimationActive={true}
            />

            <Scatter data={chartData.filter(d => d.type !== 0)} dataKey="displayPoint" shape="circle" onClick={handlePointClick} style={{cursor: 'pointer'}}>
              {chartData.filter(d => d.type !== 0).map((entry, index: number) => {
                let color = "#3b82f6"; 
                if (entry.type === 1) color = "#ef4444"; 
                if (entry.type === 2) color = "#f59e0b"; 
                if (entry.type === 3) color = "#818cf8"; 
                
                return <Cell key={`cell-${index}`} fill={color} stroke="#FFFFFF" strokeWidth={2} r={5} style={{ cursor: 'pointer' }} />;
              })}
            </Scatter>
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-8 flex items-center gap-6 text-[9px] font-black text-slate-500 uppercase tracking-[0.2em] border-t border-white/5 pt-6">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.3)]"></div>
            <span>Accuracy Pulse</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.3)]"></div>
            <span>Anomalies</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.3)]"></div>
            <span>Feature Drift</span>
          </div>
      </div>
    </div>
  );
};

export default MetricChart;
