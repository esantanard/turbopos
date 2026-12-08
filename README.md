# newPos

Sistema de Punto de Venta (POS) full-stack organizado como monorepo con **npm workspaces** (`backend` y `frontend`). Actualmente se encuentra en desarrollo inicial con la estructura base del servidor Express, conexión a MySQL, operaciones iniciales sobre usuarios y plantilla frontend en React + Vite.

## Tecnologías

- **Backend**: Node.js (ES Modules), Express `5.3.0`, `mysql2` (`3.26.1` con `mysql2/promise`)
- **Base de datos**: MySQL (`pos_db`)
- **Frontend**: React `19.3.1`, Vite `8.4.0`, ESLint `10.15.0`
- **Gestión de paquetes**: npm workspaces

## Estructura del proyecto

```text
newPos/
├── backend/
│   ├── db/
│   │   └── database.sql              # Script SQL para crear la BD, tabla users y datos de prueba
│   ├── src/
│   │   ├── controllers/
│   │   │   └── users.controllers.js  # Lógica de controladores para usuarios
│   │   ├── models/
│   │   │   └── users.models.js       # Consultas SQL para usuarios
│   │   ├── routes/
│   │   │   └── users.routes.js       # Definición de rutas /users
│   │   ├── app.js                    # Punto de entrada de Express y ruta /health
│   │   ├── config.js                 # Configuración de puerto y variables de BD
│   │   └── db.js                     # Pool de conexiones MySQL
│   └── package.json
├── frontend/
│   ├── public/                       # Archivos estáticos públicos
│   ├── src/                          # Código fuente React (App.jsx, main.jsx, CSS, assets)
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── package.json                      # Configuración raíz de npm workspaces y scripts
```

## Requisitos previos

- **Node.js** v20.6 o superior (requerido por las banderas nativas `--env-file` y `--watch` usadas en el script `dev` del backend)
- **npm**
- Servidor **MySQL** en ejecución

## Instalación y configuración

1. **Instalar dependencias** desde la raíz del repositorio (instala los paquetes de `frontend` y `backend`):

   ```bash
   npm install
   ```

2. **Configurar la base de datos MySQL**:

   Ejecuta el script `backend/db/database.sql` en tu instancia de MySQL. Este script crea la base de datos `pos_db`, la tabla `users` e inserta 5 usuarios de prueba.

3. **Configurar variables de entorno del backend**:

   Crea un archivo `.env` dentro de la carpeta `backend/` (`backend/.env`) con las credenciales de conexión usadas por `backend/src/config.js`:

   ```env
   DB_HOST=localhost
   DB_USERNAME=tu_usuario
   DB_PASSWORD=tu_contraseña
   DB_DATABASE=pos_db
   ```

   > **Nota:** El puerto del servidor backend está definido en `backend/src/config.js` (`1234`, con respaldo `3000` en `backend/src/app.js`).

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

| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| `GET` | `/health` | Verifica el estado del servidor (`mensaje`, `upTimeSeconds`, `timestamp`). |
| `GET` | `/users` | Obtiene el listado completo de usuarios. |
| `POST` | `/users` | Crea un nuevo usuario verificando si el `email` ya existe. |
| `PUT` | `/users/:public_id` | Actualiza `name`, `email` y/o `password` de un usuario según su `public_id` (requiere enviar al menos un campo). |
| `DELETE` | `/users/:id` | Endpoint provisional (actualmente responde `"Eliminando usuario"`, pendiente de implementar en base de datos). |

### Ejemplos de petición (JSON)

**Crear usuario (`POST /users`)**

```json
{
  "name": "Nombre Apellido",
  "email": "correo@ejemplo.com",
  "password": "tu_password"
}
```

**Actualizar usuario (`PUT /users/:public_id`)**

```json
{
  "name": "Nuevo Nombre",
  "email": "nuevo@ejemplo.com"
}
```

## Esquema de base de datos

Tabla `users` en `pos_db` (definida en `backend/db/database.sql`):

| Columna | Tipo | Restricciones / Valor por defecto |
| :--- | :--- | :--- |
| `id` | `INT` | `AUTO_INCREMENT PRIMARY KEY` |
| `public_id` | `VARCHAR(36)` | `UNIQUE NOT NULL` (UUID generado al insertar) |
| `name` | `VARCHAR(255)` | `NOT NULL` |
| `email` | `VARCHAR(60)` | `UNIQUE NOT NULL` |
| `password` | `VARCHAR(60)` | `NOT NULL` |
| `email_verify_at` | `TIMESTAMP` | `DEFAULT NULL` |
| `registration_date` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` |

## Estado del proyecto y licencia

- **Estado**: En desarrollo inicial. El frontend muestra la vista base (`Hola mundo`) y el endpoint `DELETE /users/:id` está pendiente de implementación completa en el backend.
- **Licencia**: `ISC` (según `package.json`).
