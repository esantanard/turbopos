import { describe, it, expect, vi } from 'vitest';
import { pool } from '../../../src/db.js';
import UserModel from '../../../src/models/users.models.js';

describe('UserModel (auth queries)', () => {
  it('findUserByEmail returns matching user or undefined', async () => {
    const user = { public_id: 'pub-1', name: 'Ana', email: 'ana@example.com' };
    vi.spyOn(pool, 'execute')
      .mockResolvedValueOnce([[user]])
      .mockResolvedValueOnce([[]]);

    expect(await UserModel.findUserByEmail({ email: 'ana@example.com' })).toEqual(user);
    expect(await UserModel.findUserByEmail({ email: 'none@example.com' })).toBeUndefined();
  });

  it('create inserts user and returns public_id', async () => {
    const executeSpy = vi.spyOn(pool, 'execute').mockResolvedValue([{}]);
    const tokenExpirationAt = new Date('2027-01-01T00:00:00.000Z');

    const res = await UserModel.create({
      name: 'Ana',
      public_id: 'pub-1',
      email: 'ana@example.com',
      hashedPassword: 'hash',
      tokenHash: 'thash',
      tokenExpirationAt,
    });

    expect(res).toEqual({ public_id: 'pub-1' });
    expect(executeSpy.mock.calls[0][1]).toEqual([
      'Ana',
      'pub-1',
      'ana@example.com',
      'hash',
      'thash',
      tokenExpirationAt,
    ]);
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
    const row = { public_id: 'pub-1', name: 'Ana', email: 'ana@example.com' };
    vi.spyOn(pool, 'execute')
      .mockResolvedValueOnce([[row]])
      .mockResolvedValueOnce([[]]);

    expect(await UserModel.findUserByPublicId('pub-1')).toEqual(row);
    expect(await UserModel.findUserByPublicId('missing')).toBeNull();
  });

  it('findUnverifiedUserByToken and findUserByValidToken return first matching row', async () => {
    const row = { id: 1, email: 'ana@example.com' };
    vi.spyOn(pool, 'execute')
      .mockResolvedValueOnce([[row]])
      .mockResolvedValueOnce([[row]]);

    expect(await UserModel.findUnverifiedUserByToken('hash-1')).toEqual(row);
    expect(await UserModel.findUserByValidToken('hash-2')).toEqual(row);
  });

  it('verifyUser, saveResetToken, and resetPassword return affectedRows > 0 boolean', async () => {
    vi.spyOn(pool, 'execute')
      .mockResolvedValueOnce([{ affectedRows: 1 }])
      .mockResolvedValueOnce([{ affectedRows: 0 }])
      .mockResolvedValueOnce([{ affectedRows: 1 }])
      .mockResolvedValueOnce([{ affectedRows: 0 }]);

    expect(await UserModel.verifyUser(1)).toBe(true);
    expect(await UserModel.saveResetToken('none@example.com', 'h', new Date())).toBe(false);
    expect(await UserModel.resetPassword(1, 'new-hash')).toBe(true);
    expect(await UserModel.resetPassword(999, 'new-hash')).toBe(false);
  });
});
