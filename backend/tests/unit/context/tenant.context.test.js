import { describe, it, expect, afterEach } from 'vitest';
import {
  runWithTenantContext,
  getTenantContext,
  getRequiredTenantId,
  _setTenantContextDirectly,
} from '../../../src/context/tenant.context.js';
import AppError from '../../../src/utils/appError.js';

describe('tenant.context', () => {
  afterEach(() => {
    _setTenantContextDirectly(undefined);
  });

  it('returns null from getTenantContext outside any active context', () => {
    expect(getTenantContext()).toBeNull();
  });

  it('exposes context and tenantId inside runWithTenantContext and clears after completion', () => {
    const context = { tenantId: 10, tenantPublicId: 'tenant-pub-10', userId: 1 };

    const result = runWithTenantContext(context, () => {
      expect(getTenantContext()).toEqual(context);
      expect(getRequiredTenantId()).toBe(10);
      return 'done';
    });

    expect(result).toBe('done');
    expect(getTenantContext()).toBeNull();
  });

  it('preserves context across async boundaries and isolates concurrent runs', async () => {
    const [resA, resB] = await Promise.all([
      runWithTenantContext(
        { tenantId: 1, tenantPublicId: 't-1', userId: 100 },
        async () => {
          await new Promise((resolve) => setTimeout(resolve, 15));
          return { ctx: getTenantContext(), id: getRequiredTenantId() };
        }
      ),
      runWithTenantContext(
        { tenantId: 2, tenantPublicId: 't-2', userId: 200 },
        async () => {
          await new Promise((resolve) => setTimeout(resolve, 5));
          return { ctx: getTenantContext(), id: getRequiredTenantId() };
        }
      ),
    ]);

    expect(resA).toEqual({
      ctx: { tenantId: 1, tenantPublicId: 't-1', userId: 100 },
      id: 1,
    });
    expect(resB).toEqual({
      ctx: { tenantId: 2, tenantPublicId: 't-2', userId: 200 },
      id: 2,
    });
    expect(getTenantContext()).toBeNull();
  });

  it('throws 403 TENANT_CONTEXT_MISSING AppError when called outside context or without tenantId', () => {
    expect(() => getRequiredTenantId()).toThrow(AppError);
    try {
      getRequiredTenantId();
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect(err.statusCode).toBe(403);
      expect(err.code).toBe('TENANT_CONTEXT_MISSING');
      expect(err.message).toBe('Tenant es requerido');
    }

    for (const ctx of [{}, { tenantId: null }, { tenantId: undefined }]) {
      runWithTenantContext(ctx, () => {
        try {
          getRequiredTenantId();
          expect.unreachable('Should have thrown AppError');
        } catch (err) {
          expect(err).toBeInstanceOf(AppError);
          expect(err.statusCode).toBe(403);
          expect(err.code).toBe('TENANT_CONTEXT_MISSING');
        }
      });
    }
  });

  it('sets context directly via _setTenantContextDirectly', () => {
    const context = { tenantId: 99, tenantPublicId: 't-99', userId: 7 };
    _setTenantContextDirectly(context);

    expect(getTenantContext()).toEqual(context);
    expect(getRequiredTenantId()).toBe(99);
  });
});
