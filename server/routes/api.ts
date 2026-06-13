import { Router } from 'express';
import { authMiddleware, roleGuard, generateToken } from '../middlewares/auth';
import { SessionController } from '../controllers/sessionController';
import { ChatController } from '../controllers/chatController';
import { MetricsService } from '../services/metricsService';
import { UserRepository } from '../models/repository';
import { UserRole } from '../../src/types';

const router = Router();

// 1. AUTHENTICATION (Optional wrapper for Agent access)
router.post('/auth/agent-login', async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || name.trim() === '') {
      res.status(400).json({ error: 'Name is required' });
      return;
    }

    const agentId = 'agent-' + Math.random().toString(36).substring(2, 8).toUpperCase();
    const agent = {
      id: agentId,
      name: name.trim(),
      role: 'AGENT' as UserRole
    };

    await UserRepository.createUser(agent);
    const token = generateToken(agent);

    res.status(200).json({ token, user: agent });
  } catch (err) {
    MetricsService.incrementErrorCount();
    res.status(500).json({ error: 'Login failed' });
  }
});

// 2. SESSIONS (Enforce authentication & roles)
router.post('/session/create', authMiddleware, roleGuard(['AGENT']), SessionController.createSession);
router.post('/session/join', SessionController.joinSession); // Anonymous can join as Customer
router.post('/session/end', authMiddleware, SessionController.endSession);
router.get('/session/history', authMiddleware, SessionController.getSessionHistory);
router.get('/session/:id', authMiddleware, SessionController.getSessionById);

// 3. CHAT MESSAGE RETRIEVAL
router.get('/chat/:sessionId', authMiddleware, ChatController.getMessagesBySession);

// 4. OBSERVABILITY METRICS
router.get('/metrics', async (req, res) => {
  try {
    const metrics = await MetricsService.getMetrics();
    res.json(metrics);
  } catch (err) {
    res.status(500).json({ error: 'Failed to compile metrics' });
  }
});

export default router;
