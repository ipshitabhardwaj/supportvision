import { Response } from 'express';
import { AuthenticatedRequest, generateToken } from '../middlewares/auth';
import { SessionRepository, UserRepository } from '../models/repository';
import { Session, SessionParticipant, ParticipantEvent, UserRole, SessionStatus } from '../../src/types';
import { MetricsService } from '../services/metricsService';

// Helper to generate IDs
function generateId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
}

export const SessionController = {
  async createSession(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'User context is missing' });
        return;
      }

      const sessionId = generateId('SV');
      const inviteToken = 'tok-' + Math.random().toString(36).substring(2, 15);

      const agentEvent: ParticipantEvent = {
        user: req.user.name,
        role: 'AGENT',
        eventType: 'JOINED',
        timestamp: new Date().toISOString()
      };

      const agentPart: SessionParticipant = {
        userId: req.user.id,
        role: 'AGENT',
        name: req.user.name,
        joinedAt: new Date().toISOString()
      };

      const newSession: Session = {
        sessionId,
        inviteToken,
        agentId: req.user.id,
        status: 'CREATED',
        participants: [agentPart],
        participantEvents: [agentEvent],
        createdAt: new Date().toISOString()
      };

      const session = await SessionRepository.createSession(newSession);
      res.status(201).json(session);
    } catch (err: any) {
      MetricsService.incrementErrorCount();
      console.error('Error creating session:', err);
      res.status(500).json({ error: 'Internal Server Error while creating session' });
    }
  },

  async joinSession(req: AuthenticatedRequest, res: Response) {
    try {
      const { inviteToken, customerName } = req.body;
      if (!inviteToken) {
        res.status(400).json({ error: 'Invite token is required' });
        return;
      }
      if (!customerName || customerName.trim() === '') {
        res.status(400).json({ error: 'Customer name is required' });
        return;
      }

      const session = await SessionRepository.getSessionByInvite(inviteToken);
      if (!session) {
        res.status(404).json({ error: 'Invalid or expired invite token' });
        return;
      }

      if (session.status === 'ENDED') {
        res.status(400).json({ error: 'This support session has already been completed and closed' });
        return;
      }

      // Check if customer already joined to prevent duplicate customer slots
      const existingCustomer = session.participants.find(p => p.role === 'CUSTOMER');
      if (existingCustomer) {
        res.status(400).json({ error: 'A customer has already joined this session' });
        return;
      }

      const customerId = generateId('CUST');
      const customerUser = {
        id: customerId,
        name: customerName.trim(),
        role: 'CUSTOMER' as UserRole
      };

      // Register customer
      await UserRepository.createUser(customerUser);

      // Generate CUSTOMER token
      const token = generateToken(customerUser);

      // Update session payload
      const timestamp = new Date().toISOString();
      const customerPart: SessionParticipant = {
        userId: customerId,
        role: 'CUSTOMER',
        name: customerUser.name,
        joinedAt: timestamp
      };

      const customerEvent: ParticipantEvent = {
        user: customerUser.name,
        role: 'CUSTOMER',
        eventType: 'JOINED',
        timestamp
      };

      const updatedParticipants = [...session.participants, customerPart];
      const updatedEvents = [...session.participantEvents, customerEvent];

      const status: SessionStatus = 'ACTIVE';
      const startTime = session.startTime || timestamp;

      const updatedSession = await SessionRepository.updateSession(session.sessionId, {
        customerId,
        status,
        startTime,
        participants: updatedParticipants,
        participantEvents: updatedEvents
      });

      res.status(200).json({
        token,
        session: updatedSession,
        user: customerUser
      });
    } catch (err: any) {
      MetricsService.incrementErrorCount();
      console.error('Error joining session:', err);
      res.status(500).json({ error: 'Internal Server Error while joining session' });
    }
  },

  async endSession(req: AuthenticatedRequest, res: Response) {
    try {
      const { sessionId } = req.body;
      if (!sessionId) {
        res.status(400).json({ error: 'Session ID is required' });
        return;
      }

      const session = await SessionRepository.getSession(sessionId);
      if (!session) {
        res.status(404).json({ error: 'Session not found' });
        return;
      }

      if (session.status === 'ENDED') {
        res.status(200).json(session); // already closed
        return;
      }

      const timestamp = new Date().toISOString();
      const endEvent: ParticipantEvent = {
        user: req.user?.name || 'SYSTEM',
        role: req.user?.role || 'AGENT',
        eventType: 'LEFT',
        timestamp
      };

      // Calculate final duration
      const startTimeVal = session.startTime || session.createdAt;
      const startMs = new Date(startTimeVal).getTime();
      const endMs = new Date(timestamp).getTime();
      const durationSeconds = Math.max(0, Math.floor((endMs - startMs) / 1000));

      const updatedSession = await SessionRepository.updateSession(sessionId, {
        status: 'ENDED',
        endTime: timestamp,
        duration: durationSeconds,
        participantEvents: [...session.participantEvents, endEvent]
      });

      res.status(200).json(updatedSession);
    } catch (err: any) {
      MetricsService.incrementErrorCount();
      console.error('Error ending session:', err);
      res.status(500).json({ error: 'Internal server error while ending session' });
    }
  },

  async getSessionHistory(req: AuthenticatedRequest, res: Response) {
    try {
      const list = await SessionRepository.getAllSessions();
      res.status(200).json(list);
    } catch (err: any) {
      MetricsService.incrementErrorCount();
      console.error('Error fetching history:', err);
      res.status(500).json({ error: 'Failed to retrieve session history' });
    }
  },

  async getSessionById(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const session = await SessionRepository.getSession(id);
      if (!session) {
        res.status(404).json({ error: 'Session not found' });
        return;
      }
      res.status(200).json(session);
    } catch (err: any) {
      MetricsService.incrementErrorCount();
      console.error('Error getting session details:', err);
      res.status(500).json({ error: 'Failed to fetch session detail' });
    }
  }
};
