import { describe, it, expect, vi, afterEach } from 'vitest';

describe('config', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.resetModules();
  });

  it('throws when JWT_SECRET_KEY is missing', async () => {
    vi.resetModules();
    delete process.env.JWT_SECRET_KEY;

    await expect(import('../../../src/config.js')).rejects.toThrow(
      'JWT_SECRET_KEY is required and must be at least 32 characters long'
    );
  });

  it('throws when JWT_SECRET_KEY is shorter than 32 characters', async () => {
    vi.resetModules();
    process.env.JWT_SECRET_KEY = 'a'.repeat(31);

    await expect(import('../../../src/config.js')).rejects.toThrow(
      'JWT_SECRET_KEY is required and must be at least 32 characters long'
    );
  });

  it('loads configuration with default port and dbHost when optional env vars are unset', async () => {
    vi.resetModules();
    process.env.JWT_SECRET_KEY = 'a'.repeat(32);
    delete process.env.PORT;
    delete process.env.DB_HOST;

    const { config } = await import('../../../src/config.js');

    expect(config.jwtSecretKey).toBe('a'.repeat(32));
    expect(config.port).toBe(1234);
    expect(config.dbHost).toBe('localhost');
  });

  it('uses explicit environment values when provided', async () => {
    vi.resetModules();
    process.env.JWT_SECRET_KEY = 'b'.repeat(40);
    process.env.PORT = '4000';
    process.env.DB_HOST = 'db.internal';
    process.env.DB_USERNAME = 'pos_user';
    process.env.DB_PASSWORD = 'secret';
    process.env.DB_DATABASE = 'pos_prod';

    const { config } = await import('../../../src/config.js');

    expect(config.port).toBe('4000');
    expect(config.dbHost).toBe('db.internal');
    expect(config.dbUsername).toBe('pos_user');
    expect(config.dbPassword).toBe('secret');
    expect(config.dbName).toBe('pos_prod');
  });

  describe('corsOrigins', () => {
    it('returns default dev origins as an array when NODE_ENV is not production', async () => {
      vi.resetModules();
      process.env.JWT_SECRET_KEY = 'a'.repeat(32);
      process.env.NODE_ENV = 'development';
      delete process.env.CORS_ORIGINS;
      delete process.env.FRONTEND_URL;

      const { config } = await import('../../../src/config.js');

      expect(Array.isArray(config.corsOrigins)).toBe(true);
      expect(config.corsOrigins).toEqual(
        expect.arrayContaining([
          'http://localhost:5173',
          'http://localhost:8081',
          'http://127.0.0.1:8081',
        ])
      );
    });

    it('parses comma-separated CORS_ORIGINS, trims whitespace, ignores empty entries, and includes FRONTEND_URL', async () => {
      vi.resetModules();
      process.env.JWT_SECRET_KEY = 'a'.repeat(32);
      process.env.NODE_ENV = 'test';
      process.env.CORS_ORIGINS = ' https://app.example.com , , https://mobile.example.com  ';
      process.env.FRONTEND_URL = ' https://web.example.com ';

      const { config } = await import('../../../src/config.js');

      expect(config.corsOrigins).toEqual(
        expect.arrayContaining([
          'https://app.example.com',
          'https://mobile.example.com',
          'https://web.example.com',
          'http://localhost:5173',
          'http://localhost:8081',
          'http://127.0.0.1:8081',
        ])
      );
      expect(config.corsOrigins).not.toContain('');
    });

    it('does not throw when FRONTEND_URL is unset', async () => {
      vi.resetModules();
      process.env.JWT_SECRET_KEY = 'a'.repeat(32);
      process.env.NODE_ENV = 'production';
      delete process.env.FRONTEND_URL;
      delete process.env.CORS_ORIGINS;

      const { config } = await import('../../../src/config.js');

      expect(config.corsOrigins).toEqual([]);
    });

    it('excludes default dev origins in production', async () => {
      vi.resetModules();
      process.env.JWT_SECRET_KEY = 'a'.repeat(32);
      process.env.NODE_ENV = 'production';
      process.env.FRONTEND_URL = 'https://pos.example.com';
      delete process.env.CORS_ORIGINS;

      const { config } = await import('../../../src/config.js');

      expect(config.corsOrigins).toEqual(['https://pos.example.com']);
    });
  });
});
