import React, { useState } from 'react';
import { Copy, Check, X, Link, HelpCircle, KeyRound, MonitorPlay } from 'lucide-react';
import { Session } from '../types';

interface CreateSessionModalProps {
  session: Session | null;
  onClose: () => void;
  onJoin: () => void;
}

export default function CreateSessionModal({ session, onClose, onJoin }: CreateSessionModalProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);

  if (!session) return null;

  // Derive invite URL
  const inviteUrl = `${window.location.origin}/join?token=${session.inviteToken}`;

  const copyToClipboard = async (text: string, type: 'link' | 'token') => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'link') {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      } else {
        setCopiedToken(true);
        setTimeout(() => setCopiedToken(false), 2000);
      }
    } catch (err) {
      console.error('Failed to copy to clipboard', err);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div 
        id="create-session-modal" 
        className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden"
      >
        {/* MODAL HEADER */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
              <MonitorPlay className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-sans font-bold text-base text-slate-900 leading-none mb-1">Session Created Successfully</h3>
              <p className="text-xs text-slate-500 font-medium leading-none">Share the credentials with your customer.</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-lg border border-transparent hover:border-slate-100 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* SESSION DETAILS PANEL */}
          <div className="grid grid-cols-2 gap-4 bg-slate-50/50 border border-slate-100 p-4 rounded-xl">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block mb-1">Session ID</span>
              <span className="font-mono text-sm font-bold text-slate-900 bg-white border border-slate-200 px-2 py-1 rounded">
                {session.sessionId}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block mb-1">Session State</span>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse inline-block" />
                <span className="text-xs font-semibold text-slate-700 uppercase">Waiting on Customer</span>
              </div>
            </div>
          </div>

          {/* COPY INVITE LINK BOX */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
              <Link className="w-3.5 h-3.5 text-blue-500" />
              Customer Invite Link
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={inviteUrl}
                className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono text-slate-600 focus:outline-none"
              />
              <button
                id="btn-copy-link"
                onClick={() => copyToClipboard(inviteUrl, 'link')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg border flex items-center gap-1.5 cursor-pointer transition-all ${
                  copiedLink
                    ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* COPY INVITE TOKEN INDEPENDENTLY */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-slate-400" />
              Direct Invite Token
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={session.inviteToken}
                className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono text-slate-600 focus:outline-none"
              />
              <button
                id="btn-copy-token"
                onClick={() => copyToClipboard(session.inviteToken, 'token')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg border flex items-center gap-1.5 cursor-pointer transition-all ${
                  copiedToken
                    ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {copiedToken ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedToken ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* INSTRUCTIONS */}
          <div className="bg-blue-50/40 border border-blue-100 p-4 rounded-xl text-xs text-slate-600 space-y-1.5">
            <p className="font-bold text-blue-800 flex items-center gap-1">
              <HelpCircle className="w-3.5 h-3.5" />
              How does the customer connect?
            </p>
            <ul className="list-decimal list-inside space-y-1 text-slate-500 leading-relaxed font-medium">
              <li>Open a new browser tab or send the link to their device.</li>
              <li>They will load the customer onboarding screen and input their name.</li>
              <li>Once joined, their screen will negotiate audio/video stream seamlessly!</li>
            </ul>
          </div>
        </div>

        {/* ACTIONS */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 bg-slate-50 border-t border-slate-100">
          <button 
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Close Dialog
          </button>
          <button 
            id="btn-join-call"
            onClick={onJoin}
            className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white border border-blue-600 shadow-sm rounded-lg transition-colors cursor-pointer"
          >
            Join Call Directly
          </button>
        </div>
      </div>
    </div>
  );
}
