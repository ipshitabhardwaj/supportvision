export type UserRole = 'AGENT' | 'CUSTOMER';

export interface User {
  id: string;
  name: string;
  role: UserRole;
}

export type SessionStatus = 'CREATED' | 'ACTIVE' | 'ENDED';

export type ParticipantEventType = 'JOINED' | 'LEFT' | 'RECONNECTED';

export interface ParticipantEvent {
  user: string;
  role: UserRole;
  eventType: ParticipantEventType;
  timestamp: string;
}

export interface SessionParticipant {
  userId: string;
  role: UserRole;
  name: string;
  joinedAt: string;
}

export interface Session {
  sessionId: string;
  inviteToken: string;
  agentId: string;
  customerId?: string;
  status: SessionStatus;
  startTime?: string;
  endTime?: string;
  duration?: number; // in seconds
  participants: SessionParticipant[];
  participantEvents: ParticipantEvent[];
  createdAt: string;
}

export interface Message {
  id?: string;
  sessionId: string;
  senderRole: UserRole;
  senderName: string;
  content: string;
  timestamp: string;
}

export interface ConnectionMetric {
  activeSessions: number;
  connectedParticipants: number;
  endedSessions: number;
  errorCount: number;
}
