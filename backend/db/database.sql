CREATE DATABASE IF NOT EXISTS pos_db;

USE pos_db;

CREATE TABLE tenants(
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    public_id CHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    legal_name VARCHAR(255) NULL,
    slug VARCHAR(100) NOT NULL,
    tax_id VARCHAR(30) NULL,
    phone VARCHAR(30) NULL,
    address VARCHAR(255) NULL,
    logo_url VARCHAR(500) NULL,
    currency CHAR(3) NOT NULL DEFAULT 'DOP',
    timezone VARCHAR(64) NOT NULL DEFAULT 'America/Santo_Domingo',
    tax_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    owner_user_id BIGINT UNSIGNED NULL,
    plan ENUM('free', 'starter', 'pro', 'enterprise') NOT NULL DEFAULT 'free',
    status ENUM('active', 'suspended', 'trial', 'cancelled') NOT NULL DEFAULT 'active',
    type ENUM('individual', 'business') NOT NULL DEFAULT 'individual',
    trial_ends_at TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL DEFAULT NULL,
    UNIQUE KEY uq_tenants_public_id (public_id),
    UNIQUE KEY uq_tenants_slug (slug),
    KEY idx_tenants_tax_id (tax_id),
    KEY idx_tenants_status (status),
    KEY idx_tenants_type (type),
    KEY idx_tenants_owner (owner_user_id),
    CONSTRAINT chk_tenants_tax_rate CHECK (tax_rate >= 0.00 AND tax_rate <= 100.00)
);

CREATE TABLE users (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    public_id CHAR(36) NOT NULL,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL,
    status ENUM('active', 'suspended') NOT NULL DEFAULT 'active',
    last_tenant_id BIGINT UNSIGNED NULL,
    email_verified_at TIMESTAMP NULL DEFAULT NULL,
    registration_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL DEFAULT NULL,
    UNIQUE KEY uq_users_public_id (public_id),
    UNIQUE KEY uq_users_email (email),
    KEY idx_users_last_tenant (last_tenant_id),
    KEY idx_users_status (status),
    CONSTRAINT fk_users_last_tenant
    FOREIGN KEY (last_tenant_id) REFERENCES tenants(id)
    ON DELETE SET NULL
);

ALTER TABLE tenants
    ADD CONSTRAINT fk_tenants_owner
    FOREIGN KEY (owner_user_id) REFERENCES users(id)
    ON DELETE SET NULL;

INSERT INTO tenants (public_id, name, legal_name, slug, tax_id, phone, address, logo_url, currency, tax_rate, plan, status, type, trial_ends_at) VALUES
    (UUID(), 'Colmado La Esquina', 'Colmado La Esquina SRL', 'colmado-la-esquina', '131-12345-1', '809-555-0101', 'Av. Winston Churchill 45, Santo Domingo', NULL, 'DOP', 18.00, 'pro', 'active', 'business', NULL),
    (UUID(), 'Farmacia Salud Total', 'Farmacia Salud Total EIRL', 'farmacia-salud-total', '131-23456-2', '809-555-0102', 'Calle El Conde 112, Zona Colonial, Santo Domingo', NULL, 'DOP', 18.00, 'enterprise', 'active', 'business', NULL),
    (UUID(), 'Cafetería Aroma del Valle', 'Cafetería Aroma del Valle SRL', 'cafeteria-aroma-del-valle', '131-34567-3', '829-555-0103', 'Av. Juan Pablo Duarte 88, Santiago', NULL, 'DOP', 18.00, 'starter', 'trial', 'business', DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 14 DAY)),
    (UUID(), 'Ferretería El Constructor', 'Ferretería El Constructor SRL', 'ferreteria-el-constructor', '131-45678-4', '849-555-0104', 'Autopista San Isidro Km 8, Santo Domingo Este', NULL, 'DOP', 0.00, 'free', 'active', 'business', NULL),
    (UUID(), 'Minimarket Costa Norte', 'Minimarket Costa Norte EIRL', 'minimarket-costa-norte', '131-56789-5', '809-555-0105', 'Av. Gregorio Luperón 23, Puerto Plata', NULL, 'DOP', 18.00, 'starter', 'suspended', 'business', NULL);

INSERT INTO users (public_id, name, email, password, last_tenant_id) VALUES
    (UUID(), 'Juan Pérez', 'juan.perez@example.com', 'hash_de_password', 1),
    (UUID(), 'María García', 'maria.garcia@example.com', 'hash_de_password', 1),
    (UUID(), 'Carlos López', 'carlos.lopez@example.com', 'hash_de_password', 1),
    (UUID(), 'Ana Martínez', 'ana.martinez@example.com', 'hash_de_password', 1),
    (UUID(), 'Luis Rodríguez', 'luis.rodriguez@example.com', 'hash_de_password', 1);

UPDATE tenants SET owner_user_id = 1 WHERE id = 1;

CREATE TABLE auth_tokens (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    type ENUM('email_verification', 'password_reset') NOT NULL,
    token_hash CHAR(64) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    used_at TIMESTAMP NULL DEFAULT NULL,
    revoked_at TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_auth_tokens_hash (token_hash),
    KEY idx_auth_tokens_user_type_created (user_id, type, created_at),
    KEY idx_auth_tokens_expires (expires_at),
    CONSTRAINT fk_auth_tokens_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE
);

CREATE TABLE refresh_tokens(
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL, 
    token_hash CHAR(64) NOT NULL,
    family_id CHAR(36) NOT NULL, 
    expires_at TIMESTAMP NOT NULL,
    revoked_at TIMESTAMP NULL DEFAULT NULL,
    replaced_by_id BIGINT UNSIGNED NULL,
    user_agent VARCHAR(255) NULL,
    ip VARCHAR(45) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_refresh_token_hash (token_hash),
    KEY idx_refresh_user(user_id),
    KEY idx_refresh_family(family_id),
    KEY idx_refresh_expires(expires_at),
    CONSTRAINT fk_refresh_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE
);

CREATE TABLE roles (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    tenant_id BIGINT UNSIGNED NULL,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL,
    description VARCHAR(255) NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    is_system TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_roles_tenant_slug (tenant_id, slug),
    KEY idx_roles_tenant (tenant_id),
    CONSTRAINT fk_roles_tenant
    FOREIGN KEY (tenant_id) REFERENCES tenants(id)
    ON DELETE CASCADE
);

CREATE TABLE modules (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(60) NOT NULL,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(255) NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_modules_code (code)
);

CREATE TABLE permissions (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(100) NOT NULL,
    name VARCHAR(150) NOT NULL,
    module_id INT UNSIGNED NOT NULL,
    action VARCHAR(60) NOT NULL,
    description VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_permissions_code (code),
    UNIQUE KEY uq_permissions_module_action (module_id, action),
    CONSTRAINT fk_permissions_module
    FOREIGN KEY (module_id) REFERENCES modules(id)
    ON DELETE RESTRICT
);

CREATE TABLE tenant_memberships (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    tenant_id BIGINT UNSIGNED NOT NULL,
    user_id BIGINT UNSIGNED NOT NULL,
    status ENUM('active', 'suspended') NOT NULL DEFAULT 'active',
    invited_by BIGINT UNSIGNED NULL,
    joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_membership_tenant_user (tenant_id, user_id),
    KEY idx_membership_user (user_id),
    CONSTRAINT fk_membership_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    CONSTRAINT fk_membership_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_membership_invited_by FOREIGN KEY (invited_by) REFERENCES users(id) ON DELETE SET NULL
);

//Verificar necesidad
CREATE TABLE roles_permissions (
    role_id INT UNSIGNED NOT NULL,
    permission_id INT UNSIGNED NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (role_id, permission_id),
    KEY idx_roles_permissions_permission (permission_id),
    CONSTRAINT fk_roles_permissions_role
    FOREIGN KEY (role_id) REFERENCES roles(id)
    ON DELETE CASCADE,
    CONSTRAINT fk_roles_permissions_permission
    FOREIGN KEY (permission_id) REFERENCES permissions(id)
    ON DELETE CASCADE
);

CREATE TABLE membership_roles (
    membership_id BIGINT UNSIGNED NOT NULL,
    role_id INT UNSIGNED NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (membership_id, role_id),
    KEY idx_membership_roles_role (role_id),
    CONSTRAINT fk_membership_roles_membership
    FOREIGN KEY (membership_id) REFERENCES tenant_memberships(id)
    ON DELETE CASCADE,
    CONSTRAINT fk_membership_roles_role
    FOREIGN KEY (role_id) REFERENCES roles(id)
    ON DELETE CASCADE
);

CREATE TABLE membership_permissions (
    membership_id BIGINT UNSIGNED NOT NULL,
    permission_id INT UNSIGNED NOT NULL,
    effect ENUM('allow', 'deny') NOT NULL DEFAULT 'allow',
    granted_by BIGINT UNSIGNED NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (membership_id, permission_id),
    KEY idx_membership_permissions_permission (permission_id),
    KEY idx_membership_permissions_granted_by (granted_by),
    CONSTRAINT fk_membership_permissions_membership
    FOREIGN KEY (membership_id) REFERENCES tenant_memberships(id)
    ON DELETE CASCADE,
    CONSTRAINT fk_membership_permissions_permission
    FOREIGN KEY (permission_id) REFERENCES permissions(id)
    ON DELETE CASCADE,
    CONSTRAINT fk_membership_permissions_granted_by
    FOREIGN KEY (granted_by) REFERENCES users(id)
    ON DELETE SET NULL
);

INSERT INTO modules (code, name, description, sort_order) VALUES
    ('pos', 'Punto de venta', 'Cobro, facturación, anulaciones y devoluciones en caja', 1),
    ('cash_register', 'Caja', 'Apertura, cierre, arqueo y movimientos de efectivo', 2),
    ('products', 'Productos', 'Gestión del catálogo y precios de productos', 3),
    ('users', 'Usuarios', 'Administración de usuarios, roles y permisos', 4),
    ('reports', 'Reportes', 'Consulta de reportes de ventas y cierres', 5);

INSERT INTO permissions (code, name, module_id, action, description) VALUES
    ('pos.invoice', 'Facturar venta', (SELECT id FROM modules WHERE code = 'pos'), 'invoice', 'Finalizar cobro y emitir factura o ticket'),
    ('pos.delete_item', 'Eliminar ítem del ticket', (SELECT id FROM modules WHERE code = 'pos'), 'delete_item', 'Eliminar un producto del carrito o ticket en curso'),
    ('pos.void_sale', 'Anular venta', (SELECT id FROM modules WHERE code = 'pos'), 'void_sale', 'Anular una factura o venta ya emitida'),
    ('pos.refund', 'Realizar devolución', (SELECT id FROM modules WHERE code = 'pos'), 'refund', 'Procesar devoluciones totales o parciales'),
    ('pos.apply_discount', 'Aplicar descuento', (SELECT id FROM modules WHERE code = 'pos'), 'apply_discount', 'Aplicar descuentos manuales en el POS'),
    ('pos.change_price', 'Modificar precio en venta', (SELECT id FROM modules WHERE code = 'pos'), 'change_price', 'Cambiar el precio unitario al momento de cobrar'),
    ('pos.reprint_receipt', 'Reimprimir comprobante', (SELECT id FROM modules WHERE code = 'pos'), 'reprint_receipt', 'Reimprimir tickets o facturas anteriores'),
    ('pos.view_sales', 'Ver historial de ventas', (SELECT id FROM modules WHERE code = 'pos'), 'view_sales', 'Consultar el resumen e historial de ventas'),
    ('cash_register.open', 'Abrir caja', (SELECT id FROM modules WHERE code = 'cash_register'), 'open', 'Iniciar turno y registrar fondo inicial'),
    ('cash_register.close', 'Cerrar caja', (SELECT id FROM modules WHERE code = 'cash_register'), 'close', 'Realizar arqueo y cierre de caja'),
    ('cash_register.cash_movement', 'Registrar movimiento de efectivo', (SELECT id FROM modules WHERE code = 'cash_register'), 'cash_movement', 'Registrar entradas o salidas manuales de efectivo'),
    ('cash_register.open_drawer', 'Abrir gaveta sin venta', (SELECT id FROM modules WHERE code = 'cash_register'), 'open_drawer', 'Abrir el cajón de dinero fuera de un cobro'),
    ('products.view', 'Ver productos', (SELECT id FROM modules WHERE code = 'products'), 'view', 'Consultar el catálogo de productos'),
    ('products.create', 'Crear productos', (SELECT id FROM modules WHERE code = 'products'), 'create', 'Agregar nuevos productos al catálogo'),
    ('products.update', 'Editar productos', (SELECT id FROM modules WHERE code = 'products'), 'update', 'Modificar datos y precios de productos'),
    ('products.delete', 'Eliminar productos', (SELECT id FROM modules WHERE code = 'products'), 'delete', 'Eliminar o desactivar productos del catálogo'),
    ('users.view', 'Ver usuarios', (SELECT id FROM modules WHERE code = 'users'), 'view', 'Consultar la lista de usuarios del negocio'),
    ('users.manage', 'Gestionar usuarios y permisos', (SELECT id FROM modules WHERE code = 'users'), 'manage', 'Crear/editar usuarios y asignar roles o permisos'),
    ('reports.view', 'Ver reportes', (SELECT id FROM modules WHERE code = 'reports'), 'view', 'Consultar reportes de ventas y cierres');

INSERT INTO roles (tenant_id, name, slug, description, is_active, is_system) VALUES
    (NULL, 'Propietario', 'owner', 'Acceso total al negocio, usuarios, configuración y operaciones', 1, 1),
    (NULL, 'Administrador', 'admin', 'Gestión completa del POS, catálogo, reportes y usuarios del negocio', 1, 1),
    (NULL, 'Supervisor', 'supervisor', 'Supervisión de caja, anulaciones, devoluciones, descuentos y reportes', 1, 1),
    (NULL, 'Cajero', 'cashier', 'Operación básica de punto de venta y caja', 1, 1),
    (NULL, 'Inventario', 'inventory', 'Gestión del catálogo y precios de productos', 1, 1);

INSERT INTO roles_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.tenant_id IS NULL AND r.slug IN ('owner', 'admin');

INSERT INTO roles_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
INNER JOIN permissions p ON p.code IN (
    'pos.invoice',
    'pos.delete_item',
    'pos.void_sale',
    'pos.refund',
    'pos.apply_discount',
    'pos.change_price',
    'pos.reprint_receipt',
    'pos.view_sales',
    'cash_register.open',
    'cash_register.close',
    'cash_register.cash_movement',
    'cash_register.open_drawer',
    'products.view',
    'products.update',
    'users.view',
    'reports.view'
)
WHERE r.tenant_id IS NULL AND r.slug = 'supervisor';

INSERT INTO roles_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
INNER JOIN permissions p ON p.code IN (
    'pos.invoice',
    'pos.delete_item',
    'pos.reprint_receipt',
    'pos.view_sales',
    'cash_register.open',
    'cash_register.close',
    'products.view'
)
WHERE r.tenant_id IS NULL AND r.slug = 'cashier';

INSERT INTO roles_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
INNER JOIN permissions p ON p.code IN (
    'products.view',
    'products.create',
    'products.update',
    'products.delete'
)
WHERE r.tenant_id IS NULL AND r.slug = 'inventory';

INSERT INTO tenant_memberships (tenant_id, user_id, status, invited_by) VALUES
    (1, 1, 'active', NULL),
    (1, 2, 'active', 1),
    (1, 3, 'active', 1),
    (1, 4, 'active', 1),
    (1, 5, 'active', 1);

INSERT INTO membership_roles (membership_id, role_id)
SELECT tm.id, r.id
FROM tenant_memberships tm
INNER JOIN roles r ON r.tenant_id IS NULL AND r.slug = 'owner'
WHERE tm.tenant_id = 1 AND tm.user_id = 1
UNION ALL
SELECT tm.id, r.id
FROM tenant_memberships tm
INNER JOIN roles r ON r.tenant_id IS NULL AND r.slug = 'cashier'
WHERE tm.tenant_id = 1 AND tm.user_id = 2
UNION ALL
SELECT tm.id, r.id
FROM tenant_memberships tm
INNER JOIN roles r ON r.tenant_id IS NULL AND r.slug = 'supervisor'
WHERE tm.tenant_id = 1 AND tm.user_id = 3
UNION ALL
SELECT tm.id, r.id
FROM tenant_memberships tm
INNER JOIN roles r ON r.tenant_id IS NULL AND r.slug = 'admin'
WHERE tm.tenant_id = 1 AND tm.user_id = 4
UNION ALL
SELECT tm.id, r.id
FROM tenant_memberships tm
INNER JOIN roles r ON r.tenant_id IS NULL AND r.slug = 'inventory'
WHERE tm.tenant_id = 1 AND tm.user_id = 5;

INSERT INTO membership_permissions (membership_id, permission_id, effect, granted_by)
SELECT tm.id, p.id, 'deny', 1
FROM tenant_memberships tm
INNER JOIN permissions p ON p.code = 'pos.delete_item'
WHERE tm.tenant_id = 1 AND tm.user_id = 2;

INSERT INTO membership_permissions (membership_id, permission_id, effect, granted_by)
SELECT tm.id, p.id, 'allow', 1
FROM tenant_memberships tm
INNER JOIN permissions p ON p.code = 'pos.apply_discount'
WHERE tm.tenant_id = 1 AND tm.user_id = 2;