import { isUsingInMemory } from '../config/db';
import { MongoUserModel, MongoSessionModel, MongoMessageModel } from './schemas';
import { User, UserRole, Session, SessionStatus, Message, ParticipantEvent, SessionParticipant } from '../../src/types';

// In-Memory fallback collections with seed data for a professional presentation
let localUsers: User[] = [
  { id: 'agent-1', name: 'Sarah Jenkins', role: 'AGENT' },
  { id: 'agent-2', name: 'Alex Rivera', role: 'AGENT' },
  { id: 'cust-demo-1', name: 'TechCorp Industries', role: 'CUSTOMER' },
  { id: 'cust-demo-2', name: 'Jane Miller', role: 'CUSTOMER' }
];

let localSessions: Session[] = [
  {
    sessionId: 'session-prev-101',
    inviteToken: 'invite-tok-xyz',
    agentId: 'agent-1',
    customerId: 'cust-demo-1',
    status: 'ENDED',
    startTime: new Date(Date.now() - 3600 * 1000 * 4).toISOString(), // 4 hours ago
    endTime: new Date(Date.now() - 3600 * 1000 * 3.5).toISOString(), // 3.5 hours ago
    duration: 1800, // 30 mins
    participants: [
      { userId: 'agent-1', role: 'AGENT', name: 'Sarah Jenkins', joinedAt: new Date(Date.now() - 3600 * 1000 * 4).toISOString() },
      { userId: 'cust-demo-1', role: 'CUSTOMER', name: 'TechCorp Industries', joinedAt: new Date(Date.now() - 3600 * 1000 * 3.9).toISOString() }
    ],
    participantEvents: [
      { user: 'Sarah Jenkins', role: 'AGENT', eventType: 'JOINED', timestamp: new Date(Date.now() - 3600 * 1000 * 4).toISOString() },
      { user: 'TechCorp Industries', role: 'CUSTOMER', eventType: 'JOINED', timestamp: new Date(Date.now() - 3600 * 1000 * 3.9).toISOString() },
      { user: 'TechCorp Industries', role: 'CUSTOMER', eventType: 'LEFT', timestamp: new Date(Date.now() - 3600 * 1000 * 3.5).toISOString() },
      { user: 'Sarah Jenkins', role: 'AGENT', eventType: 'LEFT', timestamp: new Date(Date.now() - 3600 * 1000 * 3.5).toISOString() }
    ],
    createdAt: new Date(Date.now() - 3600 * 1000 * 4.1).toISOString()
  },
  {
    sessionId: 'session-prev-102',
    inviteToken: 'invite-tok-abc',
    agentId: 'agent-1',
    customerId: 'cust-demo-2',
    status: 'ENDED',
    startTime: new Date(Date.now() - 3600 * 1000 * 2).toISOString(), // 2 hours ago
    endTime: new Date(Date.now() - 3600 * 1000 * 1.8).toISOString(), // 1.8 hours ago
    duration: 720, // 12 mins
    participants: [
      { userId: 'agent-1', role: 'AGENT', name: 'Sarah Jenkins', joinedAt: new Date(Date.now() - 3600 * 1000 * 2).toISOString() },
      { userId: 'cust-demo-2', role: 'CUSTOMER', name: 'Jane Miller', joinedAt: new Date(Date.now() - 3600 * 1000 * 1.95).toISOString() }
    ],
    participantEvents: [
      { user: 'Sarah Jenkins', role: 'AGENT', eventType: 'JOINED', timestamp: new Date(Date.now() - 3600 * 1000 * 2).toISOString() },
      { user: 'Jane Miller', role: 'CUSTOMER', eventType: 'JOINED', timestamp: new Date(Date.now() - 3600 * 1000 * 1.95).toISOString() },
      { user: 'Jane Miller', role: 'CUSTOMER', eventType: 'LEFT', timestamp: new Date(Date.now() - 3600 * 1000 * 1.8).toISOString() },
      { user: 'Sarah Jenkins', role: 'AGENT', eventType: 'LEFT', timestamp: new Date(Date.now() - 3600 * 1000 * 1.8).toISOString() }
    ],
    createdAt: new Date(Date.now() - 3600 * 1000 * 2.1).toISOString()
  }
];

let localMessages: Message[] = [
  {
    sessionId: 'session-prev-101',
    senderRole: 'AGENT',
    senderName: 'Sarah Jenkins',
    content: 'Hello, welcome to SupportVision video assistance! How can I help you today?',
    timestamp: new Date(Date.now() - 3600 * 1000 * 4 + 10 * 1000).toISOString()
  },
  {
    sessionId: 'session-prev-101',
    senderRole: 'CUSTOMER',
    senderName: 'TechCorp Industries',
    content: 'Hi Sarah, our camera module is reporting a faulty sensor register error. I wanted to stream the diagnostic LED state to you.',
    timestamp: new Date(Date.now() - 3600 * 1000 * 4 + 45 * 1000).toISOString()
  },
  {
    sessionId: 'session-prev-101',
    senderRole: 'AGENT',
    senderName: 'Sarah Jenkins',
    content: 'Got it, let me take a look through your device video. Yes, that blinking red light means the initialization failed. Try power cycling the main board.',
    timestamp: new Date(Date.now() - 3600 * 1000 * 4 + 120 * 1000).toISOString()
  },
  {
    sessionId: 'session-prev-101',
    senderRole: 'CUSTOMER',
    senderName: 'TechCorp Industries',
    content: 'That worked perfectly! The LED is green now. Thanks for the swift guidance!',
    timestamp: new Date(Date.now() - 3600 * 1000 * 4 + 180 * 1000).toISOString()
  }
];

// Helper to copy objects to prevent mutation of stored arrays
function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

// USER SERVICE OPERATIONS
export const UserRepository = {
  async createUser(user: User): Promise<User> {
    if (isUsingInMemory()) {
      const idx = localUsers.findIndex(u => u.id === user.id);
      if (idx >= 0) {
        localUsers[idx] = deepClone(user);
      } else {
        localUsers.push(deepClone(user));
      }
      return user;
    } else {
      await (MongoUserModel as any).findOneAndUpdate(
        { id: user.id },
        { id: user.id, name: user.name, role: user.role },
        { upsert: true, new: true }
      );
      return user;
    }
  },

  async getUser(id: string): Promise<User | null> {
    if (isUsingInMemory()) {
      const user = localUsers.find(u => u.id === id);
      return user ? deepClone(user) : null;
    } else {
      const res = await (MongoUserModel as any).findOne({ id }).lean();
      if (!res) return null;
      return { id: res.id, name: res.name, role: res.role as UserRole };
    }
  }
};

// SESSION SERVICE OPERATIONS
export const SessionRepository = {
  async createSession(session: Session): Promise<Session> {
    if (isUsingInMemory()) {
      localSessions.push(deepClone(session));
      return session;
    } else {
      const doc = new MongoSessionModel({
        sessionId: session.sessionId,
        inviteToken: session.inviteToken,
        agentId: session.agentId,
        customerId: session.customerId,
        status: session.status,
        startTime: session.startTime ? new Date(session.startTime) : undefined,
        participants: session.participants,
        participantEvents: session.participantEvents,
        createdAt: new Date(session.createdAt)
      });
      await doc.save();
      return session;
    }
  },

  async getSession(sessionId: string): Promise<Session | null> {
    if (isUsingInMemory()) {
      const sess = localSessions.find(s => s.sessionId === sessionId);
      return sess ? deepClone(sess) : null;
    } else {
      const res = await (MongoSessionModel as any).findOne({ sessionId }).lean();
      if (!res) return null;
      return {
        sessionId: res.sessionId,
        inviteToken: res.inviteToken,
        agentId: res.agentId,
        customerId: res.customerId,
        status: res.status as SessionStatus,
        startTime: res.startTime ? res.startTime.toISOString() : undefined,
        endTime: res.endTime ? res.endTime.toISOString() : undefined,
        duration: res.duration,
        participants: res.participants.map((p: any) => ({
          userId: p.userId,
          role: p.role as UserRole,
          name: p.name,
          joinedAt: p.joinedAt
        })),
        participantEvents: res.participantEvents.map((e: any) => ({
          user: e.user,
          role: e.role as UserRole,
          eventType: e.eventType,
          timestamp: e.timestamp
        })),
        createdAt: (res as any).createdAt ? (res as any).createdAt.toISOString() : new Date().toISOString()
      };
    }
  },

  async getSessionByInvite(inviteToken: string): Promise<Session | null> {
    if (isUsingInMemory()) {
      const sess = localSessions.find(s => s.inviteToken === inviteToken);
      return sess ? deepClone(sess) : null;
    } else {
      const res = await (MongoSessionModel as any).findOne({ inviteToken }).lean();
      if (!res) return null;
      return this.getSession(res.sessionId);
    }
  },

  async updateSession(sessionId: string, updateData: Partial<Session>): Promise<Session | null> {
    if (isUsingInMemory()) {
      const idx = localSessions.findIndex(s => s.sessionId === sessionId);
      if (idx === -1) return null;
      const current = localSessions[idx];
      const updated = {
        ...current,
        ...updateData,
        // merge arrays to avoid simple overwriting if requested specifically
        participants: updateData.participants ? deepClone(updateData.participants) : current.participants,
        participantEvents: updateData.participantEvents ? deepClone(updateData.participantEvents) : current.participantEvents,
      };
      localSessions[idx] = updated;
      return deepClone(updated);
    } else {
      const mongoUpdate: any = {};
      if (updateData.status) mongoUpdate.status = updateData.status;
      if (updateData.customerId) mongoUpdate.customerId = updateData.customerId;
      if (updateData.startTime) mongoUpdate.startTime = new Date(updateData.startTime);
      if (updateData.endTime) mongoUpdate.endTime = new Date(updateData.endTime);
      if (updateData.duration !== undefined) mongoUpdate.duration = updateData.duration;
      if (updateData.participants) mongoUpdate.participants = updateData.participants;
      if (updateData.participantEvents) mongoUpdate.participantEvents = updateData.participantEvents;

      const res = await (MongoSessionModel as any).findOneAndUpdate(
        { sessionId },
        { $set: mongoUpdate },
        { new: true }
      );
      if (!res) return null;
      return this.getSession(sessionId);
    }
  },

  async getAllSessions(): Promise<Session[]> {
    if (isUsingInMemory()) {
      // sort by createdAt desc
      return [...localSessions]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .map(s => deepClone(s));
    } else {
      const list = await (MongoSessionModel as any).find({}).sort({ createdAt: -1 }).lean();
      const sessions: Session[] = [];
      for (const s of list) {
        const full = await this.getSession(s.sessionId);
        if (full) sessions.push(full);
      }
      return sessions;
    }
  },

  async getActiveSessions(): Promise<Session[]> {
    const all = await this.getAllSessions();
    return all.filter(s => s.status === 'ACTIVE' || s.status === 'CREATED');
  }
};

// MESSAGE SERVICE OPERATIONS
export const MessageRepository = {
  async createMessage(msg: { sessionId: string; senderRole: UserRole; senderName: string; content: string }): Promise<Message> {
    const timestamp = new Date().toISOString();
    if (isUsingInMemory()) {
      const newMsg: Message = {
        id: 'msg-' + Math.random().toString(36).substr(2, 9),
        sessionId: msg.sessionId,
        senderRole: msg.senderRole,
        senderName: msg.senderName,
        content: msg.content,
        timestamp
      };
      localMessages.push(newMsg);
      return deepClone(newMsg);
    } else {
      const doc = new MongoMessageModel({
        sessionId: msg.sessionId,
        senderRole: msg.senderRole,
        senderName: msg.senderName,
        content: msg.content,
        timestamp: new Date(timestamp)
      });
      await doc.save();
      return {
        id: doc._id.toString(),
        sessionId: doc.sessionId,
        senderRole: doc.senderRole as UserRole,
        senderName: doc.senderName,
        content: doc.content,
        timestamp: doc.timestamp.toISOString()
      };
    }
  },

  async getMessagesBySession(sessionId: string): Promise<Message[]> {
    if (isUsingInMemory()) {
      return localMessages
        .filter(m => m.sessionId === sessionId)
        .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
        .map(m => deepClone(m));
    } else {
      const list = await (MongoMessageModel as any).find({ sessionId }).sort({ timestamp: 1 }).lean();
      return list.map((doc: any) => ({
        id: doc._id.toString(),
        sessionId: doc.sessionId,
        senderRole: doc.senderRole as UserRole,
        senderName: doc.senderName,
        content: doc.content,
        timestamp: doc.timestamp.toISOString()
      }));
    }
  }
};
