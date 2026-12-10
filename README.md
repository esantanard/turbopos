# TurboPos (HidraMax POS)

Sistema de Punto de Venta (POS) full-stack organizado en el monorepo `newPos` con **npm workspaces** (`backend` y `frontend`). El backend en Express + MySQL implementa autenticación JWT en cookies `HttpOnly`, cifrado de contraseñas (`bcrypt`), verificación de correo electrónico (`nodemailer` + Mailtrap) y limitación de peticiones (`express-rate-limit`). El frontend en React + Vite + Tailwind CSS v4 ofrece las vistas de autenticación, confirmación de cuenta, recuperación de contraseña y el punto de venta protegido en `/admin`.

## Tecnologías

- **Backend**: Node.js (ES Modules), Express `5.3.0`, `mysql2` (`3.26.1` con `mysql2/promise`), `jsonwebtoken` (`9.0.3`), `cookie-parser` (`1.4.7`), `bcrypt` (`6.0.0`), `express-rate-limit` (`^8.7.5`), `nodemailer` (`10.6.5`), `node:crypto`
- **Base de datos**: MySQL (`pos_db`)
- **Frontend**: React `19.3.1`, React Router `8.5.4`, Tailwind CSS `4.3.5` (`@tailwindcss/vite`), Vite `8.4.0`, ESLint `10.15.0`
- **Gestión de paquetes**: npm workspaces

## Estructura del proyecto

```text
newPos/
├── backend/
│   ├── db/
│   │   └── database.sql                 # Script SQL para crear la BD, tabla users y datos de prueba
│   ├── src/
│   │   ├── controllers/
│   │   │   ├── auth.controller.js       # Controladores de login, register, verify, me y logout
│   │   │   └── users.controllers.js     # Controladores CRUD de usuarios y verificación
│   │   ├── middlewares/
│   │   │   └── limiter.js               # Rate limiting global (omite sonda de Chrome DevTools)
│   │   ├── models/
│   │   │   └── users.models.js          # Consultas SQL para usuarios y tokens de verificación
│   │   ├── routes/
│   │   │   ├── auth.routes.js           # Rutas /api/v1/auth/*
│   │   │   └── users.routes.js          # Rutas /api/v1/users/*
│   │   ├── services/
│   │   │   ├── auth.services.js         # Validación de credenciales, firma y verificación de JWT
│   │   │   └── email.services.js        # Envío de correos de verificación y recuperación
│   │   ├── utils/
│   │   │   └── mailer.js                # Configuración SMTP de Nodemailer (Mailtrap) y sendEmail
│   │   ├── app.js                       # Punto de entrada de Express, middlewares y /health
│   │   ├── config.js                    # Configuración de puerto, BD y secreto JWT
│   │   └── db.js                        # Pool de conexiones MySQL
│   └── package.json
├── frontend/
│   ├── public/                          # Archivos estáticos e imágenes de productos
│   ├── src/
│   │   ├── components/
│   │   │   ├── ThemeToggle.jsx          # Botón de tema claro/oscuro (soporta modo solo icono)
│   │   │   └── UserMenu.jsx             # Menú desplegable de usuario (nombre, email, login/logout)
│   │   ├── context/
│   │   │   ├── AuthProvider.jsx         # Estado global de sesión hidratado con /auth/me
│   │   │   ├── ThemeProvider.jsx        # Persistencia y sincronización del tema claro/oscuro
│   │   │   ├── authContext.js           # Contexto de autenticación
│   │   │   └── themeContext.js          # Contexto de tema
│   │   ├── data/
│   │   │   └── posCatalog.js            # Catálogo, categorías y métodos de pago del POS
│   │   ├── hooks/
│   │   │   ├── useAuth.js               # Hook de acceso al contexto de autenticación
│   │   │   └── useTheme.js              # Hook de acceso al contexto de tema
│   │   ├── pages/
│   │   │   ├── ForgotPasswordPage.jsx   # Solicitud de enlace de recuperación
│   │   │   ├── LoginPage.jsx            # Inicio de sesión y aviso de cuenta confirmada
│   │   │   ├── PosPage.jsx              # Vista principal de cobro, catálogo y carrito (/admin)
│   │   │   ├── RegisterPage.jsx         # Registro de nuevos usuarios conectado a /auth/register
│   │   │   ├── ResetPasswordPage.jsx    # Vista de restablecimiento de contraseña (?token=...)
│   │   │   └── VerifyAccountPage.jsx    # Validación de token y redirección al login
│   │   ├── routes/
│   │   │   ├── AppRouter.jsx            # Definición de rutas públicas y protegidas
│   │   │   └── ProtectedRoute.jsx       # Guardia de sesión para /admin y sus subrutas
│   │   ├── services/
│   │   │   └── auth.service.js          # Cliente fetch para /api/v1/auth/*
│   │   ├── App.jsx
│   │   ├── index.css                    # Tokens de diseño (Tailwind CSS v4)
│   │   └── main.jsx
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   └── vite.config.js                   # Proxy /api -> http://localhost:1234 en desarrollo
├── .gitignore
├── DESIGN.md                            # Guía del sistema de diseño de HidraMax POS
├── README.md
└── package.json                         # Configuración raíz de npm workspaces y scripts
```

## Requisitos previos

- **Node.js** v20.6 o superior (requerido por las banderas nativas `--env-file` y `--watch` usadas en el script `dev` del backend)
- **npm**
- Servidor **MySQL** en ejecución
- Cuenta o credenciales **SMTP** (por ejemplo, **Mailtrap**) para pruebas de envío de correos de verificación

## Instalación y configuración

1. **Instalar dependencias** desde la raíz del repositorio (instala los paquetes de `frontend` y `backend`):

   ```bash
   npm install
   ```

2. **Configurar la base de datos MySQL**:

   Ejecuta el script `backend/db/database.sql` en tu instancia de MySQL. Este script crea la base de datos `pos_db`, la tabla `users` e inserta 5 usuarios de prueba.

   > **Nota:** En `backend/db/database.sql`, la columna `email_verification_token` está definida como `CHAR(64) NOT NULL`; para que el proceso de verificación (`UserModel.verifyUser`) pueda limpiarla tras confirmar el correo, debe permitir `NULL` (`CHAR(64) NULL DEFAULT NULL`).

3. **Configurar variables de entorno del backend**:

   Crea un archivo `.env` dentro de la carpeta `backend/` (`backend/.env`) con las variables de base de datos, clave JWT, URL base para los enlaces de correo y credenciales SMTP:

   ```env
   # Base de datos MySQL
   DB_HOST=localhost
   DB_USERNAME=tu_usuario
   DB_PASSWORD=tu_contraseña
   DB_DATABASE=pos_db

   # Autenticación JWT
   JWT_SECRET_KEY=tu_clave_secreta_jwt

   # URL base del frontend/enlaces de correo
   FRONTEND_URL=http://localhost:5173

   # SMTP (Mailtrap)
   MAILTRAP_HOST=sandbox.smtp.mailtrap.io
   MAILTRAP_PORT=2525
   MAILTRAP_USER=tu_usuario_mailtrap
   MAILTRAP_PASS=tu_password_mailtrap
   ```

   > **Notas:**
   > - El puerto del servidor backend está definido en `backend/src/config.js` (`1234`, con respaldo `3000` en `backend/src/app.js`).
   > - En desarrollo, `frontend/vite.config.js` redirige las peticiones `/api` hacia `http://localhost:1234`, manteniendo cookies `SameSite=Strict` en el mismo origen. Si despliegas el frontend por separado, puedes definir `VITE_API_URL` en `frontend/.env`.

## Ejecución y scripts disponibles

Desde la raíz del monorepo:

- **Iniciar el backend** en modo desarrollo con recarga automática (`http://localhost:1234`):

  ```bash
  npm run back
  ```

- **Iniciar el frontend** con Vite (`http://localhost:5173` por defecto):

  ```bash
  npm run front
  ```

Scripts adicionales del workspace `frontend`:

- `npm run build --workspace=frontend` — Genera el build de producción.
- `npm run preview --workspace=frontend` — Previsualiza el build de producción localmente.
- `npm run lint --workspace=frontend` — Ejecuta ESLint sobre el frontend.

## Endpoints de la API

Base URL por defecto: `http://localhost:1234`

El backend aplica un limitador global (`backend/src/middlewares/limiter.js`) de **100 peticiones cada 15 minutos por IP** (omitiendo `/.well-known/appspecific/com.chrome.devtools*`).

| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| `GET` | `/health` | Verifica el estado del servidor (`mensaje`, `upTimeSeconds`, `timestamp`). |
| `POST` | `/api/v1/auth/register` | Registra un usuario, cifra la contraseña con `bcrypt`, genera token de verificación (hash `SHA-256`, vigencia 5 min) y envía correo de confirmación. |
| `POST` | `/api/v1/auth/login` | Valida credenciales, firma un JWT (`1h`), guarda la cookie `access_token` (`HttpOnly; SameSite=Strict`) y retorna `{ ok, message, user }`. |
| `GET` | `/api/v1/auth/verify?token=<token>` | Valida el token de verificación (hash `SHA-256` y expiración), registra `email_verify_at` y limpia el token. |
| `GET` | `/api/v1/auth/me` | Verifica la cookie `access_token` contra la BD y devuelve `{ ok, user }` (o `401` si no hay sesión válida). |
| `POST` | `/api/v1/auth/logout` | Limpia la cookie `access_token` y devuelve `{ ok, message }`. |
| `GET` | `/api/v1/users` | Obtiene el listado de usuarios (`public_id`, `name`, `email`). |
| `PUT` | `/api/v1/users/:public_id` | Actualiza `name`, `email` y/o `password` de un usuario según su `public_id` (requiere al menos un campo). |

### Ejemplos de petición

**Registrar usuario (`POST /api/v1/auth/register`)**

```json
{
  "name": "Nombre Apellido",
  "email": "correo@ejemplo.com",
  "password": "tu_password"
}
```

**Iniciar sesión (`POST /api/v1/auth/login`)**

```json
{
  "email": "correo@ejemplo.com",
  "password": "tu_password"
}
```

**Verificar correo (`GET /api/v1/auth/verify?token=<token>`)**

```http
GET http://localhost:1234/api/v1/auth/verify?token=TOKEN_ENVIADO_POR_CORREO
```

**Actualizar usuario (`PUT /api/v1/users/:public_id`)**

```json
{
  "name": "Nuevo Nombre",
  "email": "nuevo@ejemplo.com"
}
```

## Rutas del frontend

- `/auth/login` — Inicio de sesión (muestra aviso de cuenta confirmada cuando llega `?verified=true`).
- `/auth/register` — Registro de usuarios conectado a `POST /api/v1/auth/register`.
- `/auth/verify?token=<token>` — Valida el token con `GET /api/v1/auth/verify` y redirige a `/auth/login?verified=true` (o muestra error si el enlace expiró).
- `/auth/forgot-password` — Vista para solicitar enlace de recuperación de contraseña.
- `/auth/reset-password?token=<token>` — Vista para definir nueva contraseña.
- `/admin` *(protegida)* — Punto de venta (`PosPage`) envuelto en `ProtectedRoute`; incluye catálogo, filtros, carrito de cobro, menú de usuario (`UserMenu`) y selector de tema solo icono (`ThemeToggle`).

## Flujo de autenticación y verificación de correo

1. Al registrar un usuario mediante `POST /api/v1/auth/register`, el backend genera un token aleatorio de 32 bytes y guarda su hash `SHA-256` en `email_verification_token` con expiración de 5 minutos (`token_expiration_at`).
2. `EmailService.sendVerificationEmail` envía el correo vía `nodemailer` (Mailtrap) con el enlace de verificación.
3. Cuando el usuario abre `/auth/verify?token=<token>`, el frontend consulta `GET /api/v1/auth/verify?token=<token>` (deduplicado para `StrictMode`); el backend valida el hash y la vigencia, marca `email_verify_at` y limpia el token, y el frontend redirige a `/auth/login?verified=true` con el aviso de cuenta confirmada.
4. Al iniciar sesión en `/auth/login`, el backend emite un JWT firmado con `JWT_SECRET_KEY` dentro de la cookie `access_token` (`HttpOnly`, `SameSite=Strict`, `maxAge` de 1 hora).
5. `AuthProvider` consulta `GET /api/v1/auth/me` al cargar la app para hidratar la sesión y habilitar el acceso a las rutas protegidas bajo `/admin`.

## Esquema de base de datos

Tabla `users` en `pos_db` (definida en `backend/db/database.sql`):

| Columna | Tipo | Restricciones / Notas |
| :--- | :--- | :--- |
| `id` | `INT` | `AUTO_INCREMENT PRIMARY KEY` |
| `public_id` | `VARCHAR(36)` | `UNIQUE NOT NULL` (UUID generado al insertar) |
| `name` | `VARCHAR(150)` | `NOT NULL` |
| `email` | `VARCHAR(60)` | `UNIQUE NOT NULL` |
| `password` | `VARCHAR(60)` | `NOT NULL` (hash generado con `bcrypt`) |
| `email_verification_token` | `CHAR(64)` | Hash `SHA-256` del token (`NOT NULL` en `database.sql`; requiere permitir `NULL` para limpiarlo tras verificar) |
| `token_expiration_at` | `TIMESTAMP` | `NULL DEFAULT NULL` |
| `email_verify_at` | `TIMESTAMP` | `NULL` |
| `registration_date` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` |

## Estado del proyecto y licencia

- **Estado**: En desarrollo activo. El backend cuenta con registro, verificación de correo, inicio/cierre de sesión con JWT, consulta de sesión (`/auth/me`), CRUD de usuarios y rate limiting. El frontend implementa el sistema de diseño `HidraMax POS`, tema claro/oscuro, flujo de autenticación conectado al backend y la interfaz del POS protegida en `/admin`; quedan pendientes el endpoint backend de recuperación de contraseña y la persistencia de ventas/catálogo en base de datos.
- **Licencia**: `ISC` (según `package.json`).
