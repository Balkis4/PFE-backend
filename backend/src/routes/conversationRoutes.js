const express = require('express');
const router = express.Router();

const {
  createConversation,
  getConversations,
  getConversationById,
  updateConversation,
  updateStatus,
  addParticipant,
  removeParticipant
} = require('../controllers/conversationController');

const { authenticateToken } = require('../middlewares/authMiddleware');

// Toutes les routes nécessitent une authentification
router.use(authenticateToken);

/**
 * @route   POST /api/conversations
 * @desc    Créer une nouvelle conversation
 * @access  Private
 */
router.post('/', createConversation);

/**
 * @route   GET /api/conversations
 * @desc    Récupérer toutes les conversations de l'utilisateur
 * @access  Private
 */
router.get('/', getConversations);

/**
 * @route   GET /api/conversations/:id
 * @desc    Récupérer une conversation par ID
 * @access  Private (participant uniquement)
 */
router.get('/:id', getConversationById);

/**
 * @route   PUT /api/conversations/:id
 * @desc    Mettre à jour une conversation
 * @access  Private (admin uniquement)
 */
router.put('/:id', updateConversation);

/**
 * @route   PUT /api/conversations/:id/status
 * @desc    Changer le statut d'une conversation
 * @access  Private (admin uniquement)
 */
router.put('/:id/status', updateStatus);

/**
 * @route   POST /api/conversations/:id/participants
 * @desc    Ajouter un participant
 * @access  Private (admin uniquement)
 */
router.post('/:id/participants', addParticipant);

/**
 * @route   DELETE /api/conversations/:id/participants/:userId
 * @desc    Retirer un participant
 * @access  Private (admin uniquement)
 */
router.delete('/:id/participants/:userId', removeParticipant);

module.exports = router;