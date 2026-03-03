const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Participant = sequelize.define('Participant', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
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
  utilisateur_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'utilisateurs',
      key: 'id'
    }
  },
  role_dans_conversation: {
    type: DataTypes.ENUM('admin', 'membre', 'observateur'),
    allowNull: false,
    defaultValue: 'membre'
  },
  notifications_actives: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  tableName: 'participants',
  timestamps: true,
  createdAt: 'date_ajout',
  updatedAt: false
});

module.exports = Participant;