import { pool } from "../db.js";

export default class RoleModel {
    static findRoleModelBySlug = async (slug, db = pool) => {
        const [rows] = await db.execute('SELECT id, name, slug FROM roles WHERE tenant_id IS NULL AND slug = ? AND is_system = 1 AND is_active = 1 LIMIT 1', [slug])

        return rows[0] ?? null;
    }
}