require('dotenv').config();
const bcrypt = require('bcryptjs');
const { User, Conversation, Participant, Message, EtatMessage } = require('../models');

async function seedDatabase() {
  try {
    console.log('Insertion des données de test');

    
    // 1. CRÉER DES UTILISATEURS

    console.log('Création des utilisateurs');
    
    const passwordHash = await bcrypt.hash('password123', 10);
    
    const client1 = await User.create({
      nom: 'Mohamed hamdi',
      email: 'Mohamed.hamdi@example.com',
      mot_de_passe: passwordHash,
      role: 'client',
      telephone: '50123456'
    });
    console.log('Client : Mohamed hamdi');

    const magasin1 = await User.create({
      nom: 'Magasin Central',
      email: 'contact@magasin-central.com',
      mot_de_passe: passwordHash,
      role: 'magasin',
      telephone: '98123456'
    });
    console.log('Magasin : Magasin Central');

    const technicien1 = await User.create({
      nom: 'Ali mohamed',
      email: 'Ali.mohamed@technicien.com',
      mot_de_passe: passwordHash,
      role: 'technicien',
      telephone: '93123456'
    });
    console.log('Technicien : Ali mohamed');

    const fournisseur1 = await User.create({
      nom: 'Fournisseur Tech Solutions',
      email: 'contact@techsolutions.com',
      mot_de_passe: passwordHash,
      role: 'fournisseur',
      telephone: '55234567'
    });
    console.log('Fournisseur : Tech Solutions');


    // 2. CRÉER DES CONVERSATIONS
    console.log('Création des conversations');
    
    const conv1 = await Conversation.create({
      titre: 'SAV - Réparation machine à laver',
      description: 'Machine à laver ne s\'allume plus depuis ce matin. Aucun voyant ne s\'allume.',
      statut: 'en_cours',
      numero_dossier: 'SAV-2026-001'
    });
    console.log('Conversation 1 : SAV-2026-001');

    const conv2 = await Conversation.create({
      titre: 'SAV - Problème imprimante',
      description: 'L\'imprimante fait des bruits étranges et n\'imprime plus',
      statut: 'ouvert',
      numero_dossier: 'SAV-2026-002'
    });
    console.log('Conversation 2 : SAV-2026-002');


    // 3. AJOUTER DES PARTICIPANTS
    console.log('Ajout des participants...');
    
    // Conversation 1 : Machine à laver
    await Participant.create({
      conversation_id: conv1.id,
      utilisateur_id: client1.id,
      role_dans_conversation: 'membre'
    });
    console.log('Mohamed hamdi → SAV-2026-001 (membre)');

    await Participant.create({
      conversation_id: conv1.id,
      utilisateur_id: magasin1.id,
      role_dans_conversation: 'admin'
    });
    console.log('Magasin Central → SAV-2026-001 (admin)');

    await Participant.create({
      conversation_id: conv1.id,
      utilisateur_id: technicien1.id,
      role_dans_conversation: 'membre'
    });
    console.log('Ali mohamed → SAV-2026-001 (membre)');

    // Conversation 2 : Imprimante
    await Participant.create({
      conversation_id: conv2.id,
      utilisateur_id: client1.id,
      role_dans_conversation: 'membre'
    });
    console.log('Mohamed hamdi → SAV-2026-002 (membre)');

    await Participant.create({
      conversation_id: conv2.id,
      utilisateur_id: magasin1.id,
      role_dans_conversation: 'admin'
    });
    console.log('Magasin Central → SAV-2026-002 (admin)');


    // 4. CRÉER DES MESSAGES
    console.log('Création des messages');
    
    const msg1 = await Message.create({
      conversation_id: conv1.id,
      expediteur_id: client1.id,
      contenu: 'Bonjour, ma machine à laver ne fonctionne plus depuis ce matin. Aucun voyant ne s\'allume quand j\'appuie sur le bouton.',
      type: 'texte'
    });
    console.log('Message 1 : Mohamed → "Bonjour, ma machine..."');

    const msg2 = await Message.create({
      conversation_id: conv1.id,
      expediteur_id: magasin1.id,
      contenu: 'Bonjour Mohamed, nous avons bien reçu votre demande. Un technicien va prendre contact avec vous dans les 24h.',
      type: 'texte'
    });
    console.log('Message 2 : Magasin → "Bonjour Mohamed..."');

    const msg3 = await Message.create({
      conversation_id: conv1.id,
      expediteur_id: technicien1.id,
      contenu: 'Bonjour, je suis Ali, technicien. Pouvez-vous vérifier si le câble d\'alimentation est bien branché ?',
      type: 'texte'
    });
    console.log('Message 3 : Ali → "Bonjour, je suis..."');

    const msg4 = await Message.create({
      conversation_id: conv2.id,
      expediteur_id: client1.id,
      contenu: 'Bonjour, mon imprimante fait des bruits bizarres et refuse d\'imprimer.',
      type: 'texte'
    });
    console.log('   ✓ Message 4 : Mohamed → "Bonjour, mon imprimante..."');


    // 5. CRÉER LES ÉTATS DE LECTURE
    console.log('Création des états de lecture...');
    
    // Message 1 (de Mohamed) - lu par le magasin, pas par le technicien
    await EtatMessage.create({
      message_id: msg1.id,
      utilisateur_id: magasin1.id,
      lu: true,
      date_lecture: new Date(),
      date_livraison: new Date()
    });
    console.log(' Message 1 : Magasin (lu)');

    await EtatMessage.create({
      message_id: msg1.id,
      utilisateur_id: technicien1.id,
      lu: false,
      date_livraison: new Date()
    });
    console.log('Message 1 : Ali (non lu)');

    // Message 2 (du magasin) - pas encore lu par Mohamed
    await EtatMessage.create({
      message_id: msg2.id,
      utilisateur_id: client1.id,
      lu: false,
      date_livraison: new Date()
    });
    console.log('Message 2 : Mohamed (non lu)');

    await EtatMessage.create({
      message_id: msg2.id,
      utilisateur_id: technicien1.id,
      lu: true,
      date_lecture: new Date(),
      date_livraison: new Date()
    });
    console.log('Message 2 : Ali (lu)');

    // Message 3 (de Ali) - lu par Mohamed, pas par le magasin
    await EtatMessage.create({
      message_id: msg3.id,
      utilisateur_id: client1.id,
      lu: true,
      date_lecture: new Date(),
      date_livraison: new Date()
    });
    console.log('Message 3 : Mohamed (lu)');

    await EtatMessage.create({
      message_id: msg3.id,
      utilisateur_id: magasin1.id,
      lu: false,
      date_livraison: new Date()
    });
    console.log('Message 3 : Magasin (non lu)');

    // Message 4 (de Mohamed conv2) - pas encore lu
    await EtatMessage.create({
      message_id: msg4.id,
      utilisateur_id: magasin1.id,
      lu: false,
      date_livraison: new Date()
    });
    console.log('Message 4 : Magasin (non lu)');

    console.log(' Base de données initialisée avec succès !');
    console.log('Récapitulatif :');
    console.log('   • 4 utilisateurs créés');
    console.log('   • 2 conversations créées');
    console.log('   • 5 participants ajoutés');
    console.log('   • 4 messages créés');
    console.log('   • 7 états de lecture créés');
    console.log('Compte de test :');
    console.log('   Email    : Mohamed.hamdi@example.com');
    console.log('   Password : password123');
    
    process.exit(0);
  } catch (error) {
    console.error('Erreur lors du seeding:', error);
    process.exit(1);
  }
}

seedDatabase();