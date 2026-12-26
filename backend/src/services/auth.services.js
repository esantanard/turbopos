import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import UserModel from "../models/users.models.js";
import { config } from '../config.js';
import { compare, hash } from 'bcrypt';
import EmailService from './email.services.js';
import { generateRefreshToken, generateToken, hashToken } from '../utils/functions.js';
import RefreshTokensModel from '../models/refreshTokens.models.js';
import { AuthTokens } from '../models/authTokens.models.js';
import { withTransaction } from '../db.js';

const ACCESS_TOKEN_TTL = '15m'
const REFRESH_TOKEN_DAYS = 30;
const REFRESH_REUSE_GRACE_SECONDS = 15;
const EMAIL_RESEND_TOKEN_COOLDOWN = 60;

export default class AuthService {
    static async login(email, password, meta = {}) {
        const user = await UserModel.findUserForLogin(email);

        if (!user || !(await compare(password, user.password))) {
            return { status: 'invalid' }
        }

        if (user.email_verified_at === null) {
            return { status: 'unverified' }
        }

        const userData = {
            id: user.public_id,
            name: user.name,
            email: user.email,
        };

        const token = jwt.sign(userData, config.jwtSecretKey, {
            algorithm: 'HS256',
            expiresIn: ACCESS_TOKEN_TTL
        });

        const { token: newRefreshToken, tokenHash, expiresAt } = generateRefreshToken(REFRESH_TOKEN_DAYS);

        await RefreshTokensModel.create({
            userId: user.id,
            tokenHash,
            familyId: crypto.randomUUID(),
            expiresAt,
            userAgent: meta.userAgent ?? null,
            ip: meta.ip ?? null
        });

        return {
            status: "ok",
            token,
            refreshToken: newRefreshToken,
            refreshExpiresAt: expiresAt,
            user: userData,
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

        //Otra pestaña roto el token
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
            id: session.public_id,
            name: session.name,
            email: session.email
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

    static signup = async ({ name, email, password }) => {
        const public_id = crypto.randomUUID();
        const hashedPassword = await hash(password, 12);
        const { token,
            tokenHash,
            tokenExpirationAt
        } = generateToken();

        const user = await withTransaction(async (conn) => {
            const createdUser = await UserModel.create({ name, public_id, email, hashedPassword }, conn);

            if (!createdUser) {
                throw new Error('No se pudo crear el usuario');
            }

            const tokenCreated = await AuthTokens.create({ userId: createdUser.id, type: 'email_verification', tokenHash, expiresAt: tokenExpirationAt }, conn);

            if (!tokenCreated) {
                throw new Error('No se pudo crear el token de verificación');
            }

            return { public_id: createdUser.public_id };
        })

        void EmailService.sendVerificationEmail(email, token).catch((err) => {
            console.log("[auth] Email registro no pudo ser enviado")
        });

        return user;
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
            const user = await UserModel.findUserByPublicId(payload.id);
            if (!user) return null;
            return {
                id: user.public_id,
                name: user.name,
                email: user.email,
            };
        } catch {
            return null;
        }
    }
}