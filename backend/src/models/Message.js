const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Message = sequelize.define('Message', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  conversation_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'conversations',
      key: 'id'
    }
  },
  expediteur_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'utilisateurs',
      key: 'id'
    }
  },
  contenu: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  type: {
    type: DataTypes.ENUM('texte', 'image', 'fichier', 'systeme'),
    allowNull: false,
    defaultValue: 'texte'
  },
  modifie: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  date_modification_message: {
    type: DataTypes.DATE,
    allowNull: true
  },
  supprime: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  }
}, {
  tableName: 'messages',
  timestamps: true,
  createdAt: 'date_envoi',
  updatedAt: false
});

module.exports = Message;