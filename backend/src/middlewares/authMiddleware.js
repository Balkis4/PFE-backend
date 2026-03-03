const { verifyToken } = require('../utils/jwtUtils');
const { User } = require('../models');

/**
 * Middleware pour vérifier l'authentification JWT
 * Vérifie le token et attache l'utilisateur à req.user
 */
async function authenticateToken(req, res, next) {
  try {
    // 1. Récupérer le token du header Authorization
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Format: "Bearer TOKEN"

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Token manquant. Authentification requise.'
      });
    }

    // 2. Vérifier le token
    const decoded = verifyToken(token);

    // 3. Récupérer l'utilisateur depuis la base
    const user = await User.findByPk(decoded.id, {
      attributes: { exclude: ['mot_de_passe'] } // Ne pas renvoyer le mot de passe
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Utilisateur non trouvé.'
      });
    }

    if (!user.actif) {
      return res.status(403).json({
        success: false,
        message: 'Compte désactivé.'
      });
    }

    // 4. Attacher l'utilisateur à la requête
    req.user = user;
    next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      message: error.message || 'Token invalide.'
    });
  }
}

/**
 * Middleware pour vérifier un rôle spécifique
 * @param {Array} roles - Liste des rôles autorisés
 */
function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentification requise.'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Accès interdit. Rôles autorisés: ${roles.join(', ')}`
      });
    }

    next();
  };
}

module.exports = {
  authenticateToken,
  authorizeRoles
};