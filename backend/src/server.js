require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const sequelize = require('./config/database');
const { initializeSocket } = require('./socket');

// Importation des routes
const authRoutes = require('./routes/authRoutes');
const conversationRoutes = require('./routes/conversationRoutes'); 
const messageRoutes = require('./routes/messageRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Créer un serveur HTTP (nécessaire pour Socket.IO)
const server = http.createServer(app);

// Initialiser Socket.IO 
const io = initializeSocket(server);

// Rendre io accessible dans les routes 
app.set('io', io);

// MIDDLEWARES
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


// ROUTES


// Route racine
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Bienvenue sur l\'API Chat SAV',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      auth: '/api/auth',
      conversations: '/api/conversations',
      messages: '/api/messages',
      websocket: 'ws://localhost:' + PORT
    }
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'OK',
    message: 'Serveur Chat SAV fonctionnel',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    websocket: 'active'
  });
});

// Routes d'authentification
app.use('/api/auth', authRoutes);

// Routes de conversations 
app.use('/api/conversations', conversationRoutes);

// Routes de messages
app.use('/api', messageRoutes);

// GESTION DES ERREURS 404

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route non trouvée',
    path: req.path
  });
});


// DÉMARRAGE DU SERVEUR

server.listen(PORT, () => {
  console.log('SERVEUR CHAT SAV DÉMARRÉ   ');
  console.log(` WebSocket actif sur ws://localhost:${PORT}`);
  console.log(`URL: http://localhost:${PORT}`);
  console.log(`Health: http://localhost:${PORT}/api/health`);
  console.log(`Auth: http://localhost:${PORT}/api/auth`);
  console.log(`Conversations: http://localhost:${PORT}/api/conversations`); 
  console.log(`Messages: http://localhost:${PORT}/api/messages`);
  console.log(`WebSocket: ws://localhost:${PORT}`); 
  console.log(`Environment: ${process.env.NODE_ENV}`);
  console.log('Routes disponibles :');
  console.log('   Authentification:');
  console.log('   POST /api/auth/register   → Inscription');
  console.log('   POST /api/auth/login      → Connexion');
  console.log('   GET  /api/auth/me         → Profil (protégé)');
  console.log('   POST /api/auth/logout     → Déconnexion (protégé)');
  console.log('   Conversation:');
  console.log('   POST   /api/conversations              → Créer');
  console.log('   GET    /api/conversations              → Liste');
  console.log('   GET    /api/conversations/:id          → Détails');
  console.log('   PUT    /api/conversations/:id          → Modifier');
  console.log('   PUT    /api/conversations/:id/status   → Changer statut');
  console.log('   POST   /api/conversations/:id/participants    → Ajouter participant');
  console.log('   DELETE /api/conversations/:id/participants/:userId → Retirer participant');
  console.log('   Messages:');
  console.log('   POST   /api/conversations/:id/messages   → Envoyer message');
  console.log('   GET    /api/conversations/:id/messages   → Lister messages');
  console.log('   GET    /api/messages/unread/count        → Compter non lus');
  console.log('   GET    /api/messages/:id                 → Détails message');
  console.log('   PUT    /api/messages/:id/read            → Marquer lu');
  console.log('   PUT    /api/messages/:id                 → Modifier message');
  console.log('   DELETE /api/messages/:id                 → Supprimer message');
  

});
