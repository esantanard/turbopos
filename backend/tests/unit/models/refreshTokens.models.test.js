import { describe, it, expect, vi } from 'vitest';
import { pool } from '../../../src/db.js';
import RefreshTokensModel from '../../../src/models/refreshTokens.models.js';

function createFakeConnection(executeMock) {
  return {
    beginTransaction: vi.fn().mockResolvedValue(),
    execute: executeMock,
    commit: vi.fn().mockResolvedValue(),
    rollback: vi.fn().mockResolvedValue(),
    release: vi.fn(),
  };
}

describe('RefreshTokensModel', () => {
  describe('create', () => {
    it('inserts token metadata, truncates userAgent (255) and ip (45), and returns insertId', async () => {
      const executeSpy = vi
        .spyOn(pool, 'execute')
        .mockResolvedValue([{ insertId: 42 }]);
      const expiresAt = new Date('2027-01-01T00:00:00.000Z');

      const id = await RefreshTokensModel.create({
        userId: 7,
        tokenHash: 'hash-1',
        familyId: 'fam-1',
        expiresAt,
        userAgent: 'A'.repeat(300),
        ip: '1'.repeat(60),
      });

      expect(id).toBe(42);
      const [, params] = executeSpy.mock.calls[0];
      expect(params[0]).toBe(7);
      expect(params[1]).toBe('hash-1');
      expect(params[2]).toBe('fam-1');
      expect(params[3]).toBe(expiresAt);
      expect(params[4]).toHaveLength(255);
      expect(params[5]).toHaveLength(45);
    });

    it('stores null when userAgent and ip are omitted', async () => {
      const executeSpy = vi
        .spyOn(pool, 'execute')
        .mockResolvedValue([{ insertId: 10 }]);

      await RefreshTokensModel.create({
        userId: 1,
        tokenHash: 'hash-2',
        familyId: 'fam-2',
        expiresAt: new Date(),
      });

      const [, params] = executeSpy.mock.calls[0];
      expect(params[4]).toBeNull();
      expect(params[5]).toBeNull();
    });
  });

  describe('findByHash', () => {
    it('returns the matching session row or null when not found', async () => {
      const row = { id: 5, user_id: 2, public_id: 'pub-2' };
      vi.spyOn(pool, 'execute')
        .mockResolvedValueOnce([[row]])
        .mockResolvedValueOnce([[]]);

      expect(await RefreshTokensModel.findByHash('h1')).toEqual(row);
      expect(await RefreshTokensModel.findByHash('missing')).toBeNull();
    });
  });

  describe('rotate', () => {
    const baseInput = {
      currentId: 10,
      userId: 1,
      tokenHash: 'new-hash',
      familyId: 'fam-1',
      expiresAt: new Date('2027-01-01T00:00:00.000Z'),
      graceSeconds: 15,
    };

    it('returns missing and rolls back when token row does not exist', async () => {
      const conn = createFakeConnection(vi.fn().mockResolvedValueOnce([[]]));
      vi.spyOn(pool, 'getConnection').mockResolvedValue(conn);

      const result = await RefreshTokensModel.rotate(baseInput);

      expect(result).toEqual({ status: 'missing' });
      expect(conn.rollback).toHaveBeenCalledTimes(1);
      expect(conn.commit).not.toHaveBeenCalled();
      expect(conn.release).toHaveBeenCalledTimes(1);
    });

    it('returns revoked when token was revoked without replacement', async () => {
      const conn = createFakeConnection(
        vi.fn().mockResolvedValueOnce([
          [{ id: 10, revoked_at: new Date(), replaced_by_id: null, expires_at: new Date('2027-01-01'), revoked_seconds_ago: 2 }],
        ])
      );
      vi.spyOn(pool, 'getConnection').mockResolvedValue(conn);

      const result = await RefreshTokensModel.rotate(baseInput);

      expect(result).toEqual({ status: 'revoked' });
      expect(conn.rollback).toHaveBeenCalledTimes(1);
      expect(conn.release).toHaveBeenCalledTimes(1);
    });

    it('returns race when token was replaced within graceSeconds', async () => {
      const conn = createFakeConnection(
        vi.fn().mockResolvedValueOnce([
          [{ id: 10, revoked_at: new Date(), replaced_by_id: 11, expires_at: new Date('2027-01-01'), revoked_seconds_ago: 5 }],
        ])
      );
      vi.spyOn(pool, 'getConnection').mockResolvedValue(conn);

      const result = await RefreshTokensModel.rotate(baseInput);

      expect(result).toEqual({ status: 'race' });
      expect(conn.rollback).toHaveBeenCalledTimes(1);
      expect(conn.release).toHaveBeenCalledTimes(1);
    });

    it('returns reused when token was replaced outside graceSeconds', async () => {
      const conn = createFakeConnection(
        vi.fn().mockResolvedValueOnce([
          [{ id: 10, revoked_at: new Date(), replaced_by_id: 11, expires_at: new Date('2027-01-01'), revoked_seconds_ago: 15 }],
        ])
      );
      vi.spyOn(pool, 'getConnection').mockResolvedValue(conn);

      const result = await RefreshTokensModel.rotate(baseInput);

      expect(result).toEqual({ status: 'reused' });
      expect(conn.rollback).toHaveBeenCalledTimes(1);
      expect(conn.release).toHaveBeenCalledTimes(1);
    });

    it('marks token revoked, commits, and returns expired when expires_at is in the past', async () => {
      const execute = vi
        .fn()
        .mockResolvedValueOnce([
          [{ id: 10, revoked_at: null, replaced_by_id: null, expires_at: new Date(Date.now() - 60_000), revoked_seconds_ago: null }],
        ])
        .mockResolvedValueOnce([{ affectedRows: 1 }]);
      const conn = createFakeConnection(execute);
      vi.spyOn(pool, 'getConnection').mockResolvedValue(conn);

      const result = await RefreshTokensModel.rotate(baseInput);

      expect(result).toEqual({ status: 'expired' });
      expect(execute).toHaveBeenCalledTimes(2);
      expect(conn.commit).toHaveBeenCalledTimes(1);
      expect(conn.release).toHaveBeenCalledTimes(1);
    });

    it('inserts replacement token, revokes current token with replaced_by_id, and returns ok', async () => {
      const execute = vi
        .fn()
        .mockResolvedValueOnce([
          [{ id: 10, revoked_at: null, replaced_by_id: null, expires_at: new Date(Date.now() + 60_000), revoked_seconds_ago: null }],
        ])
        .mockResolvedValueOnce([{ insertId: 99 }])
        .mockResolvedValueOnce([{ affectedRows: 1 }]);
      const conn = createFakeConnection(execute);
      vi.spyOn(pool, 'getConnection').mockResolvedValue(conn);

      const result = await RefreshTokensModel.rotate({
        ...baseInput,
        userAgent: 'TestAgent',
        ip: '127.0.0.1',
      });

      expect(result).toEqual({ status: 'ok', id: 99 });
      expect(execute).toHaveBeenCalledTimes(3);
      expect(execute.mock.calls[2][1]).toEqual([99, 10]);
      expect(conn.commit).toHaveBeenCalledTimes(1);
      expect(conn.release).toHaveBeenCalledTimes(1);
    });

    it('rolls back and releases connection if a database error occurs mid-transaction', async () => {
      const execute = vi
        .fn()
        .mockResolvedValueOnce([
          [{ id: 10, revoked_at: null, replaced_by_id: null, expires_at: new Date(Date.now() + 60_000), revoked_seconds_ago: null }],
        ])
        .mockRejectedValueOnce(new Error('Insert failed'));
      const conn = createFakeConnection(execute);
      vi.spyOn(pool, 'getConnection').mockResolvedValue(conn);

      await expect(RefreshTokensModel.rotate(baseInput)).rejects.toThrow('Insert failed');
      expect(conn.rollback).toHaveBeenCalledTimes(1);
      expect(conn.release).toHaveBeenCalledTimes(1);
    });
  });

  describe('revocation and cleanup queries', () => {
    it('revoke returns true when a row is updated and false otherwise', async () => {
      const executeSpy = vi
        .spyOn(pool, 'execute')
        .mockResolvedValueOnce([{ affectedRows: 1 }])
        .mockResolvedValueOnce([{ affectedRows: 0 }]);

      expect(await RefreshTokensModel.revoke(1)).toBe(true);
      expect(await RefreshTokensModel.revoke(999)).toBe(false);
      expect(executeSpy.mock.calls[0][0]).toContain('revoked_at');
      expect(executeSpy.mock.calls[0][0]).not.toMatch(/\brevoke_at\b/);
    });

    it('revokeFamily, revokeAllForUser, and deleteExpired execute expected SQL parameters', async () => {
      const executeSpy = vi.spyOn(pool, 'execute').mockResolvedValue([{}]);

      await RefreshTokensModel.revokeFamily('fam-1');
      await RefreshTokensModel.revokeAllForUser(5);
      await RefreshTokensModel.deleteExpired();

      expect(executeSpy).toHaveBeenCalledTimes(3);
      expect(executeSpy.mock.calls[0][1]).toEqual(['fam-1']);
      expect(executeSpy.mock.calls[1][1]).toEqual([5]);
      for (const [sql] of executeSpy.mock.calls) {
        expect(sql).toContain('revoked_at');
        expect(sql).not.toMatch(/\brevoke_at\b/);
      }
    });

    it('revokeAllForUser uses provided db connection instead of default pool', async () => {
      const poolSpy = vi.spyOn(pool, 'execute');
      const customDb = {
        execute: vi.fn().mockResolvedValueOnce([{ affectedRows: 2 }]),
      };

      await RefreshTokensModel.revokeAllForUser(5, customDb);

      expect(poolSpy).not.toHaveBeenCalled();
      expect(customDb.execute).toHaveBeenCalledWith(
        'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL',
        [5]
      );
    });
  });
});
