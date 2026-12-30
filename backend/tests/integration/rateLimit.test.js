import { describe, it, expect, vi, beforeAll, afterAll, afterEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import UserModel from '../../src/models/users.models.js';
import AuthService from '../../src/services/auth.services.js';

describe('Rate limiter middleware integration', () => {
  const originalFlag = process.env.ENABLE_RATE_LIMIT_IN_TEST;

  beforeAll(() => {
    process.env.ENABLE_RATE_LIMIT_IN_TEST = 'true';
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(() => {
    if (originalFlag === undefined) {
      delete process.env.ENABLE_RATE_LIMIT_IN_TEST;
    } else {
      process.env.ENABLE_RATE_LIMIT_IN_TEST = originalFlag;
    }
  });

  it('blocks login requests after 5 attempts from the same IP with 429 TOO_MANY_REQUESTS', async () => {
    vi.spyOn(UserModel, 'findUserForLogin').mockResolvedValue(null);
    const app = createApp();
    const ip = '10.10.10.101';
    const payload = {
      email: 'user@example.com',
      password: 'Password1!',
    };

    for (let i = 0; i < 5; i += 1) {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .set('X-Forwarded-For', ip)
        .send(payload);
      expect(res.status).toBe(401);
    }

    const blockedRes = await request(app)
      .post('/api/v1/auth/login')
      .set('X-Forwarded-For', ip)
      .send(payload);

    expect(blockedRes.status).toBe(429);
    expect(blockedRes.body).toEqual({
      ok: false,
      code: 'TOO_MANY_REQUESTS',
      error: 'Demasiados intentos fallidos, intenta nuevamente mas tarde',
    });
  });

  it('keeps authLimiter IP-scoped even when mobile clients send distinct X-Device-Id headers', async () => {
    vi.spyOn(UserModel, 'findUserForLogin').mockResolvedValue(null);
    const app = createApp();
    const ip = '10.10.10.103';
    const payload = {
      email: 'mobile@example.com',
      password: 'Password1!',
    };

    for (let i = 0; i < 5; i += 1) {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .set('X-Forwarded-For', ip)
        .set('X-Client-Platform', 'mobile')
        .set('X-Device-Id', `device_000${i}`)
        .send(payload);
      expect(res.status).toBe(401);
    }

    const blockedRes = await request(app)
      .post('/api/v1/auth/login')
      .set('X-Forwarded-For', ip)
      .set('X-Client-Platform', 'mobile')
      .set('X-Device-Id', 'device_9999')
      .send(payload);

    expect(blockedRes.status).toBe(429);
    expect(blockedRes.body.code).toBe('TOO_MANY_REQUESTS');
  });

  it('does not block successful login requests from the same IP after more than 5 attempts', async () => {
    vi.spyOn(AuthService, 'login').mockResolvedValue({
      status: 'ok',
      token: 'access-token',
      refreshToken: 'refresh-token',
      refreshExpiresAt: new Date(Date.now() + 60_000),
      user: {
        publicId: 'u-1',
        name: 'Test',
        tenantId: 't-1',
        role: 'owner',
      },
    });
    const app = createApp();
    const ip = '10.10.10.104';
    const payload = {
      email: 'user@example.com',
      password: 'Password1!',
    };

    for (let i = 0; i < 6; i += 1) {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .set('X-Forwarded-For', ip)
        .send(payload);
      expect(res.status).toBe(200);
    }
  });

  it('skips rate limiting on the Chrome DevTools well-known path', async () => {
    const app = createApp();
    const ip = '10.10.10.102';

    for (let i = 0; i < 10; i += 1) {
      const res = await request(app)
        .get('/.well-known/appspecific/com.chrome.devtools')
        .set('X-Forwarded-For', ip);
      expect(res.status).not.toBe(429);
    }
  });
});
