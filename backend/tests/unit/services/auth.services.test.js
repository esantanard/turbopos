import { describe, it, expect, vi } from 'vitest';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { config } from '../../../src/config.js';
import { pool } from '../../../src/db.js';
import UserModel from '../../../src/models/users.models.js';
import RefreshTokensModel from '../../../src/models/refreshTokens.models.js';
import { AuthTokens } from '../../../src/models/authTokens.models.js';
import EmailService from '../../../src/services/email.services.js';
import AuthService from '../../../src/services/auth.services.js';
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
      const passwordHash = await bcrypt.hash('Password1!', 4);
      vi.spyOn(UserModel, 'findUserForLogin').mockResolvedValue({
        id: 1,
        public_id: 'pub-1',
        name: 'Ana',
        email: 'ana@example.com',
        password: passwordHash,
        email_verified_at: new Date('2026-01-01T00:00:00Z'),
      });
      const createTokenSpy = vi
        .spyOn(RefreshTokensModel, 'create')
        .mockResolvedValue(10);

      const result = await AuthService.login('ana@example.com', 'Password1!', {
        userAgent: 'Vitest',
        ip: '127.0.0.1',
      });

      expect(result.status).toBe('ok');
      expect(result.user).toEqual({
        id: 'pub-1',
        name: 'Ana',
        email: 'ana@example.com',
      });
      expect(result.refreshToken).toMatch(/^[a-f0-9]{64}$/);
      expect(result.refreshExpiresAt).toBeInstanceOf(Date);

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
        })
      );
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

    it('rotates session and returns a fresh JWT and refresh token when rotation succeeds', async () => {
      vi.spyOn(RefreshTokensModel, 'findByHash').mockResolvedValue(sampleSession);
      vi.spyOn(RefreshTokensModel, 'rotate').mockResolvedValue({ status: 'ok', id: 6 });

      const result = await AuthService.refreshSession('a'.repeat(64));

      expect(result.status).toBe('ok');
      expect(result.user).toEqual({
        id: 'pub-1',
        name: 'Ana',
        email: 'ana@example.com',
      });
      expect(jwt.verify(result.token, config.jwtSecretKey)).toMatchObject(result.user);
      expect(result.refreshToken).toMatch(/^[a-f0-9]{64}$/);
    });

    it('revokes entire token family and returns reused when token reuse is detected', async () => {
      vi.spyOn(RefreshTokensModel, 'findByHash').mockResolvedValue(sampleSession);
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
      vi.spyOn(RefreshTokensModel, 'rotate').mockResolvedValue({ status: 'race' });
      const revokeFamilySpy = vi.spyOn(RefreshTokensModel, 'revokeFamily');

      const result = await AuthService.refreshSession('a'.repeat(64));

      expect(result).toEqual({ status: 'race' });
      expect(revokeFamilySpy).not.toHaveBeenCalled();
    });

    it('returns expired when rotation reports expired', async () => {
      vi.spyOn(RefreshTokensModel, 'findByHash').mockResolvedValue(sampleSession);
      vi.spyOn(RefreshTokensModel, 'rotate').mockResolvedValue({ status: 'expired' });

      expect(await AuthService.refreshSession('a'.repeat(64))).toEqual({
        status: 'expired',
      });
    });

    it('returns invalid for revoked or missing rotation status', async () => {
      vi.spyOn(RefreshTokensModel, 'findByHash').mockResolvedValue(sampleSession);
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
    it('hashes password with bcrypt, creates user and verification token inside transaction, and sends verification email', async () => {
      const conn = mockTransactionConnection();
      const createSpy = vi
        .spyOn(UserModel, 'create')
        .mockResolvedValue({ id: 42, public_id: 'pub-new' });
      const createTokenSpy = vi
        .spyOn(AuthTokens, 'create')
        .mockResolvedValue(true);
      const emailSpy = vi
        .spyOn(EmailService, 'sendVerificationEmail')
        .mockResolvedValue();

      const res = await AuthService.signup({
        name: 'Ana',
        email: 'ana@example.com',
        password: 'Password1!',
      });

      expect(res).toEqual({ public_id: 'pub-new' });
      const [createArg, createConn] = createSpy.mock.calls[0];
      expect(createArg.public_id).toMatch(/^[0-9a-f-]{36}$/);
      expect(await bcrypt.compare('Password1!', createArg.hashedPassword)).toBe(true);
      expect(createConn).toBe(conn);

      const sentToken = emailSpy.mock.calls[0][1];
      expect(createTokenSpy).toHaveBeenCalledWith(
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

    it('still succeeds if verification email sending rejects', async () => {
      mockTransactionConnection();
      vi.spyOn(UserModel, 'create').mockResolvedValue({ id: 42, public_id: 'pub-new' });
      vi.spyOn(AuthTokens, 'create').mockResolvedValue(true);
      vi.spyOn(EmailService, 'sendVerificationEmail').mockRejectedValue(
        new Error('SMTP down')
      );
      vi.spyOn(console, 'log').mockImplementation(() => {});

      const res = await AuthService.signup({
        name: 'Ana',
        email: 'ana@example.com',
        password: 'Password1!',
      });

      expect(res).toEqual({ public_id: 'pub-new' });
    });

    it('rolls back transaction and does not send email when creating verification token fails', async () => {
      const conn = mockTransactionConnection();
      vi.spyOn(UserModel, 'create').mockResolvedValue({ id: 42, public_id: 'pub-new' });
      vi.spyOn(AuthTokens, 'create').mockResolvedValue(false);
      const emailSpy = vi.spyOn(EmailService, 'sendVerificationEmail');

      await expect(
        AuthService.signup({
          name: 'Ana',
          email: 'ana@example.com',
          password: 'Password1!',
        })
      ).rejects.toThrow('No se pudo crear el token de verificación');

      expect(conn.rollback).toHaveBeenCalledTimes(1);
      expect(conn.commit).not.toHaveBeenCalled();
      expect(conn.release).toHaveBeenCalledTimes(1);
      expect(emailSpy).not.toHaveBeenCalled();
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
    it('returns user info for a valid token belonging to an existing user', async () => {
      const token = jwt.sign(
        { id: 'pub-1', name: 'Ana', email: 'ana@example.com' },
        config.jwtSecretKey,
        { algorithm: 'HS256', expiresIn: '15m' }
      );
      vi.spyOn(UserModel, 'findUserByPublicId').mockResolvedValue({
        public_id: 'pub-1',
        name: 'Ana Actualizada',
        email: 'ana@example.com',
      });

      const user = await AuthService.verifyJwtToken(token);

      expect(user).toEqual({
        id: 'pub-1',
        name: 'Ana Actualizada',
        email: 'ana@example.com',
      });
    });

    it('returns null when user no longer exists or token is invalid/expired', async () => {
      const validToken = jwt.sign({ id: 'pub-gone' }, config.jwtSecretKey, {
        algorithm: 'HS256',
        expiresIn: '15m',
      });
      const expiredToken = jwt.sign({ id: 'pub-1' }, config.jwtSecretKey, {
        algorithm: 'HS256',
        expiresIn: -10,
      });
      vi.spyOn(UserModel, 'findUserByPublicId').mockResolvedValue(null);

      expect(await AuthService.verifyJwtToken(validToken)).toBeNull();
      expect(await AuthService.verifyJwtToken(expiredToken)).toBeNull();
      expect(await AuthService.verifyJwtToken('not.a.jwt')).toBeNull();
    });
  });
});
