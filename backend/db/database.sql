CREATE DATABASE IF NOT EXISTS pos_db;

USE pos_db;

CREATE TABLE users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    public_id VARCHAR(36) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(60) UNIQUE NOT NULL,
    password VARCHAR(60) NOT NULL,
    email_verification_token CHAR(64) NOT NULL,
    token_expiration_at TIMESTAMP NULL DEFAULT NULL,
    email_verify_at TIMESTAMP NULL,
    registration_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO users (public_id, name, email, password) VALUES
    (UUID(), 'Juan Pérez', 'juan.perez@example.com', 'hash_de_password'),
    (UUID(), 'María García', 'maria.garcia@example.com', 'hash_de_password'),
    (UUID(), 'Carlos López', 'carlos.lopez@example.com', 'hash_de_password'),
    (UUID(), 'Ana Martínez', 'ana.martinez@example.com', 'hash_de_password'),
    (UUID(), 'Luis Rodríguez', 'luis.rodriguez@example.com', 'hash_de_password');

CREATE TABLE refresh_tokens(
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL, 
    token_hash CHAR(64) NOT NULL,
    family_id CHAR(32) NOT NULL, 
    expires_at TIMESTAMP NOT NULL,
    revoke_at TIMESTAMP NULL DEFAULT NULL,
    replacement_by_id INT UNSIGNED NULL,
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