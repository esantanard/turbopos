import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';

const sentEmails = [];

vi.mock('../../src/utils/mailer.js', () => ({
  sendEmail: vi.fn(async (payload) => {
    sentEmails.push(payload);
    return { messageId: `mock-${sentEmails.length}` };
  }),
}));

import { createApp } from '../../src/app.js';
import { pool } from '../../src/db.js';
import UserModel from '../../src/models/users.models.js';
import TenantsModel from '../../src/models/tenants.models.js';
import TenantMembershipModel from '../../src/models/tenantMembership.models.js';
import RoleModel from '../../src/models/role.models.js';
import RefreshTokensModel from '../../src/models/refreshTokens.models.js';
import { AuthTokens } from '../../src/models/authTokens.models.js';
import { hashToken } from '../../src/utils/functions.js';

function createAuthFakeStore() {
  let nextUserId = 1;
  let nextTenantId = 1;
  let nextMembershipId = 1;
  let nextTokenId = 1;
  let nextAuthTokenId = 1;
  const users = [];
  const tenants = [];
  const memberships = [];
  const membershipRoles = [];
  const roles = [
    {
      id: 1,
      tenant_id: null,
      name: 'Propietario',
      slug: 'owner',
      is_system: 1,
      is_active: 1,
    },
  ];
  const authTokens = [];
  const refreshTokens = [];

  const bind = () => {
    vi.spyOn(pool, 'getConnection').mockImplementation(async () => ({
      beginTransaction: vi.fn().mockResolvedValue(),
      commit: vi.fn().mockResolvedValue(),
      rollback: vi.fn().mockResolvedValue(),
      release: vi.fn(),
    }));

    vi.spyOn(UserModel, 'findUserByEmail').mockImplementation(async ({ email }) => {
      const u = users.find((item) => item.email === email);
      return u ? { id: u.id, public_id: u.public_id, name: u.name, email: u.email } : undefined;
    });

    vi.spyOn(UserModel, 'create').mockImplementation(
      async ({ name, public_id, email, hashedPassword }) => {
        const id = nextUserId++;
        users.push({
          id,
          public_id,
          name,
          email,
          password: hashedPassword,
          last_tenant_id: null,
          email_verified_at: null,
        });
        return { id, public_id };
      }
    );

    vi.spyOn(TenantsModel, 'create').mockImplementation(
      async ({ public_id, name, legal_name, slug, tax_id, owner_user_id, type }) => {
        if (tenants.some((t) => t.slug === slug)) {
          throw {
            code: 'ER_DUP_ENTRY',
            sqlMessage: `Duplicate entry '${slug}' for key 'tenants.uq_tenants_slug'`,
          };
        }
        const id = nextTenantId++;
        const tenant = {
          id,
          public_id,
          name,
          legal_name: legal_name ?? null,
          slug,
          tax_id: tax_id ?? null,
          owner_user_id,
          type,
          status: 'active',
          deleted_at: null,
        };
        tenants.push(tenant);
        return tenant;
      }
    );

    vi.spyOn(TenantsModel, 'findLastTenantByUserId').mockImplementation(async (userId) => {
      const u = users.find((item) => item.id === userId);
      if (!u || u.last_tenant_id == null) return null;
      const t = tenants.find((item) => item.id === u.last_tenant_id && item.deleted_at === null);
      if (!t) return null;
      const hasActiveMembership = memberships.some(
        (m) => m.tenant_id === t.id && m.user_id === userId && m.status === 'active'
      );
      if (!hasActiveMembership) return null;
      return {
        id: t.id,
        public_id: t.public_id,
        name: t.name,
        slug: t.slug,
        type: t.type,
        status: t.status,
      };
    });

    vi.spyOn(TenantsModel, 'findActiveTenantForUser').mockImplementation(
      async ({ tenantId, userId }) => {
        const t = tenants.find((item) => item.id === tenantId && item.deleted_at === null);
        if (!t) return null;
        const hasActiveMembership = memberships.some(
          (m) => m.tenant_id === t.id && m.user_id === userId && m.status === 'active'
        );
        if (!hasActiveMembership) return null;
        return {
          id: t.id,
          public_id: t.public_id,
          name: t.name,
          slug: t.slug,
          type: t.type,
          status: t.status,
        };
      }
    );

    vi.spyOn(UserModel, 'updateLastTenantId').mockImplementation(async (tenantId, userId) => {
      const u = users.find((item) => item.id === userId);
      if (!u) return false;
      u.last_tenant_id = tenantId;
      return true;
    });

    vi.spyOn(TenantMembershipModel, 'create').mockImplementation(
      async ({ tenantId, userId, invitedBy = null }) => {
        const id = nextMembershipId++;
        const membership = {
          id,
          tenant_id: tenantId,
          user_id: userId,
          status: 'active',
          invitedBy,
        };
        memberships.push(membership);
        return membership;
      }
    );

    vi.spyOn(TenantMembershipModel, 'findRolesByTenantAndUser').mockImplementation(
      async ({ tenantId, userId }) => {
        const activeMembershipIds = new Set(
          memberships
            .filter((m) => m.tenant_id === tenantId && m.user_id === userId && m.status === 'active')
            .map((m) => m.id)
        );
        const result = [];
        for (const mr of membershipRoles) {
          if (!activeMembershipIds.has(mr.membership_id)) continue;
          const role = roles.find((r) => r.id === mr.role_id && r.is_active === 1);
          if (role) {
            result.push({ id: role.id, name: role.name, slug: role.slug });
          }
        }
        return result;
      }
    );

    vi.spyOn(RoleModel, 'findRoleModelBySlug').mockImplementation(async (slug) => {
      return (
        roles.find(
          (r) =>
            r.tenant_id === null &&
            r.slug === slug &&
            r.is_system === 1 &&
            r.is_active === 1
        ) ?? null
      );
    });

    vi.spyOn(TenantMembershipModel, 'assignRole').mockImplementation(
      async ({ membershipId, roleId }) => {
        membershipRoles.push({ membership_id: membershipId, role_id: roleId });
        return true;
      }
    );

    vi.spyOn(AuthTokens, 'create').mockImplementation(
      async ({ userId, type, tokenHash, expiresAt }) => {
        authTokens.push({
          id: nextAuthTokenId++,
          user_id: userId,
          type,
          token_hash: tokenHash,
          expires_at: expiresAt,
          used_at: null,
          revoked_at: null,
          created_at: new Date(),
        });
        return true;
      }
    );

    vi.spyOn(AuthTokens, 'consumeToken').mockImplementation(async (arg) => {
      if (!arg || typeof arg !== 'object') return null;
      const { tokenHash, type } = arg;
      const row = authTokens.find(
        (item) =>
          item.token_hash === tokenHash &&
          item.type === type &&
          item.used_at === null &&
          item.revoked_at === null &&
          new Date(item.expires_at).getTime() > Date.now()
      );
      if (!row) return null;

      row.used_at = new Date();
      for (const other of authTokens) {
        if (
          other.user_id === row.user_id &&
          other.type === type &&
          other.id !== row.id &&
          other.used_at === null &&
          other.revoked_at === null
        ) {
          other.revoked_at = new Date();
        }
      }

      return { id: row.id, userId: row.user_id };
    });

    vi.spyOn(UserModel, 'findUserForLogin').mockImplementation(async (email) => {
      const u = users.find((item) => item.email === email);
      return u ? { ...u } : null;
    });

    vi.spyOn(UserModel, 'findUserByPublicId').mockImplementation(async (public_id) => {
      const u = users.find((item) => item.public_id === public_id);
      return u ? { id: u.id, public_id: u.public_id, name: u.name, email: u.email } : null;
    });

    vi.spyOn(AuthTokens, 'findUserByToken').mockImplementation(async ({ tokenHash, type }) => {
      const row = authTokens.find((item) => item.token_hash === tokenHash && item.type === type);
      if (!row) return null;
      const u = users.find((item) => item.id === row.user_id);
      if (!u) return null;
      return { id: u.id, email: u.email, email_verified_at: u.email_verified_at };
    });

    vi.spyOn(AuthTokens, 'findValidToken').mockImplementation(async ({ tokenHash, type }) => {
      const row = authTokens.find(
        (item) =>
          item.token_hash === tokenHash &&
          item.type === type &&
          item.used_at === null &&
          item.revoked_at === null &&
          new Date(item.expires_at).getTime() > Date.now()
      );
      return row ? { id: row.id, user_id: row.user_id } : null;
    });

    vi.spyOn(AuthTokens, 'issueWithCooldown').mockImplementation(
      async ({ userId, type, tokenHash, expiresAt, cooldownSeconds = 60 }) => {
        const u = users.find((item) => item.id === userId);
        if (!u) return false;
        if (type === 'email_verification' && u.email_verified_at !== null) return false;

        const hasRecent = authTokens.some(
          (t) =>
            t.user_id === userId &&
            t.type === type &&
            Date.now() - new Date(t.created_at).getTime() < cooldownSeconds * 1000
        );
        if (hasRecent) return false;

        for (const t of authTokens) {
          if (
            t.user_id === userId &&
            t.type === type &&
            t.used_at === null &&
            t.revoked_at === null
          ) {
            t.revoked_at = new Date();
          }
        }

        authTokens.push({
          id: nextAuthTokenId++,
          user_id: userId,
          type,
          token_hash: tokenHash,
          expires_at: expiresAt,
          used_at: null,
          revoked_at: null,
          created_at: new Date(),
        });
        return true;
      }
    );

    vi.spyOn(UserModel, 'verifyUser').mockImplementation(async (userId) => {
      const u = users.find((item) => item.id === userId && item.email_verified_at === null);
      if (!u) return false;
      u.email_verified_at = new Date();
      return true;
    });

    vi.spyOn(UserModel, 'resetPassword').mockImplementation(async (userId, hashedPassword) => {
      const u = users.find((item) => item.id === userId);
      if (!u) return false;
      u.password = hashedPassword;
      return true;
    });

    vi.spyOn(RefreshTokensModel, 'create').mockImplementation(
      async ({ userId, tokenHash, familyId, expiresAt, userAgent = null, ip = null }) => {
        const id = nextTokenId++;
        refreshTokens.push({
          id,
          user_id: userId,
          token_hash: tokenHash,
          family_id: familyId,
          expires_at: expiresAt,
          revoked_at: null,
          replaced_by_id: null,
          user_agent: userAgent,
          ip,
        });
        return id;
      }
    );

    vi.spyOn(RefreshTokensModel, 'findByHash').mockImplementation(async (tokenHash) => {
      const rt = refreshTokens.find((item) => item.token_hash === tokenHash);
      if (!rt) return null;
      const u = users.find((item) => item.id === rt.user_id);
      if (!u) return null;
      return {
        ...rt,
        public_id: u.public_id,
        name: u.name,
        email: u.email,
      };
    });

    vi.spyOn(RefreshTokensModel, 'rotate').mockImplementation(
      async ({
        currentId,
        userId,
        tokenHash,
        familyId,
        expiresAt,
        userAgent = null,
        ip = null,
        graceSeconds = 0,
      }) => {
        const row = refreshTokens.find((item) => item.id === currentId);
        if (!row) return { status: 'missing' };

        if (row.revoked_at) {
          if (!row.replaced_by_id) return { status: 'revoked' };
          const revokedSecondsAgo = Math.floor(
            (Date.now() - new Date(row.revoked_at).getTime()) / 1000
          );
          if (revokedSecondsAgo < graceSeconds) {
            return { status: 'race' };
          }
          return { status: 'reused' };
        }

        if (new Date(row.expires_at).getTime() <= Date.now()) {
          row.revoked_at = new Date();
          return { status: 'expired' };
        }

        const newId = nextTokenId++;
        refreshTokens.push({
          id: newId,
          user_id: userId,
          token_hash: tokenHash,
          family_id: familyId,
          expires_at: expiresAt,
          revoked_at: null,
          replaced_by_id: null,
          user_agent: userAgent,
          ip,
        });

        row.revoked_at = new Date();
        row.replaced_by_id = newId;
        return { status: 'ok', id: newId };
      }
    );

    vi.spyOn(RefreshTokensModel, 'revoke').mockImplementation(async (id) => {
      const row = refreshTokens.find((item) => item.id === id && !item.revoked_at);
      if (!row) return false;
      row.revoked_at = new Date();
      return true;
    });

    vi.spyOn(RefreshTokensModel, 'revokeFamily').mockImplementation(async (familyId) => {
      for (const row of refreshTokens) {
        if (row.family_id === familyId && !row.revoked_at) {
          row.revoked_at = new Date();
        }
      }
    });

    vi.spyOn(RefreshTokensModel, 'revokeAllForUser').mockImplementation(async (userId) => {
      for (const row of refreshTokens) {
        if (row.user_id === userId && !row.revoked_at) {
          row.revoked_at = new Date();
        }
      }
    });
  };

  return { users, tenants, memberships, membershipRoles, roles, authTokens, refreshTokens, bind };
}

function extractCookieValue(setCookieHeaders, cookieName) {
  const line = (setCookieHeaders ?? []).find((c) => c.startsWith(`${cookieName}=`));
  if (!line) return null;
  return line.split(';')[0].slice(cookieName.length + 1);
}

function extractCookieLine(setCookieHeaders, cookieName) {
  return (setCookieHeaders ?? []).find((c) => c.startsWith(`${cookieName}=`)) ?? null;
}

function extractLastEmailToken() {
  const lastEmail = sentEmails[sentEmails.length - 1];
  const match = lastEmail?.html?.match(/token=([a-f0-9]{64})/);
  return match ? match[1] : null;
}

async function waitMicrotaskTick() {
  await new Promise((resolve) => setTimeout(resolve, 10));
}

describe('Auth API integration', () => {
  let app;
  let store;

  const validUser = {
    name: 'Ana Perez',
    email: 'ana@example.com',
    password: 'Password1!',
    confirmPassword: 'Password1!',
  };

  async function registerAndVerifyUser(userPayload = validUser) {
    const regRes = await request(app).post('/api/v1/auth/register').send(userPayload);
    expect(regRes.status).toBe(201);
    await waitMicrotaskTick();
    const token = extractLastEmailToken();
    expect(token).toMatch(/^[a-f0-9]{64}$/);

    const verifyRes = await request(app).get('/api/v1/auth/verify').query({ token });
    expect(verifyRes.status).toBe(200);
    return { publicId: regRes.body.id, verificationToken: token };
  }

  beforeEach(() => {
    sentEmails.length = 0;
    store = createAuthFakeStore();
    store.bind();
    app = createApp();
  });

  describe('Registration and email verification', () => {
    it('validates registration payload and returns 400 with field errors', async () => {
      const res = await request(app).post('/api/v1/auth/register').send({
        name: 'A',
        email: 'bad-email',
        password: 'weak',
        confirmPassword: 'different',
      });

      expect(res.status).toBe(400);
      expect(res.body.ok).toBe(false);
      expect(res.body.errors).toHaveProperty('name');
      expect(res.body.errors).toHaveProperty('email');
      expect(res.body.errors).toHaveProperty('password');
      expect(res.body.errors).toHaveProperty('confirmPassword');
    });

    it('registers a user (201), sends verification email, and rejects duplicate email (400)', async () => {
      const first = await request(app).post('/api/v1/auth/register').send(validUser);

      expect(first.status).toBe(201);
      expect(first.body.id).toMatch(/^[0-9a-f-]{36}$/);
      expect(first.body.message).toBe('Usuario agregado correctamente');

      await waitMicrotaskTick();
      expect(sentEmails).toHaveLength(1);
      expect(extractLastEmailToken()).toMatch(/^[a-f0-9]{64}$/);

      const duplicate = await request(app).post('/api/v1/auth/register').send(validUser);
      expect(duplicate.status).toBe(400);
      expect(duplicate.body.message).toBe('El usuario ya existe');
    });

    it('provisions an individual tenant, links last_tenant_id, creates membership, and assigns owner role on registration', async () => {
      const res = await request(app).post('/api/v1/auth/register').send(validUser);

      expect(res.status).toBe(201);
      expect(store.users).toHaveLength(1);
      expect(store.tenants).toHaveLength(1);
      expect(store.memberships).toHaveLength(1);
      expect(store.membershipRoles).toHaveLength(1);

      const user = store.users[0];
      const tenant = store.tenants[0];
      expect(tenant).toMatchObject({
        name: `Negocio de ${validUser.name}`,
        legal_name: null,
        slug: 'negocio-de-ana-perez',
        tax_id: null,
        owner_user_id: user.id,
        type: 'individual',
      });
      expect(user.last_tenant_id).toBe(tenant.id);
      expect(store.memberships[0]).toMatchObject({
        tenant_id: tenant.id,
        user_id: user.id,
        invitedBy: null,
      });
      expect(store.membershipRoles[0]).toEqual({
        membership_id: store.memberships[0].id,
        role_id: 1,
      });
    });

    it('provisions business tenants with normalized RNC and cédula tax_id values', async () => {
      const rncRes = await request(app)
        .post('/api/v1/auth/register')
        .send({
          ...validUser,
          email: 'owner-rnc@example.com',
          companyName: 'Colmado La Esquina SRL',
          taxId: '131123451',
        });
      expect(rncRes.status).toBe(201);
      expect(store.tenants[0]).toMatchObject({
        name: 'Colmado La Esquina SRL',
        legal_name: 'Colmado La Esquina SRL',
        slug: 'colmado-la-esquina-srl',
        tax_id: '131-12345-1',
        type: 'business',
      });
      expect(store.users[0].last_tenant_id).toBe(store.tenants[0].id);

      const cedulaRes = await request(app)
        .post('/api/v1/auth/register')
        .send({
          ...validUser,
          email: 'owner-cedula@example.com',
          companyName: 'Ferretería Norte',
          taxId: '00112345678',
        });
      expect(cedulaRes.status).toBe(201);
      expect(store.tenants[1]).toMatchObject({
        name: 'Ferretería Norte',
        legal_name: 'Ferretería Norte',
        slug: 'ferreteria-norte',
        tax_id: '001-1234567-8',
        type: 'business',
      });
      expect(store.users[1].last_tenant_id).toBe(store.tenants[1].id);
      expect(store.memberships).toHaveLength(2);
      expect(store.membershipRoles).toEqual([
        { membership_id: store.memberships[0].id, role_id: 1 },
        { membership_id: store.memberships[1].id, role_id: 1 },
      ]);
    });

    it('retries slug generation and assigns distinct slugs <= 100 chars when base slug collides', async () => {
      const longCompany = 'b'.repeat(150);
      const first = await request(app)
        .post('/api/v1/auth/register')
        .send({
          ...validUser,
          email: 'first-slug@example.com',
          companyName: longCompany,
        });
      const second = await request(app)
        .post('/api/v1/auth/register')
        .send({
          ...validUser,
          email: 'second-slug@example.com',
          companyName: longCompany,
        });

      expect(first.status).toBe(201);
      expect(second.status).toBe(201);
      expect(store.tenants).toHaveLength(2);
      const [t1, t2] = store.tenants;
      expect(t1.slug).not.toBe(t2.slug);
      expect(t1.slug.length).toBeLessThanOrEqual(100);
      expect(t2.slug.length).toBeLessThanOrEqual(100);
      expect(t2.slug).toMatch(new RegExp(`^${t1.slug}-[a-f0-9]{6}$`));
    });

    it('rejects invalid taxId and overly long companyName with 400 and Spanish error messages', async () => {
      for (const badTaxId of ['001-1234567-8', '12345', 'abcdefghi']) {
        const res = await request(app)
          .post('/api/v1/auth/register')
          .send({ ...validUser, taxId: badTaxId });
        expect(res.status).toBe(400);
        expect(res.body.ok).toBe(false);
        expect(res.body.errors?.taxId).toBe(
          'Ingresa un RNC (9 dígitos) o cédula (11 dígitos) válido'
        );
      }

      const longCompanyRes = await request(app)
        .post('/api/v1/auth/register')
        .send({ ...validUser, companyName: 'x'.repeat(256) });
      expect(longCompanyRes.status).toBe(400);
      expect(longCompanyRes.body.ok).toBe(false);
      expect(longCompanyRes.body.errors?.companyName).toBe(
        'El nombre de la empresa no puede superar los 255 caracteres'
      );
    });

    it('blocks login with 403 EMAIL_NOT_VERIFIED before email is verified', async () => {
      await request(app).post('/api/v1/auth/register').send(validUser);

      const res = await request(app).post('/api/v1/auth/login').send({
        email: validUser.email,
        password: validUser.password,
      });

      expect(res.status).toBe(403);
      expect(res.body.code).toBe('EMAIL_NOT_VERIFIED');
    });

    it('GET /api/v1/auth/verify rejects missing, malformed, and unknown/expired tokens', async () => {
      const missingRes = await request(app).get('/api/v1/auth/verify');
      expect(missingRes.status).toBe(400);
      expect(missingRes.body.errors?.token).toBe('Token requerido');

      const badFormatRes = await request(app)
        .get('/api/v1/auth/verify')
        .query({ token: 'short' });
      expect(badFormatRes.status).toBe(400);
      expect(badFormatRes.body.errors?.token).toBe('Token invalido');

      const unknownRes = await request(app)
        .get('/api/v1/auth/verify')
        .query({ token: 'f'.repeat(64) });
      expect(unknownRes.status).toBe(400);
      expect(unknownRes.body.message).toBe('Enlace invalido o expirado');
    });

    it('verifies email with valid token, marks token used_at, and rejects reusing the same token', async () => {
      await request(app).post('/api/v1/auth/register').send(validUser);
      await waitMicrotaskTick();
      const token = extractLastEmailToken();

      const firstVerify = await request(app).get('/api/v1/auth/verify').query({ token });
      expect(firstVerify.status).toBe(200);
      expect(firstVerify.body).toEqual({
        ok: true,
        message: 'Email verificado con exito',
      });
      expect(store.users[0].email_verified_at).toBeInstanceOf(Date);
      expect(store.authTokens[0].used_at).toBeInstanceOf(Date);

      const secondVerify = await request(app).get('/api/v1/auth/verify').query({ token });
      expect(secondVerify.status).toBe(400);
      expect(secondVerify.body.message).toBe('Enlace invalido o expirado');
    });

    it('rejects an expired email_verification token', async () => {
      await request(app).post('/api/v1/auth/register').send(validUser);
      await waitMicrotaskTick();
      const token = extractLastEmailToken();
      store.authTokens[0].expires_at = new Date(Date.now() - 60_000);

      const verifyRes = await request(app).get('/api/v1/auth/verify').query({ token });
      expect(verifyRes.status).toBe(400);
      expect(verifyRes.body.message).toBe('Enlace invalido o expirado');
      expect(store.users[0].email_verified_at).toBeNull();
    });

    it('rejects a password_reset token sent to GET /api/v1/auth/verify', async () => {
      await request(app).post('/api/v1/auth/register').send(validUser);
      const resetToken = 'a'.repeat(64);
      store.authTokens.push({
        id: 999,
        user_id: store.users[0].id,
        type: 'password_reset',
        token_hash: hashToken(resetToken),
        expires_at: new Date(Date.now() + 15 * 60_000),
        used_at: null,
        revoked_at: null,
        created_at: new Date(),
      });

      const verifyRes = await request(app)
        .get('/api/v1/auth/verify')
        .query({ token: resetToken });
      expect(verifyRes.status).toBe(400);
      expect(verifyRes.body.message).toBe('Enlace invalido o expirado');
      expect(store.users[0].email_verified_at).toBeNull();
    });

    it('rejects an already-revoked email_verification token', async () => {
      await request(app).post('/api/v1/auth/register').send(validUser);
      await waitMicrotaskTick();
      const token = extractLastEmailToken();
      store.authTokens[0].revoked_at = new Date();

      const verifyRes = await request(app).get('/api/v1/auth/verify').query({ token });
      expect(verifyRes.status).toBe(400);
      expect(verifyRes.body.message).toBe('Enlace invalido o expirado');
      expect(store.users[0].email_verified_at).toBeNull();
    });

    it('resends verification email by token after cooldown, validates XOR payload, and avoids enumeration', async () => {
      await request(app).post('/api/v1/auth/register').send(validUser);
      await waitMicrotaskTick();
      const firstToken = extractLastEmailToken();
      const expectedMessage = 'Si exite un correo en nuestro sistema, recibirás un correo';

      const emptyRes = await request(app)
        .post('/api/v1/auth/resend-verification')
        .send({});
      expect(emptyRes.status).toBe(400);

      const bothRes = await request(app)
        .post('/api/v1/auth/resend-verification')
        .send({ token: firstToken, email: validUser.email });
      expect(bothRes.status).toBe(400);

      const emailsBefore = sentEmails.length;

      const unknownResend = await request(app)
        .post('/api/v1/auth/resend-verification')
        .send({ token: 'e'.repeat(64) });
      expect(unknownResend.status).toBe(200);
      expect(unknownResend.body).toEqual({ ok: true, message: expectedMessage });
      await waitMicrotaskTick();
      expect(sentEmails).toHaveLength(emailsBefore);

      // Within the 60s cooldown right after registration, no email is sent
      const cooldownResend = await request(app)
        .post('/api/v1/auth/resend-verification')
        .send({ token: firstToken });
      expect(cooldownResend.status).toBe(200);
      expect(cooldownResend.body).toEqual({ ok: true, message: expectedMessage });
      await waitMicrotaskTick();
      expect(sentEmails).toHaveLength(emailsBefore);

      // After cooldown expires, a new verification email is sent and previous token is revoked
      for (const t of store.authTokens) {
        if (t.type === 'email_verification') {
          t.created_at = new Date(Date.now() - 61_000);
        }
      }

      const okResend = await request(app)
        .post('/api/v1/auth/resend-verification')
        .send({ token: firstToken });
      expect(okResend.status).toBe(200);
      expect(okResend.body).toEqual({ ok: true, message: expectedMessage });
      expect(store.authTokens[0].revoked_at).toBeInstanceOf(Date);

      await waitMicrotaskTick();
      expect(sentEmails).toHaveLength(emailsBefore + 1);
      const secondToken = extractLastEmailToken();
      expect(secondToken).toMatch(/^[a-f0-9]{64}$/);
      expect(secondToken).not.toBe(firstToken);

      const verifyRes = await request(app)
        .get('/api/v1/auth/verify')
        .query({ token: secondToken });
      expect(verifyRes.status).toBe(200);
    });

    it('resends verification email by email only for unverified users after cooldown', async () => {
      await request(app).post('/api/v1/auth/register').send(validUser);
      await waitMicrotaskTick();
      const firstToken = extractLastEmailToken();
      const emailsBefore = sentEmails.length;
      const expectedMessage = 'Si exite un correo en nuestro sistema, recibirás un correo';

      for (const t of store.authTokens) {
        if (t.type === 'email_verification') {
          t.created_at = new Date(Date.now() - 61_000);
        }
      }

      const resendRes = await request(app)
        .post('/api/v1/auth/resend-verification')
        .send({ email: validUser.email });
      expect(resendRes.status).toBe(200);
      expect(resendRes.body).toEqual({ ok: true, message: expectedMessage });

      await waitMicrotaskTick();
      expect(sentEmails).toHaveLength(emailsBefore + 1);
      const secondToken = extractLastEmailToken();
      expect(secondToken).toMatch(/^[a-f0-9]{64}$/);
      expect(secondToken).not.toBe(firstToken);

      const verifyRes = await request(app)
        .get('/api/v1/auth/verify')
        .query({ token: secondToken });
      expect(verifyRes.status).toBe(200);

      // Once verified, even after cooldown expires, no verification email is sent
      for (const t of store.authTokens) {
        if (t.type === 'email_verification') {
          t.created_at = new Date(Date.now() - 61_000);
        }
      }
      const afterVerifyResend = await request(app)
        .post('/api/v1/auth/resend-verification')
        .send({ email: validUser.email });
      expect(afterVerifyResend.status).toBe(200);
      expect(afterVerifyResend.body).toEqual({ ok: true, message: expectedMessage });
      await waitMicrotaskTick();
      expect(sentEmails).toHaveLength(emailsBefore + 1);
    });
  });

  describe('Login, session inspection (/me), refresh rotation, and logout', () => {
    it('rejects invalid credentials with 401', async () => {
      await registerAndVerifyUser();

      const wrongPass = await request(app).post('/api/v1/auth/login').send({
        email: validUser.email,
        password: 'WrongPassword1!',
      });
      expect(wrongPass.status).toBe(401);

      const unknownEmail = await request(app).post('/api/v1/auth/login').send({
        email: 'nobody@example.com',
        password: validUser.password,
      });
      expect(unknownEmail.status).toBe(401);
    });

    it('logs in verified user, sets HttpOnly SameSite=Strict cookies, and authenticates /auth/me', async () => {
      const { publicId } = await registerAndVerifyUser();

      const loginRes = await request(app).post('/api/v1/auth/login').send({
        email: validUser.email,
        password: validUser.password,
      });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body).toEqual({
        ok: true,
        message: 'Ingreso exitoso',
        user: {
          publicId,
          name: validUser.name,
          tenantId: store.tenants[0].public_id,
          role: 'owner',
        },
      });
      expect(loginRes.body.tenant).toBeUndefined();

      const setCookies = loginRes.headers['set-cookie'];
      const accessLine = extractCookieLine(setCookies, 'access_token');
      const refreshLine = extractCookieLine(setCookies, 'refresh_token');

      expect(accessLine).toContain('HttpOnly');
      expect(accessLine).toContain('SameSite=Strict');
      expect(accessLine).toContain('Path=/');
      expect(refreshLine).toContain('HttpOnly');
      expect(refreshLine).toContain('SameSite=Strict');
      expect(refreshLine).toContain('Path=/api/v1/auth/');

      const accessToken = extractCookieValue(setCookies, 'access_token');
      const meRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Cookie', [`access_token=${accessToken}`]);

      expect(meRes.status).toBe(200);
      expect(meRes.headers['cache-control']).toBe('no-store');
      expect(meRes.body).toEqual({
        ok: true,
        user: {
          publicId,
          name: validUser.name,
          email: validUser.email,
          roles: ['owner'],
        },
        tenant: {
          publicId: store.tenants[0].public_id,
          name: store.tenants[0].name,
          slug: store.tenants[0].slug,
          type: store.tenants[0].type,
          status: 'active',
        },
      });
    });

    it('GET /api/v1/auth/me returns 401 when membership is suspended or tenant is soft-deleted', async () => {
      await registerAndVerifyUser();
      const loginRes = await request(app).post('/api/v1/auth/login').send({
        email: validUser.email,
        password: validUser.password,
      });
      const accessToken = extractCookieValue(loginRes.headers['set-cookie'], 'access_token');

      store.memberships[0].status = 'suspended';
      const suspendedRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Cookie', [`access_token=${accessToken}`]);
      expect(suspendedRes.status).toBe(401);

      store.memberships[0].status = 'active';
      store.tenants[0].deleted_at = new Date();
      const deletedTenantRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Cookie', [`access_token=${accessToken}`]);
      expect(deletedTenantRes.status).toBe(401);
    });

    it('GET /api/v1/auth/me returns 401 when unauthenticated or token is invalid', async () => {
      const noCookie = await request(app).get('/api/v1/auth/me');
      expect(noCookie.status).toBe(401);

      const badCookie = await request(app)
        .get('/api/v1/auth/me')
        .set('Cookie', ['access_token=invalid.jwt.token']);
      expect(badCookie.status).toBe(401);
    });

    it('POST /api/v1/auth/refresh-token returns 401 NO_REFRESH_TOKEN when cookie is missing', async () => {
      const res = await request(app).post('/api/v1/auth/refresh-token');

      expect(res.status).toBe(401);
      expect(res.headers['cache-control']).toBe('no-store');
      expect(res.body.code).toBe('NO_REFRESH_TOKEN');
    });

    it('rotates refresh token on 200, detects grace-window race (409), and revokes family on reuse (401)', async () => {
      const { publicId } = await registerAndVerifyUser();
      const loginRes = await request(app).post('/api/v1/auth/login').send({
        email: validUser.email,
        password: validUser.password,
      });

      const refresh1 = extractCookieValue(loginRes.headers['set-cookie'], 'refresh_token');

      // 1. Valid rotation
      const rotateRes = await request(app)
        .post('/api/v1/auth/refresh-token')
        .set('Cookie', [`refresh_token=${refresh1}`]);

      expect(rotateRes.status).toBe(200);
      expect(rotateRes.headers['cache-control']).toBe('no-store');
      expect(rotateRes.body.ok).toBe(true);
      expect(rotateRes.body.user).toEqual({
        publicId,
        name: validUser.name,
        tenantId: store.tenants[0].public_id,
        role: 'owner',
      });
      const refresh2 = extractCookieValue(rotateRes.headers['set-cookie'], 'refresh_token');
      expect(refresh2).toBeTruthy();
      expect(refresh2).not.toBe(refresh1);

      // 2. Concurrent replay within 15s grace window -> 409 REFRESH_RACE (cookies NOT cleared)
      const raceRes = await request(app)
        .post('/api/v1/auth/refresh-token')
        .set('Cookie', [`refresh_token=${refresh1}`]);

      expect(raceRes.status).toBe(409);
      expect(raceRes.body.code).toBe('REFRESH_RACE');
      expect(raceRes.headers['set-cookie']).toBeUndefined();

      // 3. Replay outside grace window -> 401 REFRESH_TOKEN_REUSED, clears cookies, and revokes whole family
      store.refreshTokens[0].revoked_at = new Date(Date.now() - 20_000);

      const reusedRes = await request(app)
        .post('/api/v1/auth/refresh-token')
        .set('Cookie', [`refresh_token=${refresh1}`]);

      expect(reusedRes.status).toBe(401);
      expect(reusedRes.body.code).toBe('REFRESH_TOKEN_REUSED');
      expect(extractCookieValue(reusedRes.headers['set-cookie'], 'access_token')).toBe('');
      expect(extractCookieValue(reusedRes.headers['set-cookie'], 'refresh_token')).toBe('');

      // Even the newer refresh2 from the compromised family is now rejected
      const familyCheckRes = await request(app)
        .post('/api/v1/auth/refresh-token')
        .set('Cookie', [`refresh_token=${refresh2}`]);

      expect(familyCheckRes.status).toBe(401);
      expect(familyCheckRes.body.code).toBe('REFRESH_TOKEN_INVALID');
    });

    it('clears cookies on expired and unknown refresh tokens', async () => {
      await registerAndVerifyUser();
      const loginRes = await request(app).post('/api/v1/auth/login').send({
        email: validUser.email,
        password: validUser.password,
      });
      const refreshToken = extractCookieValue(loginRes.headers['set-cookie'], 'refresh_token');

      // Expire token in store
      store.refreshTokens[0].expires_at = new Date(Date.now() - 60_000);

      const expiredRes = await request(app)
        .post('/api/v1/auth/refresh-token')
        .set('Cookie', [`refresh_token=${refreshToken}`]);

      expect(expiredRes.status).toBe(401);
      expect(expiredRes.body.code).toBe('REFRESH_TOKEN_EXPIRED');
      expect(extractCookieValue(expiredRes.headers['set-cookie'], 'refresh_token')).toBe('');

      const unknownRes = await request(app)
        .post('/api/v1/auth/refresh-token')
        .set('Cookie', [`refresh_token=${'0'.repeat(64)}`]);

      expect(unknownRes.status).toBe(401);
      expect(unknownRes.body.code).toBe('REFRESH_TOKEN_INVALID');
      expect(extractCookieValue(unknownRes.headers['set-cookie'], 'access_token')).toBe('');
    });

    it('POST /api/v1/auth/logout revokes refresh token, clears cookies, and succeeds without cookie', async () => {
      await registerAndVerifyUser();
      const loginRes = await request(app).post('/api/v1/auth/login').send({
        email: validUser.email,
        password: validUser.password,
      });
      const refreshToken = extractCookieValue(loginRes.headers['set-cookie'], 'refresh_token');

      const logoutRes = await request(app)
        .post('/api/v1/auth/logout')
        .set('Cookie', [`refresh_token=${refreshToken}`]);

      expect(logoutRes.status).toBe(200);
      expect(logoutRes.body).toEqual({ ok: true, message: 'Sesión cerrada' });
      expect(extractCookieValue(logoutRes.headers['set-cookie'], 'access_token')).toBe('');
      expect(extractCookieValue(logoutRes.headers['set-cookie'], 'refresh_token')).toBe('');

      // Token can no longer be refreshed
      const afterLogoutRefresh = await request(app)
        .post('/api/v1/auth/refresh-token')
        .set('Cookie', [`refresh_token=${refreshToken}`]);
      expect(afterLogoutRefresh.status).toBe(401);

      // Logout without cookie still succeeds cleanly
      const anonymousLogout = await request(app).post('/api/v1/auth/logout');
      expect(anonymousLogout.status).toBe(200);
    });
  });

  describe('Password recovery and reset', () => {
    it('POST /api/v1/auth/recover validates email, enforces cooldown, and avoids user enumeration', async () => {
      await registerAndVerifyUser();
      const emailsBefore = sentEmails.length;

      const invalidRes = await request(app)
        .post('/api/v1/auth/recover')
        .send({ email: 'bad' });
      expect(invalidRes.status).toBe(400);

      const unknownRes = await request(app)
        .post('/api/v1/auth/recover')
        .send({ email: 'unknown@example.com' });
      expect(unknownRes.status).toBe(200);
      expect(unknownRes.body.ok).toBe(true);
      await waitMicrotaskTick();
      expect(sentEmails.length).toBe(emailsBefore);

      // password_reset cooldown is independent of email_verification, so the first request succeeds
      const existingRes = await request(app)
        .post('/api/v1/auth/recover')
        .send({ email: validUser.email });
      expect(existingRes.status).toBe(200);
      expect(existingRes.body.message).toBe(unknownRes.body.message);
      await waitMicrotaskTick();
      expect(sentEmails.length).toBe(emailsBefore + 1);

      const firstResetTokenRow = store.authTokens.find((t) => t.type === 'password_reset');
      expect(firstResetTokenRow).toBeTruthy();

      // Immediate second request is suppressed by the 60s password_reset cooldown
      const suppressedRes = await request(app)
        .post('/api/v1/auth/recover')
        .send({ email: validUser.email });
      expect(suppressedRes.status).toBe(200);
      expect(suppressedRes.body.message).toBe(unknownRes.body.message);
      await waitMicrotaskTick();
      expect(sentEmails.length).toBe(emailsBefore + 1);

      // After cooldown expires, a new password_reset token is issued and the previous one is revoked
      firstResetTokenRow.created_at = new Date(Date.now() - 61_000);
      const afterCooldownRes = await request(app)
        .post('/api/v1/auth/recover')
        .send({ email: validUser.email });
      expect(afterCooldownRes.status).toBe(200);
      expect(afterCooldownRes.body.message).toBe(unknownRes.body.message);
      await waitMicrotaskTick();
      expect(sentEmails.length).toBe(emailsBefore + 2);
      expect(firstResetTokenRow.revoked_at).toBeInstanceOf(Date);
    });

    it('validates recover token via GET /api/v1/auth/recover and resets password + revokes active sessions', async () => {
      await registerAndVerifyUser();
      const loginRes = await request(app).post('/api/v1/auth/login').send({
        email: validUser.email,
        password: validUser.password,
      });
      const activeRefresh = extractCookieValue(loginRes.headers['set-cookie'], 'refresh_token');

      await request(app).post('/api/v1/auth/recover').send({ email: validUser.email });
      await waitMicrotaskTick();
      const recoverToken = extractLastEmailToken();

      const badFormatCheck = await request(app)
        .get('/api/v1/auth/recover')
        .query({ token: 'bad' });
      expect(badFormatCheck.status).toBe(400);

      const unknownCheck = await request(app)
        .get('/api/v1/auth/recover')
        .query({ token: 'c'.repeat(64) });
      expect(unknownCheck.status).toBe(400);

      const validCheck = await request(app)
        .get('/api/v1/auth/recover')
        .query({ token: recoverToken });
      expect(validCheck.status).toBe(200);
      expect(validCheck.body).toEqual({ ok: true, message: 'Token valido' });

      const newPassword = 'NewPassword1!';
      const resetRes = await request(app).post('/api/v1/auth/reset-password').send({
        token: recoverToken,
        password: newPassword,
        confirmPassword: newPassword,
      });

      expect(resetRes.status).toBe(200);
      expect(resetRes.body).toEqual({
        ok: true,
        message: 'Contraseña reestablecida correctamente',
      });
      expect(extractCookieValue(resetRes.headers['set-cookie'], 'access_token')).toBe('');
      expect(extractCookieValue(resetRes.headers['set-cookie'], 'refresh_token')).toBe('');

      const resetTokenRow = store.authTokens.find(
        (t) => t.type === 'password_reset' && t.token_hash === hashToken(recoverToken)
      );
      expect(resetTokenRow.used_at).toBeInstanceOf(Date);

      // Reusing the same password_reset token is rejected
      const reuseRes = await request(app).post('/api/v1/auth/reset-password').send({
        token: recoverToken,
        password: 'AnotherPassword1!',
        confirmPassword: 'AnotherPassword1!',
      });
      expect(reuseRes.status).toBe(400);
      expect(reuseRes.body.message).toBe('Enlace invalido o expirado');

      // Prior refresh token was revoked
      const refreshAfterReset = await request(app)
        .post('/api/v1/auth/refresh-token')
        .set('Cookie', [`refresh_token=${activeRefresh}`]);
      expect(refreshAfterReset.status).toBe(401);

      // Old password fails; new password succeeds
      const oldLogin = await request(app).post('/api/v1/auth/login').send({
        email: validUser.email,
        password: validUser.password,
      });
      expect(oldLogin.status).toBe(401);

      const newLogin = await request(app).post('/api/v1/auth/login').send({
        email: validUser.email,
        password: newPassword,
      });
      expect(newLogin.status).toBe(200);
    });

    it('rejects an expired password_reset token', async () => {
      await registerAndVerifyUser();
      await request(app).post('/api/v1/auth/recover').send({ email: validUser.email });
      await waitMicrotaskTick();
      const recoverToken = extractLastEmailToken();

      const resetTokenRow = store.authTokens.find(
        (t) => t.type === 'password_reset' && t.token_hash === hashToken(recoverToken)
      );
      resetTokenRow.expires_at = new Date(Date.now() - 60_000);

      const checkRes = await request(app)
        .get('/api/v1/auth/recover')
        .query({ token: recoverToken });
      expect(checkRes.status).toBe(400);
      expect(checkRes.body.message).toBe('Enlace invalido o expirado');

      const resetRes = await request(app).post('/api/v1/auth/reset-password').send({
        token: recoverToken,
        password: 'NewPassword1!',
        confirmPassword: 'NewPassword1!',
      });
      expect(resetRes.status).toBe(400);
      expect(resetRes.body.message).toBe('Enlace invalido o expirado');

      const oldLogin = await request(app).post('/api/v1/auth/login').send({
        email: validUser.email,
        password: validUser.password,
      });
      expect(oldLogin.status).toBe(200);
    });

    it('rejects an already-revoked password_reset token', async () => {
      await registerAndVerifyUser();
      await request(app).post('/api/v1/auth/recover').send({ email: validUser.email });
      await waitMicrotaskTick();
      const recoverToken = extractLastEmailToken();

      const resetTokenRow = store.authTokens.find(
        (t) => t.type === 'password_reset' && t.token_hash === hashToken(recoverToken)
      );
      resetTokenRow.revoked_at = new Date();

      const checkRes = await request(app)
        .get('/api/v1/auth/recover')
        .query({ token: recoverToken });
      expect(checkRes.status).toBe(400);
      expect(checkRes.body.message).toBe('Enlace invalido o expirado');

      const resetRes = await request(app).post('/api/v1/auth/reset-password').send({
        token: recoverToken,
        password: 'NewPassword1!',
        confirmPassword: 'NewPassword1!',
      });
      expect(resetRes.status).toBe(400);
      expect(resetRes.body.message).toBe('Enlace invalido o expirado');
    });

    it('rejects an email_verification token sent to POST /api/v1/auth/reset-password', async () => {
      await request(app).post('/api/v1/auth/register').send(validUser);
      await waitMicrotaskTick();
      const verifyToken = extractLastEmailToken();

      const resetRes = await request(app).post('/api/v1/auth/reset-password').send({
        token: verifyToken,
        password: 'NewPassword1!',
        confirmPassword: 'NewPassword1!',
      });
      expect(resetRes.status).toBe(400);
      expect(resetRes.body.message).toBe('Enlace invalido o expirado');
      expect(store.authTokens[0].used_at).toBeNull();
    });

    it('POST /api/v1/auth/reset-password returns 400 for invalid token', async () => {
      const res = await request(app).post('/api/v1/auth/reset-password').send({
        token: 'd'.repeat(64),
        password: 'NewPassword1!',
        confirmPassword: 'NewPassword1!',
      });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Enlace invalido o expirado');
    });
  });

  describe('Mobile client authentication (Bearer tokens)', () => {
    it('logs in mobile client returning tokens in JSON without setting cookies', async () => {
      const { publicId } = await registerAndVerifyUser();

      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .set('X-Client-Platform', 'mobile')
        .send({
          email: validUser.email,
          password: validUser.password,
        });

      expect(loginRes.status).toBe(200);
      expect(loginRes.headers['cache-control']).toBe('no-store');
      expect(loginRes.headers['set-cookie']).toBeUndefined();
      expect(loginRes.body).toMatchObject({
        ok: true,
        message: 'Ingreso exitoso',
        user: {
          publicId,
          name: validUser.name,
          tenantId: store.tenants[0].public_id,
          role: 'owner',
        },
      });
      expect(loginRes.body.tenant).toBeUndefined();
      expect(typeof loginRes.body.access_token).toBe('string');
      expect(loginRes.body.access_token.length).toBeGreaterThan(0);
      expect(typeof loginRes.body.refresh_token).toBe('string');
      expect(loginRes.body.refresh_token.length).toBeGreaterThan(0);
    });

    it('authenticates GET /api/v1/auth/me with Bearer token and rejects invalid Bearer token', async () => {
      const { publicId } = await registerAndVerifyUser();

      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .set('X-Client-Platform', 'mobile')
        .send({
          email: validUser.email,
          password: validUser.password,
        });

      const meRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${loginRes.body.access_token}`);

      expect(meRes.status).toBe(200);
      expect(meRes.headers['cache-control']).toBe('no-store');
      expect(meRes.body).toEqual({
        ok: true,
        user: {
          publicId,
          name: validUser.name,
          email: validUser.email,
          roles: ['owner'],
        },
        tenant: {
          publicId: store.tenants[0].public_id,
          name: store.tenants[0].name,
          slug: store.tenants[0].slug,
          type: store.tenants[0].type,
          status: 'active',
        },
      });

      const invalidMe = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');

      expect(invalidMe.status).toBe(401);
    });

    it('rotates refresh token via Bearer header, refresh_token body, and refreshToken body without cookies', async () => {
      const { publicId } = await registerAndVerifyUser();

      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .set('X-Client-Platform', 'mobile')
        .send({
          email: validUser.email,
          password: validUser.password,
        });

      const refresh1 = loginRes.body.refresh_token;

      // 1. Rotate via Authorization: Bearer header
      const headerRotate = await request(app)
        .post('/api/v1/auth/refresh-token')
        .set('X-Client-Platform', 'mobile')
        .set('Authorization', `Bearer ${refresh1}`);

      expect(headerRotate.status).toBe(200);
      expect(headerRotate.headers['cache-control']).toBe('no-store');
      expect(headerRotate.headers['set-cookie']).toBeUndefined();
      expect(headerRotate.body.ok).toBe(true);
      expect(headerRotate.body.user).toEqual({
        publicId,
        name: validUser.name,
        tenantId: store.tenants[0].public_id,
        role: 'owner',
      });
      expect(typeof headerRotate.body.access_token).toBe('string');
      const refresh2 = headerRotate.body.refresh_token;
      expect(refresh2).toBeTruthy();
      expect(refresh2).not.toBe(refresh1);

      // 2. Rotate via JSON body { refresh_token }
      const snakeBodyRotate = await request(app)
        .post('/api/v1/auth/refresh-token')
        .set('X-Client-Platform', 'mobile')
        .send({ refresh_token: refresh2 });

      expect(snakeBodyRotate.status).toBe(200);
      expect(snakeBodyRotate.headers['set-cookie']).toBeUndefined();
      const refresh3 = snakeBodyRotate.body.refresh_token;
      expect(refresh3).toBeTruthy();
      expect(refresh3).not.toBe(refresh2);

      // 3. Rotate via JSON body { refreshToken }
      const camelBodyRotate = await request(app)
        .post('/api/v1/auth/refresh-token')
        .set('X-Client-Platform', 'mobile')
        .send({ refreshToken: refresh3 });

      expect(camelBodyRotate.status).toBe(200);
      expect(camelBodyRotate.headers['set-cookie']).toBeUndefined();
      expect(camelBodyRotate.body.refresh_token).toBeTruthy();
      expect(camelBodyRotate.body.refresh_token).not.toBe(refresh3);
    });

    it('returns 401 without set-cookie header on invalid, expired, and reused mobile refresh tokens', async () => {
      await registerAndVerifyUser();

      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .set('X-Client-Platform', 'mobile')
        .send({
          email: validUser.email,
          password: validUser.password,
        });
      const refresh1 = loginRes.body.refresh_token;

      // Invalid token
      const invalidRes = await request(app)
        .post('/api/v1/auth/refresh-token')
        .set('X-Client-Platform', 'mobile')
        .set('Authorization', `Bearer ${'0'.repeat(64)}`);
      expect(invalidRes.status).toBe(401);
      expect(invalidRes.body.code).toBe('REFRESH_TOKEN_INVALID');
      expect(invalidRes.headers['set-cookie']).toBeUndefined();

      // Rotate once, then simulate reuse outside grace window
      const rotateRes = await request(app)
        .post('/api/v1/auth/refresh-token')
        .set('X-Client-Platform', 'mobile')
        .set('Authorization', `Bearer ${refresh1}`);
      expect(rotateRes.status).toBe(200);
      store.refreshTokens[0].revoked_at = new Date(Date.now() - 20_000);

      const reusedRes = await request(app)
        .post('/api/v1/auth/refresh-token')
        .set('X-Client-Platform', 'mobile')
        .set('Authorization', `Bearer ${refresh1}`);
      expect(reusedRes.status).toBe(401);
      expect(reusedRes.body.code).toBe('REFRESH_TOKEN_REUSED');
      expect(reusedRes.headers['set-cookie']).toBeUndefined();

      // Expired token
      store.refreshTokens[1].revoked_at = null;
      store.refreshTokens[1].expires_at = new Date(Date.now() - 60_000);
      const expiredRes = await request(app)
        .post('/api/v1/auth/refresh-token')
        .set('X-Client-Platform', 'mobile')
        .send({ refresh_token: rotateRes.body.refresh_token });
      expect(expiredRes.status).toBe(401);
      expect(expiredRes.body.code).toBe('REFRESH_TOKEN_EXPIRED');
      expect(expiredRes.headers['set-cookie']).toBeUndefined();
    });
  });
});
