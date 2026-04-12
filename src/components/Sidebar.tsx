import React from "react";
import {
  Activity,
  LayoutDashboard,
  Settings,
  Boxes,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

interface SidebarProps {
  activeTab?: string;
  onTabChange?: (tab: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab = "Dashboard", onTabChange }) => {
  return (
    <aside className="fixed left-0 top-0 bottom-0 z-40 flex w-16 md:w-20 flex-col items-center bg-black/40 backdrop-blur-xl border-r border-white/5 py-6 transition-all duration-300">
      {/* Brand Logo */}
      <div 
        onClick={() => onTabChange?.("Dashboard")}
        className="mb-8 p-2.5 bg-blue-600/10 border border-blue-500/20 rounded-xl shadow-[0_0_15px_rgba(37,99,235,0.1)] transition-transform hover:scale-105 cursor-pointer"
      >
        <Activity size={20} className="text-blue-400" />
      </div>

      {/* Main Nav */}
      <nav className="flex flex-1 flex-col gap-4 w-full px-2">
        <NavItem 
            icon={<LayoutDashboard size={20} />} 
            active={activeTab === "Dashboard"} 
            label="Dashboard" 
            onClick={() => onTabChange?.("Dashboard")}
        />
        <NavItem 
            icon={<Boxes size={20} />} 
            active={activeTab === "Models"} 
            label="Models" 
            onClick={() => onTabChange?.("Models")}
        />
        
        <Separator className="my-2 bg-white/5" />
        
        <NavItem 
            icon={<Settings size={20} />} 
            active={activeTab === "Settings"} 
            label="Settings" 
            onClick={() => onTabChange?.("Settings")}
        />
      </nav>

      {/* Footer / User Profile Tag */}
      <div className="mt-auto flex flex-col items-center gap-4">
        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
           <span className="text-[10px] font-bold text-slate-400">DA</span>
        </Button>
      </div>
    </aside>
  );
};

interface NavItemProps {
  icon: React.ReactNode;
  active?: boolean;
  label: string;
  onClick?: () => void;
}

const NavItem = ({ icon, active = false, label, onClick }: NavItemProps) => {
  return (
    <div className="group relative flex flex-col items-center">
      <Button
        variant="ghost"
        size="icon"
        onClick={onClick}
        className={`h-10 w-10 md:h-12 md:w-12 rounded-xl transition-all duration-200 ${
          active ? "bg-blue-600/10 text-blue-400 border border-blue-500/20" : "text-slate-500 hover:bg-white/5 hover:text-white"
        }`}
      >
        {icon}
      </Button>
      
      {/* Tooltip-like label for collapsed state */}
      <div className="absolute left-[calc(100%+12px)] top-1/2 -translate-y-1/2 px-3 py-1.5 bg-slate-900/90 backdrop-blur-md text-white text-[10px] font-bold rounded-lg border border-white/10 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all whitespace-nowrap z-50">
        {label}
      </div>
    </div>
  );
};

export default Sidebar;
