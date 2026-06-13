import React, { useState, useEffect } from 'react';
import { Search, Calendar, Filter, Heart, Clock, ChevronDown, ChevronUp, MessageSquare, ListFilter, SlidersHorizontal } from 'lucide-react';
import { ApiService } from '../services/apiService';
import { Session, User } from '../types';
import Header from '../components/Header';
import SkeletonLoader from '../components/SkeletonLoader';
import EmptyState from '../components/EmptyState';

interface SessionHistoryPageProps {
  user: User | null;
}

export default function SessionHistoryPage({ user }: SessionHistoryPageProps) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'ENDED'>('ALL');
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const data = await ApiService.getSessionHistory();
      setSessions(data);
    } catch (e) {
      console.error('Failed to load session history:', e);
    } finally {
      setLoading(false);
    }
  };

  const toggleExpandRow = (sessionId: string) => {
    setExpandedSessionId(expandedSessionId === sessionId ? null : sessionId);
  };

  const getFilteredSessions = () => {
    return sessions.filter((session) => {
      // 1. Filter by Status
      if (statusFilter === 'ACTIVE' && session.status === 'ENDED') return false;
      if (statusFilter === 'ENDED' && session.status !== 'ENDED') return false;

      // 2. Filter by search query (Matched on SessionID, Agent, or Customer)
      const query = searchQuery.toLowerCase().trim();
      if (!query) return true;

      const customerName = session.participants.find(p => p.role === 'CUSTOMER')?.name.toLowerCase() || '';
      const sessIdName = session.sessionId.toLowerCase();
      
      return sessIdName.includes(query) || customerName.includes(query);
    });
  };

  const formatDateTime = (isoString?: string) => {
    if (!isoString) return '--';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString([], { month: 'short', day: '2-digit', year: 'numeric' }) + ' ' +
             d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '--';
    }
  };

  const formatDuration = (sec?: number) => {
    if (sec === undefined || sec === null) return '--';
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${mins}m ${secs}s`;
  };

  const filtered = getFilteredSessions();

  return (
    <div className="flex-1 min-h-screen bg-slate-50 md:pl-64">
      {/* HEADER TAB */}
      <Header 
        title="Session Archives" 
        subtitle="Review historical support session data, duration metrics, and call events." 
        user={user}
      />

      <main className="max-w-7xl mx-auto p-6 md:p-8 space-y-6">
        {/* QUERY && FILTER ACTIONS BAR */}
        <div className="bg-white p-4 border border-slate-200 rounded-xl shadow-sm flex flex-col sm:flex-row gap-4 justify-between items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
            <input
              id="search-history"
              type="text"
              placeholder="Search by ID or customer..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-4 py-2 text-xs focus:outline-none focus:bg-white focus:border-blue-600 font-sans"
            />
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <SlidersHorizontal className="w-3.5 h-3.5" /> Filter:
            </span>
            <div className="flex bg-slate-100 p-0.5 border border-slate-200/60 rounded-lg text-xs">
              <button
                onClick={() => setStatusFilter('ALL')}
                className={`px-3 py-1.5 rounded-md font-semibold transition-all ${
                  statusFilter === 'ALL'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setStatusFilter('ACTIVE')}
                className={`px-3 py-1.5 rounded-md font-semibold transition-all ${
                  statusFilter === 'ACTIVE'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Active
              </button>
              <button
                onClick={() => setStatusFilter('ENDED')}
                className={`px-3 py-1.5 rounded-md font-semibold transition-all ${
                  statusFilter === 'ENDED'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Ended
              </button>
            </div>
          </div>
        </div>

        {/* DATA ARCHIVE PANELS */}
        {loading ? (
          <SkeletonLoader type="table" rows={6} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title="No records found"
            description="Adjust your search keywords or filters to locate historical entries."
          />
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table id="history-archives-table" className="w-full text-left border-collapse select-none">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="px-6 py-4 w-10"></th>
                    <th className="px-6 py-4">Session ID</th>
                    <th className="px-6 py-4">Customer</th>
                    <th className="px-6 py-4">Start Time</th>
                    <th className="px-6 py-4">Closing Time</th>
                    <th className="px-6 py-4">Active Duration</th>
                    <th className="px-6 py-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-150 text-xs text-slate-700">
                  {filtered.map((session) => {
                    const isExpanded = expandedSessionId === session.sessionId;
                    const customerLabel = session.participants.find(p => p.role === 'CUSTOMER')?.name || 'Customer Guest';
                    
                    return (
                      <React.Fragment key={session.sessionId}>
                        {/* MAIN INFO ROW */}
                        <tr 
                          onClick={() => toggleExpandRow(session.sessionId)}
                          className="hover:bg-slate-50/50 transition-colors cursor-pointer select-none"
                        >
                          <td className="px-6 py-4 text-slate-400 text-center">
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </td>
                          <td className="px-6 py-4 font-mono font-bold text-slate-900">
                            {session.sessionId}
                          </td>
                          <td className="px-6 py-4 font-semibold text-slate-900">
                            {customerLabel}
                          </td>
                          <td className="px-6 py-4 text-slate-500 font-mono">
                            {formatDateTime(session.startTime || session.createdAt)}
                          </td>
                          <td className="px-6 py-4 text-slate-500 font-mono">
                            {formatDateTime(session.endTime)}
                          </td>
                          <td className="px-6 py-4 font-mono font-bold text-slate-800">
                            {formatDuration(session.duration)}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-bold uppercase ${
                              session.status === 'ENDED' 
                                ? 'bg-slate-50 text-slate-600 border border-slate-250' 
                                : 'bg-emerald-55/10 text-emerald-700 border border-emerald-200'
                            }`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${session.status === 'ENDED' ? 'bg-slate-400' : 'bg-emerald-500'}`} />
                              {session.status}
                            </span>
                          </td>
                        </tr>

                        {/* EXPANDED SYSTEM AUDIT TRAILLING */}
                        {isExpanded && (
                          <tr className="bg-slate-50/40">
                            <td colSpan={7} className="px-10 py-5 border-t border-slate-150 border-b border-slate-200">
                              <div className="space-y-4 max-w-4xl">
                                <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  System Activity Audit Log ({session.participantEvents.length} events logged)
                                </h4>
                                
                                {/* EVENTS MATRIX */}
                                <div className="space-y-2 border border-slate-150 p-4 rounded-xl bg-white/80">
                                  {session.participantEvents.map((evt, idx) => (
                                    <div key={idx} className="flex items-center justify-between text-[11px] py-1 border-b border-slate-100 last:border-none">
                                      <div className="flex items-center gap-2">
                                        <span className={`w-2 h-2 rounded-full ${
                                          evt.eventType === 'JOINED' 
                                            ? 'bg-blue-500' 
                                            : evt.eventType === 'LEFT'
                                            ? 'bg-slate-400'
                                            : 'bg-amber-500'
                                        }`} />
                                        <span className="font-semibold text-slate-800">{evt.user}</span>
                                        <span className="text-slate-400 italic">({evt.role})</span>
                                        <span className="text-slate-600 font-medium uppercase text-[9px] font-mono tracking-wider bg-slate-50 border border-slate-100 px-1 py-0.5 rounded leading-none">
                                          {evt.eventType}
                                        </span>
                                      </div>
                                      <span className="font-mono text-slate-400">
                                        {formatDateTime(evt.timestamp).split(' ')[1]} {formatDateTime(evt.timestamp).split(' ')[2]}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
