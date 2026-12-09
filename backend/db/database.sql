CREATE DATABASE IF NOT EXISTS pos_db;

USE pos_db;

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    public_id VARCHAR(36) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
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
