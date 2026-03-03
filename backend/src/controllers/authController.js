const bcrypt = require('bcryptjs');
const { User } = require('../models');
const { generateToken, generateRefreshToken } = require('../utils/jwtUtils');

/**
 * Inscription d'un nouvel utilisateur
 * POST /api/auth/register
 */
async function register(req, res) {
  try {
    const { nom, email, password, role, telephone } = req.body;

    // Vérifier si l'email existe déjà
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Cet email est déjà utilisé.'
      });
    }

    // Hasher le mot de passe
    const mot_de_passe = await bcrypt.hash(password, 10);

    // Créer l'utilisateur
    const user = await User.create({
      nom,
      email,
      mot_de_passe,
      role: role || 'client', // Par défaut: client
      telephone
    });

    // Générer les tokens
    const token = generateToken(user);
    const refreshToken = generateRefreshToken(user);

    // Réponse (sans le mot de passe)
    res.status(201).json({
      success: true,
      message: 'Inscription réussie.',
      token,
      refreshToken,
      user: {
        id: user.id,
        nom: user.nom,
        email: user.email,
        role: user.role,
        telephone: user.telephone,
        date_creation: user.date_creation
      }
    });

  } catch (error) {
    console.error('Erreur inscription:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'inscription.',
      error: error.message
    });
  }
}

/**
 * Connexion d'un utilisateur
 * POST /api/auth/login
 */
async function login(req, res) {
  try {
    const { email, password } = req.body;

    // Trouver l'utilisateur
    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Email ou mot de passe incorrect.'
      });
    }

    // Vérifier si le compte est actif
    if (!user.actif) {
      return res.status(403).json({
        success: false,
        message: 'Compte désactivé. Contactez l\'administrateur.'
      });
    }

    // Vérifier le mot de passe
    const isPasswordValid = await bcrypt.compare(password, user.mot_de_passe);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Email ou mot de passe incorrect.'
      });
    }

    // Mettre à jour la dernière connexion
    await user.update({ derniere_connexion: new Date() });

    // Générer les tokens
    const token = generateToken(user);
    const refreshToken = generateRefreshToken(user);

    // Réponse
    res.status(200).json({
      success: true,
      message: 'Connexion réussie.',
      token,
      refreshToken,
      user: {
        id: user.id,
        nom: user.nom,
        email: user.email,
        role: user.role,
        telephone: user.telephone,
        avatar: user.avatar,
        derniere_connexion: user.derniere_connexion
      }
    });

  } catch (error) {
    console.error('Erreur connexion:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la connexion.',
      error: error.message
    });
  }
}

/**
 * Récupérer le profil de l'utilisateur connecté
 * GET /api/auth/me
 */
async function getMe(req, res) {
  try {
    // req.user est défini par le middleware authenticateToken
    res.status(200).json({
      success: true,
      user: {
        id: req.user.id,
        nom: req.user.nom,
        email: req.user.email,
        role: req.user.role,
        telephone: req.user.telephone,
        avatar: req.user.avatar,
        actif: req.user.actif,
        derniere_connexion: req.user.derniere_connexion,
        date_creation: req.user.date_creation
      }
    });
  } catch (error) {
    console.error('Erreur récupération profil:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du profil.',
      error: error.message
    });
  }
}

/**
 * Déconnexion (côté client, suppression du token)
 * POST /api/auth/logout
 */
function logout(req, res) {
  // En JWT, la déconnexion est gérée côté client (suppression du token)
  // On peut logger l'événement ici si besoin
  res.status(200).json({
    success: true,
    message: 'Déconnexion réussie.'
  });
}

module.exports = {
  register,
  login,
  getMe,
  logout
};