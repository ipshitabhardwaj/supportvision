import { Server, Socket } from 'socket.io';
import { SessionRepository, MessageRepository } from '../models/repository';
import { MetricsService } from '../services/metricsService';
import { UserRole, ParticipantEvent, SessionStatus } from '../../src/types';

interface RoomUser {
  userId: string;
  name: string;
  role: UserRole;
  socketId: string;
  connected: boolean;
  disconnectTimeout?: NodeJS.Timeout;
}

interface RoomState {
  roomId: string;
  users: Map<string, RoomUser>; // userId -> RoomUser
  transports: Map<string, any>; // transportId -> transport metadata
  producers: Map<string, any>; // producerId -> producer metadata
  consumers: Map<string, any>; // consumerId -> consumer metadata
}

const rooms = new Map<string, RoomState>();

export function initializeSocket(io: Server) {
  io.on('connection', (socket: Socket) => {
    MetricsService.trackSocketConnect(socket.id);
    console.log(`🔌 Socket connected: ${socket.id}`);

    // Track room identity
    let currentRoomId: string | null = null;
    let currentUserId: string | null = null;

    // 1. JOIN ROOM & INITIAL SYNC
    socket.on('join-room', async (data: { sessionId: string; userId: string; name: string; role: UserRole }) => {
      const { sessionId, userId, name, role } = data;
      currentRoomId = sessionId;
      currentUserId = userId;

      socket.join(sessionId);
      console.log(`👥 User ${name} (${role}) joined Room: ${sessionId}`);

      // Retrieve or create room state
      if (!rooms.has(sessionId)) {
        rooms.set(sessionId, {
          roomId: sessionId,
          users: new Map(),
          transports: new Map(),
          producers: new Map(),
          consumers: new Map(),
        });
      }

      const room = rooms.get(sessionId)!;
      const existingUser = room.users.get(userId);

      if (existingUser) {
        // RECONNECTION CASE
        if (existingUser.disconnectTimeout) {
          clearTimeout(existingUser.disconnectTimeout);
          existingUser.disconnectTimeout = undefined;
        }
        existingUser.socketId = socket.id;
        existingUser.connected = true;

        console.log(`🔄 User reconnected seamlessly within 30s: ${name}`);

        // Persist RECONNECTED event in repo
        try {
          const session = await SessionRepository.getSession(sessionId);
          if (session) {
            const reconnectedEvent: ParticipantEvent = {
              user: name,
              role,
              eventType: 'RECONNECTED',
              timestamp: new Date().toISOString()
            };
            await SessionRepository.updateSession(sessionId, {
              participantEvents: [...session.participantEvents, reconnectedEvent]
            });
          }
        } catch (e) {
          console.error('Error logging reconnect event:', e);
        }

        // Notify other room participants
        socket.to(sessionId).emit('user-reconnected', { userId, name, role });
      } else {
        // NEW JOIN CASE
        room.users.set(userId, {
          userId,
          name,
          role,
          socketId: socket.id,
          connected: true,
        });

        // Notify other room participants
        socket.to(sessionId).emit('user-connected', { userId, name, role });
      }

      // LOAD & DEIVER MESSAGE HISTORY
      try {
        const history = await MessageRepository.getMessagesBySession(sessionId);
        socket.emit('load-history', history);
      } catch (err) {
        console.error('Failed to load message history for socket:', err);
      }

      // Sync active producers to the newly joined peer so they can start consuming
      const producersList = Array.from(room.producers.values());
      socket.emit('active-producers', producersList);
    });

    // 2. CHAT: SEND MESSAGE
    socket.on('send-message', async (data: { sessionId: string; senderRole: UserRole; senderName: string; content: string }) => {
      try {
        const { sessionId, senderRole, senderName, content } = data;
        const savedMessage = await MessageRepository.createMessage({
          sessionId,
          senderRole,
          senderName,
          content
        });

        // Broadcast to entire room (including sender for simplified state coordination)
        io.to(sessionId).emit('receive-message', savedMessage);
      } catch (err) {
        MetricsService.incrementErrorCount();
        console.error('Error sending socket message:', err);
      }
    });

    // 3. MEDIA BROADCASTING: CREATE TRANSPORT (mediasoup emulation)
    socket.on('create-transport', (data: { direction: 'send' | 'recv' }, callback: (res: any) => void) => {
      if (!currentRoomId) return;
      const room = rooms.get(currentRoomId);
      if (!room) return;

      const transportId = `trans-${Math.random().toString(36).substring(2, 12)}`;
      const transportOptions = {
        id: transportId,
        iceParameters: {
          usernameFragment: `ufrg-${Math.random().toString(36).substring(2, 6)}`,
          password: `pass-${Math.random().toString(36).substring(2, 12)}`,
        },
        iceCandidates: [
          {
            foundation: '1',
            ip: '127.0.0.1',
            port: 3000,
            priority: 2130706431,
            protocol: 'udp',
            type: 'host',
          }
        ],
        dtlsParameters: {
          fingerprints: [
            {
              algorithm: 'sha-256',
              value: 'A1:B2:C3:D4:E5:F6:G7:H8:I9:J0:K1:L2:M3:N4:O5:P6:Q7:R8:S9:T0:U1:V2:W3:X4:Y5:Z6'
            }
          ],
          role: 'auto'
        }
      };

      room.transports.set(transportId, {
        id: transportId,
        direction: data.direction,
        socketId: socket.id,
        connected: false
      });

      console.log(`📦 Created signaling transport [${data.direction}]: ${transportId}`);
      callback({ params: transportOptions });
    });

    // 4. MEDIA BROADCASTING: CONNECT TRANSPORT (mediasoup emulation)
    socket.on('connect-transport', (data: { transportId: string; dtlsParameters: any }, callback: () => void) => {
      if (!currentRoomId) return;
      const room = rooms.get(currentRoomId);
      if (!room) return;

      const transport = room.transports.get(data.transportId);
      if (transport) {
        transport.connected = true;
        transport.dtlsParameters = data.dtlsParameters;
        console.log(`🔌 Connected signaling transport: ${data.transportId}`);
      }
      callback();
    });

    // 5. MEDIA BROADCASTING: PRODUCE TRACK
    socket.on('produce', (data: { transportId: string; kind: 'audio' | 'video'; rtpParameters: any }, callback: (res: any) => void) => {
      if (!currentRoomId || !currentUserId) return;
      const room = rooms.get(currentRoomId);
      if (!room) return;

      const producerId = `prod-${Math.random().toString(36).substring(2, 12)}`;
      const producerMeta = {
        id: producerId,
        transportId: data.transportId,
        userId: currentUserId,
        kind: data.kind,
        rtpParameters: data.rtpParameters
      };

      room.producers.set(producerId, producerMeta);
      console.log(`✨ User ${currentUserId} started producing ${data.kind}: ${producerId}`);

      callback({ id: producerId });

      // Notify other clients to consume
      socket.to(currentRoomId).emit('update-producers', {
        action: 'create',
        producer: producerMeta
      });
    });

    // 6. MEDIA BROADCASTING: CONSUME TRACK
    socket.on('consume', (data: { rtpCapabilities: any; producerId: string; transportId: string }, callback: (res: any) => void) => {
      if (!currentRoomId) return;
      const room = rooms.get(currentRoomId);
      if (!room) return;

      const producer = room.producers.get(data.producerId);
      if (!producer) {
         console.warn(`Producer not found for consumption: ${data.producerId}`);
         return;
      }

      const consumerId = `cons-${Math.random().toString(36).substring(2, 12)}`;
      const consumerMeta = {
        id: consumerId,
        producerId: data.producerId,
        transportId: data.transportId,
        kind: producer.kind,
        rtpParameters: producer.rtpParameters
      };

      room.consumers.set(consumerId, consumerMeta);
      console.log(`📥 Setup consumer for track resource: ${consumerId} (matching producer ${data.producerId})`);

      callback({
        id: consumerId,
        producerId: data.producerId,
        kind: producer.kind,
        rtpParameters: producer.rtpParameters
      });
    });

    // 7. USER EXITED EXPLICITLY (LEAVE ROOM / DISCONNECT CALL)
    socket.on('leave-room', async () => {
      await handleUserExit(socket, currentRoomId, currentUserId);
      currentRoomId = null;
      currentUserId = null;
    });

    // 8. UNEXPECTED DISCONNECTION
    socket.on('disconnect', () => {
      MetricsService.trackSocketDisconnect(socket.id);
      console.log(`🔌 Socket disconnected: ${socket.id}`);

      if (currentRoomId && currentUserId) {
        const room = rooms.get(currentRoomId);
        if (room) {
          const user = room.users.get(currentUserId);
          if (user) {
            user.connected = false;
            console.log(`⏳ User ${user.name} disconnected. Holding seat for 30 seconds...`);

            // 30 seconds grace period
            user.disconnectTimeout = setTimeout(async () => {
              console.log(`🚨 Grace period expired for user ${user.name}. Processing exit.`);
              await handleUserExit(socket, currentRoomId, currentUserId);
            }, 30000);
          }
        }
      }
    });
  });
}

// SHARED STATE EXIT HANDLER
async function handleUserExit(socket: Socket | any, roomId: string | null, userId: string | null) {
  if (!roomId || !userId) return;

  const room = rooms.get(roomId);
  if (!room) return;

  const user = room.users.get(userId);
  if (!user) return;

  console.log(`🔴 Cleaning up user state: ${user.name} in Room ${roomId}`);

  // Clear timeout if running
  if (user.disconnectTimeout) {
    clearTimeout(user.disconnectTimeout);
  }

  // Remove user from room state
  room.users.delete(userId);

  // Clean up this user's producers/consumers/transports
  const closedProducerIds: string[] = [];
  for (const [id, prod] of room.producers.entries()) {
    if (prod.userId === userId) {
      room.producers.delete(id);
      closedProducerIds.push(id);
    }
  }

  for (const [id, trans] of room.transports.entries()) {
    if (trans.socketId === socket.id) {
       room.transports.delete(id);
    }
  }

  // Notify peer that user left and streams closed
  socket.to(roomId).emit('user-disconnected', { userId, name: user.name, role: user.role });
  
  if (closedProducerIds.length > 0) {
    socket.to(roomId).emit('update-producers', {
      action: 'remove',
      producerIds: closedProducerIds
    });
  }

  // Persist LEFT event in db
  try {
    const session = await SessionRepository.getSession(roomId);
    if (session) {
      const leftEvent: ParticipantEvent = {
        user: user.name,
        role: user.role,
        eventType: 'LEFT',
        timestamp: new Date().toISOString()
      };
      
      // Filter out this user from active session array but preserve total list or status
      const updatedParticipants = session.participants.filter(p => p.userId !== userId);
      const isRoomEmpty = updatedParticipants.length === 0;
      
      const updateData: any = {
        participantEvents: [...session.participantEvents, leftEvent],
        participants: updatedParticipants
      };

      // If call is empty, or the Agent was the one exiting, we can also auto close session or keep active
      // Direct instructions: "Either participant may leave. Session history remains accessible."
      // If no users left, let's auto-end it
      if (isRoomEmpty && session.status !== 'ENDED') {
        updateData.status = 'ENDED';
        updateData.endTime = new Date().toISOString();
        const startMs = new Date(session.startTime || session.createdAt).getTime();
        const endMs = new Date().getTime();
        updateData.duration = Math.max(0, Math.floor((endMs - startMs) / 1000));
      }

      await SessionRepository.updateSession(roomId, updateData);
    }
  } catch (err) {
    console.error('Failed to log left event:', err);
  }

  // If room is completely empty, delete room state
  if (room.users.size === 0) {
    rooms.delete(roomId);
    console.log(`🧹 Room ${roomId} is empty. Cleaned room state.`);
  }
}
