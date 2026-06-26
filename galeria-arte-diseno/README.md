# Galería Arte y Diseño

Catálogo web profesional de obras de arte y diseño con **panel de administración**, **base de datos** y **gestión de imágenes** (subida desde el dispositivo o captura desde la cámara).

- **Público:** cualquier visitante puede ver el catálogo y el detalle de cada producto.
- **Administrador:** puede crear, editar y eliminar productos, gestionar sus imágenes (principal y secundarias) y cambiar su contraseña.

## Tecnologías

- **Backend:** Node.js + Express
- **Base de datos:** SQLite (mediante `better-sqlite3`) — sin instalar nada externo
- **Autenticación:** JWT en cookie httpOnly + contraseñas con `bcrypt`
- **Subida de imágenes:** `multer`
- **Frontend:** HTML, CSS y JavaScript (sin frameworks), con captura de cámara vía `getUserMedia`

## Requisitos

- [Node.js](https://nodejs.org/) versión 18 o superior (recomendado 20+)

## Instalación y arranque

```bash
# 1. Instalar dependencias
npm install

# 2. Crear el archivo de configuración
#    (copia .env.example a .env y ajusta los valores)
copy .env.example .env      # Windows
# cp .env.example .env      # macOS / Linux

# 3. Crear el usuario administrador inicial
npm run seed

# 4. Arrancar el servidor
npm start
```

Luego abre en el navegador:

- Sitio público: **http://localhost:3000**
- Panel de administración: **http://localhost:3000/admin**

### Credenciales por defecto

```
Usuario:    admin
Contraseña: admin123
```

> Cambia la contraseña desde el panel ("Cambiar contraseña") tras el primer ingreso,
> y modifica `JWT_SECRET` en tu archivo `.env`.

## Estructura del proyecto

```
galeria-arte-diseno/
├── server/
│   ├── index.js          # Servidor Express
│   ├── db.js             # Conexión y esquema SQLite
│   ├── auth.js           # JWT y middlewares de seguridad
│   ├── seed.js           # Crea el administrador inicial
│   └── routes/
│       ├── auth.js       # Login, logout, cambio de contraseña
│       └── products.js   # CRUD de productos e imágenes
├── public/
│   ├── index.html        # Galería pública
│   ├── login.html        # Inicio de sesión
│   ├── admin.html        # Panel de administración
│   ├── css/styles.css
│   └── js/
│       ├── common.js     # Utilidades (API, toasts, formato)
│       ├── gallery.js    # Lógica de la galería pública
│       ├── login.js
│       └── admin.js      # Lógica del panel admin
├── uploads/              # Imágenes subidas (se crea automáticamente)
├── data/                 # Base de datos SQLite (se crea automáticamente)
├── .env.example
└── package.json
```

## Notas sobre la cámara

La captura de fotos usa la API `getUserMedia` del navegador, que **requiere un contexto seguro**:
funciona en `http://localhost` y en sitios con **HTTPS**. Si despliegas en un dominio sin HTTPS,
la cámara no estará disponible (la subida de archivos sí seguirá funcionando).

## API (resumen)

| Método | Ruta | Acceso | Descripción |
|--------|------|--------|-------------|
| GET | `/api/products` | Público | Lista de productos (acepta `?search=`) |
| GET | `/api/products/:id` | Público | Detalle de un producto |
| POST | `/api/products` | Admin | Crear producto (con imágenes) |
| PUT | `/api/products/:id` | Admin | Editar producto / añadir imágenes |
| DELETE | `/api/products/:id` | Admin | Eliminar producto |
| DELETE | `/api/products/:id/images/:imageId` | Admin | Eliminar una imagen |
| PUT | `/api/products/:id/images/:imageId/primary` | Admin | Marcar imagen como principal |
| POST | `/api/auth/login` | Público | Iniciar sesión |
| POST | `/api/auth/logout` | — | Cerrar sesión |
| GET | `/api/auth/me` | — | Sesión actual |
| POST | `/api/auth/change-password` | Admin | Cambiar contraseña |

## Despliegue en producción

1. Configura un `JWT_SECRET` largo y aleatorio en `.env`.
2. Sirve la app detrás de un proxy con HTTPS (nginx, Caddy) para habilitar la cámara y proteger las cookies.
3. Haz copias de seguridad de las carpetas `data/` (base de datos) y `uploads/` (imágenes).

## Licencia

MIT
