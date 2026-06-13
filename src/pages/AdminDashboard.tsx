import React, { useState, useEffect } from 'react';
import { ShieldCheck, Flame, Users, Activity, Power, RefreshCw, Layers, ShieldAlert, Heart } from 'lucide-react';
import { ApiService } from '../services/apiService';
import { Session, User, ConnectionMetric } from '../types';
import Header from '../components/Header';
import MetricCard from '../components/MetricCard';
import SkeletonLoader from '../components/SkeletonLoader';
import EmptyState from '../components/EmptyState';

interface AdminDashboardProps {
  user: User | null;
}

export default function AdminDashboard({ user }: AdminDashboardProps) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [metrics, setMetrics] = useState<ConnectionMetric>({
    activeSessions: 0,
    connectedParticipants: 0,
    endedSessions: 0,
    errorCount: 0
  });
  const [loading, setLoading] = useState(true);
  const [terminatingSessId, setTerminatingSessId] = useState<string | null>(null);

  useEffect(() => {
    loadAdminConsole();
    const timer = setInterval(loadAdminConsole, 5000); // Polling every 5 seconds
    return () => clearInterval(timer);
  }, []);

  const loadAdminConsole = async () => {
    try {
      const data = await ApiService.getSessionHistory();
      const sysMetrics = await ApiService.getMetrics();
      setSessions(data);
      setMetrics(sysMetrics);
    } catch (err) {
      console.error('Failed to reload admin telemetry data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleForceEndSession = async (sessionId: string) => {
    const isConfirmed = confirm(`⚠️ DANGER: Are you sure you want to FORCE TERMINATE session ${sessionId}?\nThis will disconnect all remote active participants immediately and finalize records.`);
    if (!isConfirmed) return;

    setTerminatingSessId(sessionId);
    try {
      await ApiService.endSession(sessionId);
      loadAdminConsole();
    } catch (e: any) {
      alert('Failed to force end session: ' + e.message);
    } finally {
      setTerminatingSessId(null);
    }
  };

  const activeSessions = sessions.filter(s => s.status === 'CREATED' || s.status === 'ACTIVE');

  return (
    <div className="flex-1 min-h-screen bg-slate-50 md:pl-64">
      {/* HEADER SECTION */}
      <Header 
        title="Admin Telemetry Console" 
        subtitle="Perform administrative controls, force terminate active rooms, and inspect real-time logs." 
        user={user}
      />

      <main className="max-w-7xl mx-auto p-6 md:p-8 space-y-6">
        {/* TELEMETRY ADMIN KPI METRICS CARDS */}
        {loading ? (
          <SkeletonLoader type="card" />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              label="Live Sessions"
              value={metrics.activeSessions}
              icon={Activity}
              change="Administered"
            />
            <MetricCard
              label="Secure Sockets Connected"
              value={metrics.connectedParticipants}
              icon={Users}
              change="Websocket pipe"
            />
            <MetricCard
              label="Database Records"
              value={sessions.length}
              icon={Layers}
              change="Synchronized"
            />
            <MetricCard
              label="Platform Error Outages"
              value={metrics.errorCount}
              icon={ShieldAlert}
              change="Safe backup"
              isPositive={false}
            />
          </div>
        )}

        {/* ACTIVE SESSIONS FORCE TERMINATION MANAGEMENTS */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-sans font-bold text-base text-slate-900 tracking-tight leading-none mb-1">Live Signaling Channels</h3>
              <p className="text-xs text-slate-500 font-semibold leading-none">Administrative control over open rooms currently routing audio assets.</p>
            </div>
            
            <button 
              onClick={loadAdminConsole}
              className="p-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
              title="Refresh console metadata"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {loading ? (
            <SkeletonLoader type="table" />
          ) : activeSessions.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title="No active channels routing"
              description="There are currently no active support calls running on the server."
            />
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table id="admin-telem-table" className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-400 font-sans">
                      <th className="px-6 py-3.5">Session ID</th>
                      <th className="px-6 py-3.5">Invite Token</th>
                      <th className="px-6 py-3.5">Participants Connected</th>
                      <th className="px-6 py-3.5">Web RTC Channel state</th>
                      <th className="px-6 py-3.5 text-right">Emergency override</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-150 text-xs text-slate-700">
                    {activeSessions.map((session) => {
                      const agentName = session.participants.find(p => p.role === 'AGENT')?.name || 'Agent';
                      const customerName = session.participants.find(p => p.role === 'CUSTOMER')?.name || 'Waiting...';
                      const isTerminating = terminatingSessId === session.sessionId;

                      return (
                        <tr key={session.sessionId} className="hover:bg-red-50/10 transition-colors">
                          <td className="px-6 py-4 font-mono font-bold text-slate-900">
                            {session.sessionId}
                          </td>
                          <td className="px-6 py-4 font-mono text-slate-400">
                            {session.inviteToken}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col gap-1">
                              <span className="font-semibold text-slate-800">Agent: {agentName}</span>
                              <span className="text-slate-400 italic">Customer: {customerName}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                              <span className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse" />
                              Active signaling
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              id={`btn-force-end-${session.sessionId}`}
                              onClick={() => handleForceEndSession(session.sessionId)}
                              disabled={isTerminating}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-650 hover:bg-red-700 text-red-600 hover:text-white border border-red-200 hover:border-red-700 rounded-lg text-xs font-semibold cursor-pointer transition-all"
                            >
                              <Power className="w-3.5 h-3.5 shrink-0" />
                              <span>{isTerminating ? 'Terminating...' : 'Force End'}</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* SECURITY LOGS AUDITING FEED */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-3.5 text-slate-300">
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-slate-400" />
              Administrative Audit Log Feed
            </h4>
            <p className="text-[11px] text-slate-500 leading-none mt-1">Updates on signaling node connections and database actions.</p>
          </div>

          <div className="border border-slate-800 rounded bg-slate-950 p-4 font-mono text-[10px] space-y-1.5 max-h-48 overflow-y-auto leading-relaxed">
            <p className="text-slate-500">[2026-06-13 10:13:02] Initializing SupportVision signaling proxy broker...</p>
            <p className="text-emerald-500">[2026-06-13 10:13:05] Socket server listening on secure socket stream.</p>
            <p className="text-slate-400">[2026-06-13 10:14:02] Cluster routing configured for dual multi-agent channels.</p>
            <p className="text-blue-400">[2026-06-13 10:15:32] Security policy applied: enforce roleGuard middleware authorizations.</p>
            <p className="text-slate-500">[2026-06-13 10:16:41] Mediasoup abstraction initialized dynamically.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
