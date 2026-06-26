# Guía de despliegue: subir Galería Arte y Diseño a internet

Vas a hacer dos cosas:
1. Subir el código a un repositorio en **GitHub**.
2. Conectar ese repositorio a **Render**, que lo publica con un enlace permanente (HTTPS).

> Todo esto es **gratis**. Solo necesitas crear dos cuentas (GitHub y Render).

---

## Parte 1 · Subir el código a GitHub

1. Crea una cuenta en https://github.com (si no tienes).
2. Crea un repositorio nuevo: botón **New** → nombre `galeria-arte-diseno` → **Create repository**.
   - No marques "Add a README" (el proyecto ya lo tiene).
3. En tu PC, dentro de la carpeta del proyecto, ejecuta estos comandos
   (cambia `TU_USUARIO` por tu usuario de GitHub):

   ```bash
   git init
   git add .
   git commit -m "Galeria Arte y Diseno - version inicial"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/galeria-arte-diseno.git
   git push -u origin main
   ```

   GitHub te pedirá iniciar sesión la primera vez (usa el navegador o un token).

> El archivo `.gitignore` ya evita subir `node_modules`, la base de datos y las imágenes,
> así que solo se sube el código.

---

## Parte 2 · Publicar en Render

1. Crea una cuenta en https://render.com (puedes entrar con tu cuenta de GitHub).
2. En el panel de Render: **New** → **Blueprint**.
3. Conecta tu cuenta de GitHub y elige el repositorio `galeria-arte-diseno`.
4. Render detectará el archivo `render.yaml` y mostrará el servicio a crear.
5. Te pedirá el valor de **`ADMIN_PASSWORD`**: escribe una contraseña fuerte
   (será la del administrador). El resto de variables se configuran solas.
6. Pulsa **Apply / Create**. Render instalará y arrancará la app (1-3 minutos).
7. Cuando termine, verás un enlace tipo:

   ```
   https://galeria-arte-diseno.onrender.com
   ```

   - Galería pública: ese mismo enlace.
   - Panel admin: ese enlace + `/admin`.
   - Usuario: `admin` · Contraseña: la que pusiste en `ADMIN_PASSWORD`.

¡Listo! Ya está en internet con un enlace permanente y HTTPS.

---

## Importante sobre la persistencia de datos

El plan **gratuito** de Render reinicia el almacenamiento del servidor en cada
nuevo despliegue. Eso significa que **los productos y las imágenes que cargues
podrían borrarse** cuando vuelvas a desplegar o tras periodos de inactividad.

Para que **nada se borre**, tienes dos opciones:

### Opción A — Disco persistente en Render (plan de pago)
1. Abre `render.yaml` y **descomenta** el bloque `disk` y la variable `DATA_DIR`.
2. Vuelve a hacer `git push`. Render aplicará el disco.
   (Requiere el plan Starter de Render.)

### Opción B — Otro hosting con volumen gratuito
- **Railway** (https://railway.app) o **Fly.io** (https://fly.io) ofrecen volúmenes.
- En ese caso define la variable de entorno `DATA_DIR` apuntando a la ruta del
  volumen montado (por ejemplo `/data`) y monta el volumen ahí.

---

## Notas

- La **cámara** (tomar fotos) funciona porque Render sirve la app por HTTPS.
- Cambia la contraseña del admin desde el panel cuando quieras ("Cambiar contraseña").
- Si actualizas el código, solo haz `git push` y Render redesplegará solo.
