import React from 'react';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  id?: string;
  icon: LucideIcon;
  title: string;
  description: string;
  actionButton?: React.ReactNode;
}

export default function EmptyState({ id, icon: Icon, title, description, actionButton }: EmptyStateProps) {
  return (
    <div 
      id={id}
      className="flex flex-col items-center justify-center text-center p-8 bg-white border border-dashed border-slate-200 rounded-xl"
    >
      <div className="w-12 h-12 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 mb-4 shadow-inner">
        <Icon className="w-6 h-6 text-slate-400" />
      </div>
      <h3 className="font-sans font-bold text-base text-slate-900 leading-none mb-2">{title}</h3>
      <p className="text-sm text-slate-500 max-w-sm font-medium leading-normal mb-5">{description}</p>
      {actionButton && <div>{actionButton}</div>}
    </div>
  );
}
