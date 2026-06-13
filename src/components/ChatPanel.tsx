import React, { useState, useRef, useEffect } from 'react';
import { Send, MessageSquare, ShieldCheck, Heart } from 'lucide-react';
import { Message, UserRole } from '../types';

interface ChatPanelProps {
  messages: Message[];
  onSendMessage: (content: string) => void;
  currentUserRole: UserRole;
  currentUserName: string;
}

export default function ChatPanel({ messages, onSendMessage, currentUserRole, currentUserName }: ChatPanelProps) {
  const [inputText, setInputText] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom when new message arrives
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage(inputText.trim());
    setInputText('');
  };

  const formatMessageTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '';
    }
  };

  return (
    <div className="w-80 border-l border-[#E2E8F0] bg-white flex flex-col h-full text-[#0F172A]">
      {/* HEADER */}
      <div className="p-4 border-b border-[#E2E8F0] flex items-center justify-between h-16 bg-white shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#64748B] leading-none">Session Chat</h3>
            <span className="text-[9px] font-semibold text-[#94A3B8] uppercase font-mono tracking-wider">Secure Audit</span>
          </div>
        </div>
        <span className="text-[10px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded font-bold uppercase">Live</span>
      </div>

      {/* MESSAGES VIEWPORT */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#F8FAFC]">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center h-full text-slate-400 py-12">
            <div className="w-10 h-10 rounded-full border border-dashed border-slate-200 flex items-center justify-center mb-2 text-slate-400">
              <MessageSquare className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold text-slate-600">No messages yet</p>
            <p className="text-[10px] max-w-[200px] leading-relaxed mt-1 text-slate-400">Start chatting to coordinate diagnostics or send feedback.</p>
          </div>
        ) : (
          messages.map((msg, index) => {
            const isOutgoing = (msg.senderRole === currentUserRole && msg.senderName === currentUserName) || (msg.senderRole === currentUserRole);
            
            return (
              <div 
                key={msg.id || index} 
                className={`flex flex-col ${isOutgoing ? 'items-end' : 'items-start'}`}
              >
                {/* SENDER LABEL */}
                <span className="text-[10px] text-[#64748B] font-bold mb-1 px-1 flex items-center gap-1.5">
                  {isOutgoing ? 'You' : msg.senderName} 
                  <span className={`text-[8px] px-1 font-mono rounded leading-none uppercase ${
                    msg.senderRole === 'AGENT' 
                      ? 'bg-blue-50 text-blue-600 border border-blue-100' 
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                  }`}>
                    {msg.senderRole}
                  </span>
                </span>

                {/* CONTENT BUBBLE */}
                <div 
                  className={`px-3 py-2.5 text-xs font-sans leading-relaxed tracking-wide max-w-[240px] shadow-sm ${
                    isOutgoing
                      ? 'bg-[#2563EB] text-white rounded-tl-xl rounded-bl-xl rounded-br-xl'
                      : 'bg-[#F1F5F9] text-[#0F172A] rounded-tr-xl rounded-br-xl rounded-bl-xl border border-slate-200/50'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                </div>

                {/* TIMESTAMP */}
                <span className="text-[9px] font-mono text-[#94A3B8] mt-1 px-1">
                  {formatMessageTime(msg.timestamp)}
                </span>
              </div>
            );
          })
        )}
        <div ref={chatEndRef} />
      </div>

      {/* INPUT CONTAINER */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-[#E2E8F0] bg-white shrink-0">
        <div className="relative flex items-center">
          <input
            id="chat-input"
            type="text"
            placeholder="Type a message..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg py-2.5 pl-4 pr-12 text-sm text-[#0F172A] placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#2563EB] transition-all"
          />
          <button
            id="btn-send"
            type="submit"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#2563EB] hover:text-blue-700 active:scale-95 cursor-pointer transition-all"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <div className="flex items-center gap-1 mt-2 px-1 text-[9px] text-[#94A3B8] leading-none">
          <ShieldCheck className="w-3.5 h-3.5 text-blue-500" />
          <span>Press Enter to dispatch message securely</span>
        </div>
      </form>
    </div>
  );
}
