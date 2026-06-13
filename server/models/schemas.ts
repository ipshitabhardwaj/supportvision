import mongoose, { Schema, Document } from 'mongoose';
import { UserRole, SessionStatus, ParticipantEvent, SessionParticipant } from '../../src/types';

// USER MODEL
export interface IUserModel extends Document {
  id: string;
  name: string;
  role: UserRole;
}

const UserSchema = new Schema<IUserModel>({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  role: { type: String, enum: ['AGENT', 'CUSTOMER'], required: true },
}, { timestamps: true });

export const MongoUserModel = mongoose.models.User || mongoose.model<IUserModel>('User', UserSchema);

// SESSION MODEL
export interface ISessionModel extends Document {
  sessionId: string;
  inviteToken: string;
  agentId: string;
  customerId?: string;
  status: SessionStatus;
  startTime?: Date;
  endTime?: Date;
  duration?: number;
  participants: SessionParticipant[];
  participantEvents: ParticipantEvent[];
  createdAt: Date;
}

const SessionSchema = new Schema<ISessionModel>({
  sessionId: { type: String, required: true, unique: true },
  inviteToken: { type: String, required: true },
  agentId: { type: String, required: true },
  customerId: { type: String },
  status: { type: String, enum: ['CREATED', 'ACTIVE', 'ENDED'], default: 'CREATED' },
  startTime: { type: Date },
  endTime: { type: Date },
  duration: { type: Number, default: 0 },
  participants: [{
    userId: { type: String, required: true },
    role: { type: String, enum: ['AGENT', 'CUSTOMER'], required: true },
    name: { type: String, required: true },
    joinedAt: { type: String, required: true }
  }],
  participantEvents: [{
    user: { type: String, required: true },
    role: { type: String, enum: ['AGENT', 'CUSTOMER'], required: true },
    eventType: { type: String, enum: ['JOINED', 'LEFT', 'RECONNECTED'], required: true },
    timestamp: { type: String, required: true }
  }]
}, { timestamps: true });

export const MongoSessionModel = mongoose.models.Session || mongoose.model<ISessionModel>('Session', SessionSchema);

// MESSAGE MODEL
export interface IMessageModel extends Document {
  sessionId: string;
  senderRole: UserRole;
  senderName: string;
  content: string;
  timestamp: Date;
}

const MessageSchema = new Schema<IMessageModel>({
  sessionId: { type: String, required: true, index: true },
  senderRole: { type: String, enum: ['AGENT', 'CUSTOMER'], required: true },
  senderName: { type: String, required: true },
  content: { type: String, required: true },
  timestamp: { type: Date, default: Date.now }
}, { timestamps: true });

export const MongoMessageModel = mongoose.models.Message || mongoose.model<IMessageModel>('Message', MessageSchema);
