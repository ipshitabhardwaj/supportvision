import React, { useState, useEffect } from 'react';
import { HelpCircle, UserCheck, Play, ArrowRight, ShieldCheck, Heart, AlertCircle, KeyRound, Check } from 'lucide-react';
import { ApiService } from '../services/apiService';
import { Session } from '../types';

interface CustomerJoinProps {
  onJoinSuccess: (session: Session) => void;
}

export default function CustomerJoin({ onJoinSuccess }: CustomerJoinProps) {
  const [inviteToken, setInviteToken] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isTokenPreloaded, setIsTokenPreloaded] = useState(false);

  // Auto-detect invitation token from URL params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tok = params.get('token');
    if (tok) {
      setInviteToken(tok);
      setIsTokenPreloaded(true);
    }
  }, []);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!inviteToken.trim()) {
      setErrorMsg('Invitation token is required.');
      return;
    }

    if (!customerName.trim()) {
      setErrorMsg('Please enter a display name so the support agent recognizes you.');
      return;
    }

    setLoading(true);
    try {
      const data = await ApiService.joinSession(inviteToken.trim(), customerName.trim());
      onJoinSuccess(data.session);
    } catch (err: any) {
      setErrorMsg(err.message || 'Verification failed. Please double check your session invite token.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="flex justify-center">
          <div className="w-12 h-12 rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-600 flex items-center justify-center shadow-inner">
            <UserCheck className="w-6 h-6 text-blue-600" />
          </div>
        </div>
        <h2 className="mt-6 text-2xl font-sans font-bold text-slate-900 tracking-tight leading-none">
          Join Support Session
        </h2>
        <p className="mt-2 text-xs font-semibold text-slate-500 uppercase tracking-widest leading-none">
          SupportVision Real-Time Remote Assistance 
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 border border-slate-200 shadow-md rounded-2xl sm:px-10 space-y-6">
          {/* DISPLAY VALIDATION ERROR BOX */}
          {errorMsg && (
            <div id="join-error-box" className="p-4 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-medium flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-red-700">Unable to Connect</p>
                <p className="mt-0.5 leading-relaxed text-red-600">{errorMsg}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleJoin} className="space-y-5">
            {/* TOKEN FIELD */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Invitation Secret Token
              </label>
              <div className="relative">
                <input
                  id="input-token"
                  type="text"
                  required
                  disabled={isTokenPreloaded}
                  value={inviteToken}
                  onChange={(e) => setInviteToken(e.target.value)}
                  placeholder="Paste SV secret token here"
                  className="w-full bg-slate-50 disabled:bg-slate-50 disabled:text-slate-400 border border-slate-200 rounded-lg px-3.5 py-2.5 text-xs font-mono font-bold text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-none"
                />
                {isTokenPreloaded && (
                  <span className="absolute right-3.5 top-3 text-[9px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-100 flex items-center gap-1.5 px-2 py-0.5 rounded uppercase font-sans">
                    <Check className="w-2.5 h-2.5" /> Invite Detected
                  </span>
                )}
              </div>
            </div>

            {/* CUSTOMER NAME FIELD */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Your Display Name
              </label>
              <input
                id="input-customer-name"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="E.g. Alex Rivera or Company Guest"
                className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <button
              id="btn-join-session"
              type="submit"
              disabled={loading}
              className="w-full h-11 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 border border-blue-600 hover:border-blue-700 text-white font-semibold text-sm rounded-lg flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <span>{loading ? 'Verifying Session token...' : 'Initialize Secure Connection'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* SECURE CALL RULES GUIDES */}
          <div className="bg-blue-50/30 border border-blue-100/50 p-4 rounded-xl text-[11px] text-slate-500 leading-normal space-y-1">
            <p className="font-bold text-blue-800 flex items-center gap-1">
              <SecurityIcon className="w-3.5 h-3.5 text-blue-600" />
              Secure SupportSession Standards
            </p>
            <ul className="list-disc list-inside space-y-0.5">
              <li>Requires permission to negotiate your camera and voice micro-array.</li>
              <li>Data remains private; chat transcript archives safely for logs.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function SecurityIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width="24" 
      height="24" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      {...props}
    >
      <path d="M20 13c0 5-3.5 7.5-7.66 9.7a1 1 0 0 1-.68 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 .76-.97l8-2a1 1 0 0 1 .48 0l8 2A1 1 0 0 1 20 6z"/>
    </svg>
  );
}
