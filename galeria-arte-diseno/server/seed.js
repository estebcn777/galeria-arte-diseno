'use strict';

// Crea el usuario administrador inicial si no existe.
// Uso: npm run seed
require('dotenv').config();

const bcrypt = require('bcryptjs');
const db = require('./db');

const username = process.env.ADMIN_USERNAME || 'admin';
const password = process.env.ADMIN_PASSWORD || 'admin123';

const existing = db.prepare('SELECT * FROM users WHERE username = ?').get(username);

if (existing) {
  console.log(`El administrador "${username}" ya existe. No se hizo ningún cambio.`);
} else {
  const hash = bcrypt.hashSync(password, 10);
  db.prepare('INSERT INTO users (username, password, role) VALUES (?, ?, ?)').run(
    username,
    hash,
    'admin'
  );
  console.log('Administrador creado correctamente:');
  console.log(`  Usuario:    ${username}`);
  console.log(`  Contraseña: ${password}`);
  console.log('\n  Cambia esta contraseña tras el primer inicio de sesión.');
}

process.exit(0);
