'use strict';

// Crea el usuario administrador inicial si no existe.
// Uso: npm run seed
require('dotenv').config();

const { ensureAdmin } = require('./ensureAdmin');

const result = ensureAdmin({ log: true });

if (!result.created) {
  console.log(`El administrador "${result.username}" ya existía. No se hizo ningún cambio.`);
}

process.exit(0);
