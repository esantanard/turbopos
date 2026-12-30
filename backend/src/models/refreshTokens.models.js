import { pool } from "../db.js";

function sanitizeUserAgent(userAgent) {
    return userAgent ? String(userAgent).slice(0, 255) : null;
}

function sanitizeIp(ip) {
    return ip ? String(ip).slice(0, 45) : null;
}

export default class RefreshTokensModel {
    static create = async ({ userId, tokenHash, familyId, expiresAt, userAgent = null, ip = null }, db = pool) => {
        const [result] = await db.execute(
            'INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at, user_agent, ip) VALUES (?, ?, ?, ?, ?, ?)',
            [userId, tokenHash, familyId, expiresAt, sanitizeUserAgent(userAgent), sanitizeIp(ip)]
        );
        return result.insertId;
    };

    static findByHash = async (tokenHash) => {
        /*const sql = `SELECT refresh_tokens.*, users.id, users.public_id, users.name, users.email FROM refresh_tokens JOIN users ON users.id = refresh_tokens.user_id WHERE refresh_tokens.token_hash = ${tokenHash}`;*/

        const [result] = await pool.execute(
            'SELECT refresh_tokens.*, users.public_id, users.name, users.email FROM refresh_tokens JOIN users ON users.id = refresh_tokens.user_id WHERE refresh_tokens.token_hash = ?',
            [tokenHash]
        );

        return result[0] ?? null;
    };

    //Rotar Tokens
    /**
     * Ok
     * Missing
     * Revoke
     * Expired
     * Race
     * Reused
    */

    static rotate = async ({ currentId, userId, tokenHash, familyId, expiresAt, userAgent = null, ip = null, graceSeconds = 0 }) => {
        const conn = await pool.getConnection();

        try {
            await conn.beginTransaction();

            const [rows] = await conn.execute(
                'SELECT id, revoked_at, replaced_by_id, expires_at, TIMESTAMPDIFF(SECOND, revoked_at, NOW()) AS revoked_seconds_ago FROM refresh_tokens WHERE id = ? FOR UPDATE', [currentId]
            );

            const row = rows[0];
            //Caso 1: Token no encontrado
            if (!row) {
                await conn.rollback();
                return { status: 'missing' };
            }

            //Caso 2: El token ya fue revocado
            if (row.revoked_at) {
                await conn.rollback();

                if (!row.replaced_by_id) {
                    return { status: 'revoked' };
                }

                if (row.revoked_seconds_ago !== null && Number(row.revoked_seconds_ago) < graceSeconds) {
                    return { status: 'race' };
                }

                return { status: 'reused' };
            }

            if (new Date(row.expires_at).getTime() <= Date.now()) {
                await conn.execute('UPDATE refresh_tokens SET revoked_at = NOW() WHERE id = ?', [currentId])

                await conn.commit();

                return { status: 'expired' }
            };

            const [insert] = await conn.execute(
                'INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at, user_agent, ip) VALUES (?, ?, ?, ?, ?, ?)',
                [userId, tokenHash, familyId, expiresAt, sanitizeUserAgent(userAgent), sanitizeIp(ip)]
            );

            await conn.execute('UPDATE refresh_tokens SET revoked_at = NOW(), replaced_by_id = ? WHERE id = ?', [insert.insertId, currentId]);

            await conn.commit();
            return { status: 'ok', id: insert.insertId };
        } catch (err) {
            await conn.rollback();
            throw err;
        } finally {
            conn.release();
        }
    }

    static revoke = async (id) => {
        const [result] = await pool.execute('UPDATE refresh_tokens SET revoked_at = NOW() WHERE id = ? AND revoked_at IS NULL', [id]);

        return result.affectedRows > 0;
    }

    static revokeFamily = async (familyId) => {
        await pool.execute('UPDATE refresh_tokens SET revoked_at = NOW() WHERE family_id = ? AND revoked_at IS NULL', [familyId]);
    }

    static revokeAllForUser = async (userId, db = pool) => {
        await db.execute('UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL', [userId]);
    }

    static deleteExpired = async () => {
        await pool.execute('DELETE FROM refresh_tokens WHERE expires_at < NOW() - INTERVAL 7 DAY OR revoked_at < NOW() - INTERVAL 7 DAY');
    }
}