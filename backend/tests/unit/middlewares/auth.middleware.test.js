import { describe, it, expect, vi, afterEach } from 'vitest';
import AuthMiddleware, {
  extractBearerToken,
  isMobileClient,
} from '../../../src/middlewares/auth.middleware.js';
import AuthService from '../../../src/services/auth.services.js';
import AppError from '../../../src/utils/appError.js';

describe('auth.middleware', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('extractBearerToken', () => {
    it('extracts a valid Bearer token case-insensitively', () => {
      expect(
        extractBearerToken({ headers: { authorization: 'Bearer abc.def-123_~+/=' } })
      ).toBe('abc.def-123_~+/=');
      expect(
        extractBearerToken({ headers: { authorization: '  bearer tokenValue123  ' } })
      ).toBe('tokenValue123');
    });

    it('returns null when authorization header is missing, non-Bearer, or malformed', () => {
      expect(extractBearerToken({ headers: {} })).toBeNull();
      expect(extractBearerToken({})).toBeNull();
      expect(extractBearerToken({ headers: { authorization: 'Basic dXNlcjpwYXNz' } })).toBeNull();
      expect(extractBearerToken({ headers: { authorization: 'Bearer ' } })).toBeNull();
      expect(extractBearerToken({ headers: { authorization: 'Bearer has space' } })).toBeNull();
      expect(extractBearerToken({ headers: { authorization: 'Bearer bad!char' } })).toBeNull();
      expect(extractBearerToken({ headers: { authorization: ['Bearer tok'] } })).toBeNull();
    });
  });

  describe('isMobileClient', () => {
    it('returns true when x-client-platform header is mobile via req.get or req.headers', () => {
      const reqWithGet = {
        get: (name) => (name === 'x-client-platform' ? '  Mobile ' : undefined),
      };
      const reqWithHeaders = {
        headers: { 'x-client-platform': 'MOBILE' },
      };

      expect(isMobileClient(reqWithGet)).toBe(true);
      expect(isMobileClient(reqWithHeaders)).toBe(true);
    });

    it('returns false for web or missing header', () => {
      expect(isMobileClient({ get: () => 'web' })).toBe(false);
      expect(isMobileClient({ headers: { 'x-client-platform': 'web' } })).toBe(false);
      expect(isMobileClient({ headers: {} })).toBe(false);
      expect(isMobileClient({})).toBe(false);
    });
  });

  describe('AuthMiddleware', () => {
    it('authenticates using access_token cookie and attaches req.user and req.tenant', async () => {
      const mockUser = {
        id: 1,
        publicId: 'user-1',
        name: 'Ana',
        email: 'ana@example.com',
        roles: ['owner'],
      };
      const mockTenant = {
        id: 10,
        publicId: 'tenant-1',
        name: 'Negocio de Ana',
        slug: 'negocio-de-ana',
        type: 'individual',
        status: 'active',
      };
      const verifySpy = vi
        .spyOn(AuthService, 'verifyJwtToken')
        .mockResolvedValue({ user: mockUser, tenant: mockTenant });
      const req = {
        cookies: { access_token: 'cookie-jwt' },
        headers: { authorization: 'Bearer header-jwt' },
      };
      const next = vi.fn();

      await AuthMiddleware(req, {}, next);

      expect(verifySpy).toHaveBeenCalledWith('cookie-jwt');
      expect(req.user).toEqual(mockUser);
      expect(req.tenant).toEqual(mockTenant);
      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith();
    });

    it('falls back to Authorization Bearer token when cookie is absent', async () => {
      const mockUser = {
        id: 2,
        publicId: 'user-2',
        name: 'Luis',
        email: 'luis@example.com',
        roles: ['owner'],
      };
      const mockTenant = {
        id: 20,
        publicId: 'tenant-2',
        name: 'Negocio de Luis',
        slug: 'negocio-de-luis',
        type: 'individual',
        status: 'active',
      };
      const verifySpy = vi
        .spyOn(AuthService, 'verifyJwtToken')
        .mockResolvedValue({ user: mockUser, tenant: mockTenant });
      const req = {
        cookies: {},
        headers: { authorization: 'Bearer header-jwt' },
      };
      const next = vi.fn();

      await AuthMiddleware(req, {}, next);

      expect(verifySpy).toHaveBeenCalledWith('header-jwt');
      expect(req.user).toEqual(mockUser);
      expect(req.tenant).toEqual(mockTenant);
      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith();
    });

    it('calls next with 401 AppError when neither cookie nor Bearer token is present', async () => {
      const verifySpy = vi.spyOn(AuthService, 'verifyJwtToken');
      const next = vi.fn();

      await AuthMiddleware({ cookies: {}, headers: {} }, {}, next);

      expect(verifySpy).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledTimes(1);
      const err = next.mock.calls[0][0];
      expect(err).toBeInstanceOf(AppError);
      expect(err.statusCode).toBe(401);
      expect(err.message).toBe('No autenticado');
    });

    it('calls next with 401 AppError when token verification returns null', async () => {
      vi.spyOn(AuthService, 'verifyJwtToken').mockResolvedValue(null);
      const next = vi.fn();

      await AuthMiddleware(
        { cookies: {}, headers: { authorization: 'Bearer invalid.jwt.token' } },
        {},
        next
      );

      expect(next).toHaveBeenCalledTimes(1);
      const err = next.mock.calls[0][0];
      expect(err).toBeInstanceOf(AppError);
      expect(err.statusCode).toBe(401);
      expect(err.message).toBe('Sesión invalida o expirada');
    });
  });
});
