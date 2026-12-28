import { pool } from "../db.js";

export default class TenantsModel {
    static create = async ({ public_id, name, legal_name, slug, tax_id, owner_user_id, type }, db = pool) => {
        const [result] = await db.execute('INSERT INTO tenants (public_id, name, legal_name, slug, tax_id, owner_user_id, type) VALUES (?, ?, ?, ?, ?, ?, ?)', [public_id, name, legal_name, slug, tax_id, owner_user_id, type]);

        return {
            id: result.insertId,
            public_id,
            name,
            legal_name: legal_name ?? null,
            slug,
            tax_id: tax_id ?? null,
            owner_user_id,
            type
        }
    }

    static findTenantByUser = async (userId) => {
        const [rows] = await pool.execute('SELECT id, public_id, name, owner_user_id, slug, status, type FROM tenants WHERE owner_user_id = ?', [userId]);

        return rows[0] ?? null;
    }
}