import React, { useState } from 'react';
import { X, Send, Plus, Trash2, Database, Layers, RefreshCw } from 'lucide-react';
import { metricsService } from '../services/api';

interface IngestionFormProps {
  onClose: () => void;
  onSuccess: () => void;
}

const IngestionForm: React.FC<IngestionFormProps> = ({ onClose, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [modelName, setModelName] = useState('CreditScoringAlpha');
  const [modelVersion, setModelVersion] = useState('1.0.0');
  const [accuracy, setAccuracy] = useState('0.95');
  const [features, setFeatures] = useState([
    { feature_name: 'income', mean: 50000, std: 12000 },
    { feature_name: 'credit_score', mean: 710, std: 60 }
  ]);

  const addFeature = () => {
    setFeatures([...features, { feature_name: '', mean: 0, std: 0 }]);
  };

  const removeFeature = (index: number) => {
    setFeatures(features.filter((_, i) => i !== index));
  };

  const updateFeature = (index: number, field: string, value: string | number) => {
    const newFeatures = [...features];
    newFeatures[index] = { ...newFeatures[index], [field]: value };
    setFeatures(newFeatures);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await metricsService.logMetrics({
        model_name: modelName,
        model_version: modelVersion,
        accuracy: parseFloat(accuracy),
        feature_stats: features
      });
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Failed to log metric:', error);
      alert('Error logging metric. Check backend logs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-[#020617]/50 backdrop-blur-[2px] z-50 flex justify-end">
      <div className="w-full max-w-[500px] h-full bg-[#0f172a] flex flex-col shadow-2xl border-l border-slate-800 animate-slide-in">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-800 flex justify-between items-center bg-[#0b1121]">
          <div className="flex items-center gap-3">
            <div className="p-2 justify-center bg-blue-500/10 border border-blue-500/20 rounded-md">
              <Database className="text-blue-500" size={16} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-100">Manual Ingestion</h2>
              <p className="text-[11px] text-slate-400 font-medium mt-0.5">Submit telemetry payload</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-800 rounded-md text-slate-400 transition-colors"><X size={18} /></button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-6 space-y-8 custom-scrollbar">
          
          {/* Basic Info */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-slate-300 border-b border-slate-800 pb-2">
              Operational Context
            </h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] font-semibold text-slate-400 mb-1.5 block">Model Reference</label>
                <input 
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-shadow"
                  placeholder="e.g. SalesModel"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-400 mb-1.5 block">Version</label>
                <input 
                  value={modelVersion}
                  onChange={(e) => setModelVersion(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm font-mono text-slate-200 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-shadow"
                  placeholder="1.0.0"
                />
              </div>
            </div>
            
            <div className="pt-2">
              <label className="text-[11px] font-semibold text-slate-400 mb-2 flex justify-between items-center">
                <span>System Accuracy</span>
                <span className="text-blue-400 font-mono bg-blue-500/10 px-1.5 py-0.5 rounded border border-blue-500/20">{accuracy}</span>
              </label>
              <input 
                type="range" min="0" max="1" step="0.01"
                value={accuracy}
                onChange={(e) => setAccuracy(e.target.value)}
                className="w-full accent-blue-500 h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>

          {/* Features */}
          <div className="space-y-4">
            <div className="flex justify-between items-center border-b border-slate-800 pb-2">
              <h3 className="text-xs font-semibold text-slate-300 flex items-center gap-2">
                <Layers size={14} className="text-slate-400" /> Feature Statistics
              </h3>
              <button 
                type="button"
                onClick={addFeature}
                className="text-[11px] font-medium text-blue-400 hover:text-blue-300 transition-colors bg-blue-500/10 px-2 py-1 rounded border border-blue-500/20 flex items-center gap-1"
              >
                <Plus size={12} /> Add Feature
              </button>
            </div>
            
            <div className="space-y-3">
              {features.map((feature, idx) => (
                <div key={idx} className="bg-[#0b1121] p-4 rounded-md border border-slate-800 relative group transition-colors hover:border-slate-700">
                  <div className="grid grid-cols-1 gap-3">
                    <div>
                        <input 
                        placeholder="Feature Name"
                        value={feature.feature_name}
                        onChange={(e) => updateFeature(idx, 'feature_name', e.target.value)}
                        className="w-full bg-transparent border-b border-slate-700 py-1 text-sm font-semibold text-slate-200 focus:outline-none focus:border-blue-500 transition-colors"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <span className="text-[10px] font-semibold text-slate-500 mb-1 block">Mean Value</span>
                        <input 
                          type="number"
                          value={feature.mean}
                          onChange={(e) => updateFeature(idx, 'mean', parseFloat(e.target.value))}
                          className="w-full bg-slate-900 rounded border border-slate-700 px-2.5 py-1.5 text-sm font-mono text-slate-300 focus:border-blue-500 outline-none transition-colors"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] font-semibold text-slate-500 mb-1 block">Std. Deviation</span>
                        <input 
                          type="number"
                          value={feature.std}
                          onChange={(e) => updateFeature(idx, 'std', parseFloat(e.target.value))}
                          className="w-full bg-slate-900 rounded border border-slate-700 px-2.5 py-1.5 text-sm font-mono text-slate-300 focus:border-blue-500 outline-none transition-colors"
                        />
                      </div>
                    </div>
                  </div>
                  <button 
                    type="button"
                    onClick={() => removeFeature(idx)}
                    className="absolute top-4 right-4 text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity p-1"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="p-6 border-t border-slate-800 bg-[#0b1121]">
          <button 
            onClick={handleSubmit}
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-medium text-sm py-2.5 rounded-lg flex items-center justify-center gap-2 transition-colors shadow-sm"
          >
            {loading ? <RefreshCw className="animate-spin" size={16} /> : <Send size={16} />}
            Push Telemetry
          </button>
        </div>
      </div>
    </div>
  );
};

export default IngestionForm;
