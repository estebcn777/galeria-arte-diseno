'use strict';

require('dotenv').config();

const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');

const { attachUser } = require('./auth');
const { ensureAdmin } = require('./ensureAdmin');
const { UPLOAD_DIR } = require('./paths');
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');

const app = express();
const PORT = process.env.PORT || 3000;

// En producción la app va detrás del proxy HTTPS del hosting (Render, Railway...).
// Esto permite cookies seguras y detectar HTTPS correctamente.
app.set('trust proxy', 1);

// Crear el administrador inicial automáticamente si no existe (útil en la nube)
ensureAdmin({ log: true });

// Middleware base
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(attachUser);

// Archivos estáticos
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use('/uploads', express.static(UPLOAD_DIR));

// API
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);

// Páginas
app.get('/admin', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'admin.html'));
});
app.get('/login', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'login.html'));
});

// Manejo de errores (incluye errores de multer)
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 400).json({ error: err.message || 'Error en el servidor.' });
});

app.listen(PORT, () => {
  console.log(`\n  Galería Arte y Diseño en marcha`);
  console.log(`  → Sitio público:  http://localhost:${PORT}`);
  console.log(`  → Panel admin:    http://localhost:${PORT}/admin\n`);
});
