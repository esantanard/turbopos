# TurboPos (HidraMax POS)

Sistema de Punto de Venta (POS) full-stack organizado en el monorepo `newPos` con **npm workspaces** (`backend` y `frontend`). El backend en Express + MySQL implementa autenticación JWT en cookies `HttpOnly`, validación de peticiones con `Joi` (`validatorMiddleware` + `AuthValidator`), cifrado de contraseñas (`bcrypt`), verificación obligatoria de correo electrónico antes de iniciar sesión, recuperación/restablecimiento de contraseña (`nodemailer` + Mailtrap), manejo centralizado de errores (`AppError` + `error.middleware.js`) y limitación de peticiones (`express-rate-limit`). El frontend en React + Vite + Tailwind CSS v4 ofrece las vistas de autenticación (conectadas a los errores por campo del backend), confirmación de cuenta, recuperación y restablecimiento de contraseña y el punto de venta protegido en `/admin`.

## Tecnologías

- **Backend**: Node.js (ES Modules), Express `5.3.0`, `mysql2` (`3.26.1` con `mysql2/promise`), `jsonwebtoken` (`9.0.3`), `cookie-parser` (`1.4.7`), `bcrypt` (`6.0.0`), `joi` (`18.3.2`), `express-rate-limit` (`8.7.5`), `nodemailer` (`10.6.5`), `node:crypto`
- **Base de datos**: MySQL (`pos_db`)
- **Frontend**: React `19.3.1`, React Router `8.5.4`, Tailwind CSS `4.3.5` (`@tailwindcss/vite`), Vite `8.4.0`, ESLint `10.15.0`
- **Gestión de paquetes**: npm workspaces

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

   Ejecuta el script `backend/db/database.sql` en tu instancia de MySQL. Este script crea la base de datos `pos_db`, la tabla `users` (con `id INT UNSIGNED` e inserta 5 usuarios de prueba) y la tabla `refresh_tokens` (preparada para rotación de tokens de refresco con llave foránea hacia `users(id)`).

   > **Nota:** En `backend/db/database.sql`, la columna `email_verification_token` está definida como `CHAR(64) NOT NULL`; para que los procesos de verificación (`UserModel.verifyUser`) y restablecimiento de contraseña (`UserModel.resetPassword`) puedan limpiarla tras usar el token, debe permitir `NULL` (`CHAR(64) NULL DEFAULT NULL`). Además, `backend/src/models/users.models.js` utiliza los nombres de columna `token_expires_at` y `email_verified_at` (mientras que `backend/db/database.sql` declara actualmente `token_expiration_at` y `email_verify_at`), por lo que conviene alinearlos en MySQL al ejecutar el script.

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

El backend aplica un limitador global (`backend/src/middlewares/limiter.middleware.js`) de **100 peticiones cada 15 minutos por IP** (omitiendo `/.well-known/appspecific/com.chrome.devtools*`).

### Validación de peticiones (`Joi`)

Las rutas `POST /api/v1/auth/login`, `POST /api/v1/auth/register` y `POST /api/v1/auth/recover` validan el `req.body` mediante `validatorMiddleware` (`backend/src/middlewares/validate.middleware.js`, con `abortEarly: false` y `stripUnknown: true`) y los esquemas de `AuthValidator` (`backend/src/validators/auth.validator.js`: `login`, `register` y `forgot`):

- `name`: texto obligatorio de 3 a 50 caracteres (con `trim`).
- `email`: correo válido obligatorio, normalizado con `trim`, en minúsculas y máximo 254 caracteres.
- `password`: entre 8 y 72 caracteres, sin espacios, con al menos una minúscula, una mayúscula, un número y un carácter especial.
- `confirmPassword` *(solo en registro)*: obligatorio y debe coincidir con `password`.

Cuando la validación falla, el backend responde con código HTTP `400` y un objeto `errors` indexado por campo:

```json
{
  "ok": false,
  "errors": {
    "email": "El correo no es válido",
    "password": "Debe incluir al menos un carácter especial"
  }
}
```

### Manejo centralizado de errores

`backend/src/app.js` registra al final de la cadena de middlewares `notFoundHandler` y `errorHandler` (`backend/src/middlewares/error.middleware.js`), junto con la clase `AppError` (`backend/src/utils/appError.js`).

- `errorHandler` normaliza instancias de `AppError`, errores de `Joi`, errores de sintaxis JSON inválido (`INVALID_JSON`), códigos de MySQL (`ER_DUP_ENTRY`, `ER_NO_REFERENCED_ROW_2`, `ECONNREFUSED`) y errores de JWT (`TokenExpiredError`, `JsonWebTokenError`), respondiendo en formato JSON:

  ```json
  {
    "ok": false,
    "message": "Descripción del error",
    "code": "CODIGO_DE_ERROR"
  }
  ```

  Cuando existen errores por campo se incluye la propiedad `errors`, y cuando `NODE_ENV=production` se ocultan los detalles internos de errores no operacionales.
- `notFoundHandler` responde con `code: "ROUTE_NOT_FOUND"` para endpoints no registrados.

### Ejemplos de petición

**Registrar usuario (`POST /api/v1/auth/register`)**

```json
{
  "name": "Nombre Apellido",
  "email": "correo@ejemplo.com",
  "password": "Password1!",
  "confirmPassword": "Password1!"
}
```

**Iniciar sesión (`POST /api/v1/auth/login`)**

```json
{
  "email": "correo@ejemplo.com",
  "password": "Password1!"
}
```

**Verificar correo (`GET /api/v1/auth/verify?token=<token>`)**

```http
GET http://localhost:1234/api/v1/auth/verify?token=TOKEN_ENVIADO_POR_CORREO
```

**Solicitar recuperación de contraseña (`POST /api/v1/auth/recover`)**

```json
{
  "email": "correo@ejemplo.com"
}
```

**Validar token de recuperación (`GET /api/v1/auth/recover?token=<token>`)**

```http
GET http://localhost:1234/api/v1/auth/recover?token=TOKEN_DE_RECUPERACION
```

**Restablecer contraseña (`POST /api/v1/auth/reset-password`)**

```json
{
  "token": "TOKEN_DE_RECUPERACION",
  "password": "nueva_password_segura"
}
```

**Actualizar usuario (`PUT /api/v1/users/:public_id`)**

```json
{
  "name": "Nuevo Nombre",
  "email": "nuevo@ejemplo.com"
}
```

## Rutas del frontend

- `/auth/login` — Inicio de sesión conectado a `POST /api/v1/auth/login`; delega la validación al backend vía `frontend/src/services/auth.service.js` (`postJson` propaga `error.errors`), valida la presencia de `data.user` en la respuesta del servidor antes de guardar la sesión en contexto y muestra errores accesibles por campo (`aria-invalid`, `aria-describedby`, `role="alert"`), además de avisos de confirmación cuando llega `?verified=true` o `?reset=true`.
- `/auth/register` — Registro de usuarios conectado a `POST /api/v1/auth/register` (enviando `confirmPassword` y mostrando errores accesibles por campo desde el backend).
- `/auth/verify?token=<token>` — Valida el token con `GET /api/v1/auth/verify` y redirige a `/auth/login?verified=true` (o muestra error si el enlace expiró).
- `/auth/forgot-password` — Solicita el enlace de recuperación mediante `POST /api/v1/auth/recover`, delegando la validación del correo al backend y mostrando el error accesible en el campo.
- `/auth/reset-password?token=<token>` — Valida el token con `GET /api/v1/auth/recover`, envía la nueva contraseña a `POST /api/v1/auth/reset-password` y redirige a `/auth/login?reset=true` (o muestra error si el enlace no es válido o expiró).
- `/admin` *(protegida)* — Punto de venta (`PosPage`) envuelto en `ProtectedRoute`; incluye catálogo, filtros, carrito de cobro, menú de usuario (`UserMenu`) y selector de tema solo icono (`ThemeToggle`).

## Flujo de autenticación, verificación y recuperación

1. Al registrar un usuario mediante `POST /api/v1/auth/register` (tras pasar `AuthValidator.register`), `AuthService.signup` cifra la contraseña con `bcrypt`, genera un token aleatorio de 32 bytes con `generateToken()` y calcula su hash `SHA-256` con `hashToken()` (`backend/src/utils/functions.js`), guardándolo en `email_verification_token` con expiración de 15 minutos (`token_expires_at`) mediante `UserModel.create`.
2. `EmailService.sendVerificationEmail` envía el correo vía `nodemailer` (Mailtrap) con el enlace de verificación (`/auth/verify?token=...`), indicando una vigencia de 15 minutos.
3. Cuando el usuario abre `/auth/verify?token=<token>`, el frontend consulta `GET /api/v1/auth/verify?token=<token>` (deduplicado para `StrictMode`); el backend calcula el hash con `hashToken()`, valida el token y su vigencia, marca `email_verified_at` y limpia el token, y el frontend redirige a `/auth/login?verified=true` con el aviso de cuenta confirmada.
4. Para recuperar el acceso desde `/auth/forgot-password`, el frontend envía el correo a `POST /api/v1/auth/recover` (validado por `AuthValidator.forgot`); `AuthService.requestPasswordReset` genera un token de 32 bytes con hash `SHA-256` y vigencia de 15 minutos en `email_verification_token` / `token_expires_at`, y `EmailService.sendRecoverAccess` envía el enlace hacia `/auth/reset-password?token=<token>` indicando expiración de 15 minutos.
5. Al abrir `/auth/reset-password?token=<token>`, `ResetPasswordPage` valida previamente el token contra `GET /api/v1/auth/recover?token=<token>` (con deduplicación en vuelo para `StrictMode`). Si el token es válido, envía la nueva contraseña a `POST /api/v1/auth/reset-password`, donde `AuthService.resetPassword` vuelve a aplicar `hashToken()`, cifra la nueva contraseña con `bcrypt`, limpia el token en la BD y el frontend redirige a `/auth/login?reset=true` con el aviso de contraseña restablecida.
6. Al iniciar sesión en `/auth/login` (validado por `AuthValidator.login`), `AuthService.login` verifica las credenciales y exige que la cuenta tenga `email_verified_at` distinto de `null` (si las credenciales son inválidas o la cuenta no está verificada, `AuthController.login` lanza un `AppError` con estado `400`). Si todo es válido, el backend emite un JWT firmado con `JWT_SECRET_KEY` dentro de la cookie `access_token` (`HttpOnly`, `SameSite=Strict`, `maxAge` de 1 hora).
7. `AuthProvider` consulta `GET /api/v1/auth/me` al cargar la app (verificando la sesión mediante `AuthService.verifyJwtToken`) para hidratar la sesión y habilitar el acceso a las rutas protegidas bajo `/admin`.

## Estado del proyecto y licencia

- **Estado**: En desarrollo activo. El backend cuenta con registro, validación de peticiones con Joi (`login`, `register`, `recover`), verificación de correo obligatoria para iniciar sesión, recuperación y restablecimiento de contraseña, inicio/cierre de sesión con JWT, consulta de sesión (`/auth/me`), manejo centralizado de errores (`AppError` y `error.middleware.js`), esquema SQL base para `refresh_tokens`, CRUD de usuarios y rate limiting. El frontend implementa el sistema de diseño `HidraMax POS`, tema claro/oscuro, el flujo completo de autenticación y recuperación conectado a las validaciones por campo del backend y la interfaz del POS protegida en `/admin`; queda pendiente implementar la rotación de refresh tokens y la persistencia de ventas y catálogo en base de datos.
- **Licencia**: `ISC` (según `package.json`).