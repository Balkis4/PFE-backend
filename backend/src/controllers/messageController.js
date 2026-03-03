const { Message, Conversation, User, Participant, EtatMessage } = require('../models');
const { Op } = require('sequelize');

/**
 * Envoyer un message dans une conversation
 * POST /api/conversations/:id/messages
 */
async function sendMessage(req, res) {
  try {
    const { id: conversationId } = req.params;
    const { contenu, type } = req.body;
    const userId = req.user.id;

    if (!contenu || contenu.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Le contenu du message est obligatoire.'
      });
    }

    const conversation = await Conversation.findByPk(conversationId);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation non trouvée.'
      });
    }

    const participant = await Participant.findOne({
      where: {
        conversation_id: conversationId,
        utilisateur_id: userId
      }
    });

    if (!participant) {
      return res.status(403).json({
        success: false,
        message: 'Vous ne participez pas à cette conversation.'
      });
    }

    if (participant.role_dans_conversation === 'observateur') {
      return res.status(403).json({
        success: false,
        message: 'Les observateurs ne peuvent pas envoyer de messages.'
      });
    }

    const message = await Message.create({
      conversation_id: conversationId,
      expediteur_id: userId,
      contenu: contenu.trim(),
      type: type || 'texte'
    });

    const participants = await Participant.findAll({
      where: {
        conversation_id: conversationId,
        utilisateur_id: { [Op.ne]: userId }
      }
    });

    for (const p of participants) {
      await EtatMessage.create({
        message_id: message.id,
        utilisateur_id: p.utilisateur_id,
        lu: false,
        date_livraison: new Date()
      });
    }

    await conversation.update({ date_modification: new Date() });

    const messageComplet = await Message.findByPk(message.id, {
      include: [
        {
          model: User,
          as: 'expediteur',
          attributes: ['id', 'nom', 'email', 'role', 'avatar']
        }
      ]
    });

    // Émettre le message via Socket.IO 
    const io = req.app.get('io');
    if (io) {
      io.to(`conversation_${conversationId}`).emit('new_message', {
        conversationId,
        message: messageComplet
      });
    }


    res.status(201).json({
      success: true,
      message: 'Message envoyé avec succès.',
      data: messageComplet
    });

  } catch (error) {
    console.error('Erreur envoi message:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'envoi du message.',
      error: error.message
    });
  }
}

/**
 * Récupérer les messages d'une conversation
 * GET /api/conversations/:id/messages
 */
async function getMessages(req, res) {
  try {
    const { id: conversationId } = req.params;
    const userId = req.user.id;
    const { limit = 50, offset = 0 } = req.query;

    const conversation = await Conversation.findByPk(conversationId);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation non trouvée.'
      });
    }

    const participant = await Participant.findOne({
      where: {
        conversation_id: conversationId,
        utilisateur_id: userId
      }
    });

    if (!participant) {
      return res.status(403).json({
        success: false,
        message: 'Vous ne participez pas à cette conversation.'
      });
    }

    const messages = await Message.findAll({
      where: {
        conversation_id: conversationId,
        supprime: false
      },
      include: [
        {
          model: User,
          as: 'expediteur',
          attributes: ['id', 'nom', 'email', 'role', 'avatar']
        },
        {
          model: EtatMessage,
          as: 'etats',
          attributes: ['utilisateur_id', 'lu', 'date_lecture', 'date_livraison']
        }
      ],
      order: [['date_envoi', 'ASC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    const total = await Message.count({
      where: {
        conversation_id: conversationId,
        supprime: false
      }
    });

    res.status(200).json({
      success: true,
      count: messages.length,
      total,
      messages
    });

  } catch (error) {
    console.error('Erreur récupération messages:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des messages.',
      error: error.message
    });
  }
}

/**
 * Marquer un message comme lu
 * PUT /api/messages/:id/read
 */
async function markAsRead(req, res) {
  try {
    const { id: messageId } = req.params;
    const userId = req.user.id;

    const message = await Message.findByPk(messageId);
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message non trouvé.'
      });
    }

    const participant = await Participant.findOne({
      where: {
        conversation_id: message.conversation_id,
        utilisateur_id: userId
      }
    });

    if (!participant) {
      return res.status(403).json({
        success: false,
        message: 'Vous ne participez pas à cette conversation.'
      });
    }

    const etatMessage = await EtatMessage.findOne({
      where: {
        message_id: messageId,
        utilisateur_id: userId
      }
    });

    if (!etatMessage) {
      return res.status(404).json({
        success: false,
        message: 'État de lecture non trouvé.'
      });
    }

    if (etatMessage.lu) {
      return res.status(200).json({
        success: true,
        message: 'Message déjà marqué comme lu.',
        etat: etatMessage
      });
    }

    await etatMessage.update({
      lu: true,
      date_lecture: new Date()
    });

    res.status(200).json({
      success: true,
      message: 'Message marqué comme lu.',
      etat: etatMessage
    });

  } catch (error) {
    console.error('Erreur marquer comme lu:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du marquage.',
      error: error.message
    });
  }
}

/**
 * Modifier un message
 * PUT /api/messages/:id
 */
async function updateMessage(req, res) {
  try {
    const { id } = req.params;
    const { contenu } = req.body;
    const userId = req.user.id;

    if (!contenu || contenu.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Le contenu ne peut pas être vide.'
      });
    }

    const message = await Message.findByPk(id);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message non trouvé.'
      });
    }

    if (message.expediteur_id !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Vous ne pouvez modifier que vos propres messages.'
      });
    }

    if (message.supprime) {
      return res.status(400).json({
        success: false,
        message: 'Impossible de modifier un message supprimé.'
      });
    }

    await message.update({
      contenu: contenu.trim(),
      modifie: true,
      date_modification_message: new Date()
    });

    res.status(200).json({
      success: true,
      message: 'Message modifié avec succès.',
      data: message
    });

  } catch (error) {
    console.error('Erreur modification message:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la modification.',
      error: error.message
    });
  }
}

/**
 * Supprimer un message (soft delete)
 * DELETE /api/messages/:id
 */
async function deleteMessage(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const message = await Message.findByPk(id);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message non trouvé.'
      });
    }

    if (message.expediteur_id !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Vous ne pouvez supprimer que vos propres messages.'
      });
    }

    await message.update({
      supprime: true,
      contenu: '[Message supprimé]'
    });

    res.status(200).json({
      success: true,
      message: 'Message supprimé avec succès.'
    });

  } catch (error) {
    console.error('Erreur suppression message:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression.',
      error: error.message
    });
  }
}

/**
 * Compter les messages non lus
 * GET /api/messages/unread/count
 */
async function getUnreadCount(req, res) {
  try {
    const userId = req.user.id;

    const count = await EtatMessage.count({
      where: {
        utilisateur_id: userId,
        lu: false
      }
    });

    res.status(200).json({
      success: true,
      unreadCount: count
    });

  } catch (error) {
    console.error('Erreur comptage non lus:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du comptage.',
      error: error.message
    });
  }
}

module.exports = {
  sendMessage,
  getMessages,
  markAsRead,
  updateMessage,
  deleteMessage,
  getUnreadCount
};