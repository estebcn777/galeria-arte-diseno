'use strict';

const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'cambia-este-secreto-en-produccion';
const TOKEN_NAME = 'token';

function signToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// Lee el token desde cookie o cabecera Authorization
function getTokenFromRequest(req) {
  if (req.cookies && req.cookies[TOKEN_NAME]) {
    return req.cookies[TOKEN_NAME];
  }
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7);
  }
  return null;
}

// Adjunta req.user si hay un token válido (no bloquea)
function attachUser(req, _res, next) {
  const token = getTokenFromRequest(req);
  if (token) {
    try {
      req.user = jwt.verify(token, JWT_SECRET);
    } catch (_err) {
      req.user = null;
    }
  }
  next();
}

// Exige que sea administrador
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(401).json({ error: 'No autorizado. Inicia sesión como administrador.' });
  }
  next();
}

module.exports = {
  JWT_SECRET,
  TOKEN_NAME,
  signToken,
  attachUser,
  requireAdmin,
};
