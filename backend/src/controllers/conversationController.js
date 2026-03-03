const { Conversation, Participant, User, Message } = require('../models');
const { Op } = require('sequelize');

/**
 * Créer une nouvelle conversation
 * POST /api/conversations
 */
async function createConversation(req, res) {
  try {
    const { titre, description, participants } = req.body;
    const userId = req.user.id;

    // Validation
    if (!titre) {
      return res.status(400).json({
        success: false,
        message: 'Le titre est obligatoire.'
      });
    }

    // Générer un numéro de dossier unique
    const year = new Date().getFullYear();
    const count = await Conversation.count({
      where: {
        numero_dossier: {
          [Op.like]: `SAV-${year}-%`
        }
      }
    });
    const numero_dossier = `SAV-${year}-${String(count + 1).padStart(3, '0')}`;

    // Créer la conversation
    const conversation = await Conversation.create({
      titre,
      description,
      numero_dossier,
      statut: 'ouvert'
    });

    // Ajouter le créateur comme admin
    await Participant.create({
      conversation_id: conversation.id,
      utilisateur_id: userId,
      role_dans_conversation: 'admin'
    });

    // Ajouter les autres participants si fournis
    if (participants && Array.isArray(participants)) {
      for (const participantId of participants) {
        if (participantId !== userId) {
          await Participant.create({
            conversation_id: conversation.id,
            utilisateur_id: participantId,
            role_dans_conversation: 'membre'
          });
        }
      }
    }

    // Récupérer la conversation avec ses participants
    const conversationComplete = await Conversation.findByPk(conversation.id, {
      include: [
        {
          model: User,
          as: 'participants',
          through: { attributes: ['role_dans_conversation'] },
          attributes: ['id', 'nom', 'email', 'role']
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Conversation créée avec succès.',
      conversation: conversationComplete
    });

  } catch (error) {
    console.error('Erreur création conversation:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de la conversation.',
      error: error.message
    });
  }
}

/**
 * Récupérer les conversations de l'utilisateur
 * GET /api/conversations
 */
async function getConversations(req, res) {
  try {
    const userId = req.user.id;

    // 1. Trouver les IDs des conversations où l'utilisateur est participant
    const participations = await Participant.findAll({
      where: { utilisateur_id: userId },
      attributes: ['conversation_id']
    });

    const conversationIds = participations.map(p => p.conversation_id);

    if (conversationIds.length === 0) {
      return res.status(200).json({ success: true, count: 0, conversations: [] });
    }

    // 2. Récupérer ces conversations avec participants + dernier message
    const conversations = await Conversation.findAll({
      where: { id: { [Op.in]: conversationIds } },
      include: [
        {
          model: User,
          as: 'participants',
          attributes: ['id', 'nom', 'email', 'role', 'avatar'],
          through: { attributes: ['role_dans_conversation'] }
        },
        {
          model: Message,
          as: 'messages',
          limit: 1,
          order: [['date_envoi', 'DESC']],
          attributes: ['id', 'contenu', 'date_envoi'],
          include: [
            { model: User, as: 'expediteur', attributes: ['id', 'nom'] }
          ]
        }
      ],
      order: [['date_modification', 'DESC']]
    });

    res.status(200).json({
      success: true,
      count: conversations.length,
      conversations
    });

  } catch (error) {
    console.error('Erreur récupération conversations:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des conversations.',
      error: error.message
    });
  }
}

/**
 * Récupérer une conversation par son ID
 * GET /api/conversations/:id
 */
async function getConversationById(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const conversation = await Conversation.findByPk(id, {
      include: [
        {
          model: User,
          as: 'participants',
          attributes: ['id', 'nom', 'email', 'role', 'avatar', 'actif'],
          through: { attributes: ['role_dans_conversation', 'notifications_actives'] }
        }
      ]
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation non trouvée.'
      });
    }

    // Vérifier que l'utilisateur est participant
    const isParticipant = conversation.participants.some(p => p.id === userId);
    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: 'Accès interdit. Vous ne participez pas à cette conversation.'
      });
    }

    res.status(200).json({
      success: true,
      conversation
    });

  } catch (error) {
    console.error('Erreur récupération conversation:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la conversation.',
      error: error.message
    });
  }
}

/**
 * Mettre à jour une conversation
 * PUT /api/conversations/:id
 */
async function updateConversation(req, res) {
  try {
    const { id } = req.params;
    const { titre, description } = req.body;
    const userId = req.user.id;

    const conversation = await Conversation.findByPk(id);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation non trouvée.'
      });
    }

    // Vérifier que l'utilisateur est admin de la conversation
    const participant = await Participant.findOne({
      where: {
        conversation_id: id,
        utilisateur_id: userId
      }
    });

    if (!participant || participant.role_dans_conversation !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Seuls les administrateurs peuvent modifier cette conversation.'
      });
    }

    // Mettre à jour
    await conversation.update({
      titre: titre || conversation.titre,
      description: description !== undefined ? description : conversation.description
    });

    res.status(200).json({
      success: true,
      message: 'Conversation mise à jour.',
      conversation
    });

  } catch (error) {
    console.error('Erreur mise à jour conversation:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour.',
      error: error.message
    });
  }
}

/**
 * Changer le statut d'une conversation
 * PUT /api/conversations/:id/status
 */
async function updateStatus(req, res) {
  try {
    const { id } = req.params;
    const { statut } = req.body;
    const userId = req.user.id;

    const statutsValides = ['ouvert', 'en_cours', 'resolu', 'clos'];
    if (!statut || !statutsValides.includes(statut)) {
      return res.status(400).json({
        success: false,
        message: `Statut invalide. Valeurs autorisées : ${statutsValides.join(', ')}`
      });
    }

    const conversation = await Conversation.findByPk(id);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation non trouvée.'
      });
    }

    // Vérifier que l'utilisateur est admin
    const participant = await Participant.findOne({
      where: {
        conversation_id: id,
        utilisateur_id: userId
      }
    });

    if (!participant || participant.role_dans_conversation !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Seuls les administrateurs peuvent changer le statut.'
      });
    }

    // Mettre à jour le statut
    const updateData = { statut };
    if (statut === 'clos') {
      updateData.date_cloture = new Date();
    }

    await conversation.update(updateData);

    res.status(200).json({
      success: true,
      message: `Statut changé en "${statut}".`,
      conversation
    });

  } catch (error) {
    console.error('Erreur changement statut:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du changement de statut.',
      error: error.message
    });
  }
}

/**
 * Ajouter un participant à une conversation
 * POST /api/conversations/:id/participants
 */
async function addParticipant(req, res) {
  try {
    const { id } = req.params;
    const { utilisateur_id, role_dans_conversation } = req.body;
    const userId = req.user.id;

    if (!utilisateur_id) {
      return res.status(400).json({
        success: false,
        message: 'L\'ID de l\'utilisateur est obligatoire.'
      });
    }

    // Vérifier que l'utilisateur existe
    const userToAdd = await User.findByPk(utilisateur_id);
    if (!userToAdd) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé.'
      });
    }

    // Vérifier que la conversation existe
    const conversation = await Conversation.findByPk(id);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation non trouvée.'
      });
    }

    // Vérifier que l'utilisateur connecté est admin
    const adminParticipant = await Participant.findOne({
      where: {
        conversation_id: id,
        utilisateur_id: userId
      }
    });

    if (!adminParticipant || adminParticipant.role_dans_conversation !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Seuls les administrateurs peuvent ajouter des participants.'
      });
    }

    // Vérifier que l'utilisateur n'est pas déjà participant
    const existingParticipant = await Participant.findOne({
      where: {
        conversation_id: id,
        utilisateur_id: utilisateur_id
      }
    });

    if (existingParticipant) {
      return res.status(400).json({
        success: false,
        message: 'Cet utilisateur participe déjà à la conversation.'
      });
    }

    // Ajouter le participant
    const newParticipant = await Participant.create({
      conversation_id: id,
      utilisateur_id: utilisateur_id,
      role_dans_conversation: role_dans_conversation || 'membre'
    });

    res.status(201).json({
      success: true,
      message: 'Participant ajouté avec succès.',
      participant: {
        id: newParticipant.id,
        utilisateur: {
          id: userToAdd.id,
          nom: userToAdd.nom,
          email: userToAdd.email
        },
        role_dans_conversation: newParticipant.role_dans_conversation
      }
    });

  } catch (error) {
    console.error('Erreur ajout participant:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'ajout du participant.',
      error: error.message
    });
  }
}

/**
 * Retirer un participant d'une conversation
 * DELETE /api/conversations/:id/participants/:userId
 */
async function removeParticipant(req, res) {
  try {
    const { id, userId: userIdToRemove } = req.params;
    const userId = req.user.id;

    // Vérifier que l'utilisateur connecté est admin
    const adminParticipant = await Participant.findOne({
      where: {
        conversation_id: id,
        utilisateur_id: userId
      }
    });

    if (!adminParticipant || adminParticipant.role_dans_conversation !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Seuls les administrateurs peuvent retirer des participants.'
      });
    }

    // Trouver le participant à retirer
    const participantToRemove = await Participant.findOne({
      where: {
        conversation_id: id,
        utilisateur_id: userIdToRemove
      }
    });

    if (!participantToRemove) {
      return res.status(404).json({
        success: false,
        message: 'Participant non trouvé dans cette conversation.'
      });
    }

    // Empêcher de retirer le dernier admin
    if (participantToRemove.role_dans_conversation === 'admin') {
      const adminCount = await Participant.count({
        where: {
          conversation_id: id,
          role_dans_conversation: 'admin'
        }
      });

      if (adminCount === 1) {
        return res.status(400).json({
          success: false,
          message: 'Impossible de retirer le dernier administrateur.'
        });
      }
    }

    // Retirer le participant
    await participantToRemove.destroy();

    res.status(200).json({
      success: true,
      message: 'Participant retiré avec succès.'
    });

  } catch (error) {
    console.error('Erreur retrait participant:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du retrait du participant.',
      error: error.message
    });
  }
}

module.exports = {
  createConversation,
  getConversations,
  getConversationById,
  updateConversation,
  updateStatus,
  addParticipant,
  removeParticipant
};