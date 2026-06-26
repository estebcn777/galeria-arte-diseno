'use strict';

const path = require('path');
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');

// Carpeta de datos (configurable con DATA_DIR para usar un disco persistente en la nube)
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'galeria.db');

// SQLite integrado en Node.js (node:sqlite) — sin dependencias nativas que compilar
const rawDb = new DatabaseSync(DB_PATH);

// Configuración recomendada
rawDb.exec('PRAGMA journal_mode = WAL;');
rawDb.exec('PRAGMA foreign_keys = ON;');

// Esquema de la base de datos
rawDb.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    username     TEXT UNIQUE NOT NULL,
    password     TEXT NOT NULL,
    role         TEXT NOT NULL DEFAULT 'admin',
    created_at   TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS products (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    name         TEXT NOT NULL,
    features     TEXT,
    price        REAL NOT NULL DEFAULT 0,
    created_at   TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS product_images (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id   INTEGER NOT NULL,
    filename     TEXT NOT NULL,
    is_primary   INTEGER NOT NULL DEFAULT 0,
    position     INTEGER NOT NULL DEFAULT 0,
    created_at   TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_images_product ON product_images(product_id);
`);

// Adaptador con la misma API que usábamos (prepare/get/all/run) para no tocar las rutas.
// node:sqlite devuelve lastInsertRowid/changes como number o bigint; los normalizamos a number.
function wrapStatement(stmt) {
  return {
    get: (...params) => stmt.get(...params),
    all: (...params) => stmt.all(...params),
    run: (...params) => {
      const res = stmt.run(...params);
      return {
        changes: Number(res.changes),
        lastInsertRowid: Number(res.lastInsertRowid),
      };
    },
  };
}

const db = {
  prepare: (sql) => wrapStatement(rawDb.prepare(sql)),
  exec: (sql) => rawDb.exec(sql),
  raw: rawDb,
};

module.exports = db;
