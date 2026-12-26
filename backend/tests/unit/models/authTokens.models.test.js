import { describe, it, expect, vi } from 'vitest';
import { pool } from '../../../src/db.js';
import { AuthTokens } from '../../../src/models/authTokens.models.js';

describe('AuthTokens', () => {
  describe('create', () => {
    it('inserts token using default pool and returns boolean based on affectedRows', async () => {
      const executeSpy = vi
        .spyOn(pool, 'execute')
        .mockResolvedValueOnce([{ affectedRows: 1 }])
        .mockResolvedValueOnce([{ affectedRows: 0 }]);
      const expiresAt = new Date('2027-01-01T00:00:00.000Z');

      const created = await AuthTokens.create({
        userId: 7,
        type: 'email_verification',
        tokenHash: 'hash-1',
        expiresAt,
      });
      const failed = await AuthTokens.create({
        userId: 7,
        type: 'password_reset',
        tokenHash: 'hash-2',
        expiresAt,
      });

      expect(created).toBe(true);
      expect(failed).toBe(false);

      const [sql, params] = executeSpy.mock.calls[0];
      expect(sql).toContain('INSERT INTO auth_tokens (user_id, type, token_hash, expires_at)');
      expect(params).toEqual([7, 'email_verification', 'hash-1', expiresAt]);
    });

    it('uses provided db connection instead of default pool', async () => {
      const poolSpy = vi.spyOn(pool, 'execute');
      const customDb = {
        execute: vi.fn().mockResolvedValueOnce([{ affectedRows: 1 }]),
      };
      const expiresAt = new Date('2027-01-01T00:00:00.000Z');

      const result = await AuthTokens.create(
        {
          userId: 3,
          type: 'email_verification',
          tokenHash: 'hash-conn',
          expiresAt,
        },
        customDb
      );

      expect(result).toBe(true);
      expect(poolSpy).not.toHaveBeenCalled();
      expect(customDb.execute).toHaveBeenCalledTimes(1);
      expect(customDb.execute.mock.calls[0][1]).toEqual([
        3,
        'email_verification',
        'hash-conn',
        expiresAt,
      ]);
    });
  });

  describe('findUserByToken', () => {
    it('returns joined user row or null using default pool', async () => {
      const userRow = { id: 7, email: 'ana@example.com', email_verified_at: null };
      const executeSpy = vi
        .spyOn(pool, 'execute')
        .mockResolvedValueOnce([[userRow]])
        .mockResolvedValueOnce([[]]);

      const found = await AuthTokens.findUserByToken({
        tokenHash: 'hash-1',
        type: 'email_verification',
      });
      const missing = await AuthTokens.findUserByToken({
        tokenHash: 'missing-hash',
        type: 'email_verification',
      });

      expect(found).toEqual(userRow);
      expect(missing).toBeNull();

      const [sql, params] = executeSpy.mock.calls[0];
      expect(sql).toContain('auth_tokens t JOIN users u ON u.id = t.user_id');
      expect(sql).toContain('t.token_hash = ?');
      expect(sql).toContain('t.type = ?');
      expect(sql).toContain('LIMIT 1');
      expect(params).toEqual(['hash-1', 'email_verification']);
    });

    it('uses provided db connection instead of default pool', async () => {
      const poolSpy = vi.spyOn(pool, 'execute');
      const userRow = { id: 3, email: 'luis@example.com', email_verified_at: null };
      const customDb = {
        execute: vi.fn().mockResolvedValueOnce([[userRow]]),
      };

      const result = await AuthTokens.findUserByToken(
        { tokenHash: 'hash-conn', type: 'email_verification' },
        customDb
      );

      expect(result).toEqual(userRow);
      expect(poolSpy).not.toHaveBeenCalled();
      expect(customDb.execute).toHaveBeenCalledTimes(1);
      expect(customDb.execute.mock.calls[0][1]).toEqual(['hash-conn', 'email_verification']);
    });
  });

  describe('findValidToken', () => {
    it('returns matching valid token row or null using default pool', async () => {
      const tokenRow = { id: 10, user_id: 7 };
      const executeSpy = vi
        .spyOn(pool, 'execute')
        .mockResolvedValueOnce([[tokenRow]])
        .mockResolvedValueOnce([[]]);

      const found = await AuthTokens.findValidToken({
        tokenHash: 'valid-hash',
        type: 'password_reset',
      });
      const missing = await AuthTokens.findValidToken({
        tokenHash: 'expired-hash',
        type: 'password_reset',
      });

      expect(found).toEqual(tokenRow);
      expect(missing).toBeNull();

      const [sql, params] = executeSpy.mock.calls[0];
      expect(sql).toContain('SELECT id, user_id FROM auth_tokens');
      expect(sql).toContain('token_hash = ?');
      expect(sql).toContain('type = ?');
      expect(sql).toContain('used_at IS NULL');
      expect(sql).toContain('revoked_at IS NULL');
      expect(sql).toContain('expires_at > NOW()');
      expect(sql).toContain('LIMIT 1');
      expect(params).toEqual(['valid-hash', 'password_reset']);
    });
  });

  describe('issueWithCooldown', () => {
    it('locks user row and returns false when user does not exist', async () => {
      const executeSpy = vi.spyOn(pool, 'execute').mockResolvedValueOnce([[]]);

      const result = await AuthTokens.issueWithCooldown({
        userId: 999,
        type: 'email_verification',
        tokenHash: 'hash-1',
        expiresAt: new Date('2027-01-01T00:00:00.000Z'),
      });

      expect(result).toBe(false);
      expect(executeSpy).toHaveBeenCalledTimes(1);
      expect(executeSpy.mock.calls[0][0]).toBe(
        'SELECT id, email_verified_at FROM users WHERE id = ? FOR UPDATE'
      );
      expect(executeSpy.mock.calls[0][1]).toEqual([999]);
    });

    it('returns false and skips further queries for email_verification when user is already verified', async () => {
      const executeSpy = vi
        .spyOn(pool, 'execute')
        .mockResolvedValueOnce([[{ id: 7, email_verified_at: new Date('2026-01-01T00:00:00Z') }]]);

      const result = await AuthTokens.issueWithCooldown({
        userId: 7,
        type: 'email_verification',
        tokenHash: 'hash-1',
        expiresAt: new Date('2027-01-01T00:00:00.000Z'),
      });

      expect(result).toBe(false);
      expect(executeSpy).toHaveBeenCalledTimes(1);
    });

    it('allows password_reset for verified users, revokes pending tokens, and inserts new token', async () => {
      const expiresAt = new Date('2027-01-01T00:00:00.000Z');
      const executeSpy = vi
        .spyOn(pool, 'execute')
        .mockResolvedValueOnce([[{ id: 7, email_verified_at: new Date('2026-01-01T00:00:00Z') }]])
        .mockResolvedValueOnce([[]])
        .mockResolvedValueOnce([{ affectedRows: 1 }])
        .mockResolvedValueOnce([{ affectedRows: 1 }]);

      const result = await AuthTokens.issueWithCooldown({
        userId: 7,
        type: 'password_reset',
        tokenHash: 'reset-hash',
        expiresAt,
      });

      expect(result).toBe(true);
      expect(executeSpy).toHaveBeenCalledTimes(4);

      const [cooldownSql, cooldownParams] = executeSpy.mock.calls[1];
      expect(cooldownSql).toContain('created_at > NOW() - INTERVAL ? SECOND LIMIT 1');
      expect(cooldownParams).toEqual([7, 'password_reset', 60]);

      const [revokeSql, revokeParams] = executeSpy.mock.calls[2];
      expect(revokeSql).toContain('UPDATE auth_tokens SET revoked_at = NOW()');
      expect(revokeSql).toContain('user_id = ?');
      expect(revokeSql).toContain('type = ?');
      expect(revokeSql).toContain('used_at IS NULL');
      expect(revokeSql).toContain('revoked_at IS NULL');
      expect(revokeParams).toEqual([7, 'password_reset']);

      const [insertSql, insertParams] = executeSpy.mock.calls[3];
      expect(insertSql).toContain('INSERT INTO auth_tokens (user_id, type, token_hash, expires_at)');
      expect(insertParams).toEqual([7, 'password_reset', 'reset-hash', expiresAt]);
    });

    it('returns false and skips revoke/insert when a recent token exists within default or custom cooldown', async () => {
      const expiresAt = new Date('2027-01-01T00:00:00.000Z');
      const executeSpy = vi
        .spyOn(pool, 'execute')
        .mockResolvedValueOnce([[{ id: 7, email_verified_at: null }]])
        .mockResolvedValueOnce([[{ id: 55 }]])
        .mockResolvedValueOnce([[{ id: 7, email_verified_at: null }]])
        .mockResolvedValueOnce([[{ id: 56 }]]);

      const defaultCooldown = await AuthTokens.issueWithCooldown({
        userId: 7,
        type: 'email_verification',
        tokenHash: 'hash-default',
        expiresAt,
      });
      const customCooldown = await AuthTokens.issueWithCooldown({
        userId: 7,
        type: 'email_verification',
        tokenHash: 'hash-custom',
        expiresAt,
        cooldownSeconds: 120,
      });

      expect(defaultCooldown).toBe(false);
      expect(customCooldown).toBe(false);
      expect(executeSpy).toHaveBeenCalledTimes(4);
      expect(executeSpy.mock.calls[1][1]).toEqual([7, 'email_verification', 60]);
      expect(executeSpy.mock.calls[3][1]).toEqual([7, 'email_verification', 120]);
    });

    it('returns false when insert affectedRows is 0', async () => {
      vi.spyOn(pool, 'execute')
        .mockResolvedValueOnce([[{ id: 7, email_verified_at: null }]])
        .mockResolvedValueOnce([[]])
        .mockResolvedValueOnce([{ affectedRows: 0 }])
        .mockResolvedValueOnce([{ affectedRows: 0 }]);

      const result = await AuthTokens.issueWithCooldown({
        userId: 7,
        type: 'email_verification',
        tokenHash: 'hash-fail',
        expiresAt: new Date('2027-01-01T00:00:00.000Z'),
      });

      expect(result).toBe(false);
    });

    it('uses provided db connection instead of default pool', async () => {
      const poolSpy = vi.spyOn(pool, 'execute');
      const expiresAt = new Date('2027-01-01T00:00:00.000Z');
      const customDb = {
        execute: vi
          .fn()
          .mockResolvedValueOnce([[{ id: 3, email_verified_at: null }]])
          .mockResolvedValueOnce([[]])
          .mockResolvedValueOnce([{ affectedRows: 0 }])
          .mockResolvedValueOnce([{ affectedRows: 1 }]),
      };

      const result = await AuthTokens.issueWithCooldown(
        {
          userId: 3,
          type: 'email_verification',
          tokenHash: 'hash-conn',
          expiresAt,
        },
        customDb
      );

      expect(result).toBe(true);
      expect(poolSpy).not.toHaveBeenCalled();
      expect(customDb.execute).toHaveBeenCalledTimes(4);
    });
  });

  describe('consumeToken', () => {
    it('returns null and skips updates when no valid token row is found', async () => {
      const executeSpy = vi.spyOn(pool, 'execute').mockResolvedValueOnce([[]]);

      const result = await AuthTokens.consumeToken({
        tokenHash: 'missing-hash',
        type: 'email_verification',
      });

      expect(result).toBeNull();
      expect(executeSpy).toHaveBeenCalledTimes(1);

      const [selectSql, selectParams] = executeSpy.mock.calls[0];
      expect(selectSql).toContain('token_hash = ?');
      expect(selectSql).toContain('type = ?');
      expect(selectSql).toContain('used_at IS NULL');
      expect(selectSql).toContain('revoked_at IS NULL');
      expect(selectSql).toContain('expires_at > NOW()');
      expect(selectSql).toContain('FOR UPDATE');
      expect(selectParams).toEqual(['missing-hash', 'email_verification']);
    });

    it('marks matching token as used, revokes sibling pending tokens of same type, and returns id and userId', async () => {
      const executeSpy = vi
        .spyOn(pool, 'execute')
        .mockResolvedValueOnce([[{ id: 10, user_id: 7 }]])
        .mockResolvedValueOnce([{ affectedRows: 1 }])
        .mockResolvedValueOnce([{ affectedRows: 2 }]);

      const result = await AuthTokens.consumeToken({
        tokenHash: 'valid-hash',
        type: 'email_verification',
      });

      expect(result).toEqual({ id: 10, userId: 7 });
      expect(executeSpy).toHaveBeenCalledTimes(3);

      const [usedSql, usedParams] = executeSpy.mock.calls[1];
      expect(usedSql).toBe('UPDATE auth_tokens SET used_at = NOW() WHERE id = ?');
      expect(usedParams).toEqual([10]);

      const [revokeSql, revokeParams] = executeSpy.mock.calls[2];
      expect(revokeSql).toContain('UPDATE auth_tokens SET revoked_at = NOW()');
      expect(revokeSql).toContain('user_id = ?');
      expect(revokeSql).toContain('type = ?');
      expect(revokeSql).toContain('id <> ?');
      expect(revokeSql).toContain('used_at IS NULL');
      expect(revokeSql).toContain('revoked_at IS NULL');
      expect(revokeParams).toEqual([7, 'email_verification', 10]);
    });

    it('uses provided db connection instead of default pool', async () => {
      const poolSpy = vi.spyOn(pool, 'execute');
      const customDb = {
        execute: vi
          .fn()
          .mockResolvedValueOnce([[{ id: 10, user_id: 7 }]])
          .mockResolvedValueOnce([{ affectedRows: 1 }])
          .mockResolvedValueOnce([{ affectedRows: 0 }]),
      };

      const result = await AuthTokens.consumeToken(
        { tokenHash: 'valid-hash', type: 'email_verification' },
        customDb
      );

      expect(result).toEqual({ id: 10, userId: 7 });
      expect(poolSpy).not.toHaveBeenCalled();
      expect(customDb.execute).toHaveBeenCalledTimes(3);
    });
  });
});
