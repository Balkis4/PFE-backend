const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const EtatMessage = sequelize.define('EtatMessage', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  message_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'messages',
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
  lu: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  date_lecture: {
    type: DataTypes.DATE,
    allowNull: true
  },
  date_livraison: {
    type: DataTypes.DATE,
    allowNull: true,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'etat_messages',
  timestamps: false,
  indexes: [
    {
      unique: true,
      fields: ['message_id', 'utilisateur_id']
    },
    {
      fields: ['utilisateur_id', 'lu']
    }
  ]
});

module.exports = EtatMessage;
