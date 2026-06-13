import React, { useState, useEffect } from 'react';
import { Bell, Wifi, Clock, ShieldAlert, MonitorCheck, Menu } from 'lucide-react';
import { User } from '../types';

interface HeaderProps {
  title: string;
  subtitle?: string;
  user: User | null;
  onMenuToggle?: () => void;
}

export default function Header({ title, subtitle, user, onMenuToggle }: HeaderProps) {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedTime = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  return (
    <header className="flex items-center justify-between h-16 border-b border-slate-200 bg-white px-6 md:px-8 w-full sticky top-0 z-40">
      <div className="flex items-center gap-3">
        {onMenuToggle && (
          <button 
            onClick={onMenuToggle}
            className="md:hidden flex items-center justify-center p-1.5 bg-slate-100 hover:bg-slate-200 rounded text-slate-700"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div className="min-w-0">
          <h2 className="font-sans font-bold text-lg text-slate-900 tracking-tight leading-none mb-1">{title}</h2>
          {subtitle && (
            <p className="text-xs text-slate-500 font-medium tracking-tight truncate leading-none">{subtitle}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* INTERNALLY INJECTED UTC REAL-TIME CLOCK */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-lg text-slate-600 font-mono text-xs">
          <Clock className="w-3.5 h-3.5 text-slate-400" />
          <span className="font-medium tracking-wide">{formattedTime}</span>
        </div>

        {/* CONNECTION MONITOR */}
        <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-50/50 border border-blue-100/50 rounded-lg text-blue-700 font-sans text-xs">
          <Wifi className="w-3.5 h-3.5 text-blue-500 animate-pulse" />
          <span className="font-semibold text-[11px] tracking-wide uppercase">Engine Online</span>
        </div>

        {/* NOTIFICATIONS ICON */}
        <button className="relative p-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 rounded-lg transition-colors duration-150">
          <Bell className="w-4 h-4" />
          <span className="absolute top-1 right-1 w-2 h-2 bg-blue-600 rounded-full border border-white" />
        </button>

        {/* MOBILE USER PRE-LAUNCHED PROFILE */}
        {user && (
          <div className="flex md:hidden items-center justify-center w-8 h-8 rounded-full bg-blue-600 text-white font-sans font-semibold text-xs">
            {user.name.split(' ').map(n => n[0]).join('')}
          </div>
        )}
      </div>
    </header>
  );
}
