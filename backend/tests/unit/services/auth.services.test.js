import { describe, it, expect, vi } from 'vitest';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { config } from '../../../src/config.js';
import { pool } from '../../../src/db.js';
import UserModel from '../../../src/models/users.models.js';
import TenantsModel from '../../../src/models/tenants.models.js';
import TenantMembershipModel from '../../../src/models/tenantMembership.models.js';
import RoleModel from '../../../src/models/role.models.js';
import RefreshTokensModel from '../../../src/models/refreshTokens.models.js';
import { AuthTokens } from '../../../src/models/authTokens.models.js';
import EmailService from '../../../src/services/email.services.js';
import AuthService from '../../../src/services/auth.services.js';
import AppError from '../../../src/utils/appError.js';
import { hashToken } from '../../../src/utils/functions.js';

function mockTransactionConnection() {
  const conn = {
    beginTransaction: vi.fn().mockResolvedValue(),
    commit: vi.fn().mockResolvedValue(),
    rollback: vi.fn().mockResolvedValue(),
    release: vi.fn(),
  };
  vi.spyOn(pool, 'getConnection').mockResolvedValue(conn);
  return conn;
}

describe('AuthService', () => {
  describe('login', () => {
    it('returns ok, valid HS256 JWT, refresh token, and persists hashed refresh session', async () => {
      const conn = mockTransactionConnection();
      const passwordHash = await bcrypt.hash('Password1!', 4);
      vi.spyOn(UserModel, 'findUserForLogin').mockResolvedValue({
        id: 1,
        public_id: 'pub-1',
        name: 'Ana',
        email: 'ana@example.com',
        password: passwordHash,
        email_verified_at: new Date('2026-01-01T00:00:00Z'),
      });
      const findTenantSpy = vi
        .spyOn(TenantsModel, 'findLastTenantByUserId')
        .mockResolvedValue({
          id: 10,
          public_id: 'tenant-pub-1',
          name: 'Negocio de Ana',
          slug: 'negocio-de-ana',
          type: 'individual',
          status: 'active',
        });
      const findRolesSpy = vi
        .spyOn(TenantMembershipModel, 'findRolesByTenantAndUser')
        .mockResolvedValue([{ id: 1, name: 'Propietario', slug: 'owner' }]);
      const createTokenSpy = vi
        .spyOn(RefreshTokensModel, 'create')
        .mockResolvedValue(10);

      const result = await AuthService.login('ana@example.com', 'Password1!', {
        userAgent: 'Vitest',
        ip: '127.0.0.1',
      });

      expect(result.status).toBe('ok');
      expect(result.user).toEqual({
        publicId: 'pub-1',
        name: 'Ana',
        tenantId: 'tenant-pub-1',
        role: 'owner',
      });
      expect(result.tenant).toBeUndefined();
      expect(result.refreshToken).toMatch(/^[a-f0-9]{64}$/);
      expect(result.refreshExpiresAt).toBeInstanceOf(Date);
      expect(findTenantSpy).toHaveBeenCalledWith(1);
      expect(findRolesSpy).toHaveBeenCalledWith({ tenantId: 10, userId: 1 });

      const verified = jwt.verify(result.token, config.jwtSecretKey, {
        algorithms: ['HS256'],
      });
      expect(verified).toMatchObject(result.user);

      expect(createTokenSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 1,
          tokenHash: hashToken(result.refreshToken),
          userAgent: 'Vitest',
          ip: '127.0.0.1',
        }),
        conn
      );
      expect(conn.commit).toHaveBeenCalledTimes(1);
      expect(conn.rollback).not.toHaveBeenCalled();
      expect(conn.release).toHaveBeenCalledTimes(1);
    });

    it('returns invalid when verified user has no active last tenant', async () => {
      const passwordHash = await bcrypt.hash('Password1!', 4);
      vi.spyOn(UserModel, 'findUserForLogin').mockResolvedValue({
        id: 1,
        public_id: 'pub-1',
        name: 'Ana',
        email: 'ana@example.com',
        password: passwordHash,
        email_verified_at: new Date('2026-01-01T00:00:00Z'),
      });
      vi.spyOn(TenantsModel, 'findLastTenantByUserId').mockResolvedValue(null);
      const createTokenSpy = vi.spyOn(RefreshTokensModel, 'create');

      const result = await AuthService.login('ana@example.com', 'Password1!');

      expect(result).toEqual({ status: 'invalid' });
      expect(createTokenSpy).not.toHaveBeenCalled();
    });

    it('returns invalid when user does not exist', async () => {
      vi.spyOn(UserModel, 'findUserForLogin').mockResolvedValue(null);

      const result = await AuthService.login('missing@example.com', 'Password1!');

      expect(result).toEqual({ status: 'invalid' });
    });

    it('returns invalid when password does not match', async () => {
      const passwordHash = await bcrypt.hash('Password1!', 4);
      vi.spyOn(UserModel, 'findUserForLogin').mockResolvedValue({
        id: 1,
        public_id: 'pub-1',
        name: 'Ana',
        email: 'ana@example.com',
        password: passwordHash,
        email_verified_at: new Date(),
      });

      const result = await AuthService.login('ana@example.com', 'WrongPass1!');

      expect(result).toEqual({ status: 'invalid' });
    });

    it('returns unverified when user email has not been verified', async () => {
      const passwordHash = await bcrypt.hash('Password1!', 4);
      vi.spyOn(UserModel, 'findUserForLogin').mockResolvedValue({
        id: 1,
        public_id: 'pub-1',
        name: 'Ana',
        email: 'ana@example.com',
        password: passwordHash,
        email_verified_at: null,
      });

      const result = await AuthService.login('ana@example.com', 'Password1!');

      expect(result).toEqual({ status: 'unverified' });
    });
  });

  describe('refreshSession', () => {
    const sampleSession = {
      id: 5,
      user_id: 1,
      family_id: 'fam-uuid',
      public_id: 'pub-1',
      name: 'Ana',
      email: 'ana@example.com',
    };
    const sampleTenant = {
      id: 10,
      public_id: 'tenant-pub-1',
      name: 'Negocio de Ana',
      slug: 'negocio-de-ana',
      type: 'individual',
      status: 'active',
    };
    const sampleRoles = [{ id: 1, name: 'Propietario', slug: 'owner' }];

    it('returns invalid for missing or non-string refreshToken without hitting DB', async () => {
      const findSpy = vi.spyOn(RefreshTokensModel, 'findByHash');

      expect(await AuthService.refreshSession(undefined)).toEqual({ status: 'invalid' });
      expect(await AuthService.refreshSession(12345)).toEqual({ status: 'invalid' });
      expect(findSpy).not.toHaveBeenCalled();
    });

    it('returns invalid when refresh token hash is not found', async () => {
      vi.spyOn(RefreshTokensModel, 'findByHash').mockResolvedValue(null);

      expect(await AuthService.refreshSession('a'.repeat(64))).toEqual({
        status: 'invalid',
      });
    });

    it('returns invalid without rotating when user has no active last tenant', async () => {
      vi.spyOn(RefreshTokensModel, 'findByHash').mockResolvedValue(sampleSession);
      vi.spyOn(TenantsModel, 'findLastTenantByUserId').mockResolvedValue(null);
      const rotateSpy = vi.spyOn(RefreshTokensModel, 'rotate');

      expect(await AuthService.refreshSession('a'.repeat(64))).toEqual({
        status: 'invalid',
      });
      expect(rotateSpy).not.toHaveBeenCalled();
    });

    it('rotates session and returns a fresh JWT and refresh token when rotation succeeds', async () => {
      vi.spyOn(RefreshTokensModel, 'findByHash').mockResolvedValue(sampleSession);
      const findTenantSpy = vi
        .spyOn(TenantsModel, 'findLastTenantByUserId')
        .mockResolvedValue(sampleTenant);
      const findRolesSpy = vi
        .spyOn(TenantMembershipModel, 'findRolesByTenantAndUser')
        .mockResolvedValue(sampleRoles);
      vi.spyOn(RefreshTokensModel, 'rotate').mockResolvedValue({ status: 'ok', id: 6 });

      const result = await AuthService.refreshSession('a'.repeat(64));

      expect(result.status).toBe('ok');
      expect(result.user).toEqual({
        publicId: 'pub-1',
        name: 'Ana',
        tenantId: 'tenant-pub-1',
        role: 'owner',
      });
      expect(findTenantSpy).toHaveBeenCalledWith(1);
      expect(findRolesSpy).toHaveBeenCalledWith({ tenantId: 10, userId: 1 });
      expect(jwt.verify(result.token, config.jwtSecretKey)).toMatchObject(result.user);
      expect(result.refreshToken).toMatch(/^[a-f0-9]{64}$/);
    });

    it('revokes entire token family and returns reused when token reuse is detected', async () => {
      vi.spyOn(RefreshTokensModel, 'findByHash').mockResolvedValue(sampleSession);
      vi.spyOn(TenantsModel, 'findLastTenantByUserId').mockResolvedValue(sampleTenant);
      vi.spyOn(TenantMembershipModel, 'findRolesByTenantAndUser').mockResolvedValue(
        sampleRoles
      );
      vi.spyOn(RefreshTokensModel, 'rotate').mockResolvedValue({ status: 'reused' });
      const revokeFamilySpy = vi
        .spyOn(RefreshTokensModel, 'revokeFamily')
        .mockResolvedValue();

      const result = await AuthService.refreshSession('a'.repeat(64));

      expect(result).toEqual({ status: 'reused' });
      expect(revokeFamilySpy).toHaveBeenCalledWith('fam-uuid');
    });

    it('returns race without revoking family during grace window collision', async () => {
      vi.spyOn(RefreshTokensModel, 'findByHash').mockResolvedValue(sampleSession);
      vi.spyOn(TenantsModel, 'findLastTenantByUserId').mockResolvedValue(sampleTenant);
      vi.spyOn(TenantMembershipModel, 'findRolesByTenantAndUser').mockResolvedValue(
        sampleRoles
      );
      vi.spyOn(RefreshTokensModel, 'rotate').mockResolvedValue({ status: 'race' });
      const revokeFamilySpy = vi.spyOn(RefreshTokensModel, 'revokeFamily');

      const result = await AuthService.refreshSession('a'.repeat(64));

      expect(result).toEqual({ status: 'race' });
      expect(revokeFamilySpy).not.toHaveBeenCalled();
    });

    it('returns expired when rotation reports expired', async () => {
      vi.spyOn(RefreshTokensModel, 'findByHash').mockResolvedValue(sampleSession);
      vi.spyOn(TenantsModel, 'findLastTenantByUserId').mockResolvedValue(sampleTenant);
      vi.spyOn(TenantMembershipModel, 'findRolesByTenantAndUser').mockResolvedValue(
        sampleRoles
      );
      vi.spyOn(RefreshTokensModel, 'rotate').mockResolvedValue({ status: 'expired' });

      expect(await AuthService.refreshSession('a'.repeat(64))).toEqual({
        status: 'expired',
      });
    });

    it('returns invalid for revoked or missing rotation status', async () => {
      vi.spyOn(RefreshTokensModel, 'findByHash').mockResolvedValue(sampleSession);
      vi.spyOn(TenantsModel, 'findLastTenantByUserId').mockResolvedValue(sampleTenant);
      vi.spyOn(TenantMembershipModel, 'findRolesByTenantAndUser').mockResolvedValue(
        sampleRoles
      );
      vi.spyOn(RefreshTokensModel, 'rotate')
        .mockResolvedValueOnce({ status: 'revoked' })
        .mockResolvedValueOnce({ status: 'missing' });

      expect(await AuthService.refreshSession('a'.repeat(64))).toEqual({
        status: 'invalid',
      });
      expect(await AuthService.refreshSession('a'.repeat(64))).toEqual({
        status: 'invalid',
      });
    });
  });

  describe('revokeRefreshToken', () => {
    it('revokes an active session and ignores missing or already revoked tokens', async () => {
      const findSpy = vi
        .spyOn(RefreshTokensModel, 'findByHash')
        .mockResolvedValueOnce({ id: 10, revoked_at: null })
        .mockResolvedValueOnce({ id: 11, revoked_at: new Date() })
        .mockResolvedValueOnce(null);
      const revokeSpy = vi.spyOn(RefreshTokensModel, 'revoke').mockResolvedValue(true);

      await AuthService.revokeRefreshToken(null);
      expect(findSpy).not.toHaveBeenCalled();

      await AuthService.revokeRefreshToken('token-active');
      expect(revokeSpy).toHaveBeenCalledWith(10);

      await AuthService.revokeRefreshToken('token-already-revoked');
      await AuthService.revokeRefreshToken('token-missing');
      expect(revokeSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('signup', () => {
    function mockSignupHappyPath(overrides = {}) {
      const createUserSpy = vi
        .spyOn(UserModel, 'create')
        .mockResolvedValue({ id: 42, public_id: 'pub-new' });
      const createTenantSpy = vi
        .spyOn(TenantsModel, 'create')
        .mockImplementation(async (payload) => ({
          id: 100,
          ...payload,
        }));
      const updateLastTenantSpy = vi
        .spyOn(UserModel, 'updateLastTenantId')
        .mockResolvedValue(true);
      const createMembershipSpy = vi
        .spyOn(TenantMembershipModel, 'create')
        .mockResolvedValue({ id: 200, tenant_id: 100, user_id: 42, invitedBy: null });
      const findRoleSpy = vi
        .spyOn(RoleModel, 'findRoleModelBySlug')
        .mockResolvedValue({ id: 1, name: 'Propietario', slug: 'owner' });
      const assignRoleSpy = vi
        .spyOn(TenantMembershipModel, 'assignRole')
        .mockResolvedValue(true);
      const createTokenSpy = vi
        .spyOn(AuthTokens, 'create')
        .mockResolvedValue(true);
      const emailSpy = vi
        .spyOn(EmailService, 'sendVerificationEmail')
        .mockResolvedValue();

      return {
        createUserSpy,
        createTenantSpy,
        updateLastTenantSpy,
        createMembershipSpy,
        findRoleSpy,
        assignRoleSpy,
        createTokenSpy,
        emailSpy,
        ...overrides,
      };
    }

    it('hashes password with bcrypt, provisions individual tenant/membership/owner role and verification token inside transaction, and sends verification email', async () => {
      const conn = mockTransactionConnection();
      const spies = mockSignupHappyPath();

      const res = await AuthService.signup({
        name: '  Ana  ',
        email: 'ana@example.com',
        password: 'Password1!',
      });

      expect(res.public_id).toBe('pub-new');
      expect(res.tenant).toEqual({
        id: expect.stringMatching(/^[0-9a-f-]{36}$/),
        name: 'Negocio de Ana',
        slug: 'negocio-de-ana',
        type: 'individual',
      });

      const [createArg, createConn] = spies.createUserSpy.mock.calls[0];
      expect(createArg.name).toBe('Ana');
      expect(createArg.public_id).toMatch(/^[0-9a-f-]{36}$/);
      expect(await bcrypt.compare('Password1!', createArg.hashedPassword)).toBe(true);
      expect(createConn).toBe(conn);

      expect(spies.createTenantSpy).toHaveBeenCalledWith(
        {
          public_id: res.tenant.id,
          name: 'Negocio de Ana',
          legal_name: null,
          slug: 'negocio-de-ana',
          tax_id: null,
          owner_user_id: 42,
          type: 'individual',
        },
        conn
      );
      expect(spies.updateLastTenantSpy).toHaveBeenCalledWith(100, 42, conn);
      expect(spies.createMembershipSpy).toHaveBeenCalledWith(
        { tenantId: 100, userId: 42, invitedBy: null },
        conn
      );
      expect(spies.findRoleSpy).toHaveBeenCalledWith('owner', conn);
      expect(spies.assignRoleSpy).toHaveBeenCalledWith(
        { membershipId: 200, roleId: 1 },
        conn
      );

      const sentToken = spies.emailSpy.mock.calls[0][1];
      expect(spies.createTokenSpy).toHaveBeenCalledWith(
        {
          userId: 42,
          type: 'email_verification',
          tokenHash: hashToken(sentToken),
          expiresAt: expect.any(Date),
        },
        conn
      );
      expect(conn.commit).toHaveBeenCalledTimes(1);
      expect(conn.rollback).not.toHaveBeenCalled();
      expect(conn.release).toHaveBeenCalledTimes(1);
    });

    it('creates a business tenant with trimmed companyName and normalized RNC or cédula', async () => {
      mockTransactionConnection();
      const spies = mockSignupHappyPath();

      const rncRes = await AuthService.signup({
        name: 'Ana',
        email: 'ana@example.com',
        password: 'Password1!',
        companyName: '  Colmado La Esquina SRL  ',
        taxId: '131123451',
      });

      expect(rncRes.tenant).toMatchObject({
        name: 'Colmado La Esquina SRL',
        slug: 'colmado-la-esquina-srl',
        type: 'business',
      });
      expect(spies.createTenantSpy).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          name: 'Colmado La Esquina SRL',
          legal_name: 'Colmado La Esquina SRL',
          slug: 'colmado-la-esquina-srl',
          tax_id: '131-12345-1',
          type: 'business',
        }),
        expect.anything()
      );

      await AuthService.signup({
        name: 'Luis',
        email: 'luis@example.com',
        password: 'Password1!',
        companyName: 'Ferretería Norte',
        taxId: '00112345678',
      });

      expect(spies.createTenantSpy).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          name: 'Ferretería Norte',
          legal_name: 'Ferretería Norte',
          tax_id: '001-1234567-8',
          type: 'business',
        }),
        expect.anything()
      );
    });

    it('retries slug collision on uq_tenants_slug and keeps candidate slug within 100 chars', async () => {
      const conn = mockTransactionConnection();
      const spies = mockSignupHappyPath();
      const slugDupError = {
        code: 'ER_DUP_ENTRY',
        sqlMessage: "Duplicate entry '...' for key 'tenants.uq_tenants_slug'",
      };
      spies.createTenantSpy
        .mockRejectedValueOnce(slugDupError)
        .mockImplementationOnce(async (payload) => ({ id: 101, ...payload }));

      const longCompanyName = 'a'.repeat(200);
      const res = await AuthService.signup({
        name: 'Ana',
        email: 'ana@example.com',
        password: 'Password1!',
        companyName: longCompanyName,
      });

      expect(spies.createTenantSpy).toHaveBeenCalledTimes(2);
      const firstSlug = spies.createTenantSpy.mock.calls[0][0].slug;
      const retrySlug = spies.createTenantSpy.mock.calls[1][0].slug;
      expect(firstSlug).toHaveLength(93);
      expect(retrySlug).toMatch(/^a{93}-[a-f0-9]{6}$/);
      expect(retrySlug).toHaveLength(100);
      expect(res.tenant.slug).toBe(retrySlug);
      expect(conn.commit).toHaveBeenCalledTimes(1);
    });

    it('throws, rolls back, and skips email when all 5 slug attempts collide', async () => {
      const conn = mockTransactionConnection();
      const spies = mockSignupHappyPath();
      const slugDupError = {
        code: 'ER_DUP_ENTRY',
        sqlMessage: "Duplicate entry '...' for key 'tenants.uq_tenants_slug'",
      };
      spies.createTenantSpy.mockRejectedValue(slugDupError);

      await expect(
        AuthService.signup({
          name: 'Ana',
          email: 'ana@example.com',
          password: 'Password1!',
        })
      ).rejects.toBe(slugDupError);

      expect(spies.createTenantSpy).toHaveBeenCalledTimes(5);
      expect(conn.rollback).toHaveBeenCalledTimes(1);
      expect(conn.commit).not.toHaveBeenCalled();
      expect(spies.emailSpy).not.toHaveBeenCalled();
    });

    it('throws without retrying, rolls back, and skips email on non-slug DB error', async () => {
      const conn = mockTransactionConnection();
      const spies = mockSignupHappyPath();
      const otherErr = new Error('Connection lost');
      spies.createTenantSpy.mockRejectedValueOnce(otherErr);

      await expect(
        AuthService.signup({
          name: 'Ana',
          email: 'ana@example.com',
          password: 'Password1!',
        })
      ).rejects.toThrow('Connection lost');

      expect(spies.createTenantSpy).toHaveBeenCalledTimes(1);
      expect(conn.rollback).toHaveBeenCalledTimes(1);
      expect(conn.commit).not.toHaveBeenCalled();
      expect(spies.emailSpy).not.toHaveBeenCalled();
    });

    it('throws 400 AppError on uq_users_email duplicate and rethrows other user creation errors', async () => {
      const conn1 = mockTransactionConnection();
      const emailSpy = vi.spyOn(EmailService, 'sendVerificationEmail');
      vi.spyOn(UserModel, 'create').mockRejectedValueOnce({
        code: 'ER_DUP_ENTRY',
        sqlMessage: "Duplicate entry 'ana@example.com' for key 'users.uq_users_email'",
      });

      await expect(
        AuthService.signup({
          name: 'Ana',
          email: 'ana@example.com',
          password: 'Password1!',
        })
      ).rejects.toMatchObject({
        name: 'AppError',
        statusCode: 400,
        message: 'Email ya existe',
      });
      expect(conn1.rollback).toHaveBeenCalledTimes(1);
      expect(conn1.commit).not.toHaveBeenCalled();
      expect(emailSpy).not.toHaveBeenCalled();

      const conn2 = mockTransactionConnection();
      const dbErr = new Error('Deadlock detected');
      vi.spyOn(UserModel, 'create').mockRejectedValueOnce(dbErr);

      let caught;
      try {
        await AuthService.signup({
          name: 'Ana',
          email: 'ana@example.com',
          password: 'Password1!',
        });
      } catch (err) {
        caught = err;
      }
      expect(caught).toBe(dbErr);
      expect(caught).not.toBeInstanceOf(AppError);
      expect(conn2.rollback).toHaveBeenCalledTimes(1);
      expect(emailSpy).not.toHaveBeenCalled();
    });

    it('still succeeds if verification email sending rejects', async () => {
      mockTransactionConnection();
      const spies = mockSignupHappyPath();
      spies.emailSpy.mockRejectedValue(new Error('SMTP down'));
      vi.spyOn(console, 'log').mockImplementation(() => {});

      const res = await AuthService.signup({
        name: 'Ana',
        email: 'ana@example.com',
        password: 'Password1!',
      });

      expect(res).toEqual({
        public_id: 'pub-new',
        tenant: {
          id: expect.stringMatching(/^[0-9a-f-]{36}$/),
          name: 'Negocio de Ana',
          slug: 'negocio-de-ana',
          type: 'individual',
        },
      });
    });

    it.each([
      ['updateLastTenantId fails', (s) => s.updateLastTenantSpy.mockResolvedValue(false), 'No se pudo asignar el tenant al usuario'],
      ['owner role is missing', (s) => s.findRoleSpy.mockResolvedValue(null), 'No se encontró el rol en el sistema'],
      ['assignRole fails', (s) => s.assignRoleSpy.mockResolvedValue(false), 'No se pudo asignar el rol a la membresia'],
      ['verification token creation fails', (s) => s.createTokenSpy.mockResolvedValue(false), 'No se pudo crear el token de verificación'],
    ])('rolls back transaction and does not send email when %s', async (_label, failSetup, expectedMsg) => {
      const conn = mockTransactionConnection();
      const spies = mockSignupHappyPath();
      failSetup(spies);

      await expect(
        AuthService.signup({
          name: 'Ana',
          email: 'ana@example.com',
          password: 'Password1!',
        })
      ).rejects.toThrow(expectedMsg);

      expect(conn.rollback).toHaveBeenCalledTimes(1);
      expect(conn.commit).not.toHaveBeenCalled();
      expect(conn.release).toHaveBeenCalledTimes(1);
      expect(spies.emailSpy).not.toHaveBeenCalled();
    });
  });

  describe('verifyEmail', () => {
    it('returns false without verifying user when token cannot be consumed', async () => {
      const conn = mockTransactionConnection();
      const rawToken = 'a'.repeat(64);
      const consumeSpy = vi.spyOn(AuthTokens, 'consumeToken').mockResolvedValue(null);
      const verifySpy = vi.spyOn(UserModel, 'verifyUser');

      const result = await AuthService.verifyEmail(rawToken);

      expect(result).toBe(false);
      expect(consumeSpy).toHaveBeenCalledWith(
        { tokenHash: hashToken(rawToken), type: 'email_verification' },
        conn
      );
      expect(verifySpy).not.toHaveBeenCalled();
      expect(conn.commit).toHaveBeenCalledTimes(1);
      expect(conn.release).toHaveBeenCalledTimes(1);
    });

    it('consumes email_verification token and verifies user inside the same transaction', async () => {
      const conn = mockTransactionConnection();
      const rawToken = 'b'.repeat(64);
      vi.spyOn(AuthTokens, 'consumeToken').mockResolvedValue({ id: 10, userId: 7 });
      const verifySpy = vi.spyOn(UserModel, 'verifyUser').mockResolvedValue(true);

      const result = await AuthService.verifyEmail(rawToken);

      expect(result).toBe(true);
      expect(verifySpy).toHaveBeenCalledWith(7, conn);
      expect(conn.commit).toHaveBeenCalledTimes(1);
      expect(conn.rollback).not.toHaveBeenCalled();
      expect(conn.release).toHaveBeenCalledTimes(1);
    });

    it('returns false when UserModel.verifyUser returns false', async () => {
      const conn = mockTransactionConnection();
      vi.spyOn(AuthTokens, 'consumeToken').mockResolvedValue({ id: 10, userId: 7 });
      vi.spyOn(UserModel, 'verifyUser').mockResolvedValue(false);

      const result = await AuthService.verifyEmail('c'.repeat(64));

      expect(result).toBe(false);
      expect(conn.commit).toHaveBeenCalledTimes(1);
      expect(conn.release).toHaveBeenCalledTimes(1);
    });

    it('rolls back transaction and rethrows when UserModel.verifyUser throws', async () => {
      const conn = mockTransactionConnection();
      vi.spyOn(AuthTokens, 'consumeToken').mockResolvedValue({ id: 10, userId: 7 });
      vi.spyOn(UserModel, 'verifyUser').mockRejectedValue(new Error('DB failure'));

      await expect(AuthService.verifyEmail('d'.repeat(64))).rejects.toThrow('DB failure');

      expect(conn.rollback).toHaveBeenCalledTimes(1);
      expect(conn.commit).not.toHaveBeenCalled();
      expect(conn.release).toHaveBeenCalledTimes(1);
    });
  });

  describe('resetPassword', () => {
    it('returns false without updating password or revoking sessions when token cannot be consumed', async () => {
      const conn = mockTransactionConnection();
      const rawToken = 'a'.repeat(64);
      const consumeSpy = vi.spyOn(AuthTokens, 'consumeToken').mockResolvedValue(null);
      const resetSpy = vi.spyOn(UserModel, 'resetPassword');
      const revokeAllSpy = vi.spyOn(RefreshTokensModel, 'revokeAllForUser');

      const result = await AuthService.resetPassword(rawToken, 'NewPass1!');

      expect(result).toBe(false);
      expect(consumeSpy).toHaveBeenCalledWith(
        { tokenHash: hashToken(rawToken), type: 'password_reset' },
        conn
      );
      expect(resetSpy).not.toHaveBeenCalled();
      expect(revokeAllSpy).not.toHaveBeenCalled();
      expect(conn.commit).toHaveBeenCalledTimes(1);
      expect(conn.rollback).not.toHaveBeenCalled();
      expect(conn.release).toHaveBeenCalledTimes(1);
    });

    it('consumes password_reset token, updates password with bcrypt hash, and revokes all user refresh tokens inside the same transaction', async () => {
      const conn = mockTransactionConnection();
      const rawToken = 'b'.repeat(64);
      const consumeSpy = vi
        .spyOn(AuthTokens, 'consumeToken')
        .mockResolvedValue({ id: 10, userId: 9 });
      const resetSpy = vi.spyOn(UserModel, 'resetPassword').mockResolvedValue(true);
      const revokeAllSpy = vi
        .spyOn(RefreshTokensModel, 'revokeAllForUser')
        .mockResolvedValue();

      const result = await AuthService.resetPassword(rawToken, 'NewPass1!');

      expect(result).toBe(true);
      expect(consumeSpy).toHaveBeenCalledWith(
        { tokenHash: hashToken(rawToken), type: 'password_reset' },
        conn
      );
      expect(resetSpy).toHaveBeenCalledWith(9, expect.any(String), conn);
      const [, newHash] = resetSpy.mock.calls[0];
      expect(await bcrypt.compare('NewPass1!', newHash)).toBe(true);
      expect(revokeAllSpy).toHaveBeenCalledWith(9, conn);
      expect(conn.commit).toHaveBeenCalledTimes(1);
      expect(conn.rollback).not.toHaveBeenCalled();
      expect(conn.release).toHaveBeenCalledTimes(1);
    });

    it('returns false and does not revoke refresh tokens when UserModel.resetPassword returns false', async () => {
      const conn = mockTransactionConnection();
      vi.spyOn(AuthTokens, 'consumeToken').mockResolvedValue({ id: 10, userId: 9 });
      vi.spyOn(UserModel, 'resetPassword').mockResolvedValue(false);
      const revokeAllSpy = vi.spyOn(RefreshTokensModel, 'revokeAllForUser');

      const result = await AuthService.resetPassword('c'.repeat(64), 'NewPass1!');

      expect(result).toBe(false);
      expect(revokeAllSpy).not.toHaveBeenCalled();
      expect(conn.commit).toHaveBeenCalledTimes(1);
      expect(conn.release).toHaveBeenCalledTimes(1);
    });

    it('rolls back transaction and rethrows when UserModel.resetPassword throws', async () => {
      const conn = mockTransactionConnection();
      vi.spyOn(AuthTokens, 'consumeToken').mockResolvedValue({ id: 10, userId: 9 });
      vi.spyOn(UserModel, 'resetPassword').mockRejectedValue(new Error('DB failure'));
      const revokeAllSpy = vi.spyOn(RefreshTokensModel, 'revokeAllForUser');

      await expect(AuthService.resetPassword('d'.repeat(64), 'NewPass1!')).rejects.toThrow(
        'DB failure'
      );

      expect(revokeAllSpy).not.toHaveBeenCalled();
      expect(conn.rollback).toHaveBeenCalledTimes(1);
      expect(conn.commit).not.toHaveBeenCalled();
      expect(conn.release).toHaveBeenCalledTimes(1);
    });

    it('rolls back transaction and rethrows when RefreshTokensModel.revokeAllForUser throws', async () => {
      const conn = mockTransactionConnection();
      vi.spyOn(AuthTokens, 'consumeToken').mockResolvedValue({ id: 10, userId: 9 });
      vi.spyOn(UserModel, 'resetPassword').mockResolvedValue(true);
      vi.spyOn(RefreshTokensModel, 'revokeAllForUser').mockRejectedValue(
        new Error('Revoke failure')
      );

      await expect(AuthService.resetPassword('e'.repeat(64), 'NewPass1!')).rejects.toThrow(
        'Revoke failure'
      );

      expect(conn.rollback).toHaveBeenCalledTimes(1);
      expect(conn.commit).not.toHaveBeenCalled();
      expect(conn.release).toHaveBeenCalledTimes(1);
    });
  });

  describe('resendVerification', () => {
    it('returns false when no user matches token', async () => {
      const conn = mockTransactionConnection();
      const rawToken = 'a'.repeat(64);
      const findSpy = vi.spyOn(AuthTokens, 'findUserByToken').mockResolvedValue(null);
      const issueSpy = vi.spyOn(AuthTokens, 'issueWithCooldown');
      const emailSpy = vi.spyOn(EmailService, 'sendVerificationEmail');

      expect(await AuthService.resendVerification(rawToken)).toBe(false);
      expect(findSpy).toHaveBeenCalledWith(
        { tokenHash: hashToken(rawToken), type: 'email_verification' },
        conn
      );
      expect(issueSpy).not.toHaveBeenCalled();
      expect(emailSpy).not.toHaveBeenCalled();
      expect(conn.commit).toHaveBeenCalledTimes(1);
      expect(conn.rollback).not.toHaveBeenCalled();
      expect(conn.release).toHaveBeenCalledTimes(1);
    });

    it('returns false when called by email and user does not exist', async () => {
      const conn = mockTransactionConnection();
      const findSpy = vi.spyOn(UserModel, 'findUserByEmail').mockResolvedValue(undefined);
      const issueSpy = vi.spyOn(AuthTokens, 'issueWithCooldown');
      const emailSpy = vi.spyOn(EmailService, 'sendVerificationEmail');

      expect(await AuthService.resendVerification(null, 'missing@example.com')).toBe(false);
      expect(findSpy).toHaveBeenCalledWith({ email: 'missing@example.com' }, conn);
      expect(issueSpy).not.toHaveBeenCalled();
      expect(emailSpy).not.toHaveBeenCalled();
      expect(conn.commit).toHaveBeenCalledTimes(1);
      expect(conn.rollback).not.toHaveBeenCalled();
      expect(conn.release).toHaveBeenCalledTimes(1);
    });

    it('issues a new verification token with 60s cooldown and sends email for an unverified user by token', async () => {
      const conn = mockTransactionConnection();
      const rawToken = 'a'.repeat(64);
      const findSpy = vi.spyOn(AuthTokens, 'findUserByToken').mockResolvedValue({
        id: 1,
        email: 'ana@example.com',
        email_verified_at: null,
      });
      const issueSpy = vi.spyOn(AuthTokens, 'issueWithCooldown').mockResolvedValue(true);
      const emailSpy = vi
        .spyOn(EmailService, 'sendVerificationEmail')
        .mockResolvedValue();

      const result = await AuthService.resendVerification(rawToken);

      expect(result).toBe(true);
      expect(findSpy).toHaveBeenCalledWith(
        { tokenHash: hashToken(rawToken), type: 'email_verification' },
        conn
      );
      expect(emailSpy).toHaveBeenCalledWith(
        'ana@example.com',
        expect.stringMatching(/^[a-f0-9]{64}$/)
      );
      const [, sentToken] = emailSpy.mock.calls[0];
      expect(issueSpy).toHaveBeenCalledWith(
        {
          userId: 1,
          type: 'email_verification',
          tokenHash: hashToken(sentToken),
          expiresAt: expect.any(Date),
          cooldownSeconds: 60,
        },
        conn
      );
      expect(conn.commit).toHaveBeenCalledTimes(1);
      expect(conn.rollback).not.toHaveBeenCalled();
      expect(conn.release).toHaveBeenCalledTimes(1);
    });

    it('issues a new verification token with 60s cooldown and sends email when called by email', async () => {
      const conn = mockTransactionConnection();
      const findSpy = vi.spyOn(UserModel, 'findUserByEmail').mockResolvedValue({
        id: 1,
        public_id: 'pub-1',
        name: 'Ana',
        email: 'ana@example.com',
      });
      const issueSpy = vi.spyOn(AuthTokens, 'issueWithCooldown').mockResolvedValue(true);
      const emailSpy = vi
        .spyOn(EmailService, 'sendVerificationEmail')
        .mockResolvedValue();

      const result = await AuthService.resendVerification(null, 'ana@example.com');

      expect(result).toBe(true);
      expect(findSpy).toHaveBeenCalledWith({ email: 'ana@example.com' }, conn);
      expect(emailSpy).toHaveBeenCalledWith(
        'ana@example.com',
        expect.stringMatching(/^[a-f0-9]{64}$/)
      );
      const [, sentToken] = emailSpy.mock.calls[0];
      expect(issueSpy).toHaveBeenCalledWith(
        {
          userId: 1,
          type: 'email_verification',
          tokenHash: hashToken(sentToken),
          expiresAt: expect.any(Date),
          cooldownSeconds: 60,
        },
        conn
      );
      expect(conn.commit).toHaveBeenCalledTimes(1);
      expect(conn.rollback).not.toHaveBeenCalled();
      expect(conn.release).toHaveBeenCalledTimes(1);
    });

    it('returns false and skips sending email when cooldown is active or user is already verified', async () => {
      const conn = mockTransactionConnection();
      vi.spyOn(UserModel, 'findUserByEmail').mockResolvedValue({
        id: 1,
        public_id: 'pub-1',
        name: 'Ana',
        email: 'ana@example.com',
      });
      vi.spyOn(AuthTokens, 'issueWithCooldown').mockResolvedValue(false);
      const emailSpy = vi.spyOn(EmailService, 'sendVerificationEmail');

      expect(await AuthService.resendVerification(null, 'ana@example.com')).toBe(false);
      expect(emailSpy).not.toHaveBeenCalled();
      expect(conn.commit).toHaveBeenCalledTimes(1);
      expect(conn.rollback).not.toHaveBeenCalled();
      expect(conn.release).toHaveBeenCalledTimes(1);
    });

    it('rolls back transaction and does not send email when issueWithCooldown throws', async () => {
      const conn = mockTransactionConnection();
      vi.spyOn(UserModel, 'findUserByEmail').mockResolvedValue({
        id: 1,
        public_id: 'pub-1',
        name: 'Ana',
        email: 'ana@example.com',
      });
      vi.spyOn(AuthTokens, 'issueWithCooldown').mockRejectedValue(new Error('DB failure'));
      const emailSpy = vi.spyOn(EmailService, 'sendVerificationEmail');

      await expect(AuthService.resendVerification(null, 'ana@example.com')).rejects.toThrow(
        'DB failure'
      );
      expect(emailSpy).not.toHaveBeenCalled();
      expect(conn.rollback).toHaveBeenCalledTimes(1);
      expect(conn.commit).not.toHaveBeenCalled();
      expect(conn.release).toHaveBeenCalledTimes(1);
    });
  });

  describe('requestPasswordReset', () => {
    it('returns false without issuing token or sending email when user does not exist', async () => {
      const conn = mockTransactionConnection();
      const findSpy = vi.spyOn(UserModel, 'findUserByEmail').mockResolvedValue(undefined);
      const issueSpy = vi.spyOn(AuthTokens, 'issueWithCooldown');
      const emailSpy = vi.spyOn(EmailService, 'sendRecoverAccess');

      expect(await AuthService.requestPasswordReset('missing@example.com')).toBe(false);
      expect(findSpy).toHaveBeenCalledWith({ email: 'missing@example.com' }, conn);
      expect(issueSpy).not.toHaveBeenCalled();
      expect(emailSpy).not.toHaveBeenCalled();
      expect(conn.commit).toHaveBeenCalledTimes(1);
      expect(conn.rollback).not.toHaveBeenCalled();
      expect(conn.release).toHaveBeenCalledTimes(1);
    });

    it('issues a password_reset token with 60s cooldown and sends recovery email when issueWithCooldown succeeds', async () => {
      const conn = mockTransactionConnection();
      vi.spyOn(UserModel, 'findUserByEmail').mockResolvedValue({
        id: 1,
        public_id: 'pub-1',
        name: 'Ana',
        email: 'ana@example.com',
      });
      const issueSpy = vi.spyOn(AuthTokens, 'issueWithCooldown').mockResolvedValue(true);
      const emailSpy = vi
        .spyOn(EmailService, 'sendRecoverAccess')
        .mockResolvedValue();

      expect(await AuthService.requestPasswordReset('ana@example.com')).toBe(true);
      expect(emailSpy).toHaveBeenCalledWith(
        'ana@example.com',
        expect.stringMatching(/^[a-f0-9]{64}$/)
      );
      const [, sentToken] = emailSpy.mock.calls[0];
      expect(issueSpy).toHaveBeenCalledWith(
        {
          userId: 1,
          type: 'password_reset',
          tokenHash: hashToken(sentToken),
          expiresAt: expect.any(Date),
          cooldownSeconds: 60,
        },
        conn
      );
      expect(conn.commit).toHaveBeenCalledTimes(1);
      expect(conn.rollback).not.toHaveBeenCalled();
      expect(conn.release).toHaveBeenCalledTimes(1);
    });

    it('returns false and skips sending email when cooldown is active', async () => {
      const conn = mockTransactionConnection();
      vi.spyOn(UserModel, 'findUserByEmail').mockResolvedValue({
        id: 1,
        public_id: 'pub-1',
        name: 'Ana',
        email: 'ana@example.com',
      });
      vi.spyOn(AuthTokens, 'issueWithCooldown').mockResolvedValue(false);
      const emailSpy = vi.spyOn(EmailService, 'sendRecoverAccess');

      expect(await AuthService.requestPasswordReset('ana@example.com')).toBe(false);
      expect(emailSpy).not.toHaveBeenCalled();
      expect(conn.commit).toHaveBeenCalledTimes(1);
      expect(conn.rollback).not.toHaveBeenCalled();
      expect(conn.release).toHaveBeenCalledTimes(1);
    });

    it('rolls back transaction and does not send email when issueWithCooldown throws', async () => {
      const conn = mockTransactionConnection();
      vi.spyOn(UserModel, 'findUserByEmail').mockResolvedValue({
        id: 1,
        public_id: 'pub-1',
        name: 'Ana',
        email: 'ana@example.com',
      });
      vi.spyOn(AuthTokens, 'issueWithCooldown').mockRejectedValue(new Error('DB failure'));
      const emailSpy = vi.spyOn(EmailService, 'sendRecoverAccess');

      await expect(AuthService.requestPasswordReset('ana@example.com')).rejects.toThrow(
        'DB failure'
      );
      expect(emailSpy).not.toHaveBeenCalled();
      expect(conn.rollback).toHaveBeenCalledTimes(1);
      expect(conn.commit).not.toHaveBeenCalled();
      expect(conn.release).toHaveBeenCalledTimes(1);
    });
  });

  describe('verifyJwtToken', () => {
    const sampleTenant = {
      id: 10,
      public_id: 'tenant-pub-1',
      name: 'Negocio de Ana',
      slug: 'negocio-de-ana',
      type: 'individual',
      status: 'active',
    };

    it('returns user and tenant info for a valid token belonging to an existing user', async () => {
      const token = jwt.sign(
        {
          publicId: 'pub-1',
          name: 'Ana',
          tenantId: 'tenant-pub-1',
          role: 'owner',
        },
        config.jwtSecretKey,
        { algorithm: 'HS256', expiresIn: '15m' }
      );
      const findUserSpy = vi
        .spyOn(UserModel, 'findUserByPublicId')
        .mockResolvedValue({
          id: 1,
          public_id: 'pub-1',
          name: 'Ana Actualizada',
          email: 'ana@example.com',
        });
      const findLastTenantSpy = vi
        .spyOn(TenantsModel, 'findLastTenantByUserId')
        .mockResolvedValue(sampleTenant);
      const findActiveTenantSpy = vi
        .spyOn(TenantsModel, 'findActiveTenantForUser')
        .mockResolvedValue(sampleTenant);
      const findRolesSpy = vi
        .spyOn(TenantMembershipModel, 'findRolesByTenantAndUser')
        .mockResolvedValue([
          { id: 1, name: 'Propietario', slug: 'owner' },
          { id: 2, name: 'Administrador', slug: 'admin' },
        ]);

      const result = await AuthService.verifyJwtToken(token);

      expect(findUserSpy).toHaveBeenCalledWith('pub-1');
      expect(findLastTenantSpy).toHaveBeenCalledWith(1);
      expect(findActiveTenantSpy).toHaveBeenCalledWith({
        tenantId: 10,
        userId: 1,
      });
      expect(findRolesSpy).toHaveBeenCalledWith({
        tenantId: 10,
        userId: 1,
      });
      expect(result).toEqual({
        user: {
          id: 1,
          publicId: 'pub-1',
          name: 'Ana Actualizada',
          email: 'ana@example.com',
          roles: ['owner', 'admin'],
        },
        tenant: {
          id: 10,
          publicId: 'tenant-pub-1',
          name: 'Negocio de Ana',
          slug: 'negocio-de-ana',
          type: 'individual',
          status: 'active',
        },
      });
    });

    it('defaults tenant.id to null when activeTenant.id is undefined', async () => {
      const token = jwt.sign({ publicId: 'pub-1' }, config.jwtSecretKey, {
        algorithm: 'HS256',
        expiresIn: '15m',
      });
      vi.spyOn(UserModel, 'findUserByPublicId').mockResolvedValue({
        id: 1,
        public_id: 'pub-1',
        name: 'Ana',
        email: 'ana@example.com',
      });
      vi.spyOn(TenantsModel, 'findLastTenantByUserId').mockResolvedValue(
        sampleTenant
      );
      vi.spyOn(TenantsModel, 'findActiveTenantForUser').mockResolvedValue({
        public_id: 'tenant-pub-1',
        name: 'Negocio de Ana',
        slug: 'negocio-de-ana',
        type: 'individual',
        status: 'active',
      });
      vi.spyOn(TenantMembershipModel, 'findRolesByTenantAndUser').mockResolvedValue([
        { id: 1, name: 'Propietario', slug: 'owner' },
      ]);

      const result = await AuthService.verifyJwtToken(token);

      expect(result.tenant.id).toBeNull();
    });

    it('returns null when user no longer exists or token is invalid/expired', async () => {
      const validToken = jwt.sign({ publicId: 'pub-gone' }, config.jwtSecretKey, {
        algorithm: 'HS256',
        expiresIn: '15m',
      });
      const expiredToken = jwt.sign({ publicId: 'pub-1' }, config.jwtSecretKey, {
        algorithm: 'HS256',
        expiresIn: -10,
      });
      vi.spyOn(UserModel, 'findUserByPublicId').mockResolvedValue(null);

      expect(await AuthService.verifyJwtToken(validToken)).toBeNull();
      expect(await AuthService.verifyJwtToken(expiredToken)).toBeNull();
      expect(await AuthService.verifyJwtToken('not.a.jwt')).toBeNull();
    });

    it('returns null when user has no last tenant or active tenant membership is missing', async () => {
      const token = jwt.sign({ publicId: 'pub-1' }, config.jwtSecretKey, {
        algorithm: 'HS256',
        expiresIn: '15m',
      });
      vi.spyOn(UserModel, 'findUserByPublicId').mockResolvedValue({
        id: 1,
        public_id: 'pub-1',
        name: 'Ana',
        email: 'ana@example.com',
      });

      vi.spyOn(TenantsModel, 'findLastTenantByUserId').mockResolvedValueOnce(null);
      expect(await AuthService.verifyJwtToken(token)).toBeNull();

      vi.spyOn(TenantsModel, 'findLastTenantByUserId').mockResolvedValueOnce(
        sampleTenant
      );
      vi.spyOn(TenantsModel, 'findActiveTenantForUser').mockResolvedValueOnce(null);
      expect(await AuthService.verifyJwtToken(token)).toBeNull();
    });
  });
});
