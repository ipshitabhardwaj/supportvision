import React, { useState, useEffect } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { BarChart3, TrendingUp, Clock, Hourglass, MessageSquare, RefreshCw } from 'lucide-react';
import { ApiService } from '../services/apiService';
import { Session, User } from '../types';
import Header from '../components/Header';
import MetricCard from '../components/MetricCard';
import SkeletonLoader from '../components/SkeletonLoader';

interface AnalyticsPageProps {
  user: User | null;
}

export default function AnalyticsPage({ user }: AnalyticsPageProps) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    ApiService.getSessionHistory()
      .then((data) => setSessions(data))
      .catch((e) => console.error('Failed to load analytics data:', e))
      .finally(() => setLoading(false));
  }, []);

  // PROCESS DATA FOR CHARTS
  const processDurationChartData = () => {
    // Group sessions by day of week
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const groups = days.map(d => ({ name: d, duration: 0, count: 0 }));

    sessions.filter(s => s.status === 'ENDED').forEach((s) => {
      try {
        const date = new Date(s.startTime || s.createdAt);
        const dayIdx = date.getDay();
        const durationMin = Math.round((s.duration || 0) / 60);
        groups[dayIdx].duration += durationMin;
        groups[dayIdx].count += 1;
      } catch (e) {}
    });

    return groups.map(g => ({
      name: g.name,
      'Average Duration (Min)': g.count > 0 ? Math.round(g.duration / g.count) : 0
    }));
  };

  const processVolumeChartData = () => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const groups = days.map(d => ({ name: d, volume: 0 }));

    sessions.forEach((s) => {
      try {
        const date = new Date(s.createdAt);
        const dayIdx = date.getDay();
        groups[dayIdx].volume += 1;
      } catch (e) {}
    });

    return groups.map(g => ({
      name: g.name,
      'Total Support Calls': g.volume
    }));
  };

  const processPieChartData = () => {
    let completed = 0;
    let pending = 0;
    let ongoing = 0;

    sessions.forEach(s => {
      if (s.status === 'ENDED') completed++;
      else if (s.status === 'ACTIVE') ongoing++;
      else pending++;
    });

    return [
      { name: 'Completed Sessions', value: completed, color: '#10B981' }, // emerald green
      { name: 'Ongoing Diagnostics', value: ongoing, color: '#2563EB' }, // primary blue
      { name: 'Waiting Room', value: pending, color: '#F59E0B' } // amber yellow
    ];
  };

  const totalCalls = sessions.length;
  const averageDurationSec = sessions.filter(s => s.status === 'ENDED').reduce((acc, curr) => acc + (curr.duration || 0), 0) / (sessions.filter(s => s.status === 'ENDED').length || 1);
  const averageDurationMin = Math.round(averageDurationSec / 60);

  // Recount reconnect events
  const totalReconnects = sessions.reduce((acc, curr) => {
     return acc + curr.participantEvents.filter(e => e.eventType === 'RECONNECTED').length;
  }, 0);

  // Recount estimated chat exchange messages based on seed data + logs
  const estimatedMessagesCount = sessions.reduce((acc, curr) => acc + curr.participantEvents.length * 3, 0);

  const durationData = processDurationChartData();
  const volumeData = processVolumeChartData();
  const pieData = processPieChartData();

  return (
    <div className="flex-1 min-h-screen bg-slate-50 md:pl-64">
      {/* HEADER SECTION */}
      <Header 
        title="Diagnostic Analytics" 
        subtitle="Review platform-wide support metrics and call duration distributions." 
        user={user}
      />

      <main className="max-w-7xl mx-auto p-6 md:p-8 space-y-8">
        {/* TOP KPI BLOCK METRICS BAR */}
        {loading ? (
          <SkeletonLoader type="card" />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              label="Total Audio/Video Call Sessions"
              value={totalCalls}
              icon={TrendingUp}
              change="+14%"
            />
            <MetricCard
              label="Average Call Length"
              value={`${averageDurationMin} minutes`}
              icon={Clock}
              change="Stable"
            />
            <MetricCard
              label="Grace Reconnections"
              value={totalReconnects}
              icon={RefreshCw}
              change="Robust sync"
            />
            <MetricCard
              label="Messages Exchanged"
              value={estimatedMessagesCount}
              icon={MessageSquare}
              change="+22%"
            />
          </div>
        )}

        {/* RECHARTS PLOTS */}
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-80 bg-slate-100 border border-slate-200 rounded-xl animate-pulse" />
            <div className="h-80 bg-slate-100 border border-slate-200 rounded-xl animate-pulse" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* PLOT 1: VOLUME BAR CHART */}
            <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm space-y-4">
              <div>
                <h4 className="font-sans font-bold text-sm text-slate-900 leading-none mb-1">Weekly Call Frequency</h4>
                <p className="text-xs text-slate-500 font-medium leading-none">Total number of scheduled video diagnostics grouped by day.</p>
              </div>
              <div id="chart-volume" className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={volumeData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis dataKey="name" fontSize={11} tickLine={false} axisLine={false} tick={{ fill: '#64748B' }} />
                    <YAxis fontSize={11} tickLine={false} axisLine={false} tick={{ fill: '#64748B' }} />
                    <Tooltip contentStyle={{ background: '#0F172A', color: '#fff', borderRadius: '8px', border: 'none' }} />
                    <Bar dataKey="Total Support Calls" fill="#2563EB" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* PLOT 2: LINE CHART FOR CALL LENGTH */}
            <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm space-y-4">
              <div>
                <h4 className="font-sans font-bold text-sm text-slate-900 leading-none mb-1">Average Duration Curve</h4>
                <p className="text-xs text-slate-500 font-medium leading-none">Typical call duration in minutes across different weekdays.</p>
              </div>
              <div id="chart-duration" className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={durationData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis dataKey="name" fontSize={11} tickLine={false} axisLine={false} tick={{ fill: '#64748B' }} />
                    <YAxis fontSize={11} tickLine={false} axisLine={false} tick={{ fill: '#64748B' }} />
                    <Tooltip contentStyle={{ background: '#0F172A', color: '#fff', borderRadius: '8px', border: 'none' }} />
                    <Line type="monotone" dataKey="Average Duration (Min)" stroke="#10B981" strokeWidth={2.5} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* PLOT 3: STATE DISTRIBUTION DONUT CHART */}
            <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm space-y-4 lg:col-span-2">
              <div>
                <h4 className="font-sans font-bold text-sm text-slate-900 leading-none mb-1">Session Closing Analysis</h4>
                <p className="text-xs text-slate-500 font-medium leading-none">Percentage share of active diagnostics vs completed tickets.</p>
              </div>
              <div className="flex flex-col sm:flex-row items-center justify-around gap-6 py-4">
                <div id="chart-states-donut" className="h-44 w-1/2 min-w-[180px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={75}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ background: '#0F172A', color: '#fff', borderRadius: '8px', border: 'none' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-4 max-w-sm w-full">
                  {pieData.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="w-3.5 h-3.5 rounded" style={{ backgroundColor: item.color }} />
                        <span className="text-xs font-semibold text-slate-700">{item.name}</span>
                      </div>
                      <span className="text-xs font-bold font-mono text-slate-900">{item.value} calls</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
