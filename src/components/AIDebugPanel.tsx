import React, { useEffect, useState } from 'react';
import { ShieldCheck, X, Terminal } from 'lucide-react';
import type { DriftEvent } from '../types';

interface AIDebugPanelProps {
  event: DriftEvent | null;
  explanation: string;
  onClose: () => void;
  loading: boolean;
}

const AIDebugPanel: React.FC<AIDebugPanelProps> = ({ event, explanation, onClose, loading }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (event || loading) {
      setIsVisible(true);
    } else {
      setIsVisible(false);
    }
  }, [event, loading]);

  if (!event && !loading && !isVisible) return null;

  return (
    <>
      <div 
        className={`fixed inset-0 bg-[#020617]/40 backdrop-blur-[2px] z-40 transition-opacity duration-300 ${isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} 
        onClick={onClose}
      />
      
      <div 
        className={`fixed top-0 right-0 h-screen w-[500px] max-w-[100vw] bg-[#0f172a] shadow-2xl flex flex-col z-50 transition-transform duration-300 ease-out transform border-l border-slate-700/50 ${isVisible ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-800 flex justify-between items-center bg-[#0b1121]">
          <div>
            <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <Terminal size={18} className="text-slate-400" />
              Diagnostic Report
            </h2>
            <p className="text-[11px] text-slate-500 font-mono mt-1">Ref. ID: {event?.id || '...'}</p>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 hover:bg-slate-800 rounded-md transition-colors text-slate-400"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 custom-scrollbar">
          {loading ? (
             <div className="flex flex-col items-center justify-center h-full gap-4 opacity-70">
                <div className="w-8 h-8 border-2 border-slate-700 border-t-slate-400 rounded-full animate-spin"></div>
                <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Generating Diagnosis...</p>
             </div>
          ) : (
            <div className="space-y-6">
              {/* Event Metadata */}
              <div className="grid grid-cols-2 gap-4 pb-6 border-b border-slate-800 text-xs font-mono bg-[#0f172a] rounded-lg">
                <div className="flex flex-col gap-1.5">
                  <span className="text-slate-500 uppercase text-[10px] font-semibold tracking-wider">Severity</span>
                  <span className={event?.severity === 'high' ? 'text-red-400 font-medium' : 'text-amber-400 font-medium'}>{event?.severity.toUpperCase()}</span>
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-slate-500 uppercase text-[10px] font-semibold tracking-wider">Trigger Class</span>
                  <span className="text-blue-400 font-medium">{event?.event_type.toUpperCase()}</span>
                </div>
              </div>

              {/* Formatted Explanation text */}
              <div className="text-[13px] text-slate-300 font-normal leading-relaxed whitespace-pre-wrap">
                {explanation}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {!loading && (
          <div className="p-6 border-t border-slate-800 bg-[#0b1121]">
            <button 
              onClick={onClose}
              className="w-full py-2.5 bg-slate-800 hover:bg-emerald-600/20 hover:text-emerald-400 text-slate-300 rounded-lg font-medium transition-colors text-sm flex items-center justify-center gap-2 border border-slate-700 hover:border-emerald-500/30"
            >
              <ShieldCheck size={16} />
              Acknowledge Incident
            </button>
          </div>
        )}
      </div>
    </>
  );
};

export default AIDebugPanel;
