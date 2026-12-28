import { describe, it, expect, vi } from 'vitest';
import { pool } from '../../../src/db.js';
import TenantsModel from '../../../src/models/tenants.models.js';

describe('TenantsModel', () => {
  describe('create', () => {
    it('inserts a business tenant using default pool and returns created record', async () => {
      const executeSpy = vi
        .spyOn(pool, 'execute')
        .mockResolvedValueOnce([{ insertId: 15 }]);

      const res = await TenantsModel.create({
        public_id: 'tenant-pub-1',
        name: 'Colmado La Esquina',
        legal_name: 'Colmado La Esquina SRL',
        slug: 'colmado-la-esquina',
        tax_id: '131-12345-1',
        owner_user_id: 42,
        type: 'business',
      });

      expect(res).toEqual({
        id: 15,
        public_id: 'tenant-pub-1',
        name: 'Colmado La Esquina',
        legal_name: 'Colmado La Esquina SRL',
        slug: 'colmado-la-esquina',
        tax_id: '131-12345-1',
        owner_user_id: 42,
        type: 'business',
      });
      expect(executeSpy).toHaveBeenCalledWith(
        'INSERT INTO tenants (public_id, name, legal_name, slug, tax_id, owner_user_id, type) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [
          'tenant-pub-1',
          'Colmado La Esquina',
          'Colmado La Esquina SRL',
          'colmado-la-esquina',
          '131-12345-1',
          42,
          'business',
        ]
      );
    });

    it('inserts an individual tenant with null legal_name and tax_id using custom db connection', async () => {
      const poolSpy = vi.spyOn(pool, 'execute');
      const customDb = {
        execute: vi.fn().mockResolvedValueOnce([{ insertId: 22 }]),
      };

      const res = await TenantsModel.create(
        {
          public_id: 'tenant-pub-2',
          name: 'Negocio de Ana',
          legal_name: null,
          slug: 'negocio-de-ana',
          tax_id: null,
          owner_user_id: 7,
          type: 'individual',
        },
        customDb
      );

      expect(res).toEqual({
        id: 22,
        public_id: 'tenant-pub-2',
        name: 'Negocio de Ana',
        legal_name: null,
        slug: 'negocio-de-ana',
        tax_id: null,
        owner_user_id: 7,
        type: 'individual',
      });
      expect(poolSpy).not.toHaveBeenCalled();
      expect(customDb.execute).toHaveBeenCalledWith(
        'INSERT INTO tenants (public_id, name, legal_name, slug, tax_id, owner_user_id, type) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [
          'tenant-pub-2',
          'Negocio de Ana',
          null,
          'negocio-de-ana',
          null,
          7,
          'individual',
        ]
      );
    });
  });
});
