import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';

describe('System and HTTP error handling', () => {
  it('GET /health returns running status, uptime, and ISO timestamp', async () => {
    const app = createApp();

    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body.mensaje).toBe('Servidor corriendo');
    expect(typeof res.body.upTimeSeconds).toBe('number');
    expect(res.body.upTimeSeconds).toBeGreaterThanOrEqual(0);
    expect(Date.parse(res.body.timestamp)).not.toBeNaN();
  });

  it('sets Helmet security headers and hides x-powered-by', async () => {
    const app = createApp();

    const res = await request(app).get('/health');

    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-dns-prefetch-control']).toBe('off');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('returns 404 ROUTE_NOT_FOUND for unknown routes', async () => {
    const app = createApp();

    const res = await request(app).get('/api/v1/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      ok: false,
      message: 'Endpoint no encontrado',
      code: 'ROUTE_NOT_FOUND',
    });
  });

  it('returns 400 INVALID_JSON when request body contains malformed JSON', async () => {
    const app = createApp();

    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": "broken');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      ok: false,
      message: 'El cuerpo de la peticion no es un JSON válido',
      code: 'INVALID_JSON',
    });
  });

  describe('CORS configuration', () => {
    it.each([
      'http://localhost:5173',
      'http://localhost:8081',
      'http://192.168.1.50:8081',
    ])('allows origin %s with credentials', async (origin) => {
      const app = createApp();

      const res = await request(app).get('/health').set('Origin', origin);

      expect(res.status).toBe(200);
      expect(res.headers['access-control-allow-origin']).toBe(origin);
      expect(res.headers['access-control-allow-credentials']).toBe('true');
    });

    it('handles OPTIONS preflight exposing mobile and auth headers', async () => {
      const app = createApp();
      const origin = 'http://localhost:8081';

      const res = await request(app)
        .options('/api/v1/auth/me')
        .set('Origin', origin)
        .set('Access-Control-Request-Method', 'GET')
        .set(
          'Access-Control-Request-Headers',
          'Content-Type, Authorization, X-Client-Platform, X-Device-Id'
        );

      expect(res.status).toBe(204);
      expect(res.headers['access-control-allow-origin']).toBe(origin);
      expect(res.headers['access-control-allow-credentials']).toBe('true');
      const allowedHeaders = res.headers['access-control-allow-headers'];
      expect(allowedHeaders).toContain('Authorization');
      expect(allowedHeaders).toContain('X-Client-Platform');
      expect(allowedHeaders).toContain('X-Device-Id');
    });

    it('rejects disallowed external origins by omitting Access-Control-Allow-Origin', async () => {
      const app = createApp();

      const res = await request(app)
        .get('/health')
        .set('Origin', 'https://evil.example.com');

      expect(res.headers['access-control-allow-origin']).toBeUndefined();
    });
  });
});
