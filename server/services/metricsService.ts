import { SessionRepository } from '../models/repository';

let errorCount = 0;
const rawActiveSocketIds = new Set<string>();

export const MetricsService = {
  incrementErrorCount() {
    errorCount++;
  },

  getErrorCount() {
    return errorCount;
  },

  trackSocketConnect(socketId: string) {
    rawActiveSocketIds.add(socketId);
  },

  trackSocketDisconnect(socketId: string) {
    rawActiveSocketIds.delete(socketId);
  },

  getActiveSocketCount() {
    return rawActiveSocketIds.size;
  },

  async getMetrics() {
    const allSessions = await SessionRepository.getAllSessions();
    const active = allSessions.filter(s => s.status === 'CREATED' || s.status === 'ACTIVE').length;
    const ended = allSessions.filter(s => s.status === 'ENDED').length;
    
    // Connected participants are those currently recorded in active sessions' participant list or active sockets
    // Let's count participants in ACTIVE rooms, or simply active web socket count
    const connectedParticipants = rawActiveSocketIds.size;

    return {
      activeSessions: active,
      connectedParticipants,
      endedSessions: ended,
      errorCount,
    };
  }
};
