import React, { useState, useEffect } from 'react';
import { Play, LogIn, Activity, Users, Hourglass, ShieldCheck, Heart, UserPlus, Eye, Plus, Calendar, Settings } from 'lucide-react';
import { Session, User, ConnectionMetric } from '../types';
import { ApiService } from '../services/apiService';
import MetricCard from '../components/MetricCard';
import CreateSessionModal from '../components/CreateSessionModal';
import Header from '../components/Header';
import EmptyState from '../components/EmptyState';
import SkeletonLoader from '../components/SkeletonLoader';

interface AgentDashboardProps {
  user: User | null;
  onLogin: (name: string) => void;
  onJoinCall: (sessionId: string) => void;
  onTabChange: (tab: string) => void;
}

export default function AgentDashboard({ user, onLogin, onJoinCall, onTabChange }: AgentDashboardProps) {
  const [loginName, setLoginName] = useState('Sarah Jenkins');
  const [metrics, setMetrics] = useState<ConnectionMetric>({
    activeSessions: 0,
    connectedParticipants: 0,
    endedSessions: 0,
    errorCount: 0
  });
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [createdSession, setCreatedSession] = useState<Session | null>(null);
  const [submittingLogin, setSubmittingLogin] = useState(false);

  useEffect(() => {
    if (user) {
      loadDashboardData();
      const interval = setInterval(loadDashboardData, 5000); // Poll metrics and table
      return () => clearInterval(interval);
    }
  }, [user]);

  const loadDashboardData = async () => {
    try {
      const data = await ApiService.getSessionHistory();
      const sysMetrics = await ApiService.getMetrics();
      setSessions(data);
      setMetrics(sysMetrics);
    } catch (err) {
      console.error('Failed to load dashboard statistics:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSession = async () => {
    try {
      const sess = await ApiService.createSession();
      setCreatedSession(sess);
      loadDashboardData();
    } catch (err) {
      alert('Error creating support session: ' + (err as Error).message);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginName.trim()) return;
    setSubmittingLogin(true);
    try {
      await onLogin(loginName.trim());
    } finally {
      setSubmittingLogin(false);
    }
  };

  // AGENT GUEST ONBOARDING (Enter Name for clean JWT role creation)
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="flex justify-center">
            <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/10">
              <Activity className="w-6 h-6" />
            </div>
          </div>
          <h2 className="mt-6 text-center text-3xl font-sans font-bold text-slate-900 tracking-tight leading-none">
            SupportVision Agent Portal
          </h2>
          <p className="mt-2 text-center text-xs text-slate-500 font-semibold tracking-wide uppercase leading-none">
            Secure Role-Based Authentication
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-6 border border-slate-200 shadow-md rounded-2xl sm:px-10">
            <form onSubmit={handleLoginSubmit} className="space-y-6">
              <div>
                <label htmlFor="agent-name" className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Agent Sign In Name
                </label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <input
                    id="agent-name"
                    type="text"
                    required
                    value={loginName}
                    onChange={(e) => setLoginName(e.target.value)}
                    placeholder="E.g. Sarah Jenkins"
                    className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-0"
                  />
                </div>
              </div>

              <div>
                <button
                  id="btn-login-agent"
                  type="submit"
                  disabled={submittingLogin}
                  className="w-full h-11 flex justify-center items-center gap-2 px-4 border border-blue-600 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 hover:border-blue-700 focus:outline-none transition-colors cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{submittingLogin ? 'Signing In...' : 'Access Console'}</span>
                </button>
              </div>
            </form>

            <div className="mt-6 border-t border-slate-150 pt-5">
              <p className="text-xs text-slate-500 leading-normal text-center">
                This secure session uses standard cryptographically signed JWT tokens for authorization controls.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // FILTER SESSIONS INTO ACTIVE AND ARCHIVED
  const activeSessions = sessions.filter(s => s.status === 'CREATED' || s.status === 'ACTIVE');
  const finishedSessions = sessions.filter(s => s.status === 'ENDED').slice(0, 5); // display 5 in dashboard view

  const calculateAverageDuration = () => {
    const ended = sessions.filter(s => s.status === 'ENDED');
    if (ended.length === 0) return '0m';
    const totalS = ended.reduce((acc, curr) => acc + (curr.duration || 0), 0);
    const avgS = totalS / ended.length;
    return `${Math.round(avgS / 60)}m`;
  };

  const formatSessionTime = (isoString?: string) => {
    if (!isoString) return '--';
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '--';
    }
  };

  return (
    <div className="flex-1 min-h-screen bg-slate-50 md:pl-64">
      {/* HEADER BAR */}
      <Header 
        title="Support Dashboard" 
        subtitle="Manage active support sessions and review history." 
        user={user}
      />

      <main className="max-w-7xl mx-auto p-6 md:p-8 space-y-8">
        {/* KPI CARD CONTAINER PANEL (Stripe and Linear styles) */}
        {loading ? (
          <SkeletonLoader type="card" />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              id="metric-active-sessions"
              label="Active Sessions"
              value={metrics.activeSessions}
              icon={Activity}
              change="+100%"
            />
            <MetricCard
              id="metric-connected-participants"
              label="Participants Connected"
              value={metrics.connectedParticipants}
              icon={Users}
              change={`${metrics.connectedParticipants} active`}
            />
            <MetricCard
              id="metric-avg-duration"
              label="Average Duration"
              value={calculateAverageDuration()}
              icon={Hourglass}
              change="Steady"
            />
            <MetricCard
              id="metric-ended-sessions"
              label="Ended Sessions"
              value={metrics.endedSessions}
              icon={ShieldCheck}
              change={`+${metrics.endedSessions}`}
            />
          </div>
        )}

        {/* ACTIVE SUPPORT SESSION CONTROL ROW */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-sans font-bold text-lg text-slate-900 tracking-tight leading-none mb-1">Live Support Sessions</h3>
              <p className="text-xs text-slate-500 font-semibold leading-none">Real-time sessions queue available for direct connection.</p>
            </div>
            
            <button
              id="btn-create-session"
              onClick={handleCreateSession}
              className="h-10 flex items-center gap-2 px-4 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white rounded-lg text-xs font-bold shadow-sm transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Session</span>
            </button>
          </div>

          {loading ? (
            <SkeletonLoader type="table" />
          ) : activeSessions.length === 0 ? (
            <EmptyState
              id="empty-active-sessions"
              icon={Activity}
              title="No active sessions"
              description="Create your first support session to begin helping customers over live video assistance."
              actionButton={
                <button
                  onClick={handleCreateSession}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold text-xs border border-blue-600 hover:bg-blue-700 cursor-pointer"
                >
                  Create Live Session
                </button>
              }
            />
          ) : (
            <div id="active-sessions-container" className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table id="active-sessions-table" className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="px-6 py-3">Session ID</th>
                      <th className="px-6 py-3">Customer Profile</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3">Created At</th>
                      <th className="px-6 py-3">Duration Estimate</th>
                      <th className="px-6 py-3 text-right">Action Connect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-150 text-xs text-slate-700">
                    {activeSessions.map((session) => {
                      const customerPart = session.participants.find(p => p.role === 'CUSTOMER');
                      return (
                        <tr 
                          key={session.sessionId} 
                          id={`row-active-${session.sessionId}`}
                          className="hover:bg-slate-50/50 transition-colors"
                        >
                          <td className="px-6 py-4 font-mono font-bold text-slate-900">
                            {session.sessionId}
                          </td>
                          <td className="px-6 py-4 font-semibold text-slate-900">
                            {customerPart ? customerPart.name : (
                              <span className="text-slate-400 font-medium italic flex items-center gap-1">
                                <Plus className="w-3.5 h-3.5 inline text-slate-300 animate-pulse" />
                                Awaiting customer join...
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-bold uppercase ${
                              session.status === 'ACTIVE' 
                                ? 'bg-emerald-50 text-emerald-700 font-sans border border-emerald-250' 
                                : 'bg-amber-50 text-amber-700 font-sans border border-amber-250 animate-pulse'
                            }`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${session.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'}`} />
                              {session.status === 'ACTIVE' ? 'Active Call' : 'Token Created'}
                            </span>
                          </td>
                          <td className="px-6 py-4 font-mono font-medium text-slate-400">
                            {formatSessionTime(session.createdAt || session.startTime)}
                          </td>
                          <td className="px-6 py-4 font-mono font-medium text-slate-400">
                            {session.status === 'ACTIVE' ? 'Live Call' : 'Awaiting'}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              id={`btn-join-call-${session.sessionId}`}
                              onClick={() => onJoinCall(session.sessionId)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white border border-blue-600 rounded-lg text-xs font-semibold cursor-pointer shadow-sm transition-all"
                            >
                              <Play className="w-3 h-3 fill-current" />
                              <span>Enter Call</span>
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

        {/* ARCHIVED RECENT SESSIONS TABLE PREVIEW */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-sans font-bold text-base text-slate-900 tracking-tight leading-none mb-1">Recent Session Activity</h3>
              <p className="text-xs text-slate-500 font-semibold leading-none">History logs of successfully concluded real-time service chats.</p>
            </div>
            <button
              onClick={() => onTabChange('history')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline leading-none flex items-center gap-1"
            >
              <span>View All History</span>
            </button>
          </div>

          {loading ? (
            <SkeletonLoader type="table" />
          ) : finishedSessions.length === 0 ? (
            <div className="p-6 bg-slate-50 border border-slate-100 rounded-xl text-center text-xs text-slate-400">
              No historical sessions listed. Complete an active support query to save session logs.
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="px-6 py-3">Session ID</th>
                      <th className="px-6 py-3">Customer User</th>
                      <th className="px-6 py-3">Started At</th>
                      <th className="px-6 py-3">Call Duration</th>
                      <th className="px-6 py-3">Log Entries</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-150 text-xs text-slate-600">
                    {finishedSessions.map((session) => {
                      const customerLabel = session.participants.find(p => p.role === 'CUSTOMER')?.name || 'Customer Guest';
                      const durMin = Math.floor((session.duration || 0) / 60);
                      const durSec = (session.duration || 0) % 60;
                      return (
                        <tr key={session.sessionId} className="hover:bg-slate-50/20 transition-colors">
                          <td className="px-6 py-4 font-mono font-bold text-slate-900">
                            {session.sessionId}
                          </td>
                          <td className="px-6 py-4 font-semibold text-slate-800">
                            {customerLabel}
                          </td>
                          <td className="px-6 py-4 font-mono font-medium text-slate-400">
                            {formatSessionTime(session.startTime)}
                          </td>
                          <td className="px-6 py-4 font-mono font-medium font-bold text-slate-900">
                            {durMin}m {durSec}s
                          </td>
                          <td className="px-6 py-4 font-mono text-slate-400">
                            {session.participantEvents.length} events logged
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
      </main>

      {/* CREATE SESSION RESPONSE ACTION MODAL */}
      {createdSession && (
        <CreateSessionModal
          session={createdSession}
          onClose={() => setCreatedSession(null)}
          onJoin={() => {
            const sessId = createdSession.sessionId;
            setCreatedSession(null);
            onJoinCall(sessId);
          }}
        />
      )}
    </div>
  );
}
