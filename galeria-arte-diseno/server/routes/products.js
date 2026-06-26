'use strict';

const path = require('path');
const fs = require('fs');
const express = require('express');
const multer = require('multer');
const db = require('../db');
const { requireAdmin } = require('../auth');

const router = express.Router();

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Configuración de subida de archivos
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `img-${unique}${ext.toLowerCase()}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Tipo de archivo no permitido. Usa JPG, PNG, WEBP o GIF.'));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB por imagen
});

// ---------- Helpers ----------

function getProductWithImages(id) {
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!product) return null;
  const images = db
    .prepare('SELECT id, filename, is_primary, position FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, position ASC, id ASC')
    .all(id);
  return { ...product, images };
}

function deleteImageFile(filename) {
  const filePath = path.join(UPLOAD_DIR, filename);
  fs.unlink(filePath, () => {}); // ignora errores si no existe
}

// ---------- Rutas públicas (solo lectura) ----------

// GET /api/products  -> lista con imagen principal
router.get('/', (req, res) => {
  const search = (req.query.search || '').trim();
  let products;
  if (search) {
    products = db
      .prepare(
        `SELECT * FROM products
         WHERE name LIKE ? OR features LIKE ?
         ORDER BY created_at DESC`
      )
      .all(`%${search}%`, `%${search}%`);
  } else {
    products = db.prepare('SELECT * FROM products ORDER BY created_at DESC').all();
  }

  const imgStmt = db.prepare(
    'SELECT id, filename, is_primary, position FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, position ASC, id ASC'
  );
  const result = products.map((p) => ({ ...p, images: imgStmt.all(p.id) }));
  res.json(result);
});

// GET /api/products/:id  -> detalle con todas las imágenes
router.get('/:id', (req, res) => {
  const product = getProductWithImages(req.params.id);
  if (!product) return res.status(404).json({ error: 'Producto no encontrado.' });
  res.json(product);
});

// ---------- Rutas de administración ----------

// POST /api/products  -> crear producto (con imágenes opcionales)
router.post('/', requireAdmin, upload.array('images', 12), (req, res) => {
  const { name, features, price } = req.body || {};
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'El nombre del producto es obligatorio.' });
  }

  const priceValue = parseFloat(price);
  const insert = db.prepare(
    'INSERT INTO products (name, features, price) VALUES (?, ?, ?)'
  );
  const info = insert.run(name.trim(), (features || '').trim(), isNaN(priceValue) ? 0 : priceValue);
  const productId = info.lastInsertRowid;

  // Guardar imágenes subidas
  const files = req.files || [];
  const primaryIndex = parseInt(req.body.primaryIndex, 10) || 0;
  const imgInsert = db.prepare(
    'INSERT INTO product_images (product_id, filename, is_primary, position) VALUES (?, ?, ?, ?)'
  );
  files.forEach((file, idx) => {
    imgInsert.run(productId, file.filename, idx === primaryIndex ? 1 : 0, idx);
  });

  // Si no se marcó ninguna principal pero hay imágenes, la primera es principal
  ensurePrimary(productId);

  res.status(201).json(getProductWithImages(productId));
});

// PUT /api/products/:id  -> editar datos y/o añadir imágenes
router.put('/:id', requireAdmin, upload.array('images', 12), (req, res) => {
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!product) return res.status(404).json({ error: 'Producto no encontrado.' });

  const name = (req.body.name ?? product.name).trim();
  const features = (req.body.features ?? product.features ?? '').trim();
  let price = parseFloat(req.body.price);
  if (isNaN(price)) price = product.price;

  if (!name) {
    return res.status(400).json({ error: 'El nombre del producto es obligatorio.' });
  }

  db.prepare(
    `UPDATE products SET name = ?, features = ?, price = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(name, features, price, product.id);

  // Añadir nuevas imágenes si se enviaron
  const files = req.files || [];
  if (files.length > 0) {
    const countRow = db
      .prepare('SELECT COUNT(*) AS c FROM product_images WHERE product_id = ?')
      .get(product.id);
    let position = countRow.c;
    const imgInsert = db.prepare(
      'INSERT INTO product_images (product_id, filename, is_primary, position) VALUES (?, ?, 0, ?)'
    );
    files.forEach((file) => {
      imgInsert.run(product.id, file.filename, position++);
    });
  }

  ensurePrimary(product.id);
  res.json(getProductWithImages(product.id));
});

// DELETE /api/products/:id  -> eliminar producto y sus imágenes
router.delete('/:id', requireAdmin, (req, res) => {
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!product) return res.status(404).json({ error: 'Producto no encontrado.' });

  const images = db.prepare('SELECT filename FROM product_images WHERE product_id = ?').all(product.id);
  db.prepare('DELETE FROM products WHERE id = ?').run(product.id); // borra imágenes por cascade
  images.forEach((img) => deleteImageFile(img.filename));

  res.json({ ok: true });
});

// DELETE /api/products/:id/images/:imageId  -> eliminar una imagen
router.delete('/:id/images/:imageId', requireAdmin, (req, res) => {
  const image = db
    .prepare('SELECT * FROM product_images WHERE id = ? AND product_id = ?')
    .get(req.params.imageId, req.params.id);
  if (!image) return res.status(404).json({ error: 'Imagen no encontrada.' });

  db.prepare('DELETE FROM product_images WHERE id = ?').run(image.id);
  deleteImageFile(image.filename);

  ensurePrimary(req.params.id);
  res.json({ ok: true });
});

// PUT /api/products/:id/images/:imageId/primary  -> marcar imagen como principal
router.put('/:id/images/:imageId/primary', requireAdmin, (req, res) => {
  const image = db
    .prepare('SELECT * FROM product_images WHERE id = ? AND product_id = ?')
    .get(req.params.imageId, req.params.id);
  if (!image) return res.status(404).json({ error: 'Imagen no encontrada.' });

  db.prepare('UPDATE product_images SET is_primary = 0 WHERE product_id = ?').run(req.params.id);
  db.prepare('UPDATE product_images SET is_primary = 1 WHERE id = ?').run(image.id);

  res.json(getProductWithImages(req.params.id));
});

// Garantiza que siempre haya exactamente una imagen principal si existen imágenes
function ensurePrimary(productId) {
  const primary = db
    .prepare('SELECT COUNT(*) AS c FROM product_images WHERE product_id = ? AND is_primary = 1')
    .get(productId);
  if (primary.c === 0) {
    const first = db
      .prepare('SELECT id FROM product_images WHERE product_id = ? ORDER BY position ASC, id ASC LIMIT 1')
      .get(productId);
    if (first) {
      db.prepare('UPDATE product_images SET is_primary = 1 WHERE id = ?').run(first.id);
    }
  } else if (primary.c > 1) {
    // Si por algún motivo hay varias, deja solo la primera
    const all = db
      .prepare('SELECT id FROM product_images WHERE product_id = ? AND is_primary = 1 ORDER BY position ASC, id ASC')
      .all(productId);
    all.slice(1).forEach((row) => {
      db.prepare('UPDATE product_images SET is_primary = 0 WHERE id = ?').run(row.id);
    });
  }
}

module.exports = router;
