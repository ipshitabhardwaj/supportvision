import React, { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { MediasoupClientBroker } from '../services/mediasoupClient';
import { ApiService } from '../services/apiService';
import { Session, Message, UserRole, User } from '../types';
import VideoCall from '../components/VideoCall';
import ChatPanel from '../components/ChatPanel';

interface VideoCallPageProps {
  sessionId: string;
  user: User;
  onExit: () => void;
}


export default function VideoCallPage({ sessionId, user, onExit }: VideoCallPageProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [session, setSession] = useState<Session | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'CONNECTED' | 'RECONNECTING' | 'DISCONNECTED'>('DISCONNECTED');
  const [elapsedTime, setElapsedTime] = useState(0);
  const [remoteUser, setRemoteUser] = useState<{ name: string; role: UserRole } | null>(null);

  // Audio/Video control states
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isCamOff, setIsCamOff] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const mediasoupBrokerRef = useRef<MediasoupClientBroker | null>(null);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // 1. Fetch current session status
    ApiService.getSessionById(sessionId)
      .then((sess) => {
        setSession(sess);
        // Find existing remote participant if any
        const remotePart = sess.participants.find((p) => p.userId !== user.id);
        if (remotePart) {
          setRemoteUser({ name: remotePart.name, role: remotePart.role });
        }
      })
      .catch((e) => console.error('Failed to load session on mount:', e));

    // 2. Initialize media streams (GetUserMedia with error graceful fallbacks)
    initLocalMedia();

    // 3. Connect to signaling Socket.IO server
    const socket = io(window.location.origin, {
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('⚡ Connected to socket signaling broker!');
      setConnectionStatus('CONNECTED');

      // Emit join event
      socket.emit('join-room', {
        sessionId,
        userId: user.id,
        name: user.name,
        role: user.role,
      });
    });

    socket.on('disconnect', () => {
      console.warn('⚠️ Lost server connection. Attempting auto reconnection...');
      setConnectionStatus('RECONNECTING');
    });

    socket.on('load-history', (chatHistory: Message[]) => {
      setMessages(chatHistory);
    });

    socket.on('receive-message', (msg: Message) => {
      setMessages((prev) => {
        // Prevent duplicate loads
        if (prev.some((p) => p.id === msg.id && msg.id !== undefined)) return prev;
        return [...prev, msg];
      });
    });

    // 4. Set up dynamic duration timer
    timerIntervalRef.current = setInterval(() => {
      setElapsedTime((prev) => prev + 1);
    }, 1000);

    // CLEANUPS
    return () => {
      cleanupCallSession();
    };
  }, [sessionId]);

  const initLocalMedia = async () => {
    try {
      console.log('📹 Activating camera and microphone devices...');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, frameRate: 24 },
        audio: true,
      });
      setLocalStream(stream);

      // Once local stream is active, configure Mediasoup integration
      if (socketRef.current) {
        setupMediasoupBroker(stream);
      }
    } catch (err) {
      console.warn('⚠️ Cam/Mic access blocked. Continuing stream simulation.', err);
      // Create empty stream tracks for canvas to prevent breaking downstream RTC
      try {
         const dummyStream = createDummyMediaStream();
         setLocalStream(dummyStream);
         if (socketRef.current) {
           setupMediasoupBroker(dummyStream);
         }
      } catch (e) {
         console.error('Failed to provision default streams:', e);
      }
    }
  };

  const createDummyMediaStream = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, 100, 100);
    const canvasStream = (canvas as any).captureStream(24);
    
    // Create silent audio context stream if supported
    let audioTrack: MediaStreamTrack | null = null;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const dst = audioCtx.createMediaStreamDestination();
      oscillator.connect(dst);
      audioTrack = dst.stream.getAudioTracks()[0];
    } catch (e) {
      console.log('Skipped virtual audio output synthesis.');
    }

    const dummyStream = new MediaStream();
    dummyStream.addTrack(canvasStream.getVideoTracks()[0]);
    if (audioTrack) {
      dummyStream.addTrack(audioTrack);
    }
    return dummyStream;
  };

  const setupMediasoupBroker = (stream: MediaStream) => {
    if (mediasoupBrokerRef.current) {
       mediasoupBrokerRef.current.cleanup();
    }

    console.log('📦 Spawning mediasoup client-state stream router...');
    const broker = new MediasoupClientBroker({
      socket: socketRef.current,
      roomId: sessionId,
      userId: user.id,
      localStream: stream,
      onRemoteStream: (rStream) => {
        console.log('🔗 Attaching dynamic remote participant stream:', rStream);
        setRemoteStream(rStream);
      },
      onRemoteUserJoined: (remoteData) => {
        setRemoteUser({ name: remoteData.name, role: remoteData.role as UserRole });
      },
      onRemoteUserLeft: () => {
         setRemoteUser(null);
         setRemoteStream(null);
      },
      onReconnecting: () => {
         setConnectionStatus('RECONNECTING');
      },
      onReconnected: () => {
         setConnectionStatus('CONNECTED');
      }
    });

    mediasoupBrokerRef.current = broker;
    broker.startBroadcasting();
  };

  const cleanupCallSession = () => {
    console.log('🧹 Triggering full teardown of current video session.');
    
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }

    if (mediasoupBrokerRef.current) {
      mediasoupBrokerRef.current.cleanup();
    }

    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop());
    }

    if (socketRef.current) {
      socketRef.current.disconnect();
    }
  };

  // BROADCAST MESSAGE CONTROLS
  const handleSendMessage = (content: string) => {
    if (socketRef.current) {
       socketRef.current.emit('send-message', {
         sessionId,
         senderRole: user.role,
         senderName: user.name,
         content,
       });
    }
  };

  // TRACK MULTIPLE MEDIA TOGGLES
  const handleToggleMic = () => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = isMicMuted; // Toggle track state
        setIsMicMuted(!isMicMuted);
      }
    }
  };

  const handleToggleCam = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = isCamOff; // Toggle track state
        setIsCamOff(!isCamOff);
      }
    }
  };

  // DISCONNECT SESSION CLOSURE
  const handleLeaveCall = async () => {
    const confirmExit = confirm('Are you sure you want to exit this call support session?');
    if (!confirmExit) return;

    try {
      // If of Agent, trigger server session resolution and finalize duration bounds
      if (user.role === 'AGENT') {
        await ApiService.endSession(sessionId);
      }
    } catch (e) {
      console.error('Failed to end session cleanly:', e);
    } finally {
      cleanupCallSession();
      onExit();
    }
  };

  return (
    <div className="flex w-full h-screen overflow-hidden bg-slate-950 font-sans">
      {/* LEFT SECTION: CENTRAL VIDEO ROOM */}
      <VideoCall
        sessionId={sessionId}
        connectionStatus={connectionStatus}
        elapsedTime={elapsedTime}
        localStream={localStream}
        remoteStream={remoteStream}
        isMicMuted={isMicMuted}
        isCamOff={isCamOff}
        onToggleMic={handleToggleMic}
        onToggleCam={handleToggleCam}
        onLeaveCall={handleLeaveCall}
        remoteUser={remoteUser}
        role={user.role}
        currentUserName={user.name}
        isRecording={user.role === 'AGENT'} // Show placeholder only on Agent
      />

      {/* RIGHT SECTION: CHAT DISPATCH SYSTEM */}
      <ChatPanel
        messages={messages}
        onSendMessage={handleSendMessage}
        currentUserRole={user.role}
        currentUserName={user.name}
      />
    </div>
  );
}
