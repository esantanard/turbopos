import { pool } from "../db.js"

export default class TenantMembershipModel {
    static create = async ({ tenantId, userId, invitedBy = null }, db = pool) => {
        const [result] = await db.execute('INSERT INTO tenant_memberships (tenant_id, user_id, invited_by) VALUES (?, ?, ?)', [tenantId, userId, invitedBy])

        return {
            id: result.insertId,
            tenant_id: tenantId,
            user_id: userId,
            invitedBy: invitedBy
        }
    }

    static assignRole = async ({ membershipId, roleId }, db = pool) => {
        const [result] = await db.execute('INSERT INTO membership_roles(membership_id, role_id) VALUES (?, ?);', [membershipId, roleId]);

        return result.affectedRows > 0;
    }

    static findRolesByTenantAndUser = async ({ tenantId, userId }) => {

        const [rows] = await pool.execute('SELECT r.id, r.name, r.slug FROM tenant_memberships tm INNER JOIN membership_roles mr ON mr.membership_id = tm.id INNER JOIN roles r ON r.id = mr.role_id WHERE tm.tenant_id = ? AND tm.user_id = ? AND tm.status = ? AND r.is_active = 1; ', [tenantId, userId, 'active']);

        return rows;
    }


}