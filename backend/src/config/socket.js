import { Server } from 'socket.io';
import { fromNodeHeaders } from 'better-auth/node';
import { auth } from './auth.js';
import Match from '../models/Match.js';
import Message from '../models/Message.js';

export const initSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true,
    },
  });

  // Authenticate every Socket.IO connection using the Better Auth session
  io.use(async (socket, next) => {
    try {
      const headers = fromNodeHeaders(socket.handshake.headers);
      if (socket.handshake.auth?.token && !headers.get('authorization')) {
        headers.set('authorization', `Bearer ${socket.handshake.auth.token}`);
      }

      const session = await auth.api.getSession({ headers });
      if (!session?.user) {
        return next(new Error('Unauthorized'));
      }

      socket.userId = session.user.id;
      next();
    } catch (error) {
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.userId;
    socket.join(`user:${userId}`);

    // Join rooms for all existing matches
    const matches = await Match.find({ users: userId }).select('_id').lean();
    matches.forEach((m) => {
      socket.join(`match:${m._id}`);
    });

    // Join a newly created match room on the fly
    socket.on('join_match', async (matchId) => {
      try {
        const match = await Match.findById(matchId).select('users').lean();
        if (match && match.users.includes(userId)) {
          socket.join(`match:${matchId}`);
        }
      } catch (err) {
        console.error('join_match error:', err.message);
      }
    });

    // Persist and broadcast real-time chat messages
    socket.on('send_message', async ({ matchId, text }, callback) => {
      try {
        const trimmed = text?.trim();
        if (!matchId || !trimmed) return;

        const match = await Match.findById(matchId).lean();
        if (!match || !match.users.includes(userId)) {
          return callback?.({ error: 'Match not found' });
        }

        const message = await Message.create({
          matchId,
          senderId: userId,
          text: trimmed,
        });

        await Match.findByIdAndUpdate(matchId, {
          $set: { lastMessageAt: message.createdAt },
        });

        io.to(`match:${matchId}`).emit('new_message', message);

        // Also notify partner's personal room in case they matched while already online
        const partnerId = match.users.find((id) => id !== userId);
        if (partnerId) {
          io.to(`user:${partnerId}`).emit('match_activity', { matchId, message });
        }

        callback?.({ ok: true, message });
      } catch (err) {
        console.error('send_message error:', err.message);
        callback?.({ error: 'Failed to send message' });
      }
    });
  });

  return io;
};
