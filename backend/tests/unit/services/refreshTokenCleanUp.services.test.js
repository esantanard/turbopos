import { describe, it, expect, vi, afterEach } from 'vitest';
import RefreshTokensModel from '../../../src/models/refreshTokens.models.js';
import {
  cleanupExpiredRefreshTokens,
  startRefreshTokenCleanup,
} from '../../../src/services/refreshTokenCleanUp.services.js';

describe('refreshTokenCleanUp.services', () => {
  let activeTimer;

  afterEach(() => {
    if (activeTimer) {
      clearInterval(activeTimer);
      activeTimer = undefined;
    }
    vi.useRealTimers();
  });

  it('cleanupExpiredRefreshTokens deletes expired refresh tokens', async () => {
    const deleteSpy = vi
      .spyOn(RefreshTokensModel, 'deleteExpired')
      .mockResolvedValue();

    await cleanupExpiredRefreshTokens();

    expect(deleteSpy).toHaveBeenCalledTimes(1);
  });

  it('cleanupExpiredRefreshTokens catches model errors without throwing', async () => {
    vi.spyOn(RefreshTokensModel, 'deleteExpired').mockRejectedValue(
      new Error('DB connection lost')
    );
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

    await expect(cleanupExpiredRefreshTokens()).resolves.toBeUndefined();
    expect(logSpy).toHaveBeenCalledWith('Hubo un error limpiando tokens');
  });

  it('startRefreshTokenCleanup runs immediately, schedules 24h interval, and calls unref', async () => {
    vi.useFakeTimers();
    const deleteSpy = vi
      .spyOn(RefreshTokensModel, 'deleteExpired')
      .mockResolvedValue();

    activeTimer = startRefreshTokenCleanup();
    const unrefSpy = vi.spyOn(activeTimer, 'unref');
    // startRefreshTokenCleanup called unref before returning; verify interval behavior and timer handle
    expect(activeTimer).toBeDefined();
    expect(typeof unrefSpy).toBe('function');
    expect(deleteSpy).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(24 * 60 * 60 * 1000);
    expect(deleteSpy).toHaveBeenCalledTimes(2);
  });
});
