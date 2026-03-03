const socketIo = require('socket.io');
const { verifyToken } = require('../../utils/jwtUtils');
const { User } = require('../../models');

// Map pour stocker les utilisateurs connectés
// Format: { userId: socketId }
const connectedUsers = new Map();

/**
 * Initialiser Socket.IO
 */
function initializeSocket(server) {
  const io = socketIo(server, {
    cors: {
      origin: '*', // En production, spécifier l'URL du frontend
      methods: ['GET', 'POST']
    }
  });

  // Middleware d'authentification Socket.IO
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error('Token manquant'));
      }

      // Vérifier le token
      const decoded = verifyToken(token);
      
      // Récupérer l'utilisateur
      const user = await User.findByPk(decoded.id, {
        attributes: ['id', 'nom', 'email', 'role', 'avatar']
      });

      if (!user) {
        return next(new Error('Utilisateur non trouvé'));
      }

      // Attacher l'utilisateur au socket
      socket.user = user;
      next();

    } catch (error) {
      console.error('Erreur authentification Socket:', error.message);
      next(new Error('Authentification échouée'));
    }
  });

  // Événements Socket.IO
  io.on('connection', (socket) => {
    console.log(`Utilisateur connecté: ${socket.user.nom} (${socket.id})`);

    // Stocker l'utilisateur connecté
    connectedUsers.set(socket.user.id, socket.id);

    // Informer tous les autres utilisateurs qu'un utilisateur est en ligne
    socket.broadcast.emit('user_online', {
      userId: socket.user.id,
      nom: socket.user.nom
    });

    
    // ÉVÉNEMENT : Rejoindre une conversation
    socket.on('join_conversation', (conversationId) => {
      socket.join(`conversation_${conversationId}`);
      console.log(`${socket.user.nom} a rejoint la conversation ${conversationId}`);
      
      // Notifier les autres participants
      socket.to(`conversation_${conversationId}`).emit('user_joined', {
        userId: socket.user.id,
        nom: socket.user.nom,
        conversationId
      });
    });

    // ÉVÉNEMENT : Quitter une conversation
    socket.on('leave_conversation', (conversationId) => {
      socket.leave(`conversation_${conversationId}`);
      console.log(`${socket.user.nom} a quitté la conversation ${conversationId}`);
      
      socket.to(`conversation_${conversationId}`).emit('user_left', {
        userId: socket.user.id,
        nom: socket.user.nom,
        conversationId
      });
    });

    // ÉVÉNEMENT : Nouveau message
    socket.on('send_message', (data) => {
      const { conversationId, message } = data;
      
      console.log(`Nouveau message de ${socket.user.nom} dans ${conversationId}`);
      
      // Envoyer le message à tous les participants de la conversation
      // SAUF l'expéditeur (il a déjà le message côté client)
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

    // ÉVÉNEMENT : Utilisateur en train d'écrire
    socket.on('typing', (conversationId) => {
      socket.to(`conversation_${conversationId}`).emit('user_typing', {
        userId: socket.user.id,
        nom: socket.user.nom,
        conversationId
      });
    });

    // ÉVÉNEMENT : Utilisateur a arrêté d'écrire
    socket.on('stop_typing', (conversationId) => {
      socket.to(`conversation_${conversationId}`).emit('user_stop_typing', {
        userId: socket.user.id,
        conversationId
      });
    });

    // ÉVÉNEMENT : Message lu
    socket.on('message_read', (data) => {
      const { conversationId, messageId } = data;
      
      socket.to(`conversation_${conversationId}`).emit('message_read_update', {
        messageId,
        userId: socket.user.id,
        conversationId
      });
    });

    // ÉVÉNEMENT : Déconnexion
    socket.on('disconnect', () => {
      console.log(`Utilisateur déconnecté: ${socket.user.nom} (${socket.id})`);
      
      // Retirer l'utilisateur de la map
      connectedUsers.delete(socket.user.id);
      
      // Informer tous les autres utilisateurs
      socket.broadcast.emit('user_offline', {
        userId: socket.user.id,
        nom: socket.user.nom
      });
    });
  });

  return io;
}

/**
 * Vérifier si un utilisateur est en ligne
 */
function isUserOnline(userId) {
  return connectedUsers.has(userId);
}

/**
 * Récupérer tous les utilisateurs en ligne
 */
function getOnlineUsers() {
  return Array.from(connectedUsers.keys());
}

module.exports = {
  initializeSocket,
  isUserOnline,
  getOnlineUsers
};