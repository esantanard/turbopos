import { pool } from "../db.js";

export default class UserModel {
    static findUsers = async () => {
        const [result] = await pool.query("SELECT public_id, name, email FROM users");
        return result
    }

    static findUserByEmail = async ({ email }, db = pool) => {
        const [rows] = await db.execute('SELECT id, public_id, name, email FROM users WHERE email = ?', [email]);
        return rows[0];
    }

    static create = async ({ name, public_id, email, hashedPassword }, db = pool) => {

        const [result] = await db.execute('INSERT INTO users (name, public_id, email, password) VALUES (?, ?, ?, ?)', [name, public_id, email, hashedPassword]);

        return { id: result.insertId, public_id }
    }

    //Borrar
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

    static updateLastTenantId = async (tenantId, userId, db = pool) => {
        const [result] = await db.execute('UPDATE users SET last_tenant_id = ? WHERE id = ?', [tenantId, userId]);

        return result.affectedRows > 0;
    }

    static findUserForLogin = async (email) => {
        const [result] = await pool.execute("SELECT id, public_id, name, email, password, email_verified_at FROM users WHERE email = ?", [email]);

        return result[0] ?? null;
    }

    static findUserByPublicId = async (public_id) => {
        const [rows] = await pool.execute('SELECT id, public_id, name, email FROM users WHERE public_id = ?', [public_id]);
        return rows[0] ?? null;
    }


    static verifyUser = async (userId, db = pool) => {
        const [result] = await db.execute('UPDATE users SET email_verified_at = NOW() WHERE id = ? AND email_verified_at IS NULL', [userId]);

        return result.affectedRows > 0 //true or false
    }

    static resetPassword = async (userId, hashedPassword, db = pool) => {
        const [result] = await db.execute('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, userId]);

        return result.affectedRows > 0;
    }

}
