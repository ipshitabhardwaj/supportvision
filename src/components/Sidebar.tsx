import React from 'react';
import { LayoutDashboard, History, BarChart3, ShieldAlert, LogOut, Video } from 'lucide-react';
import { User } from '../types';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  user: User | null;
  onLogout: () => void;
}

export default function Sidebar({ activeTab, setActiveTab, user, onLogout }: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'history', label: 'Session History', icon: History },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'admin', label: 'Admin Panel', icon: ShieldAlert },
  ];

  if (!user || user.role !== 'AGENT') return null;

  return (
    <aside 
      id="sidebar" 
      className="hidden md:flex flex-col w-64 bg-slate-900 border-r border-slate-800 text-slate-300 h-screen fixed top-0 left-0"
    >
      {/* BRAND HEADER */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-slate-800">
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-blue-600 text-white shadow-md shadow-blue-500/20">
          <Video className="w-5 h-5" />
        </div>
        <div>
          <h1 className="font-sans font-bold text-base tracking-tight text-white leading-none">SupportVision</h1>
          <span className="text-[10px] text-slate-500 tracking-wider font-mono uppercase bg-slate-950 px-1.5 py-0.5 rounded mt-1 inline-block">v1.2.0 Enterprise</span>
        </div>
      </div>

      {/* AGENT ACCOUNT COMPACT CARD */}
      <div className="mx-4 my-5 p-3.5 bg-slate-950 rounded-xl border border-slate-800/60">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-blue-600/10 text-blue-400 font-sans font-medium text-sm flex items-center justify-center border border-blue-500/20">
            {user.name.split(' ').map(n => n[0]).join('')}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate leading-none mb-1">{user.name}</p>
            <p className="text-[11px] text-slate-500 tracking-wide font-mono leading-none">Support Agent</p>
          </div>
        </div>
      </div>

      {/* NAVIGATION SECTION */}
      <nav className="flex-1 px-3 space-y-1">
        {menuItems.map((item) => {
          const isSelected = activeTab === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              id={`nav-item-${item.id}`}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-150 ${
                isSelected
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/15'
                  : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" />
              <span>{item.label}</span>
              {isSelected && (
                <div className="ml-auto w-1 h-3.5 rounded bg-white" />
              )}
            </button>
          );
        })}
      </nav>

      {/* FLOUT DISCONNECT ACTIONS */}
      <div className="p-4 border-t border-slate-800">
        <button
          id="btn-logout"
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-slate-400 hover:bg-slate-800/80 hover:text-red-400 transition-colors duration-150"
        >
          <LogOut className="w-[18px] h-[18px]" />
          <span>Exit System</span>
        </button>
      </div>
    </aside>
  );
}
