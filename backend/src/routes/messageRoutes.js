const express = require('express');
const router = express.Router();

const {
  sendMessage,
  getMessages,
  markAsRead,
  updateMessage,
  deleteMessage,
  getUnreadCount
} = require('../controllers/messageController');

const { authenticateToken } = require('../middlewares/authMiddleware');

// Toutes les routes nécessitent une authentification
router.use(authenticateToken);

/**
 * @route   GET /api/messages/unread/count
 * @desc    Compter les messages non lus
 * @access  Private
 */
router.get('/messages/unread/count', getUnreadCount);

/**
 * @route   POST /api/conversations/:id/messages
 * @desc    Envoyer un message dans une conversation
 * @access  Private (participant uniquement)
 */
router.post('/conversations/:id/messages', sendMessage);

/**
 * @route   GET /api/conversations/:id/messages
 * @desc    Récupérer les messages d'une conversation
 * @access  Private (participant uniquement)
 */
router.get('/conversations/:id/messages', getMessages);

/**
 * @route   PUT /api/messages/:id/read
 * @desc    Marquer un message comme lu
 * @access  Private
 */
router.put('/messages/:id/read', markAsRead);

/**
 * @route   PUT /api/messages/:id
 * @desc    Modifier un message
 * @access  Private (auteur uniquement)
 */
router.put('/messages/:id', updateMessage);

/**
 * @route   DELETE /api/messages/:id
 * @desc    Supprimer un message
 * @access  Private (auteur uniquement)
 */
router.delete('/messages/:id', deleteMessage);

module.exports = router;