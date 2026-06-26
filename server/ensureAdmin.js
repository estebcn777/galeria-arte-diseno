'use strict';

const bcrypt = require('bcryptjs');
const db = require('./db');

// Crea el administrador inicial si todavía no existe ningún usuario.
// Las credenciales se toman de las variables de entorno ADMIN_USERNAME / ADMIN_PASSWORD.
// Devuelve un objeto describiendo lo que ocurrió.
function ensureAdmin({ log = false } = {}) {
  const username = process.env.ADMIN_USERNAME || 'admin';
  const password = process.env.ADMIN_PASSWORD || 'admin123';

  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (existing) {
    if (log) console.log(`[admin] El usuario "${username}" ya existe. Sin cambios.`);
    return { created: false, username };
  }

  const hash = bcrypt.hashSync(password, 10);
  db.prepare('INSERT INTO users (username, password, role) VALUES (?, ?, ?)').run(
    username,
    hash,
    'admin'
  );
  if (log) {
    console.log(`[admin] Administrador creado -> usuario: ${username}`);
    console.log('[admin] Cambia la contraseña tras el primer inicio de sesión.');
  }
  return { created: true, username };
}

module.exports = { ensureAdmin };
