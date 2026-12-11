import { pool } from "../db.js";
import crypto from "node:crypto"
import { hash } from "bcrypt";
import EmailService from "../services/email.services.js";

export default class UserModel {
    static findUsers = async () => {
        const [result] = await pool.query("SELECT public_id, name, email FROM users");
        return result
    }

    static findUserByEmail = async ({ email }) => {
        const [rows] = await pool.execute('SELECT public_id, name, email FROM users WHERE email = ?', [email]);
        return rows[0];
    }

    static create = async ({ name, email, password }) => {
        const public_id = crypto.randomUUID();
        const hashedPassword = await hash(password, 10);
        const verificationToken = crypto.randomBytes(32).toString('hex');//Este es el que le vamos a mandar al cliente a traves de Correo, para que valide
        const tokenHash = crypto.createHash('sha256').update(verificationToken).digest('hex'); //Este es el que se guarda en la BD
        const tokenExpirationAt = new Date(Date.now() + 5 * 60 * 1000);

        await pool.execute('INSERT INTO users (name, public_id, email, password, email_verification_token, token_expiration_at) VALUES (?, ?, ?, ?, ?, ?)', [name, public_id, email, hashedPassword, tokenHash, tokenExpirationAt]);

        await EmailService.sendVerificationEmail(email, verificationToken);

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
        const [result] = await pool.execute("SELECT public_id, name, email, password FROM users WHERE email = ?", [email]);

        return result[0] ?? null;
    }

    static findUserByPublicId = async (public_id) => {
        const [rows] = await pool.execute('SELECT public_id, name, email FROM users WHERE public_id = ?', [public_id]);
        return rows[0] ?? null;
    }

    static findValidToken = async (tokenHash) => {
        const [rows] = await pool.execute('SELECT * FROM users WHERE email_verification_token = ? AND token_expiration_at > ?', [tokenHash, new Date()]);
        return rows[0];
    }

    static verifyUser = async (userId) => {
        const [result] = await pool.execute('UPDATE users SET email_verify_at = NOW(), email_verification_token = NULL, token_expiration_at = NULL WHERE id = ?', [userId]);

        return result.affectedRows > 0 //true or false
    }

    static saveResetToken = async (email, tokenHash, tokenExpirationAt) => {
        const [result] = await pool.execute('UPDATE users SET email_verification_token = ?, token_expiration_at = ? WHERE email = ?', [tokenHash, tokenExpirationAt, email]);

        return result.affectedRows > 0;
    }

    static resetPassword = async (userId, hashedPassword) => {
        const [result] = await pool.execute('UPDATE users SET password = ?, email_verification_token = NULL, token_expiration_at = NULL WHERE id = ?', [hashedPassword, userId]);

        return result.affectedRows > 0;
    }
}
