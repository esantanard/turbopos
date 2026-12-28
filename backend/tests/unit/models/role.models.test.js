import { describe, it, expect, vi } from 'vitest';
import { pool } from '../../../src/db.js';
import RoleModel from '../../../src/models/role.models.js';

describe('RoleModel', () => {
  describe('findRoleModelBySlug', () => {
    it('queries active system role with tenant_id IS NULL using default pool and returns row or null', async () => {
      const ownerRole = { id: 1, name: 'Propietario', slug: 'owner' };
      const executeSpy = vi
        .spyOn(pool, 'execute')
        .mockResolvedValueOnce([[ownerRole]])
        .mockResolvedValueOnce([[]]);

      expect(await RoleModel.findRoleModelBySlug('owner')).toEqual(ownerRole);
      expect(await RoleModel.findRoleModelBySlug('unknown')).toBeNull();

      const [sql, params] = executeSpy.mock.calls[0];
      expect(sql).toContain('tenant_id IS NULL');
      expect(sql).toContain('slug = ?');
      expect(sql).toContain('is_system = 1');
      expect(sql).toContain('is_active = 1');
      expect(params).toEqual(['owner']);
    });

    it('uses provided db connection instead of default pool', async () => {
      const poolSpy = vi.spyOn(pool, 'execute');
      const ownerRole = { id: 1, name: 'Propietario', slug: 'owner' };
      const customDb = {
        execute: vi.fn().mockResolvedValueOnce([[ownerRole]]),
      };

      const res = await RoleModel.findRoleModelBySlug('owner', customDb);

      expect(res).toEqual(ownerRole);
      expect(poolSpy).not.toHaveBeenCalled();
      expect(customDb.execute).toHaveBeenCalledWith(
        'SELECT id, name, slug FROM roles WHERE tenant_id IS NULL AND slug = ? AND is_system = 1 AND is_active = 1 LIMIT 1',
        ['owner']
      );
    });
  });
});
