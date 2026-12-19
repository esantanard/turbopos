CREATE DATABASE IF NOT EXISTS pos_db;

USE pos_db;

CREATE TABLE tenants(
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    public_id CHAR(36) NOT NULL,
    legal_name VARCHAR(255) NULL,
    slug VARCHAR(100) NOT NULL,
    tax_id VARCHAR(30) NULL,
    phone VARCHAR(30) NULL,
    address VARCHAR(255) NULL,
    logo_url VARCHAR(500) NULL,
    currency CHAR(3) NOT NULL DEFAULT 'DOP',
    timezone VARCHAR(64) NOT NULL DEFAULT 'UTC',
    tax_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    owner_user_id INT UNSIGNED NULL,
    plan ENUM('free', 'starter', 'pro', 'enterprise') NOT NULL DEFAULT 'free',
    status ENUM('active', 'suspended', 'trial', 'cancelled') NOT NULL DEFAULT 'active',
    trial_ends_at TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL DEFAULT NULL,
    UNIQUE KEY uq_tenants_public_id (public_id),
    UNIQUE KEY uq_tenants_tax_id (tax_id),
    UNIQUE KEY uq_tenants_slug (slug),
    KEY idx_tenants_status (status),
    KEY idx_tenants_owner (owner_user_id)
);

CREATE TABLE users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    public_id VARCHAR(36) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(60) UNIQUE NOT NULL,
    password VARCHAR(60) NOT NULL,
    email_verification_token CHAR(64) NULL,
    token_expires_at TIMESTAMP NULL DEFAULT NULL,
    token_sent_at TIMESTAMP NULL DEFAULT NULL,
    email_verified_at TIMESTAMP NULL,
    registration_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    tenant_id INT UNSIGNED NOT NULL,
    KEY idx_users_tenant (tenant_id),
    CONSTRAINT fk_users_tenant
    FOREIGN KEY (tenant_id) REFERENCES tenants(id)
    ON DELETE CASCADE
);

ALTER TABLE tenants
    ADD CONSTRAINT fk_tenants_owner
    FOREIGN KEY (owner_user_id) REFERENCES users(id)
    ON DELETE SET NULL;

INSERT INTO users (public_id, name, email, password, tenant_id) VALUES
    (UUID(), 'Juan Pérez', 'juan.perez@example.com', 'hash_de_password', 1),
    (UUID(), 'María García', 'maria.garcia@example.com', 'hash_de_password', 1),
    (UUID(), 'Carlos López', 'carlos.lopez@example.com', 'hash_de_password', 1),
    (UUID(), 'Ana Martínez', 'ana.martinez@example.com', 'hash_de_password', 1),
    (UUID(), 'Luis Rodríguez', 'luis.rodriguez@example.com', 'hash_de_password', 1);

CREATE TABLE refresh_tokens(
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL, 
    token_hash CHAR(64) NOT NULL,
    family_id CHAR(36) NOT NULL, 
    expires_at TIMESTAMP NOT NULL,
    revoked_at TIMESTAMP NULL DEFAULT NULL,
    replaced_by_id INT UNSIGNED NULL,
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
    tenant_id INT UNSIGNED NULL,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL,
    description VARCHAR(255) NULL,
    is_system TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_roles_tenant_slug (tenant_id, slug),
    KEY idx_roles_tenant (tenant_id),
    CONSTRAINT fk_roles_tenant
    FOREIGN KEY (tenant_id) REFERENCES tenants(id)
    ON DELETE CASCADE
);

CREATE TABLE permissions (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(100) NOT NULL,
    name VARCHAR(150) NOT NULL,
    module VARCHAR(60) NOT NULL,
    description VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_permissions_code (code),
    KEY idx_permissions_module (module)
);

CREATE TABLE users_roles (
    user_id INT UNSIGNED NOT NULL,
    role_id INT UNSIGNED NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, role_id),
    KEY idx_users_roles_role (role_id),
    CONSTRAINT fk_users_roles_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE,
    CONSTRAINT fk_users_roles_role
    FOREIGN KEY (role_id) REFERENCES roles(id)
    ON DELETE CASCADE
);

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

