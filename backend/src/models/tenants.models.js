import { pool } from "../db.js";
import { debug } from "../utils/functions.js";

export default class TenantsModel {
    static create = async ({ public_id, name, legal_name, slug, tax_id, phone, address, currency, timezone, owner_user_id, type, taxRate }, db = pool) => {

        const [result] = await db.execute('INSERT INTO tenants (public_id, name, legal_name, slug, tax_id, phone, address, currency, timezone, owner_user_id, type, tax_rate) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [public_id, name, legal_name, slug, tax_id, phone, address, currency, timezone, owner_user_id, type, taxRate]);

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

    static getTenantFromUser = async (userId) => {
        const [results] = await pool.execute(`
            SELECT 
                t.id,
                t.public_id,
                t.name,
                t.slug,
                t.type,
                t.status,
                t.created_at,
                tm.status AS membership_status,
                tm.joined_at
            FROM tenants t
            INNER JOIN tenant_memberships tm 
                ON tm.tenant_id = t.id
            WHERE tm.user_id = ?
            AND tm.status = 'active'
            AND t.deleted_at IS NULL
            ORDER BY t.created_at DESC;
            `, [userId]);

        return results ?? null;
    }

    static findTenantByUser = async (userId) => {
        const [rows] = await pool.execute('SELECT id, public_id, name, owner_user_id, slug, status, type FROM tenants WHERE last_tenant_id = ?', [userId]);

        return rows[0] ?? null;
    }

    static findLastTenantByUserId = async (userId) => {
        const [rows] = await pool.execute(`SELECT 
            t.id,
            t.public_id,
            t.name,
            t.slug,
            t.type,
            t.status
            FROM users u
            JOIN tenants t
                ON t.id = u.last_tenant_id
            JOIN tenant_memberships tm
                ON tm.tenant_id = t.id
                AND tm.user_id = u.id
            WHERE u.id = ?
            AND u.last_tenant_id IS NOT NULL
            AND tm.status = 'active'
            AND t.deleted_at IS NULL
            LIMIT 1
            `, [userId]);

        return rows[0] ?? null
    }

    static findActiveTenantForUser = async ({ tenantId, userId }) => {
        const [rows] = await pool.execute(`SELECT 
            t.id,
            t.public_id,
            t.name,
            t.slug,
            t.type,
            t.status
            FROM tenants t
            JOIN tenant_memberships tm
                ON tm.tenant_id = t.id
            WHERE t.id = ?
            AND tm.user_id = ?
            AND tm.status = 'active'
            AND t.deleted_at IS NULL
            LIMIT 1
            `, [tenantId, userId]);

        return rows[0] ?? null
    }
}