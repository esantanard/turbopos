import { pool } from "../db.js";

export class AuthTokens {

    static create = async ({ userId, type, tokenHash, expiresAt }, db = pool) => {
        const [result] = await db.execute('INSERT INTO auth_tokens (user_id, type, token_hash, expires_at) VALUES (?, ?, ?, ?)', [userId, type, tokenHash, expiresAt])

        return result.affectedRows > 0;
    }

    static findUserByToken = async ({ tokenHash, type }, db = pool) => {
        const [result] = await db.execute('SELECT u.id, u.email, u.email_verified_at FROM auth_tokens t JOIN users u ON u.id = t.user_id WHERE t.token_hash = ? AND t.type = ? LIMIT 1', [tokenHash, type])

        return result[0] ?? null;
    }

    static findValidToken = async ({ tokenHash, type }) => {
        const [result] = await pool.execute('SELECT id, user_id FROM auth_tokens WHERE token_hash = ? AND type = ? AND used_at IS NULL AND revoked_at IS NULL AND expires_at > NOW() LIMIT 1', [tokenHash, type]);
        return result[0] ?? null;
    }

    static issueWithCooldown = async ({ userId, type, tokenHash, expiresAt, cooldownSeconds = 60 }, db = pool) => {
        const [users] = await db.execute('SELECT id, email_verified_at FROM users WHERE id = ? FOR UPDATE', [userId]);
        if (!users[0]) return false
        if (type === 'email_verification' && users[0].email_verified_at !== null) {
            return false;
        }

        const [recentToken] = await db.execute('SELECT id FROM auth_tokens WHERE user_id = ? AND type = ? AND created_at > NOW() - INTERVAL ? SECOND LIMIT 1', [userId, type, cooldownSeconds]);
        if (recentToken.length > 0) return false

        await db.execute('UPDATE auth_tokens SET revoked_at = NOW() WHERE user_id = ? AND type = ? AND used_at IS NULL AND revoked_at IS NULL', [userId, type])

        const [result] = await db.execute('INSERT INTO auth_tokens (user_id, type, token_hash, expires_at) VALUES (?,?, ?, ?)', [userId, type, tokenHash, expiresAt]);

        return result.affectedRows > 0;
    }



    static consumeToken = async ({ tokenHash, type }, db = pool) => {
        const [results] = await db.execute('SELECT id, user_id FROM auth_tokens WHERE token_hash = ? AND type = ? AND used_at IS NULL AND revoked_at IS NULL AND expires_at > NOW() FOR UPDATE', [tokenHash, type])

        const result = results[0]
        if (!result) return null

        await db.execute(
            'UPDATE auth_tokens SET used_at = NOW() WHERE id = ?',
            [result.id]
        );

        await db.execute('UPDATE auth_tokens SET revoked_at = NOW() WHERE user_id = ? AND type = ? AND id <> ? AND used_at IS NULL AND revoked_at IS NULL', [result.user_id, type, result.id]);

        return {
            id: result.id,
            userId: result.user_id
        }
    }
}