/**
 * BloodConnect Socket.IO Real-Time Engine
 * Coordinates Emergency SOS broadcasts, direct donor pings, and private chat
 */

const { verifyToken } = require('../services/authService');
const { User } = require('../models');

function setupSockets(io) {
  // Attach verified user context when a valid full-access token is provided
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake?.auth?.token;
      if (token) {
        const decoded = verifyToken(token);
        if (decoded && decoded.tokenType !== 'email_verification_pending' && (decoded.id || decoded._id)) {
          const user = await User.findById(decoded.id || decoded._id);
          if (user && user.status !== 'suspended' && user.emailVerified) {
            socket.user = {
              id: String(user._id || user.id),
              name: user.name,
              role: user.role
            };
          }
        }
      }
    } catch {
      // Unauthenticated guests remain read-only for public SOS room updates
    }
    next();
  });

  io.on('connection', (socket) => {
    console.log(`[Socket.IO] Client connected: ${socket.id}`);

    // Join user-specific notification room (only for authenticated socket user)
    socket.on('register_user', () => {
      if (socket.user?.id) {
        socket.join(`user_${socket.user.id}`);
        console.log(`[Socket.IO] User ${socket.user.id} joined room user_${socket.user.id}`);
      }
    });

    // Join general Emergency SOS broadcast room (read-only live refresh signal)
    socket.on('join_emergency_room', () => {
      socket.join('emergency_sos_room');
      console.log(`[Socket.IO] Socket ${socket.id} subscribed to emergency_sos_room`);
    });

    // Join specific conversation room (authenticated users only)
    socket.on('join_conversation', (conversationId) => {
      if (socket.user?.id && conversationId) {
        socket.join(`conversation_${conversationId}`);
        console.log(`[Socket.IO] User ${socket.user.id} joined conversation_${conversationId}`);
      }
    });

    // Chat message dispatch (authenticated users only)
    socket.on('send_message', (payload) => {
      if (socket.user?.id && payload && payload.conversationId) {
        io.to(`conversation_${payload.conversationId}`).emit('new_chat_message', {
          ...payload,
          senderId: socket.user.id,
          senderName: socket.user.name
        });
      }
    });

    // Live typing indicator (authenticated users only)
    socket.on('typing', ({ conversationId, isTyping } = {}) => {
      if (socket.user?.id && conversationId) {
        socket.to(`conversation_${conversationId}`).emit('user_typing', {
          userName: socket.user.name,
          isTyping: Boolean(isTyping)
        });
      }
    });

    // Donor response acknowledgement (authenticated donor accounts only)
    socket.on('donor_eta_update', ({ requestId, etaMinutes } = {}) => {
      if (socket.user?.id && socket.user.role === 'donor' && requestId) {
        io.to('emergency_sos_room').emit('donor_response_received', {
          requestId,
          donorName: socket.user.name,
          etaMinutes: parseInt(etaMinutes, 10) || 30,
          timestamp: new Date().toISOString()
        });
      }
    });

    socket.on('disconnect', () => {
      console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
    });
  });
}

module.exports = setupSockets;
