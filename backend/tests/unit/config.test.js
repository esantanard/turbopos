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
});
