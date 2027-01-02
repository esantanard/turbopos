import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  generateToken,
  generateRefreshToken,
  hashToken,
  companySlug,
  normalizeTaxId,
  normalizePhone,
  isDuplicatedKeyErr,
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

describe('Tenant and error utility functions', () => {
  describe('companySlug', () => {
    it('normalizes diacritics, lowercases, trims, collapses separators, and strips outer hyphens', () => {
      expect(companySlug('  Colmado La Esquina, S.R.L.!  ')).toBe(
        'colmado-la-esquina-s-r-l'
      );
      expect(companySlug('Café Árbol Ñandú')).toBe('cafe-arbol-nandu');
    });

    it('enforces maxLength and strips trailing hyphen introduced by slicing', () => {
      expect(companySlug('hola-mundo', 5)).toBe('hola');
      const longSlug = companySlug('a'.repeat(120), 93);
      expect(longSlug).toHaveLength(93);
      expect(longSlug).toBe('a'.repeat(93));
    });

    it('falls back to negocio for empty, punctuation-only, null, or undefined input', () => {
      expect(companySlug('')).toBe('negocio');
      expect(companySlug('   ')).toBe('negocio');
      expect(companySlug('---!!!')).toBe('negocio');
      expect(companySlug(null)).toBe('negocio');
      expect(companySlug(undefined)).toBe('negocio');
    });
  });

  describe('normalizeTaxId', () => {
    it('returns null for non-strings, empty/whitespace strings, or non-digit characters', () => {
      expect(normalizeTaxId(null)).toBeNull();
      expect(normalizeTaxId(undefined)).toBeNull();
      expect(normalizeTaxId(131123451)).toBeNull();
      expect(normalizeTaxId('')).toBeNull();
      expect(normalizeTaxId('   ')).toBeNull();
      expect(normalizeTaxId('abcdefghi')).toBeNull();
      expect(normalizeTaxId('131-1234a-1')).toBeNull();
    });

    it('formats 9-digit RNC values (raw, hyphenated, or spaced) to XXX-XXXXX-X', () => {
      expect(normalizeTaxId('131123451')).toBe('131-12345-1');
      expect(normalizeTaxId(' 131-12345-1 ')).toBe('131-12345-1');
      expect(normalizeTaxId('131 12345 1')).toBe('131-12345-1');
    });

    it('formats 11-digit cédula values (raw, hyphenated, or spaced) to XXX-XXXXXXX-X', () => {
      expect(normalizeTaxId('00112345678')).toBe('001-1234567-8');
      expect(normalizeTaxId('001-1234567-8')).toBe('001-1234567-8');
      expect(normalizeTaxId(' 001 1234567 8 ')).toBe('001-1234567-8');
    });

    it('returns null for all-digit strings whose length is neither 9 nor 11', () => {
      expect(normalizeTaxId(' 12345 ')).toBeNull();
      expect(normalizeTaxId('1234567890')).toBeNull();
    });
  });

  describe('normalizePhone', () => {
    it('removes spaces, hyphens, parentheses, and dots while preserving an optional leading +', () => {
      expect(normalizePhone('+1 809-555-1234')).toBe('+18095551234');
      expect(normalizePhone('  809-555-1234  ')).toBe('8095551234');
      expect(normalizePhone('+1 (809) 555-0105')).toBe('+18095550105');
      expect(normalizePhone('809.555.0105')).toBe('8095550105');
      expect(normalizePhone('+52 55 1234 5678')).toBe('+525512345678');
    });

    it('returns null for non-strings, empty/whitespace strings, or invalid characters', () => {
      expect(normalizePhone(null)).toBeNull();
      expect(normalizePhone(undefined)).toBeNull();
      expect(normalizePhone(8095551234)).toBeNull();
      expect(normalizePhone('')).toBeNull();
      expect(normalizePhone('   ')).toBeNull();
      expect(normalizePhone('809-ABC-1234')).toBeNull();
      expect(normalizePhone('809+555-1234')).toBeNull();
      expect(normalizePhone('++1 809-555-1234')).toBeNull();
      expect(normalizePhone('---')).toBeNull();
      expect(normalizePhone('+')).toBeNull();
    });

    it('returns null when digit count is outside 7 to 15', () => {
      expect(normalizePhone('123456')).toBeNull();
      expect(normalizePhone('1234567890123456')).toBeNull();
    });
  });

  describe('isDuplicatedKeyErr', () => {
    it('returns false for null, undefined, or non-ER_DUP_ENTRY errors', () => {
      expect(isDuplicatedKeyErr(null)).toBe(false);
      expect(isDuplicatedKeyErr(undefined)).toBe(false);
      expect(isDuplicatedKeyErr({ code: 'ER_PARSE_ERROR', sqlMessage: 'uq_users_email' }, 'uq_users_email')).toBe(false);
    });

    it('returns true when code is ER_DUP_ENTRY and keyName is omitted', () => {
      expect(isDuplicatedKeyErr({ code: 'ER_DUP_ENTRY' })).toBe(true);
    });

    it('matches keyName against sqlMessage or message and returns false otherwise', () => {
      expect(
        isDuplicatedKeyErr(
          { code: 'ER_DUP_ENTRY', sqlMessage: "Duplicate entry 'a@b.com' for key 'users.uq_users_email'" },
          'uq_users_email'
        )
      ).toBe(true);
      expect(
        isDuplicatedKeyErr(
          { code: 'ER_DUP_ENTRY', message: "Duplicate entry 'foo' for key 'tenants.uq_tenants_slug'" },
          'uq_tenants_slug'
        )
      ).toBe(true);
      expect(
        isDuplicatedKeyErr(
          { code: 'ER_DUP_ENTRY', sqlMessage: "Duplicate entry 'foo' for key 'tenants.uq_tenants_slug'" },
          'uq_users_email'
        )
      ).toBe(false);
      expect(
        isDuplicatedKeyErr({ code: 'ER_DUP_ENTRY' }, 'uq_users_email')
      ).toBe(false);
    });
  });
});
