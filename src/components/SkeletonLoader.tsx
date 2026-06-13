import React from 'react';

interface SkeletonProps {
  type: 'card' | 'table' | 'video';
  rows?: number;
}

export default function SkeletonLoader({ type, rows = 3 }: SkeletonProps) {
  if (type === 'card') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-slate-100 border border-slate-200 rounded-xl h-28 p-5 flex flex-col justify-between">
            <div className="h-4 bg-slate-200 rounded w-1/3" />
            <div className="h-8 bg-slate-250 rounded w-1/2" />
            <div className="h-3 bg-slate-200 rounded w-2/3" />
          </div>
        ))}
      </div>
    );
  }

  if (type === 'table') {
    return (
      <div className="border border-slate-200 rounded-xl overflow-hidden animate-pulse">
        <div className="bg-slate-50 h-10 border-b border-slate-200" />
        <div className="bg-white divide-y divide-slate-100">
          {Array.from({ length: rows }).map((_, idx) => (
            <div key={idx} className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3 w-1/3">
                <div className="w-8 h-8 bg-slate-100 rounded-full" />
                <div className="h-4 bg-slate-150 rounded w-2/3" />
              </div>
              <div className="h-4 bg-slate-150 rounded w-1/6" />
              <div className="h-4 bg-slate-150 rounded w-1/6" />
              <div className="h-8 bg-slate-200 rounded w-20" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (type === 'video') {
    return (
      <div className="w-full h-full bg-slate-900 border border-slate-800 rounded-2xl flex flex-col items-center justify-center p-6 animate-pulse">
        <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mb-4">
          <div className="w-8 h-8 rounded-full bg-slate-700" />
        </div>
        <div className="h-4 bg-slate-800 rounded w-48 mb-2" />
        <div className="h-3 bg-slate-800 rounded w-32" />
      </div>
    );
  }

  return null;
}
