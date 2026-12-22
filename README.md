# TurboPOS

Sistema de Punto de Venta (POS) full-stack organizado en el repositorio `newPos` con **npm workspaces** (`backend` y `frontend`), además de una aplicación móvil independiente en `mobile/` (Expo / React Native). El backend en Express + MySQL implementa autenticación dual: cookies `HttpOnly` para web y tokens `Bearer` en JSON para clientes móviles (`X-Client-Platform: mobile` + `AuthMiddleware`), rotación de *refresh tokens* con detección de reuso por familia de sesión, cabeceras de seguridad HTTP con `helmet`, soporte CORS (`cors`), validación de peticiones con `Joi` (`validatorMiddleware` + `AuthValidator`), cifrado de contraseñas (`bcrypt`), verificación obligatoria de correo electrónico antes de iniciar sesión (con reenvío de enlace por `token` o `email`, respuesta neutra antienumeración y *cooldown* de 60 segundos), recuperación/restablecimiento de contraseña (`nodemailer` + Mailtrap, también con *cooldown* de 60 segundos), manejo centralizado de errores (`AppError` + `error.middleware.js`), limitación de peticiones (`express-rate-limit`) con separación por dispositivo móvil (`X-Device-Id`), esquema MySQL preparado para arquitectura multi-tenant (`tenants`) y control de acceso basado en roles (RBAC: `roles`, `permissions`, `users_roles`, `roles_permissions`), y suite de 148 pruebas automatizadas con Vitest + Supertest. El frontend web en React + Vite + Tailwind CSS v4 ofrece las vistas de autenticación (conectadas a los errores por campo del backend), confirmación de cuenta y reenvío de verificación por correo, recuperación y restablecimiento de contraseña y el punto de venta táctil rediseñado en `/admin` (Cobro, Resumen y Cierre de caja). La app móvil en `mobile/` replica los flujos de autenticación y el POS táctil con Expo Router, Zustand y almacenamiento seguro de tokens.

## Tecnologías

- **Backend**: Node.js (ES Modules), Express `5.3.0`, `mysql2` (`3.26.1` con `mysql2/promise`), `jsonwebtoken` (`9.0.3`), `cookie-parser` (`1.4.7`), `cors` (`^2.8.6`), `helmet` (`^9.0.0`), `bcrypt` (`6.0.0`), `joi` (`18.3.2`), `express-rate-limit` (`8.7.5`), `nodemailer` (`10.6.5`), `node:crypto`
- **Testing (Backend)**: Vitest `5.1.2`, Supertest `7.3.2`
- **Base de datos**: MySQL (`pos_db`)
- **Frontend (Web)**: React `19.3.1`, React Router `8.5.4`, Tailwind CSS `4.3.5` (`@tailwindcss/vite`), Vite `8.4.0`, ESLint `10.15.0`
- **Mobile**: Expo (`~58.1.4`), React Native (`0.88.2`), React (`19.3.0`), Expo Router, Expo SecureStore, Zustand, Axios, `react-native-svg`, `@expo/vector-icons`
- **Gestión de paquetes**: npm workspaces (`frontend` y `backend`) y paquete independiente en `mobile/`

## Requisitos previos

- **Node.js** `>=20.6.0` (requerido por `engines` en `package.json` y por las banderas nativas `--env-file` y `--watch` usadas en el script `dev` del backend)
- **npm** `>=10.0.0`
- Servidor **MySQL** en ejecución
- Cuenta o credenciales **SMTP** (por ejemplo, **Mailtrap**) para pruebas de envío de correos de verificación
- *(Opcional, para la app móvil)* **Expo Go**, emulador **Android** o simulador **iOS**

## Instalación y configuración

1. **Instalar dependencias**:

   Desde la raíz del repositorio (instala los paquetes de `frontend` y `backend`):

   ```bash
   npm install
   ```

   Si vas a ejecutar la aplicación móvil (`mobile/`), instala también sus dependencias de forma independiente:

   ```bash
   npm --prefix mobile install
   ```

2. **Configurar la base de datos MySQL**:

   Ejecuta el script `backend/db/database.sql` en tu instancia de MySQL. Este script crea la base de datos `pos_db` y las siguientes tablas:

   - **`tenants`**: soporte multi-tenant (`public_id`, `slug`, `legal_name`, `tax_id`, `currency`, `tax_rate`, `owner_user_id`, `plan`, `status`, `trial_ends_at`, `deleted_at`).
   - **`users`**: usuarios del sistema (`id INT UNSIGNED`, `tenant_id` con llave foránea hacia `tenants(id)` y `ON DELETE CASCADE`, `email_verification_token CHAR(64) NULL`, `token_expires_at`, `token_sent_at` para el *cooldown* de envío de correos, `email_verified_at` y 5 usuarios de prueba).
   - **`refresh_tokens`**: tokens de refresco preparados para rotación (con `revoked_at`, `family_id`, `replaced_by_id` y llave foránea hacia `users(id)` con `ON DELETE CASCADE`).
   - **Tablas RBAC**: `roles` (por tenant o de sistema con `is_system`), `permissions`, `users_roles` y `roles_permissions`.

3. **Configurar variables de entorno del backend**:

   Crea un archivo `.env` dentro de la carpeta `backend/` (`backend/.env`) —puedes usar `backend/.env.example` como plantilla— con las variables de entorno del servidor, base de datos, clave JWT, URL base para los enlaces de correo y credenciales SMTP:

   ```env
   # Entorno y puerto (opcional; por defecto 1234 en config.js)
   PORT=1234

   # Base de datos MySQL
   DB_HOST=localhost
   DB_USERNAME=tu_usuario
   DB_PASSWORD=tu_contraseña
   DB_DATABASE=pos_db

   # Autenticación JWT (obligatoria, mínimo 32 caracteres)
   JWT_SECRET_KEY=tu_clave_secreta_jwt_de_al_menos_32_caracteres

   # URL base del frontend/enlaces de correo
   FRONTEND_URL=http://localhost:5173

   # Orígenes CORS adicionales separados por comas (opcional)
   # CORS_ORIGINS=https://app.ejemplo.com,https://admin.ejemplo.com

   # SMTP (Mailtrap)
   MAILTRAP_HOST=sandbox.smtp.mailtrap.io
   MAILTRAP_PORT=2525
   MAILTRAP_USER=tu_usuario_mailtrap
   MAILTRAP_PASS=tu_password_mailtrap
   ```

   > **Notas:**
   > - `backend/src/config.js` valida al arrancar que `JWT_SECRET_KEY` esté definida y tenga al menos **32 caracteres**.
   > - En entornos distintos de producción (`NODE_ENV !== 'production'`), `backend/src/config.js` y `backend/src/app.js` permiten automáticamente orígenes locales y de red LAN (`http://localhost:5173`, `http://localhost:8081`, `http://127.0.0.1:8081` y patrones `192.168.x.x` / `172.16-31.x.x`) además de `FRONTEND_URL` y `CORS_ORIGINS`.
   > - El puerto del servidor backend está definido en `backend/src/config.js` (`1234`, con respaldo `3000` en `backend/src/server.js`). `backend/src/app.js` exporta `createApp()` y `app` sin efectos secundarios, mientras que `backend/src/server.js` inicia la limpieza periódica de *refresh tokens* (`startRefreshTokenCleanup()`) y levanta el servidor HTTP.
   > - En desarrollo, `frontend/vite.config.js` redirige las peticiones `/api` hacia `http://localhost:1234`, manteniendo cookies `SameSite=Strict` en el mismo origen. Si despliegas el frontend por separado, puedes definir `VITE_API_URL` en `frontend/.env`.

4. *(Opcional)* **Configurar variables de entorno de la app móvil**:

   Crea un archivo `.env` dentro de `mobile/` (`mobile/.env`) a partir de `mobile/.env.example`:

   ```env
   EXPO_PUBLIC_API_URL=http://localhost:1234
   ```

   > Si no se define `EXPO_PUBLIC_API_URL`, `mobile/services/api.js` resuelve automáticamente la URL del backend hacia `http://10.0.2.2:1234` en emulador Android, `http://localhost:1234` en simulador iOS/Web, y la IP LAN obtenida de `hostUri` cuando se ejecuta en un dispositivo físico con Expo Go.

## Ejecución y scripts disponibles

Desde la raíz del monorepo:

- **Iniciar el backend** en modo desarrollo con recarga automática (`http://localhost:1234`):

  ```bash
  npm run back
  ```

- **Iniciar el frontend web** con Vite (`http://localhost:5173` por defecto):

  ```bash
  npm run front
  ```

- **Iniciar la aplicación móvil** (Expo):

  ```bash
  npm run mobile
  npm run mobile:android
  npm run mobile:ios
  npm run mobile:web
  ```

- **Ejecutar pruebas**:

  ```bash
  npm run test             # Ejecuta los tests de todos los workspaces
  npm run test:back        # Ejecuta la suite del backend (vitest run)
  npm run test:back:watch  # Ejecuta Vitest en modo observación
  ```

- **Lint, build y verificación completa**:

  ```bash
  npm run lint             # Ejecuta lint en los workspaces que lo definan
  npm run lint:front       # Ejecuta ESLint sobre el frontend web
  npm run build            # Ejecuta build en los workspaces que lo definan
  npm run build:front      # Genera el build de producción del frontend web
  npm run preview:front    # Previsualiza el build del frontend web localmente
  npm run check            # Ejecuta lint, test y build en secuencia
  ```

## Pruebas (Backend)

El backend cuenta con una suite autocontenida con **Vitest + Supertest** (no requiere un servidor MySQL en ejecución ni SMTP externo: utiliza las implementaciones reales de Express, Joi, `bcrypt`, `jsonwebtoken` y `node:crypto`, aislando únicamente los bordes de base de datos y envío de correos mediante *fakes* en memoria y *stubs*):

- **`backend/tests/unit/`** (13 archivos): pruebas unitarias para `config.js` (incluyendo `corsOrigins`), utilidades (`AppError`, `generateToken`, `generateRefreshToken`, `hashToken`), `AuthValidator` (incluyendo `.xor('token', 'email')` en `resendVerification`), middlewares (`validatorMiddleware`, `errorHandler`, `notFoundHandler`, `auth.middleware.test.js` y `limiter.middleware.test.js`), servicios (`AuthService`, `EmailService`, `refreshTokenCleanUp`, incluyendo *cooldown* de 60 segundos y reenvío por `email` o `token`) y modelos (`UserModel`, `RefreshTokensModel`, incluyendo la máquina de estados transaccional de `rotate` con la columna `revoked_at`).
- **`backend/tests/integration/`** (3 archivos): pruebas HTTP con Supertest para `/health`, cabeceras de seguridad de `helmet`, configuración CORS y manejo de errores globales (`health.test.js`), ciclo completo de autenticación web y móvil (`X-Client-Platform: mobile`, tokens `Bearer`, refresh y logout móvil), reenvío de verificación con respuesta neutra y rotación de *refresh tokens* (`auth.integration.test.js`), y limitación de peticiones con límite global de 120 y claves por dispositivo móvil (`rateLimit.test.js`).
- **Total actual**: 16 archivos de prueba (148 tests).

Para ejecutar un archivo de prueba puntual durante el desarrollo:

```bash
npx --workspace=backend vitest run tests/integration/auth.integration.test.js
```

## Endpoints de la API

Base URL por defecto: `http://localhost:1234`

`backend/src/app.js` configura `trust proxy` en `1`, registra `helmet()` como middleware global para añadir cabeceras de seguridad HTTP y habilita `cors()` con `credentials: true`, métodos `GET`, `POST`, `PATCH`, `PUT`, `DELETE`, `OPTIONS`, y cabeceras permitidas `Content-Type`, `Authorization`, `X-Client-Platform` y `X-Device-Id`.

El backend aplica dos niveles de *rate limiting* (`backend/src/middlewares/limiter.middleware.js`, ambos con código `TOO_MANY_REQUESTS`, omitiendo `/.well-known/appspecific/com.chrome.devtools` y desactivados en `NODE_ENV=test` salvo que `ENABLE_RATE_LIMIT_IN_TEST=true`):

- **Limitador global**: **120 peticiones cada 15 minutos**. Mediante `getMobileAwareKey`, separa la cuota por IP y dispositivo (`<ip>:dev:<X-Device-Id>`) cuando la petición incluye `X-Client-Platform: mobile` y un `X-Device-Id` válido (entre 8 y 64 caracteres alfanuméricos, `_` o `-`); en caso contrario, agrupa por IP.
- **Limitadores específicos de autenticación (`AuthLimiter`)**: **5 peticiones cada 15 minutos por IP** en `POST /api/v1/auth/login`, `POST /api/v1/auth/register`, `POST /api/v1/auth/resend-verification`, `POST /api/v1/auth/recover` y `POST /api/v1/auth/reset-password`.

### Soporte dual web y móvil

El backend soporta clientes web (cookies `HttpOnly`, `SameSite=Strict`) y clientes móviles (`X-Client-Platform: mobile`, tokens `Bearer`):

- `POST /api/v1/auth/login`: si recibe `X-Client-Platform: mobile`, responde con `Cache-Control: no-store` devolviendo `access_token` y `refresh_token` en el cuerpo JSON en lugar de establecer cookies.
- `GET /api/v1/auth/me`: protegido por `AuthMiddleware` (`backend/src/middlewares/auth.middleware.js`), que acepta la cookie `access_token` o la cabecera `Authorization: Bearer <token>`.
- `POST /api/v1/auth/refresh-token`: en clientes móviles acepta el *refresh token* desde `Authorization: Bearer <refreshToken>`, `refresh_token`/`refreshToken` en el cuerpo JSON o cookie, y devuelve el nuevo par `access_token`/`refresh_token` en JSON; en web prioriza la cookie `refresh_token` (con respaldo `Bearer`) y actualiza las cookies.
- `POST /api/v1/auth/logout`: acepta el *refresh token* desde la cookie `refresh_token`, la cabecera `Authorization: Bearer <refreshToken>` o `refreshToken` en el cuerpo JSON, revocándolo en la base de datos y limpiando las cookies.

### Validación de peticiones (`Joi`)

`validatorMiddleware(schema, source)` (`backend/src/middlewares/validate.middleware.js`, con `abortEarly: false` y `stripUnknown: true`) valida `req.body` por defecto o `req.query` cuando `source = "query"` (guardando el resultado saneado en `req.validatedQuery`). Se aplica con los 7 esquemas de `AuthValidator` (`backend/src/validators/auth.validator.js`): `login`, `register`, `verify` (`query`), `resendVerification`, `verifyRecoverToken` (`query`), `forgot` y `reset`:

- `name`: texto obligatorio de 3 a 50 caracteres (con `trim`).
- `email`: correo válido obligatorio, normalizado con `trim`, en minúsculas y máximo 254 caracteres.
- `password`: entre 8 y 72 caracteres, sin espacios, con al menos una minúscula, una mayúscula, un número y un carácter especial.
- `confirmPassword` *(en `register` y `reset`)*: obligatorio y debe coincidir con `password`.
- `token` *(en `verify`, `verifyRecoverToken` y `reset`)*: cadena hexadecimal obligatoria de exactamente 64 caracteres.
- `resendVerification`: acepta exactamente uno entre `token` (cadena hexadecimal de 64 caracteres) o `email` (`.xor('token', 'email')`), respondiendo siempre `200` con un mensaje neutro para evitar enumeración de usuarios.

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

**Estado del servidor (`GET /health`)**

```http
GET http://localhost:1234/health
```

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
GET http://localhost:1234/api/v1/auth/verify?token=TOKEN_HEX_DE_64_CARACTERES
```

**Reenviar verificación (`POST /api/v1/auth/resend-verification`)**

Acepta `token` **o** `email` (mutuamente excluyentes):

```json
{
  "token": "TOKEN_HEX_DE_64_CARACTERES"
}
```

o:

```json
{
  "email": "correo@ejemplo.com"
}
```

**Consultar sesión actual (`GET /api/v1/auth/me`)**

```http
GET http://localhost:1234/api/v1/auth/me
```

**Rotar token de sesión (`POST /api/v1/auth/refresh-token`)**

```http
POST http://localhost:1234/api/v1/auth/refresh-token
```

**Cerrar sesión (`POST /api/v1/auth/logout`)**

```http
POST http://localhost:1234/api/v1/auth/logout
```

**Solicitar recuperación de contraseña (`POST /api/v1/auth/recover`)**

```json
{
  "email": "correo@ejemplo.com"
}
```

**Validar token de recuperación (`GET /api/v1/auth/recover?token=<token>`)**

```http
GET http://localhost:1234/api/v1/auth/recover?token=TOKEN_HEX_DE_64_CARACTERES
```

**Restablecer contraseña (`POST /api/v1/auth/reset-password`)**

```json
{
  "token": "TOKEN_HEX_DE_64_CARACTERES",
  "password": "NewPassword1!",
  "confirmPassword": "NewPassword1!"
}
```

**Actualizar usuario (`PUT /api/v1/users/:public_id`)**

```json
{
  "name": "Nuevo Nombre",
  "email": "nuevo@ejemplo.com"
}
```

## Rutas del frontend (Web)

Las vistas de autenticación comparten el componente reutilizable `Logo` (`frontend/src/components/Logo.jsx`, marca `TurboPOS`).

- `/auth/login` — Inicio de sesión conectado a `POST /api/v1/auth/login`; delega la validación al backend vía `frontend/src/services/auth.service.js` (`postJson` propaga `error.errors` y `error.code`), valida la presencia de `data.user` en la respuesta del servidor antes de guardar la sesión en contexto y muestra errores accesibles por campo (`aria-invalid`, `aria-describedby`, `role="alert"`), avisos de confirmación cuando llega `?verified=true` o `?reset=true`, y un enlace directo a `/auth/verify` (pasando el correo en `location.state`) cuando el servidor devuelve `EMAIL_NOT_VERIFIED`.
- `/auth/register` — Registro de usuarios conectado a `POST /api/v1/auth/register` (enviando `confirmPassword`, mostrando errores accesibles por campo desde el backend y ofreciendo tras el registro un enlace directo a `/auth/verify` con el correo en `location.state` para reenviar la confirmación).
- `/auth/verify` y `/auth/verify?token=<token>` — Soporta dos modos: con `token`, valida el enlace mediante `GET /api/v1/auth/verify` y redirige a `/auth/login?verified=true` (o permite reenviar por `token` e ir al formulario por correo si el enlace expiró); sin `token`, muestra un formulario para solicitar el reenvío de verificación por correo (prellenado cuando llega desde login o registro).
- `/auth/forgot-password` — Solicita el enlace de recuperación mediante `POST /api/v1/auth/recover`, delegando la validación del correo al backend y mostrando el error accesible en el campo.
- `/auth/reset-password?token=<token>` — Valida el token con `GET /api/v1/auth/recover`, envía la nueva contraseña a `POST /api/v1/auth/reset-password` y redirige a `/auth/login?reset=true` (o muestra error si el enlace no es válido o expiró).
- `/admin` *(protegida)* — Punto de venta táctil rediseñado (`PosPage.jsx` + `frontend/src/components/pos/`) envuelto en `ProtectedRoute`. Cuenta con navegación segmentada en tres vistas, cabecera compartida con estado del turno, `UserMenu` y selector de tema solo icono (`ThemeToggle`), además del teclado numérico táctil compartido (`TactileNumpad.jsx`):
  - **Cobro** (`CobroView.jsx`, `BeverageArtwork.jsx`): pantalla dividida catálogo/ticket con filtros por categoría, búsqueda, métodos de pago (`Efectivo`, `Tarjeta`, `Transferencia`), sugerencias de billetes y cálculo de cambio.
  - **Resumen** (`ResumenView.jsx`, `TicketDetailDrawer.jsx`): indicadores KPI del turno, historial de tickets filtrable, panel lateral de detalle/reimpresión/anulación, ranking de productos más vendidos y reposición rápida de stock bajo.
  - **Cierre de caja** (`CierreView.jsx`): arqueo de efectivo por denominación o monto directo, verificación de lotes digitales, cálculo en vivo de sobrante/faltante y confirmación de cierre en dos toques.

## Aplicación móvil (`mobile/`)

La carpeta `mobile/` contiene una aplicación **Expo / React Native** independiente que consume el mismo backend de TurboPOS:

- **Navegación y *deep links*** (**Expo Router**, esquema `turbopos://`):
  - Pantallas de autenticación: `/login`, `/register`, `/verify`, `/auth/verify`, `/forgot-password`, `/reset-password` y `/auth/reset-password`.
  - Pestañas protegidas en `/(tabs)`: **Cobro**, **Ticket** (con insignia del total de piezas), **Resumen** y **Cierre**, junto con los componentes compartidos `TactileNumpad`, `TicketDetailModal`, `ThemeProvider` (tema claro/oscuro persistido) y `ToastBanner`.
- **Cliente HTTP y sesión** (`mobile/services/api.js` + `mobile/utils/tokens.js`): utiliza Axios enviando `X-Client-Platform: mobile` y un `X-Device-Id` persistente, almacena los tokens con `expo-secure-store` (con respaldo en `localStorage` en web) y realiza renovación automática *single-flight* ante respuestas `401`.
- **Estado global**: gestionado con **Zustand** mediante `useAuthStore` (hidratación, inicio y cierre de sesión) y `usePosStore` (catálogo, ticket, historial y arqueo de caja).

## Flujo de autenticación, verificación y recuperación

1. Al registrar un usuario mediante `POST /api/v1/auth/register` (tras pasar `AuthValidator.register`), `AuthService.signup` cifra la contraseña con `bcrypt`, genera un token aleatorio de 32 bytes con `generateToken()` y calcula su hash `SHA-256` con `hashToken()` (`backend/src/utils/functions.js`), guardándolo en `email_verification_token` con expiración de 15 minutos (`token_expires_at`) y registrando `token_sent_at = NOW()` mediante `UserModel.create`.
2. `EmailService.sendVerificationEmail` envía el correo vía `nodemailer` (Mailtrap) con el enlace de verificación (`/auth/verify?token=...`), indicando una vigencia de 15 minutos. Si el enlace caduca o necesita reenviarse, `POST /api/v1/auth/resend-verification` acepta `token` o `email`, aplica un *cooldown* de 60 segundos (`EMAIL_RESEND_TOKEN_COOLDOWN = 60` en `UserModel.saveVerificationTokenWithCooldown`) para usuarios aún no verificados y responde siempre `200` con un mensaje neutro para evitar enumeración de usuarios.
3. Cuando el usuario abre `/auth/verify?token=<token>`, el frontend consulta `GET /api/v1/auth/verify?token=<token>` (deduplicado para `StrictMode`); el backend valida el formato con `AuthValidator.verify`, calcula el hash con `hashToken()`, verifica el token y su vigencia, marca `email_verified_at` y limpia el token, y el frontend redirige a `/auth/login?verified=true` con el aviso de cuenta confirmada.
4. Para recuperar el acceso desde `/auth/forgot-password`, el frontend envía el correo a `POST /api/v1/auth/recover` (validado por `AuthValidator.forgot`); `AuthService.requestPasswordReset` genera un token de 32 bytes con hash `SHA-256` y vigencia de 15 minutos en `email_verification_token` / `token_expires_at`, aplica un *cooldown* de 60 segundos mediante `UserModel.savePasswordResetWithCooldown`, y `EmailService.sendRecoverAccess` envía el enlace hacia `/auth/reset-password?token=<token>` indicando expiración de 15 minutos (respondiendo siempre `200` con un mensaje genérico para evitar enumeración de usuarios).
5. Al abrir `/auth/reset-password?token=<token>`, `ResetPasswordPage` valida previamente el token contra `GET /api/v1/auth/recover?token=<token>` (`AuthValidator.verifyRecoverToken`). Si el token es válido, envía la nueva contraseña y su confirmación a `POST /api/v1/auth/reset-password` (`AuthValidator.reset`), donde `AuthService.resetPassword` vuelve a aplicar `hashToken()`, cifra la nueva contraseña con `bcrypt`, limpia el token en la BD, revoca todos los *refresh tokens* activos del usuario (`RefreshTokensModel.revokeAllForUser`), limpia las cookies de sesión y el frontend redirige a `/auth/login?reset=true`.
6. Al iniciar sesión en `POST /api/v1/auth/login` (validado por `AuthValidator.login`), `AuthService.login` verifica las credenciales (`401` si son inválidas) y exige que la cuenta tenga `email_verified_at` distinto de `null` (`403` con código `EMAIL_NOT_VERIFIED` si no está verificada). Si todo es válido:
   - **Web**: el backend emite dos cookies `HttpOnly`, `SameSite=Strict`: `access_token` (`Path=/`, `maxAge` de 15 minutos, JWT `HS256` firmado con `JWT_SECRET_KEY`) y `refresh_token` (`Path=/api/v1/auth/`, `maxAge` de 30 días, cuyo hash `SHA-256` y `family_id` se persisten en `refresh_tokens`).
   - **Móvil (`X-Client-Platform: mobile`)**: responde con `Cache-Control: no-store` devolviendo `access_token` y `refresh_token` en el JSON, que la app guarda de forma segura con `expo-secure-store`.
7. Para hidratar la sesión y proteger las rutas bajo `/admin` (web) o `/(tabs)` (móvil), el cliente consulta `GET /api/v1/auth/me` (`Cache-Control: no-store`), protegido por `AuthMiddleware`, que extrae y verifica el JWT mediante `AuthService.verifyJwtToken` desde la cookie `access_token` o desde `Authorization: Bearer <token>`.
8. Para renovar la sesión, `POST /api/v1/auth/refresh-token` (`Cache-Control: no-store`) toma el *refresh token* desde la cookie (prioritario en web) o desde `Authorization: Bearer` / cuerpo JSON (en móvil), y ejecuta una rotación transaccional (`SELECT ... FOR UPDATE` en `RefreshTokensModel.rotate`, registrando la revocación en la columna `revoked_at`): emite un nuevo par `access_token`/`refresh_token` (en cookies para web o en JSON para móvil), tolera colisiones concurrentes dentro de una ventana de gracia de 15 segundos (`409 REFRESH_RACE`), y ante un reuso fuera de esa ventana (`401 REFRESH_TOKEN_REUSED`) revoca toda la familia (`family_id`) y limpia las cookies en web. Al cerrar sesión (`POST /api/v1/auth/logout`), se revoca el *refresh token* recibido por cookie, cabecera `Authorization: Bearer` o `refreshToken` en el cuerpo JSON y se limpian ambas cookies; además, `backend/src/server.js` programa una limpieza periódica cada 24 horas (`startRefreshTokenCleanup`) para eliminar tokens expirados o revocados con más de 7 días.

## Estado del proyecto y licencia

- **Estado**: En desarrollo activo. El backend cuenta con registro, validación completa con Joi (`login`, `register`, `verify`, `resendVerification` con `.xor('token', 'email')`, `verifyRecoverToken`, `forgot`, `reset`), verificación de correo obligatoria y reenvío por `token` o `email` con respuesta neutra y *cooldown* de 60 segundos, recuperación y restablecimiento de contraseña (con *cooldown* de 60 segundos), autenticación dual web/móvil (`AuthMiddleware` + cookies `HttpOnly` / tokens `Bearer`), soporte CORS, rotación transaccional de *refresh tokens* (`revoked_at`) con detección de reuso y limpieza periódica, consulta de sesión (`/auth/me`), cabeceras de seguridad con `helmet`, manejo centralizado de errores (`AppError` y `error.middleware.js`), rate limiting global de 120 req/15 min con separación por dispositivo móvil y límites específicos por endpoint de auth, plantilla `backend/.env.example`, esquema SQL multi-tenant (`tenants`) y RBAC (`roles`, `permissions`, `users_roles`, `roles_permissions`), rutas base de usuarios y una suite de **148 pruebas automatizadas** con Vitest + Supertest (16 archivos). El frontend web implementa el sistema de diseño `TurboPOS`, tema claro/oscuro, el componente reutilizable `Logo`, el flujo completo de autenticación y recuperación conectado a las validaciones por campo del backend, formulario de reenvío de verificación por correo en `/auth/verify`, y el POS táctil rediseñado protegido en `/admin` (Cobro, Resumen y Cierre de caja). Además, el repositorio incluye la nueva aplicación móvil Expo / React Native en `mobile/` con Expo Router, Zustand, almacenamiento seguro de tokens y flujos de autenticación y POS. Queda pendiente integrar la lógica de multi-tenancy y RBAC en el backend, añadir pruebas de integración contra una instancia real de MySQL y la persistencia de catálogo, ventas y cortes de caja en base de datos.
- **Licencia**: `ISC` (según `package.json`).