import { pool } from "../db.js";
import crypto from "node:crypto"

export const findUsers = async () => {
    const [result] = await pool.query("SELECT * FROM users");
    return result
}

export const findUserByEmail = async ({ email }) => {
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    return rows[0];
}


export const insertUser = async ({ name, email, password }) => {
    const public_id = crypto.randomUUID();
    const sql = await pool.query('INSERT INTO users (name, public_id, email, password) VALUES (?, ?, ?, ?)', [name, public_id, email, password]);
    return {
        id: sql.insertId,
    }
}

export const updateUserModel = async ({ public_id, name, email, password }) => {

    const [result] = await pool.query(`UPDATE users
         SET name = IFNULL(?, name),
             email = IFNULL(?, email),
             password = IFNULL(?, password)
         WHERE public_id = ?`, [name, email, password, public_id]);
    return {
        affectedRows: result.affectedRows > 0
    }

}