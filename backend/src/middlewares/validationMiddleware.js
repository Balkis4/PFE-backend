/**
 * Valide les données d'inscription
 */
function validateRegister(req, res, next) {
  const { nom, email, password, role } = req.body;

  // Vérifier les champs obligatoires
  if (!nom || !email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Nom, email et mot de passe sont obligatoires.'
    });
  }

  // Vérifier le format de l'email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Format d\'email invalide.'
    });
  }

  // Vérifier la longueur du mot de passe
  if (password.length < 6) {
    return res.status(400).json({
      success: false,
      message: 'Le mot de passe doit contenir au moins 6 caractères.'
    });
  }

  // Vérifier le rôle si fourni
  const rolesValides = ['client', 'magasin', 'fournisseur', 'technicien', 'admin'];
  if (role && !rolesValides.includes(role)) {
    return res.status(400).json({
      success: false,
      message: `Rôle invalide. Rôles autorisés: ${rolesValides.join(', ')}`
    });
  }

  next();
}

/**
 * Valide les données de connexion
 */
function validateLogin(req, res, next) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Email et mot de passe sont obligatoires.'
    });
  }

  // Vérifier le format de l'email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Format d\'email invalide.'
    });
  }

  next();
}

module.exports = {
  validateRegister,
  validateLogin
};