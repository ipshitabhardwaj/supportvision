import React, { useState, useEffect } from 'react';
import { Video, ShieldAlert, Users, MessageSquare, LogIn, ChevronRight, Activity, ArrowRight } from 'lucide-react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import AgentDashboard from './pages/AgentDashboard';
import CustomerJoin from './pages/CustomerJoin';
import VideoCallPage from './pages/VideoCallPage';
import SessionHistoryPage from './pages/SessionHistoryPage';
import AnalyticsPage from './pages/AnalyticsPage';
import AdminDashboard from './pages/AdminDashboard';
import { User, Session } from './types';
import { ApiService } from './services/apiService';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'history' | 'analytics' | 'admin'>('dashboard');
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [initChecking, setInitChecking] = useState(true);

  // Determine if URL contains token
  const [hasInviteParam, setHasInviteParam] = useState(false);

  useEffect(() => {
    // 1. Recover auth configuration
    const cachedUser = ApiService.getUser();
    if (cachedUser) {
      setUser(cachedUser);
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get('token')) {
      setHasInviteParam(true);
    }
    setInitChecking(false);
  }, []);

  const handleAgentLogin = async (name: string) => {
    try {
      const res = await ApiService.agentLogin(name);
      setUser(res.user);
    } catch (e: any) {
      alert('Login failure: ' + e.message);
    }
  };

  const handleCustomerJoinSuccess = (session: Session) => {
    // Recover user
    const curUser = ApiService.getUser();
    if (curUser) {
      setUser(curUser);
      setActiveSessionId(session.sessionId);
    }
  };

  const handleLogout = () => {
    ApiService.clearToken();
    setUser(null);
    setActiveSessionId(null);
    // Reset path
    window.history.pushState({}, document.title, window.location.pathname);
    setHasInviteParam(false);
  };

  // MAIN PAGE LAYOUT ORCHESTRATOR
  if (initChecking) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6 text-slate-400 font-mono text-xs">
        System starting...
      </div>
    );
  }

  // 1. ACTIVE VIDEO SUPPORT CALL SCREEN (Replaces complete screen for focus, like Zoom)
  if (activeSessionId && user) {
    return (
      <VideoCallPage
        sessionId={activeSessionId}
        user={user}
        onExit={() => {
          setActiveSessionId(null);
          // If customer leaves, clean status
          if (user.role === 'CUSTOMER') {
            handleLogout();
          }
        }}
      />
    );
  }

  // 2. CUSTOMER SPECIFIC JOIN FLOW
  if (hasInviteParam && (!user || user.role !== 'CUSTOMER')) {
    return (
      <CustomerJoin 
        onJoinSuccess={handleCustomerJoinSuccess}
      />
    );
  }

  // 3. ANONYMOUS PLATFORM INGRESS SELECTION (Welcome greeting card layout)
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto w-full space-y-10">
          
          {/* TITLE PAIRINGS */}
          <div className="text-center space-y-3">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-blue-600 text-white shadow-xl shadow-blue-600/10 mb-2">
              <Video className="w-6 h-6" />
            </div>
            <h1 className="text-4xl font-sans font-extrabold text-slate-900 tracking-tight leading-none">
              SupportVision Real-Time Support
            </h1>
            <p className="text-sm text-slate-550 max-w-md mx-auto font-medium leading-normal">
              Production-grade video assistance platform with SFU server media streams routing, persistent live logs, and advanced chat utilities.
            </p>
          </div>

          {/* TWO ENTRANCES SELECTION */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* PORTAL A: USER SUPPORT AGENT INGRESS */}
            <div 
              id="ingress-agent"
              onClick={() => handleAgentLogin('Sarah Jenkins')}
              className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-blue-500 transition-all cursor-pointer flex flex-col justify-between group"
            >
              <div className="space-y-4">
                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                    Support Agent Terminal
                  </h3>
                  <p className="text-xs text-slate-500 leading-normal mt-1.5 font-medium">
                    Create instant secure sessions, invite client stakeholders directly, end sessions, and monitor live metrics dashboards.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-blue-600 mt-6 pt-4 border-t border-slate-100 leading-none">
                <span>Enter Agent Console</span>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* PORTAL B: CUSTOMER INGRESS TOKEN ACCESS */}
            <div 
              id="ingress-customer"
              onClick={() => setHasInviteParam(true)}
              className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-slate-350 transition-all cursor-pointer flex flex-col justify-between group"
            >
              <div className="space-y-4">
                <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-600">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-slate-700">
                    Customer Joining Room
                  </h3>
                  <p className="text-xs text-slate-500 leading-normal mt-1.5 font-medium">
                    Input an invite token sent to you by a support expert to open your private video call. No account setup required.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mt-6 pt-4 border-t border-slate-100 leading-none">
                <span>Input Invite Token</span>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

          </div>

          {/* META DETAILS FOOTER */}
          <div className="text-center font-mono text-[10px] text-slate-400 space-y-1">
            <p>Secure Enterprise-Grade SFU Architecture</p>
            <p className="text-slate-500">Built using React 18, Socket.IO, and MongoDB.</p>
          </div>

        </div>
      </div>
    );
  }

  // 4. MAIN AGENT NAVIGATIONAL INTERFACES
  return (
    <div className="min-h-screen bg-slate-50 flex font-sans">
      
      {/* PERSISTENT LEFT SIDEBAR */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={(tab: any) => {
          setActiveTab(tab);
          setIsMobileMenuOpen(false);
        }}
        user={user}
        onLogout={handleLogout}
      />

      {/* MOBILE COLLAPSIBLE HEADER ACCENTS */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 bg-slate-900/20 z-40 md:hidden" onClick={() => setIsMobileMenuOpen(false)}>
          <div className="w-64 bg-slate-900 h-full p-4" onClick={(e) => e.stopPropagation()}>
            <Sidebar
              activeTab={activeTab}
              setActiveTab={(tab: any) => {
                setActiveTab(tab);
                setIsMobileMenuOpen(false);
              }}
              user={user}
              onLogout={handleLogout}
            />
          </div>
        </div>
      )}

      {/* RENDER CURRENT VIEW COMPONENT */}
      {activeTab === 'dashboard' && (
        <AgentDashboard
          user={user}
          onLogin={handleAgentLogin}
          onJoinCall={(sessionId) => setActiveSessionId(sessionId)}
          onTabChange={(tab: any) => setActiveTab(tab)}
        />
      )}

      {activeTab === 'history' && (
        <SessionHistoryPage
          user={user}
        />
      )}

      {activeTab === 'analytics' && (
        <AnalyticsPage
          user={user}
        />
      )}

      {activeTab === 'admin' && (
        <AdminDashboard
          user={user}
        />
      )}

    </div>
    
  );
}
