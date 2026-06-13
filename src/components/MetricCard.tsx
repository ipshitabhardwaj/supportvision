import React from 'react';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  id?: string;
  label: string;
  value: string | number;
  icon: LucideIcon;
  change?: string;
  isPositive?: boolean;
}

export default function MetricCard({ id, label, value, icon: Icon, change, isPositive = true }: MetricCardProps) {
  return (
    <div 
      id={id}
      className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-all duration-150 flex items-start justify-between min-w-0"
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">{label}</p>
        <p className="text-2xl font-bold tracking-tight text-slate-900 truncate leading-none">{value}</p>
        
        {change && (
          <div className="flex items-center gap-1.5 mt-2">
            <span className={`text-xs font-semibold font-mono ${isPositive ? 'text-emerald-600' : 'text-slate-400'}`}>
              {change}
            </span>
            <span className="text-[11px] text-slate-400 font-medium">vs history</span>
          </div>
        )}
      </div>

      <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-lg text-slate-500">
        <Icon className="w-5 h-5 text-slate-400" />
      </div>
    </div>
  );
}
