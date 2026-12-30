import { describe, it, expect, vi } from 'vitest';
import { pool } from '../../../src/db.js';
import TenantMembershipModel from '../../../src/models/tenantMembership.models.js';

describe('TenantMembershipModel', () => {
  describe('create', () => {
    it('inserts membership using default pool with default invitedBy null', async () => {
      const executeSpy = vi
        .spyOn(pool, 'execute')
        .mockResolvedValueOnce([{ insertId: 30 }]);

      const res = await TenantMembershipModel.create({
        tenantId: 10,
        userId: 42,
      });

      expect(res).toEqual({
        id: 30,
        tenant_id: 10,
        user_id: 42,
        invitedBy: null,
      });
      expect(executeSpy).toHaveBeenCalledWith(
        'INSERT INTO tenant_memberships (tenant_id, user_id, invited_by) VALUES (?, ?, ?)',
        [10, 42, null]
      );
    });

    it('inserts membership with explicit invitedBy using custom db connection', async () => {
      const poolSpy = vi.spyOn(pool, 'execute');
      const customDb = {
        execute: vi.fn().mockResolvedValueOnce([{ insertId: 31 }]),
      };

      const res = await TenantMembershipModel.create(
        {
          tenantId: 10,
          userId: 42,
          invitedBy: 1,
        },
        customDb
      );

      expect(res).toEqual({
        id: 31,
        tenant_id: 10,
        user_id: 42,
        invitedBy: 1,
      });
      expect(poolSpy).not.toHaveBeenCalled();
      expect(customDb.execute).toHaveBeenCalledWith(
        'INSERT INTO tenant_memberships (tenant_id, user_id, invited_by) VALUES (?, ?, ?)',
        [10, 42, 1]
      );
    });
  });

  describe('assignRole', () => {
    it('inserts membership role using default pool and returns boolean based on affectedRows', async () => {
      const executeSpy = vi
        .spyOn(pool, 'execute')
        .mockResolvedValueOnce([{ affectedRows: 1 }])
        .mockResolvedValueOnce([{ affectedRows: 0 }]);

      expect(
        await TenantMembershipModel.assignRole({ membershipId: 30, roleId: 1 })
      ).toBe(true);
      expect(
        await TenantMembershipModel.assignRole({ membershipId: 30, roleId: 99 })
      ).toBe(false);
      expect(executeSpy.mock.calls[0]).toEqual([
        'INSERT INTO membership_roles(membership_id, role_id) VALUES (?, ?);',
        [30, 1],
      ]);
    });

    it('uses provided db connection instead of default pool', async () => {
      const poolSpy = vi.spyOn(pool, 'execute');
      const customDb = {
        execute: vi.fn().mockResolvedValueOnce([{ affectedRows: 1 }]),
      };

      const res = await TenantMembershipModel.assignRole(
        { membershipId: 31, roleId: 2 },
        customDb
      );

      expect(res).toBe(true);
      expect(poolSpy).not.toHaveBeenCalled();
      expect(customDb.execute).toHaveBeenCalledWith(
        'INSERT INTO membership_roles(membership_id, role_id) VALUES (?, ?);',
        [31, 2]
      );
    });
  });

  describe('findRolesByTenantAndUser', () => {
    it('returns active roles for a tenant and user with exact query and params', async () => {
      const rolesRows = [{ id: 1, name: 'Propietario', slug: 'owner' }];
      const executeSpy = vi
        .spyOn(pool, 'execute')
        .mockResolvedValueOnce([rolesRows]);

      const res = await TenantMembershipModel.findRolesByTenantAndUser({
        tenantId: 10,
        userId: 42,
      });

      expect(res).toEqual(rolesRows);
      expect(executeSpy).toHaveBeenCalledWith(
        'SELECT r.id, r.name, r.slug FROM tenant_memberships tm INNER JOIN membership_roles mr ON mr.membership_id = tm.id INNER JOIN roles r ON r.id = mr.role_id WHERE tm.tenant_id = ? AND tm.user_id = ? AND tm.status = ? AND r.is_active = 1; ',
        [10, 42, 'active']
      );
    });

    it('returns empty array when no active roles are found', async () => {
      vi.spyOn(pool, 'execute').mockResolvedValueOnce([[]]);

      expect(
        await TenantMembershipModel.findRolesByTenantAndUser({
          tenantId: 10,
          userId: 42,
        })
      ).toEqual([]);
    });
  });
});
