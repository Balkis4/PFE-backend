const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Conversation = sequelize.define('Conversation', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  titre: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  statut: {
    type: DataTypes.ENUM('ouvert', 'en_cours', 'resolu', 'clos'),
    allowNull: false,
    defaultValue: 'ouvert'
  },
  numero_dossier: {
    type: DataTypes.STRING(50),
    allowNull: true,
    unique: true
  },
  date_cloture: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  tableName: 'conversations',
  timestamps: true,
  createdAt: 'date_creation',
  updatedAt: 'date_modification'
});

module.exports = Conversation;