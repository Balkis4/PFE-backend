require('dotenv').config();
const sequelize = require('../config/database');

// Importer tous les modèles pour que les relations soient chargées
const { User, Conversation, Participant, Message, EtatMessage } = require('../models');

async function syncDatabase() {
  try {
    console.log('Synchronisation de la base de données...');
    
    // Vérifier la connexion d'abord
    await sequelize.authenticate();
    console.log('Connexion MySQL OK');
    
    // force: true supprime et recrée les tables 
    console.log('Suppression des anciennes tables...');
    await sequelize.sync({ force: true });
    
    console.log('Base de données synchronisée avec succès !');
    console.log('Tables créées :');
    console.log('utilisateurs');
    console.log('conversations');
    console.log('participants');
    console.log('messages');
    console.log(' etat_messages');
    console.log('Prêt à recevoir des données !');
    
    process.exit(0);
  } catch (error) {
    console.error('Erreur lors de la synchronisation:');
    console.error(error);
    process.exit(1);
  }
}

syncDatabase();