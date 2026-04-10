import React, { useState } from 'react';
import { 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  ReferenceLine, Scatter, ComposedChart, Cell, Area, Line
} from 'recharts';
import { ChevronDown } from 'lucide-react';

import type { Metric, DriftEvent } from '../types';

interface MetricChartProps {
  data: Metric[];
  onEventClick?: (event: DriftEvent) => void;
  events?: DriftEvent[];
}

interface TooltipPayloadItem {
  dataKey: string;
  payload: any;
  value: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
  selectedMetric?: string;
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label, selectedMetric }) => {
  if (active && payload && payload.length) {
    const pld = payload.find(p => p.dataKey === 'displayMetric');
    const data = pld ? pld.payload : payload[0].payload;
    const value = pld ? pld.value : 0;
    
    return (
      <div className="bg-[#0b1121] p-3 rounded-lg border border-slate-700 shadow-md min-w-[140px]">
        <p className="text-[10px] text-slate-500 font-semibold mb-2 border-b border-slate-800 pb-2">
          {label ? new Date(label).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', second:'2-digit'}) : ''}
        </p>
        <div className="flex flex-col gap-1 mb-2">
          <span className="text-[10px] uppercase text-slate-400 font-medium">{selectedMetric}</span>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${selectedMetric === 'accuracy' ? 'bg-emerald-500' : 'bg-blue-500'}`}></div>
            <span className="text-lg font-bold text-slate-100">
              {selectedMetric === 'accuracy' ? `${(value * 100).toFixed(1)}%` : value.toLocaleString(undefined, {maximumFractionDigits: 2})}
            </span>
          </div>
        </div>
        <div className="text-[10px] text-slate-400 font-mono mt-1 pt-2 border-t border-slate-800 flex justify-between">
          <span>Model Version:</span>
          <span className="text-slate-200 font-semibold">v{data.model_version}</span>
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
  
  const chartData = data.map((d, index) => {
    const prev = index > 0 ? data[index - 1] : null;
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

  const activeColor = selectedMetric === 'accuracy' ? '#10b981' : '#3b82f6';
  
  const handlePointClick = (data: any) => {
    if (data && data.payload && data.payload.assocEvent && onEventClick) {
      onEventClick(data.payload.assocEvent);
    }
  };

  return (
    <div className="h-full w-full flex flex-col">
      {/* HEADER CONTROLS */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 border-b border-slate-800 pb-4">
        <div>
          <h3 className="text-white text-base font-semibold">
            Metric Telemetry
          </h3>
          <p className="text-[11px] text-slate-400 font-medium">Tracking shifts and anomalies</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="relative group">
            <select 
              value={selectedMetric}
              onChange={(e) => setSelectedMetric(e.target.value)}
              className="bg-slate-900 border border-slate-700 pl-3 pr-8 py-1.5 rounded-md text-xs font-medium text-slate-200 focus:outline-none focus:border-blue-500 hover:border-slate-600 appearance-none cursor-pointer"
            >
              <option value="accuracy">Accuracy</option>
              {getAvailableFeatures().map(f => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
            <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
          </div>

          <div className="flex items-center border border-slate-700 rounded-md overflow-hidden text-xs bg-slate-900">
            {['1h', '24h', '7d'].map(range => (
              <button 
                key={range}
                onClick={() => setTimeRange(range)}
                className={`px-3 py-1.5 font-medium transition-colors border-r border-slate-700 last:border-r-0 ${timeRange === range ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'}`}
              >
                {range}
              </button>
            ))}
          </div>
        </div>
      </div>

      <ResponsiveContainer width="100%" minHeight={350} className="flex-1">
        <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="colorMetric" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={activeColor} stopOpacity={0.2}/>
              <stop offset="95%" stopColor={activeColor} stopOpacity={0.0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
          <XAxis 
            dataKey="timestamp" 
            hide
          />
          <YAxis 
            domain={selectedMetric === 'accuracy' ? [0.7, 1] : ['auto', 'auto']} 
            stroke="#475569" 
            fontSize={11}
            fontWeight={500}
            tickFormatter={(val) => selectedMetric === 'accuracy' ? `${(val * 100).toFixed(0)}%` : val.toLocaleString()}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip 
            content={<CustomTooltip selectedMetric={selectedMetric} />} 
            cursor={{ stroke: '#334155', strokeWidth: 1, strokeDasharray: '4 4' }} 
          />
          
          {selectedMetric === 'accuracy' && (
            <ReferenceLine y={0.9} stroke="#ef4444" strokeDasharray="3 3" strokeOpacity={0.6} label={{ position: 'insideTopLeft', value: 'TARGET: 90%', fill: '#ef4444', fontSize: 10, fontWeight: 'bold' }} />
          )}

          <Area 
            type="monotone" 
            dataKey="displayMetric" 
            stroke="none" 
            fillOpacity={1} 
            fill="url(#colorMetric)" 
            isAnimationActive={false}
          />

          <Line 
            type="monotone" 
            dataKey="displayMetric" 
            stroke={activeColor} 
            strokeWidth={2} 
            dot={false}
            activeDot={{ r: 5, fill: activeColor, stroke: '#0f172a', strokeWidth: 2 }}
            isAnimationActive={false}
          />

          <Scatter data={chartData.filter(d => d.type !== 0)} dataKey="displayPoint" shape="circle" onClick={handlePointClick} style={{cursor: 'pointer'}}>
            {chartData.filter(d => d.type !== 0).map((entry, index: number) => {
              let color = "#3b82f6"; 
              if (entry.type === 1) color = "#ef4444"; 
              if (entry.type === 2) color = "#f59e0b"; 
              if (entry.type === 3) color = "#3b82f6"; 
              
              return (
                <Cell 
                  key={`cell-${index}`} 
                  fill={color} 
                  stroke="#0f172a" 
                  strokeWidth={2} 
                  r={5} 
                  style={{ cursor: 'pointer' }} 
                />
              );
            })}
          </Scatter>
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};

export default MetricChart;
