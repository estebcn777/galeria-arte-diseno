'use strict';

const path = require('path');
const fs = require('fs');

// Carpeta donde se guardan las imágenes subidas.
// Configurable con UPLOAD_DIR (o DATA_DIR/uploads) para usar un disco persistente en la nube.
let UPLOAD_DIR;
if (process.env.UPLOAD_DIR) {
  UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR);
} else if (process.env.DATA_DIR) {
  UPLOAD_DIR = path.join(path.resolve(process.env.DATA_DIR), 'uploads');
} else {
  UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
}

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

module.exports = { UPLOAD_DIR };
