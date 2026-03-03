const socketIo = require('socket.io');
const { verifyToken } = require('./utils/jwtUtils');
const { User } = require('./models');

const connectedUsers = new Map();

function initializeSocket(server) {
  const io = socketIo(server, {
    cors: { origin: '*', methods: ['GET', 'POST'] }
  });

  // Middleware d'authentification
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) return next(new Error('Token manquant'));

      const decoded = verifyToken(token);
      const user = await User.findByPk(decoded.id, {
        attributes: ['id', 'nom', 'email', 'role', 'avatar']
      });

      if (!user) return next(new Error('Utilisateur non trouvé'));

      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentification échouée'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`🟢 Connecté: ${socket.user.nom} (${socket.id})`);
    connectedUsers.set(socket.user.id, socket.id);

    socket.broadcast.emit('user_online', {
      userId: socket.user.id,
      nom: socket.user.nom
    });

    socket.on('join_conversation', (conversationId) => {
      socket.join(`conversation_${conversationId}`);
      socket.to(`conversation_${conversationId}`).emit('user_joined', {
        userId: socket.user.id,
        nom: socket.user.nom,
        conversationId
      });
    });

    socket.on('leave_conversation', (conversationId) => {
      socket.leave(`conversation_${conversationId}`);
      socket.to(`conversation_${conversationId}`).emit('user_left', {
        userId: socket.user.id,
        nom: socket.user.nom,
        conversationId
      });
    });

    socket.on('send_message', ({ conversationId, message }) => {
      socket.to(`conversation_${conversationId}`).emit('new_message', {
        conversationId,
        message: {
          ...message,
          expediteur: {
            id: socket.user.id,
            nom: socket.user.nom,
            avatar: socket.user.avatar
          }
        }
      });
    });

    socket.on('typing', (conversationId) => {
      socket.to(`conversation_${conversationId}`).emit('user_typing', {
        userId: socket.user.id,
        nom: socket.user.nom,
        conversationId
      });
    });

    socket.on('stop_typing', (conversationId) => {
      socket.to(`conversation_${conversationId}`).emit('user_stop_typing', {
        userId: socket.user.id,
        conversationId
      });
    });

    socket.on('message_read', ({ conversationId, messageId }) => {
      socket.to(`conversation_${conversationId}`).emit('message_read_update', {
        messageId,
        userId: socket.user.id,
        conversationId
      });
    });

    socket.on('disconnect', () => {
      console.log(`🔴 Déconnecté: ${socket.user.nom}`);
      connectedUsers.delete(socket.user.id);
      socket.broadcast.emit('user_offline', {
        userId: socket.user.id,
        nom: socket.user.nom
      });
    });
  });

  return io;
}

function isUserOnline(userId) {
  return connectedUsers.has(userId);
}

function getOnlineUsers() {
  return Array.from(connectedUsers.keys());
}

module.exports = { initializeSocket, isUserOnline, getOnlineUsers };