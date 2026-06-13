import { Response } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth';
import { MessageRepository } from '../models/repository';
import { MetricsService } from '../services/metricsService';

export const ChatController = {
  async getMessagesBySession(req: AuthenticatedRequest, res: Response) {
    try {
      const { sessionId } = req.params;
      if (!sessionId) {
        res.status(400).json({ error: 'Session ID is required' });
        return;
      }
      
      const messages = await MessageRepository.getMessagesBySession(sessionId);
      res.status(200).json(messages);
    } catch (err: any) {
      MetricsService.incrementErrorCount();
      console.error('Error fetching chat messages:', err);
      res.status(500).json({ error: 'Failed to retrieve message history' });
    }
  }
};
