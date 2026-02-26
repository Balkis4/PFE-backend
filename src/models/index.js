const User = require('./User');
const Conversation = require('./Conversation');
const Participant = require('./Participant');
const Message = require('./Message');
const EtatMessage = require('./EtatMessage');

// RELATIONS ENTRE LES MODÈLES

// 1. User ↔ Conversation (Many-to-Many via Participant)
User.belongsToMany(Conversation, {
  through: Participant,
  foreignKey: 'utilisateur_id',
  as: 'conversations'
});

Conversation.belongsToMany(User, {
  through: Participant,
  foreignKey: 'conversation_id',
  as: 'participants'
});


// 2. Relations directes de Participant
Participant.belongsTo(User, { 
  foreignKey: 'utilisateur_id', 
  as: 'utilisateur' 
});

Participant.belongsTo(Conversation, { 
  foreignKey: 'conversation_id', 
  as: 'conversation' 
});

// 3. Message → Conversation (Many-to-One)
Message.belongsTo(Conversation, { 
  foreignKey: 'conversation_id', 
  as: 'conversation' 
});

Conversation.hasMany(Message, { 
  foreignKey: 'conversation_id', 
  as: 'messages' 
});

// 4. Message → User (Many-to-One)
Message.belongsTo(User, { 
  foreignKey: 'expediteur_id', 
  as: 'expediteur' 
});

User.hasMany(Message, { 
  foreignKey: 'expediteur_id', 
  as: 'messages_envoyes' 
});

// 5. EtatMessage → Message (Many-to-One)
EtatMessage.belongsTo(Message, { 
  foreignKey: 'message_id', 
  as: 'message' 
});

Message.hasMany(EtatMessage, { 
  foreignKey: 'message_id', 
  as: 'etats' 
});

 
// 6. EtatMessage → User (Many-to-One)

EtatMessage.belongsTo(User, { 
  foreignKey: 'utilisateur_id', 
  as: 'utilisateur' 
});

User.hasMany(EtatMessage, { 
  foreignKey: 'utilisateur_id', 
  as: 'etats_messages' 
});

// EXPORT DE TOUS LES MODÈLES
module.exports = {
  User,
  Conversation,
  Participant,
  Message,
  EtatMessage
};
