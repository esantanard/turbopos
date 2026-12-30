import { describe, it, expect, vi } from 'vitest';
import { pool } from '../../../src/db.js';
import UserModel from '../../../src/models/users.models.js';

describe('UserModel (auth queries)', () => {
  it('findUserByEmail returns matching user or undefined and supports custom db connection', async () => {
    const user = { id: 1, public_id: 'pub-1', name: 'Ana', email: 'ana@example.com' };
    const executeSpy = vi
      .spyOn(pool, 'execute')
      .mockResolvedValueOnce([[user]])
      .mockResolvedValueOnce([[]]);

    expect(await UserModel.findUserByEmail({ email: 'ana@example.com' })).toEqual(user);
    expect(await UserModel.findUserByEmail({ email: 'none@example.com' })).toBeUndefined();
    expect(executeSpy.mock.calls[0][0]).toBe(
      'SELECT id, public_id, name, email FROM users WHERE email = ?'
    );
    expect(executeSpy.mock.calls[0][1]).toEqual(['ana@example.com']);

    executeSpy.mockClear();
    const customDb = {
      execute: vi.fn().mockResolvedValueOnce([[user]]),
    };
    expect(await UserModel.findUserByEmail({ email: 'ana@example.com' }, customDb)).toEqual(user);
    expect(executeSpy).not.toHaveBeenCalled();
    expect(customDb.execute).toHaveBeenCalledWith(
      'SELECT id, public_id, name, email FROM users WHERE email = ?',
      ['ana@example.com']
    );
  });

  it('create inserts user and returns id and public_id', async () => {
    const executeSpy = vi.spyOn(pool, 'execute').mockResolvedValue([{ insertId: 12 }]);

    const res = await UserModel.create({
      name: 'Ana',
      public_id: 'pub-1',
      email: 'ana@example.com',
      hashedPassword: 'hash',
    });

    expect(res).toEqual({ id: 12, public_id: 'pub-1' });
    expect(executeSpy.mock.calls[0][0]).toBe(
      'INSERT INTO users (name, public_id, email, password) VALUES (?, ?, ?, ?)'
    );
    expect(executeSpy.mock.calls[0][1]).toEqual([
      'Ana',
      'pub-1',
      'ana@example.com',
      'hash',
    ]);
  });

  it('create uses provided db connection instead of default pool', async () => {
    const poolSpy = vi.spyOn(pool, 'execute');
    const customDb = {
      execute: vi.fn().mockResolvedValue([{ insertId: 25 }]),
    };

    const res = await UserModel.create(
      {
        name: 'Luis',
        public_id: 'pub-2',
        email: 'luis@example.com',
        hashedPassword: 'hash',
      },
      customDb
    );

    expect(res).toEqual({ id: 25, public_id: 'pub-2' });
    expect(poolSpy).not.toHaveBeenCalled();
    expect(customDb.execute).toHaveBeenCalledWith(
      'INSERT INTO users (name, public_id, email, password) VALUES (?, ?, ?, ?)',
      ['Luis', 'pub-2', 'luis@example.com', 'hash']
    );
  });

  it('findUserForLogin returns row or null', async () => {
    const row = { id: 1, public_id: 'pub-1', email: 'ana@example.com', password: 'hash' };
    vi.spyOn(pool, 'execute')
      .mockResolvedValueOnce([[row]])
      .mockResolvedValueOnce([[]]);

    expect(await UserModel.findUserForLogin('ana@example.com')).toEqual(row);
    expect(await UserModel.findUserForLogin('missing@example.com')).toBeNull();
  });

  it('findUserByPublicId returns row or null', async () => {
    const row = { id: 1, public_id: 'pub-1', name: 'Ana', email: 'ana@example.com' };
    const executeSpy = vi
      .spyOn(pool, 'execute')
      .mockResolvedValueOnce([[row]])
      .mockResolvedValueOnce([[]]);

    expect(await UserModel.findUserByPublicId('pub-1')).toEqual(row);
    expect(await UserModel.findUserByPublicId('missing')).toBeNull();
    expect(executeSpy.mock.calls[0]).toEqual([
      'SELECT id, public_id, name, email FROM users WHERE public_id = ?',
      ['pub-1'],
    ]);
  });

  it('verifyUser updates email_verified_at only when unverified and supports custom db connection', async () => {
    const executeSpy = vi
      .spyOn(pool, 'execute')
      .mockResolvedValueOnce([{ affectedRows: 1 }])
      .mockResolvedValueOnce([{ affectedRows: 0 }]);

    expect(await UserModel.verifyUser(1)).toBe(true);
    expect(await UserModel.verifyUser(1)).toBe(false);
    expect(executeSpy.mock.calls[0][0]).toBe(
      'UPDATE users SET email_verified_at = NOW() WHERE id = ? AND email_verified_at IS NULL'
    );
    expect(executeSpy.mock.calls[0][1]).toEqual([1]);

    const customDb = {
      execute: vi.fn().mockResolvedValueOnce([{ affectedRows: 1 }]),
    };
    expect(await UserModel.verifyUser(7, customDb)).toBe(true);
    expect(customDb.execute).toHaveBeenCalledWith(
      'UPDATE users SET email_verified_at = NOW() WHERE id = ? AND email_verified_at IS NULL',
      [7]
    );
  });

  it('resetPassword updates only password and supports custom db connection', async () => {
    const executeSpy = vi
      .spyOn(pool, 'execute')
      .mockResolvedValueOnce([{ affectedRows: 1 }])
      .mockResolvedValueOnce([{ affectedRows: 0 }]);

    expect(await UserModel.resetPassword(1, 'new-hash')).toBe(true);
    expect(await UserModel.resetPassword(999, 'new-hash')).toBe(false);
    expect(executeSpy.mock.calls[0][0]).toBe('UPDATE users SET password = ? WHERE id = ?');
    expect(executeSpy.mock.calls[0][1]).toEqual(['new-hash', 1]);
    expect(executeSpy.mock.calls[0][0]).not.toContain('email_verification_token');
    expect(executeSpy.mock.calls[0][0]).not.toContain('token_expires_at');

    executeSpy.mockClear();
    const customDb = {
      execute: vi.fn().mockResolvedValueOnce([{ affectedRows: 1 }]),
    };
    expect(await UserModel.resetPassword(7, 'new-hash', customDb)).toBe(true);
    expect(executeSpy).not.toHaveBeenCalled();
    expect(customDb.execute).toHaveBeenCalledWith('UPDATE users SET password = ? WHERE id = ?', [
      'new-hash',
      7,
    ]);
  });

  it('updateLastTenantId binds [tenantId, userId] in order and supports custom db connection', async () => {
    const executeSpy = vi
      .spyOn(pool, 'execute')
      .mockResolvedValueOnce([{ affectedRows: 1 }])
      .mockResolvedValueOnce([{ affectedRows: 0 }]);

    expect(await UserModel.updateLastTenantId(10, 42)).toBe(true);
    expect(await UserModel.updateLastTenantId(10, 999)).toBe(false);
    expect(executeSpy.mock.calls[0][0]).toBe(
      'UPDATE users SET last_tenant_id = ? WHERE id = ?'
    );
    expect(executeSpy.mock.calls[0][1]).toEqual([10, 42]);

    executeSpy.mockClear();
    const customDb = {
      execute: vi.fn().mockResolvedValueOnce([{ affectedRows: 1 }]),
    };
    expect(await UserModel.updateLastTenantId(5, 7, customDb)).toBe(true);
    expect(executeSpy).not.toHaveBeenCalled();
    expect(customDb.execute).toHaveBeenCalledWith(
      'UPDATE users SET last_tenant_id = ? WHERE id = ?',
      [5, 7]
    );
  });
});
