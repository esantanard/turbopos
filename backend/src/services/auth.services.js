import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import UserModel from "../models/users.models.js";
import { config } from '../config.js';
import { compare, hash } from 'bcrypt';
import EmailService from './email.services.js';
import { companySlug, generateRefreshToken, generateToken, hashToken, isDuplicatedKeyErr, normalizeTaxId } from '../utils/functions.js';
import RefreshTokensModel from '../models/refreshTokens.models.js';
import { AuthTokens } from '../models/authTokens.models.js';
import { withTransaction } from '../db.js';
import AppError from '../utils/appError.js';
import TenantsModel from '../models/tenants.models.js';
import RoleModel from '../models/role.models.js';
import TenantMembershipModel from '../models/tenantMembership.models.js';

const ACCESS_TOKEN_TTL = '15m'
const REFRESH_TOKEN_DAYS = 30;
const REFRESH_REUSE_GRACE_SECONDS = 15;
const EMAIL_RESEND_TOKEN_COOLDOWN = 60;
const MAX_TENANT_SLUG_LENGTH = 100;
const SLUG_SUFFIX_BYTES = 3; // 6 caracteres hex
const MAX_BASE_SLUG_LENGTH = MAX_TENANT_SLUG_LENGTH - (SLUG_SUFFIX_BYTES * 2 + 1); // 93
const MAX_TENANT_SLUG_ATTEMPTS = 5;
const DUMMY_HASH = await hash("dummy-password", 12)

export default class AuthService {
    static async login(email, password, meta = {}) {
        const user = await UserModel.findUserForLogin(email);
        const hashToCheck = user?.password ?? DUMMY_HASH;
        const isValid = await compare(password, hashToCheck)

        if (!user || !isValid) {
            return { status: 'invalid' }
        }

        if (user.email_verified_at === null) {
            return { status: 'unverified' }
        }

        const tenant = await TenantsModel.findLastTenantByUserId(user.id);
        if (!tenant) {
            return { status: 'invalid' }
        }

        const roles = await TenantMembershipModel.findRolesByTenantAndUser({ tenantId: tenant.id, userId: user.id })
        if (roles.length === 0) {
            return { status: 'invalid' }
        }
        const roleSlug = roles.map((rol) => rol.slug)

        const userId = user?.id ?? null;

        const userData = {
            publicId: user.public_id,
            name: user.name,
            tenantId: tenant.public_id,
            roles: roleSlug
        }

        const token = jwt.sign(userData, config.jwtSecretKey, {
            algorithm: 'HS256',
            expiresIn: ACCESS_TOKEN_TTL
        });

        const { token: newRefreshToken, tokenHash, expiresAt } = generateRefreshToken(REFRESH_TOKEN_DAYS);

        await withTransaction(async (conn) => {
            await RefreshTokensModel.create({
                userId: userId,
                tokenHash,
                familyId: crypto.randomUUID(),
                expiresAt,
                userAgent: meta.userAgent ?? null,
                ip: meta.ip ?? null
            }, conn);
        })

        return {
            status: "ok",
            token,
            refreshToken: newRefreshToken,
            refreshExpiresAt: expiresAt,
            user: userData
        };
    }

    static refreshSession = async (refreshToken, meta = {}) => {
        if (!refreshToken || typeof refreshToken !== 'string') {
            return { status: 'invalid' }
        }

        const session = await RefreshTokensModel.findByHash(hashToken(refreshToken));
        if (!session) {
            return { status: 'invalid' }
        }

        const tenant = await TenantsModel.findLastTenantByUserId(session.user_id);
        if (!tenant) {
            return { status: 'invalid' }
        }

        const roles = await TenantMembershipModel.findRolesByTenantAndUser({ tenantId: tenant.id, userId: session.user_id })
        const roleSlug = roles.map((rol) => rol.slug)
        if (!roles) {
            return { status: 'invalid' }
        }

        const { token: newRefreshToken, tokenHash, expiresAt } = generateRefreshToken(REFRESH_TOKEN_DAYS);

        const rotation = await RefreshTokensModel.rotate({
            currentId: session.id,
            userId: session.user_id,
            tokenHash,
            familyId: session.family_id,
            expiresAt,
            userAgent: meta.userAgent ?? null,
            ip: meta.ip ?? null,
            graceSeconds: REFRESH_REUSE_GRACE_SECONDS
        });

        if (rotation.status === 'reused') {
            await RefreshTokensModel.revokeFamily(session.family_id);
            return { status: 'reused' }
        }

        //Otra pestaña rotó el token
        if (rotation.status === 'race') {
            return { status: 'race' }
        }

        if (rotation.status === 'expired') {
            return { status: 'expired' }
        }

        if (rotation.status !== 'ok') {
            return { status: 'invalid' }
        }

        const userData = {
            publicId: session.public_id,
            name: session.name,
            tenantId: tenant.public_id,
            role: roleSlug[0]
        }

        return {
            status: 'ok',
            token: jwt.sign(userData, config.jwtSecretKey, {
                expiresIn: ACCESS_TOKEN_TTL
            }),
            refreshToken: newRefreshToken,
            refreshExpiresAt: expiresAt,
            user: userData
        }
    }

    static revokeRefreshToken = async (refreshToken) => {
        if (!refreshToken || typeof refreshToken !== 'string') return;

        const session = await RefreshTokensModel.findByHash(hashToken(refreshToken));

        if (session && !session.revoked_at) {
            await RefreshTokensModel.revoke(session.id);
        }
    }

    static signup = async ({ name, email, password, companyName, taxId }) => {
        const userPublicId = crypto.randomUUID();
        const tenantPublicId = crypto.randomUUID();
        const userName = name.trim();
        const trimmedCompanyName = typeof companyName === 'string' ? companyName.trim() : '';
        const isBusiness = trimmedCompanyName.length > 0;
        const tenantType = isBusiness ? 'business' : 'individual';
        const tenantName = isBusiness ? trimmedCompanyName : `Negocio de ${userName}`;
        const tenantLegalName = isBusiness ? trimmedCompanyName : null;
        const tax_id = normalizeTaxId(taxId);
        const slug = companySlug(tenantName, MAX_BASE_SLUG_LENGTH);

        const hashedPassword = await hash(password, 12);
        const { token,
            tokenHash,
            tokenExpirationAt
        } = generateToken();

        const result = await withTransaction(async (conn) => {
            let user = null;

            try {
                user = await UserModel.create({
                    name: userName,
                    public_id: userPublicId,
                    email,
                    hashedPassword
                },
                    conn
                );
            } catch (err) {
                if (isDuplicatedKeyErr(err, 'uq_users_email')) {
                    throw new AppError('Email ya existe', 400)
                }
                throw err
            }

            if (!user?.id) {
                throw new Error('No se pudo crear el usuario');
            }

            let tenant = null;
            for (let attempts = 0; attempts < MAX_TENANT_SLUG_ATTEMPTS; attempts += 1) {

                const candidateSlug = attempts === 0 ? slug : `${slug}-${crypto.randomBytes(SLUG_SUFFIX_BYTES).toString('hex')}`;

                try {
                    tenant = await TenantsModel.create({
                        public_id: tenantPublicId,
                        name: tenantName,
                        legal_name: tenantLegalName,
                        slug: candidateSlug,
                        tax_id: tax_id,
                        owner_user_id: user.id,
                        type: tenantType
                    }, conn);
                    break;
                } catch (err) {
                    if (
                        isDuplicatedKeyErr(err, 'uq_tenants_slug') && attempts < MAX_TENANT_SLUG_ATTEMPTS - 1
                    ) {
                        continue
                    }
                    throw err;
                }
            }

            if (!tenant?.id) {
                throw new Error('No se pudo crear el tenant')
            }

            const linked = await UserModel.updateLastTenantId(
                tenant.id,
                user.id,
                conn
            );
            if (!linked) {
                throw new Error('No se pudo asignar el tenant al usuario')
            }

            const membership = await TenantMembershipModel.create({
                tenantId: tenant.id,
                userId: user.id,
                invitedBy: null
            }, conn)
            if (!membership?.id) {
                throw new Error('No se pudo crear la membresia del tenant')
            }

            const roleOwner = await RoleModel.findRoleModelBySlug('owner', conn);
            if (!roleOwner) {
                throw new Error('No se encontró el rol en el sistema')
            }

            const roleAssigned = await TenantMembershipModel.assignRole({
                membershipId: membership.id,
                roleId: roleOwner.id
            }, conn)
            if (!roleAssigned) {
                throw new Error('No se pudo asignar el rol a la membresia')
            }

            const tokenCreated = await AuthTokens.create({
                userId: user.id,
                type: 'email_verification',
                tokenHash,
                expiresAt: tokenExpirationAt
            },
                conn
            );

            if (!tokenCreated) {
                throw new Error('No se pudo crear el token de verificación');
            }

            return {
                public_id: user.public_id,
                tenant: {
                    id: tenant.public_id,
                    name: tenant.name,
                    slug: tenant.slug,
                    type: tenant.type
                }
            };
        })

        void EmailService.sendVerificationEmail(email, token).catch((err) => {
            console.log("[auth] Email de registro no pudo ser enviado")
        });

        return result;
    }

    static async verifyEmail(token) {
        const tokenHash = hashToken(token);

        return withTransaction(async (conn) => {
            const consumed = await AuthTokens.consumeToken(
                { tokenHash, type: 'email_verification' },
                conn
            );

            if (!consumed) {
                return false;
            }

            return UserModel.verifyUser(consumed.userId, conn);
        });
    }

    static async resendVerification(rawToken, email) {
        let user = null;
        const { token, tokenHash, tokenExpirationAt } = generateToken();

        const result = await withTransaction(async (conn) => {
            if (rawToken) {
                const tokenHashed = hashToken(rawToken);
                user = await AuthTokens.findUserByToken({ tokenHash: tokenHashed, type: 'email_verification' }, conn);
            } else {
                user = await UserModel.findUserByEmail({ email }, conn)
            }

            if (!user) {
                return false
            }

            return AuthTokens.issueWithCooldown({ userId: user.id, type: 'email_verification', tokenHash, expiresAt: tokenExpirationAt, cooldownSeconds: EMAIL_RESEND_TOKEN_COOLDOWN }, conn);

        });

        if (result) {
            void EmailService.sendVerificationEmail(user.email, token).catch((err) => {
                console.log('[auth] Email de verificacion no pudo ser enviado')
            })
        }

        return result;
    }

    //Envia el correo para reset
    static async requestPasswordReset(email) {
        const { token, tokenHash, tokenExpirationAt } = generateToken();

        const result = await withTransaction(async (conn) => {
            const user = await UserModel.findUserByEmail({ email }, conn);
            if (!user) {
                return false;
            }

            return await AuthTokens.issueWithCooldown({ userId: user.id, type: 'password_reset', tokenHash, expiresAt: tokenExpirationAt, cooldownSeconds: EMAIL_RESEND_TOKEN_COOLDOWN }, conn);
        })

        if (result) {
            void EmailService.sendRecoverAccess(email, token).catch((err) => {
                console.log('No se pudo enviar correo recuperación')
            })
        }

        return result;
    }

    //Actualiza el usuario
    static async resetPassword(token, newPassword) {
        const tokenHash = hashToken(token);

        return withTransaction(async (conn) => {
            const consumed = await AuthTokens.consumeToken({ tokenHash, type: 'password_reset' }, conn);

            if (!consumed) {
                return false
            }
            const hashedPassword = await hash(newPassword, 12);
            const updated = await UserModel.resetPassword(consumed.userId, hashedPassword, conn);

            //Si se cambia la contraseña, cerramos todas las sesiones
            if (updated) {
                await RefreshTokensModel.revokeAllForUser(consumed.userId, conn);
            }

            return updated
        })
    }


    static async verifyJwtToken(token) {
        try {
            const payload = jwt.verify(token, config.jwtSecretKey, {
                algorithms: ['HS256']
            });

            const user = await UserModel.findUserByPublicId(payload.publicId);
            if (!user) return null;

            const tenantPayload = payload.tenantId;
            if (!tenantPayload) return null;

            const tenant = await TenantsModel.findLastTenantByUserId(user.id);
            if (!tenant) return null;
            const activeTenant = await TenantsModel.findActiveTenantForUser({ tenantId: tenant.id, userId: user.id })

            const roles = await TenantMembershipModel.findRolesByTenantAndUser({ tenantId: tenant.id, userId: user.id })
            if (roles.length === 0) return null

            const roleSlug = roles.map((rol) => rol.slug)

            const userData = {
                id: user.id,
                publicId: user.public_id,
                name: user.name,
                email: user.email,
                roles: roleSlug
            }

            const tenantData = {
                id: activeTenant.id ?? null,
                publicId: activeTenant.public_id,
                name: activeTenant.name,
                slug: activeTenant.slug,
                type: activeTenant.type,
                status: activeTenant.status
            }

            return {
                user: userData,
                tenant: tenantData
            };
        } catch {
            return null;
        }
    }
}