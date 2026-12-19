import { pool } from "../db.js";

export default class UserModel {
    static findUsers = async () => {
        const [result] = await pool.query("SELECT public_id, name, email FROM users");
        return result
    }

    static findUserByEmail = async ({ email }) => {
        const [rows] = await pool.execute('SELECT public_id, name, email FROM users WHERE email = ?', [email]);
        return rows[0];
    }

    static create = async ({ name, public_id, email, hashedPassword, tokenHash, tokenExpirationAt }) => {
        await pool.execute('INSERT INTO users (name, public_id, email, password, email_verification_token, token_expires_at, token_sent_at) VALUES (?, ?, ?, ?, ?, ?, NOW())', [name, public_id, email, hashedPassword, tokenHash, tokenExpirationAt]);

        return { public_id }
    }

    static updateUserModel = async ({ public_id, name, email, password }) => {
        const [result] = await pool.execute(`UPDATE users
            SET name = IFNULL(?, name),
                email = IFNULL(?, email),
                password = IFNULL(?, password)
            WHERE public_id = ?`, [name, email, password, public_id]);
        return {
            affectedRows: result.affectedRows > 0
        }
    }

    static findUserForLogin = async (email) => {
        const [result] = await pool.execute("SELECT id, public_id, name, email, password, email_verified_at FROM users WHERE email = ?", [email]);

        return result[0] ?? null;
    }

    static findUserByPublicId = async (public_id) => {
        const [rows] = await pool.execute('SELECT public_id, name, email FROM users WHERE public_id = ?', [public_id]);
        return rows[0] ?? null;
    }

    static findUnverifiedUserByToken = async (token) => {
        const [rows] = await pool.execute('SELECT * FROM users WHERE email_verification_token = ? AND email_verified_at IS NULL', [token]);
        return rows[0];
    }

    static findUserByValidToken = async (tokenHash) => {
        const [rows] = await pool.execute('SELECT * FROM users WHERE email_verification_token = ? AND token_expires_at > NOW()', [tokenHash]);
        return rows[0];
    }

    static verifyUser = async (userId) => {
        const [result] = await pool.execute('UPDATE users SET email_verified_at = NOW(), email_verification_token = NULL, token_expires_at = NULL WHERE id = ?', [userId]);

        return result.affectedRows > 0 //true or false
    }

    static saveResetToken = async (email, tokenHash, tokenExpirationAt) => {
        const [result] = await pool.execute('UPDATE users SET email_verification_token = ?, token_expires_at = ? WHERE email = ?', [tokenHash, tokenExpirationAt, email]);

        return result.affectedRows > 0;
    }

    static saveVerificationTokenWithCooldown = async (email, TokenHash, tokenExpirationAt, cooldownSeconds = 60) => {
        const [result] = await pool.execute('UPDATE users SET email_verification_token = ?, token_expires_at = ?, token_sent_at = NOW() WHERE email = ? AND email_verified_at IS NULL AND (token_sent_at IS NULL OR token_sent_at <= NOW() - INTERVAL ? SECOND)', [TokenHash, tokenExpirationAt, email, cooldownSeconds]);

        return result.affectedRows > 0;
    }

    static savePasswordResetWithCooldown = async (email, TokenHash, tokenExpirationAt, cooldownSeconds = 60) => {
        const [result] = await pool.execute('UPDATE users SET email_verification_token = ?, token_expires_at = ?, token_sent_at = NOW() WHERE email = ? AND (token_sent_at IS NULL OR token_sent_at <= NOW() - INTERVAL ? SECOND)', [TokenHash, tokenExpirationAt, email, cooldownSeconds]);

        return result.affectedRows > 0;
    }

    static resetPassword = async (userId, hashedPassword) => {
        const [result] = await pool.execute('UPDATE users SET password = ?, email_verification_token = NULL, token_expires_at = NULL WHERE id = ?', [hashedPassword, userId]);

        return result.affectedRows > 0;
    }

}
