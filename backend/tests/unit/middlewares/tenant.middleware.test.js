import { describe, it, expect, vi } from 'vitest';
import requireTenant from '../../../src/middlewares/tenant.middleware.js';
import {
  getTenantContext,
  getRequiredTenantId,
} from '../../../src/context/tenant.context.js';
import AppError from '../../../src/utils/appError.js';

describe('tenant.middleware (requireTenant)', () => {
  it.each([
    ['missing req.tenant', {}],
    ['null req.tenant', { tenant: null }],
    ['missing tenant.id', { tenant: { publicId: 't-1', status: 'active' } }],
    ['null tenant.id', { tenant: { id: null, publicId: 't-1', status: 'active' } }],
  ])('calls next with 403 TENANT_REQUIRED when %s', (_label, req) => {
    const next = vi.fn();

    requireTenant(req, {}, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(403);
    expect(err.code).toBe('TENANT_REQUIRED');
    expect(getTenantContext()).toBeNull();
  });

  it.each(['suspended', 'cancelled', undefined])(
    'calls next with 403 TENANT_INACTIVE for disallowed status %s',
    (status) => {
      const req = {
        tenant: { id: 10, publicId: 't-10', status },
        user: { id: 1 },
      };
      const next = vi.fn();

      requireTenant(req, {}, next);

      expect(next).toHaveBeenCalledTimes(1);
      const err = next.mock.calls[0][0];
      expect(err).toBeInstanceOf(AppError);
      expect(err.statusCode).toBe(403);
      expect(err.code).toBe('TENANT_INACTIVE');
      expect(getTenantContext()).toBeNull();
    }
  );

  it.each(['active', 'trial'])(
    'allows status %s and runs next inside tenant context',
    (status) => {
      const req = {
        tenant: { id: 10, publicId: 't-10', status },
        user: { id: 42 },
      };
      let capturedContext = null;
      let capturedTenantId = null;
      const next = vi.fn(() => {
        capturedContext = getTenantContext();
        capturedTenantId = getRequiredTenantId();
      });

      requireTenant(req, {}, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith();
      expect(capturedContext).toEqual({
        tenantId: 10,
        tenantPublicId: 't-10',
        userId: 42,
      });
      expect(capturedTenantId).toBe(10);
      expect(getTenantContext()).toBeNull();
    }
  );

  it.each([
    ['req.user is undefined', { tenant: { id: 10, publicId: 't-10', status: 'active' } }],
    [
      'req.user.id is undefined',
      { tenant: { id: 10, publicId: 't-10', status: 'active' }, user: {} },
    ],
  ])('sets userId to null safely when %s', (_label, req) => {
    let capturedContext = null;
    const next = vi.fn(() => {
      capturedContext = getTenantContext();
    });

    requireTenant(req, {}, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith();
    expect(capturedContext).toEqual({
      tenantId: 10,
      tenantPublicId: 't-10',
      userId: null,
    });
  });
});
