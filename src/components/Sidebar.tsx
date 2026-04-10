import React from 'react';
import { Activity, LayoutDashboard, Settings, Boxes } from 'lucide-react';

const Sidebar = () => {
  return (
    <div className="w-16 md:w-20 fixed left-0 top-0 bottom-0 bg-[#0f172a] border-r border-slate-800 py-6 flex flex-col items-center justify-between z-40">
      <div className="w-10 h-10 bg-emerald-500/10 border border-emerald-500/20 rounded-lg flex items-center justify-center mb-8">
        <Activity className="text-emerald-500" size={20} />
      </div>

      <nav className="flex-1 flex flex-col gap-4 w-full px-3">
        <NavItem icon={<LayoutDashboard size={20} />} active />
        <NavItem icon={<Boxes size={20} />} />
        <NavItem icon={<Settings size={20} />} />
      </nav>
      
      <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center">
        <span className="text-[10px] font-bold text-slate-400">DA</span>
      </div>
    </div>
  );
};

const NavItem = ({ icon, active = false }: { icon: React.ReactNode; active?: boolean }) => {
  return (
    <div className={`w-full flex items-center justify-center h-12 rounded-lg cursor-pointer transition-colors ${active ? 'bg-slate-800/80 text-emerald-400 border border-slate-700/50' : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/50'}`}>
      {icon}
    </div>
  );
};

export default Sidebar;
