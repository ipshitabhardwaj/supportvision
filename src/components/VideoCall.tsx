import React, { useRef, useEffect } from 'react';
import { Mic, MicOff, Video, VideoOff, PhoneOff, Radio, Users, ShieldAlert, MonitorUp } from 'lucide-react';
import { UserRole } from '../types';

interface VideoCallProps {
  sessionId: string;
  connectionStatus: 'CONNECTED' | 'RECONNECTING' | 'DISCONNECTED';
  elapsedTime: number; // seconds
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isMicMuted: boolean;
  isCamOff: boolean;
  onToggleMic: () => void;
  onToggleCam: () => void;
  onLeaveCall: () => void;
  remoteUser: { name: string; role: UserRole } | null;
  role: UserRole;
  currentUserName: string;
  isRecording: boolean;
}

export default function VideoCall({
  sessionId,
  connectionStatus,
  elapsedTime,
  localStream,
  remoteStream,
  isMicMuted,
  isCamOff,
  onToggleMic,
  onToggleCam,
  onLeaveCall,
  remoteUser,
  role,
  currentUserName,
  isRecording,
}: VideoCallProps) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

  // Monitor streams
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream, isCamOff]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      console.log('🔗 Attaching REMOTE track feed to video element.');
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F8FAFC] h-full relative text-[#0F172A]">
      {/* 1. TOP BAR CONTROL INFO (Elegant White Header) */}
      <div className="h-16 border-b border-[#E2E8F0] bg-white px-6 flex items-center justify-between z-10 shadow-sm shrink-0">
        <div className="flex items-center gap-4">
          <span className="text-xs font-bold px-2.5 py-1 bg-slate-100 rounded text-slate-600 font-mono">
            SESSION {sessionId}
          </span>
          
          {/* Dynamic connection state */}
          <div className="hidden sm:flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${connectionStatus === 'CONNECTED' ? 'bg-[#10B981]' : 'bg-[#EF4444]'}`}></div>
            <span className="text-xs font-medium text-[#64748B] tracking-tight">
              {connectionStatus === 'CONNECTED' ? 'Connected' : 'Reconnecting'}
            </span>
          </div>

          {/* REC Status Badge */}
          {isRecording && (
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-[#EF4444] animate-pulse"></div>
              <span className="text-xs font-semibold text-[#EF4444] uppercase tracking-wider">REC</span>
            </div>
          )}
        </div>

        {/* TIME DURATION METRICS */}
        <div className="flex items-center gap-6">
          <div className="text-sm font-mono font-medium text-[#0F172A]">
            {formatTimer(elapsedTime)}
          </div>
          <button
            id="btn-leave-call"
            onClick={onLeaveCall}
            className="px-4 py-1.5 bg-[#EF4444] hover:bg-red-650 text-white text-xs font-bold rounded transition-colors uppercase tracking-tight cursor-pointer"
          >
            End Session
          </button>
        </div>
      </div>

      {/* 2. MAIN STREAM STAGE VIEWPORTS */}
      <div className="flex-1 p-6 relative flex flex-col gap-4 bg-[#F8FAFC] overflow-hidden select-none">
        {/* REMOTE PARTICIPANT CONTAINER (Zoom large viewport) */}
        <div className="relative flex-1 bg-slate-950 rounded-xl border border-[#E2E8F0] shadow-sm overflow-hidden flex items-center justify-center">
          {remoteStream && remoteStream.active ? (
            <video
              id="remote-video"
              ref={remoteVideoRef}
              autoPlay
              playsInline
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover scale-x-[-1]"
            />
          ) : (
            // CAMERA OFF PLACEHOLDER (Wait on customer or Camera closed)
            <div className="flex flex-col items-center text-center p-6 space-y-3 select-none">
              <div className="w-16 h-16 rounded-full bg-slate-800/80 border border-slate-700 text-slate-400 flex items-center justify-center shadow-lg font-sans font-bold text-xl uppercase">
                {remoteUser ? remoteUser.name.split(' ').map(n => n[0]).join('') : '?'}
              </div>
              <div>
                <p className="text-sm font-semibold text-white tracking-wide">
                  {remoteUser ? remoteUser.name : 'Waiting for Participant...'}
                </p>
                <p className="text-xs text-slate-500 font-medium">
                  {remoteUser ? 'Participant camera is deactivated' : 'Pending support link access.'}
                </p>
              </div>
            </div>
          )}

          {/* METADATA FLOATING LABELS */}
          {remoteUser && (
            <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur px-3 py-1 rounded text-white text-xs font-medium flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
              <span>Customer: {remoteUser.name}</span>
            </div>
          )}
        </div>

        {/* LOCAL PIP VIEWER (floating bottom-right, like Zoom) */}
        <div className="absolute bottom-10 right-10 w-48 h-32 bg-slate-800 rounded-lg border-2 border-white/20 shadow-2xl overflow-hidden flex items-center justify-center z-20 group hover:border-[#2563EB]/50 transition-colors">
          {!isCamOff && localStream ? (
            <video
              id="local-video"
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover scale-x-[-1]"
            />
          ) : (
            <div className="text-center p-3 select-none flex flex-col items-center">
              <div className="w-9 h-9 rounded-full bg-slate-750 text-slate-300 flex items-center justify-center font-bold text-sm tracking-tighter uppercase border border-slate-700 shadow-inner">
                {currentUserName.split(' ').map(n => n[0]).join('')}
              </div>
              <span className="text-[10px] text-slate-400 font-mono mt-1">Camera Off</span>
            </div>
          )}
          <div className="absolute top-2 left-2 bg-black/40 px-2 py-0.5 rounded text-white text-[10px]">
            You ({role})
          </div>
        </div>
      </div>

      {/* 3. CENTRED CIRCULAR CONTROL PANELS BAR */}
      <div className="h-20 flex items-center justify-center gap-4 border-t border-[#E2E8F0] bg-white shrink-0">
        {/* MIC TOGGLE BTN */}
        <button
          id="btn-toggle-mic"
          onClick={onToggleMic}
          className={`w-12 h-12 rounded-full border border-[#E2E8F0] flex items-center justify-center transition-colors shadow-sm cursor-pointer ${
            isMicMuted 
              ? 'bg-red-50 text-red-650' 
              : 'bg-white text-slate-700 hover:bg-slate-50'
          }`}
          title={isMicMuted ? 'Unmute microphone' : 'Mute microphone'}
        >
          {isMicMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        {/* CAM TOGGLE BTN */}
        <button
          id="btn-toggle-cam"
          onClick={onToggleCam}
          className={`w-12 h-12 rounded-full border border-[#E2E8F0] flex items-center justify-center transition-colors shadow-sm cursor-pointer ${
            isCamOff 
              ? 'bg-red-50 text-red-650' 
              : 'bg-white text-slate-700 hover:bg-slate-50'
          }`}
          title={isCamOff ? 'Activate camera' : 'Deactivate camera'}
        >
          {isCamOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
        </button>

        <div className="w-px h-8 bg-[#E2E8F0] mx-2"></div>

        {/* COMPREHENSIVE STATUS ACCENT */}
        <div className="flex h-12 items-center px-4 rounded-full bg-slate-50 border border-[#E2E8F0] text-xs font-semibold text-slate-500 gap-1.5 cursor-default select-none">
          <Users className="w-4 h-4 text-slate-455" />
          <span>Call active</span>
        </div>
      </div>
    </div>
  );
}
