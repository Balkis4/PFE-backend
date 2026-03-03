const express = require('express');
const router = express.Router();

// Importations
const { 
  register, 
  login, 
  getMe, 
  logout 
} = require('../controllers/authController');

const { 
  validateRegister, 
  validateLogin 
} = require('../middlewares/validationMiddleware');

const { 
  authenticateToken 
} = require('../middlewares/authMiddleware');


// ROUTES PUBLIQUES (sans authentification)


/**
 * @route   POST /api/auth/register
 * @desc    Inscription d'un nouvel utilisateur
 * @access  Public
 */
router.post('/register', validateRegister, register);

/**
 * @route   POST /api/auth/login
 * @desc    Connexion d'un utilisateur
 * @access  Public
 */
router.post('/login', validateLogin, login);


// ROUTES PROTÉGÉES (authentification requise)


/**
 * @route   GET /api/auth/me
 * @desc    Récupérer le profil de l'utilisateur connecté
 * @access  Private
 */
router.get('/me', authenticateToken, getMe);

/**
 * @route   POST /api/auth/logout
 * @desc    Déconnexion
 * @access  Private
 */
router.post('/logout', authenticateToken, logout);

module.exports = router;