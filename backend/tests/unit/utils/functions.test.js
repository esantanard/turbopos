import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  generateToken,
  generateRefreshToken,
  hashToken,
} from '../../../src/utils/functions.js';

describe('Token utility functions', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  describe('hashToken', () => {
    it('returns a deterministic 64-character SHA-256 hex digest', () => {
      const first = hashToken('sample-token');
      const second = hashToken('sample-token');

      expect(first).toMatch(/^[a-f0-9]{64}$/);
      expect(first).toBe(second);
    });

    it('produces distinct hashes for distinct inputs', () => {
      expect(hashToken('token-a')).not.toBe(hashToken('token-b'));
    });
  });

  describe('generateToken', () => {
    it('generates a 64-char hex token matching its SHA-256 hash and expires in 15 minutes', () => {
      const now = new Date('2026-01-01T00:00:00.000Z');
      vi.useFakeTimers();
      vi.setSystemTime(now);

      const result = generateToken();

      expect(result.token).toMatch(/^[a-f0-9]{64}$/);
      expect(result.tokenHash).toBe(hashToken(result.token));
      expect(result.tokenExpirationAt).toBeInstanceOf(Date);
      expect(result.tokenExpirationAt.getTime()).toBe(now.getTime() + 15 * 60 * 1000);
    });

    it('generates unique tokens across consecutive calls', () => {
      const first = generateToken();
      const second = generateToken();

      expect(first.token).not.toBe(second.token);
      expect(first.tokenHash).not.toBe(second.tokenHash);
    });
  });

  describe('generateRefreshToken', () => {
    it('defaults to 30 days expiration and hashes the generated token', () => {
      const now = new Date('2026-01-01T00:00:00.000Z');
      vi.useFakeTimers();
      vi.setSystemTime(now);

      const result = generateRefreshToken();

      expect(result.token).toMatch(/^[a-f0-9]{64}$/);
      expect(result.tokenHash).toBe(hashToken(result.token));
      expect(result.expiresAt).toBeInstanceOf(Date);
      expect(result.expiresAt.getTime()).toBe(
        now.getTime() + 30 * 24 * 60 * 60 * 1000
      );
    });

    it('supports a custom expiration window in days', () => {
      const now = new Date('2026-01-01T00:00:00.000Z');
      vi.useFakeTimers();
      vi.setSystemTime(now);

      const result = generateRefreshToken(7);

      expect(result.expiresAt.getTime()).toBe(
        now.getTime() + 7 * 24 * 60 * 60 * 1000
      );
    });
  });
});
