import { describe, it, expect, vi } from 'vitest';
import { pool, withTransaction } from '../../src/db.js';

function createFakeConnection(overrides = {}) {
  return {
    beginTransaction: vi.fn().mockResolvedValue(),
    commit: vi.fn().mockResolvedValue(),
    rollback: vi.fn().mockResolvedValue(),
    release: vi.fn(),
    ...overrides,
  };
}

describe('withTransaction', () => {
  it('begins transaction, passes connection to callback, commits, releases, and returns result', async () => {
    const conn = createFakeConnection();
    vi.spyOn(pool, 'getConnection').mockResolvedValue(conn);
    const callback = vi.fn().mockResolvedValue({ ok: true });

    const result = await withTransaction(callback);

    expect(result).toEqual({ ok: true });
    expect(conn.beginTransaction).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith(conn);
    expect(conn.commit).toHaveBeenCalledTimes(1);
    expect(conn.rollback).not.toHaveBeenCalled();
    expect(conn.release).toHaveBeenCalledTimes(1);
  });

  it('rolls back, releases connection, and rethrows original error when callback throws', async () => {
    const conn = createFakeConnection();
    vi.spyOn(pool, 'getConnection').mockResolvedValue(conn);
    const originalError = new Error('Query failed');

    await expect(
      withTransaction(async () => {
        throw originalError;
      })
    ).rejects.toBe(originalError);

    expect(conn.beginTransaction).toHaveBeenCalledTimes(1);
    expect(conn.commit).not.toHaveBeenCalled();
    expect(conn.rollback).toHaveBeenCalledTimes(1);
    expect(conn.release).toHaveBeenCalledTimes(1);
  });

  it('logs rollback failure, releases connection, and still rethrows original callback error', async () => {
    const rollbackError = new Error('Rollback failed');
    const conn = createFakeConnection({
      rollback: vi.fn().mockRejectedValue(rollbackError),
    });
    vi.spyOn(pool, 'getConnection').mockResolvedValue(conn);
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const originalError = new Error('Primary failure');

    await expect(
      withTransaction(async () => {
        throw originalError;
      })
    ).rejects.toBe(originalError);

    expect(conn.commit).not.toHaveBeenCalled();
    expect(conn.rollback).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalledWith('[DB] Rollback failed:', rollbackError);
    expect(conn.release).toHaveBeenCalledTimes(1);
  });
});
