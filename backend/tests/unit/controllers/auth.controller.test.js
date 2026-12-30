import { describe, it, expect, vi } from 'vitest';
import AuthController from '../../../src/controllers/auth.controller.js';

function createMockRes() {
  const res = {
    set: vi.fn().mockReturnThis(),
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };
  return res;
}

describe('AuthController.me', () => {
  it('sets Cache-Control: no-store and strips internal id from user and tenant', async () => {
    const req = {
      user: {
        id: 1,
        publicId: 'user-pub-1',
        name: 'Ana',
        email: 'ana@example.com',
        roles: ['owner'],
      },
      tenant: {
        id: 10,
        publicId: 'tenant-pub-1',
        name: 'Negocio de Ana',
        slug: 'negocio-de-ana',
        type: 'individual',
        status: 'active',
      },
    };
    const res = createMockRes();

    await AuthController.me(req, res);

    expect(res.set).toHaveBeenCalledWith('Cache-Control', 'no-store');
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      ok: true,
      user: {
        publicId: 'user-pub-1',
        name: 'Ana',
        email: 'ana@example.com',
        roles: ['owner'],
      },
      tenant: {
        publicId: 'tenant-pub-1',
        name: 'Negocio de Ana',
        slug: 'negocio-de-ana',
        type: 'individual',
        status: 'active',
      },
    });
    const payload = res.json.mock.calls[0][0];
    expect(payload.user).not.toHaveProperty('id');
    expect(payload.tenant).not.toHaveProperty('id');
  });

  it('returns tenant as null when req.tenant is null', async () => {
    const req = {
      user: {
        id: 1,
        publicId: 'user-pub-1',
        name: 'Ana',
        email: 'ana@example.com',
        roles: [],
      },
      tenant: null,
    };
    const res = createMockRes();

    await AuthController.me(req, res);

    expect(res.set).toHaveBeenCalledWith('Cache-Control', 'no-store');
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      ok: true,
      user: {
        publicId: 'user-pub-1',
        name: 'Ana',
        email: 'ana@example.com',
        roles: [],
      },
      tenant: null,
    });
  });

  it('returns tenant as null when req.tenant is undefined', async () => {
    const req = {
      user: {
        id: 2,
        publicId: 'user-pub-2',
        name: 'Luis',
        email: 'luis@example.com',
        roles: [],
      },
    };
    const res = createMockRes();

    await AuthController.me(req, res);

    expect(res.set).toHaveBeenCalledWith('Cache-Control', 'no-store');
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      ok: true,
      user: {
        publicId: 'user-pub-2',
        name: 'Luis',
        email: 'luis@example.com',
        roles: [],
      },
      tenant: null,
    });
  });
});
