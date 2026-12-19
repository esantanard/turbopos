import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import UserModel from "../models/users.models.js";
import { config } from '../config.js';
import { compare, hash } from 'bcrypt';
import EmailService from './email.services.js';
import { generateRefreshToken, generateToken, hashToken } from '../utils/functions.js';
import RefreshTokensModel from '../models/refreshTokens.models.js';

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
        const hashedPassword = await hash(password, 10);
        const { token,
            tokenHash,
            tokenExpirationAt } = generateToken()

        const result = await UserModel.create({ name, public_id, email, hashedPassword, tokenHash, tokenExpirationAt });

        if (result) {
            void EmailService.sendVerificationEmail(email, token).catch((err) => {
                console.log("[auth] Email registro no pudo ser enviado")
            });
        }

        return result;
    }

    static async resetPassword(token, newPassword) {
        const tokenHash = hashToken(token);
        const user = await UserModel.findUserByValidToken(tokenHash);

        if (!user) {
            return false
        }

        const hashedPassword = await hash(newPassword, 10);

        const updated = await UserModel.resetPassword(user.id, hashedPassword);

        //Si se cambia la contraseña, cerramos todas las sesiones
        if (updated) {
            await RefreshTokensModel.revokeAllForUser(user.id);
        }

        return updated
    }

    static async resendVerification(rawToken, email) {
        let user = {};

        if (rawToken) {
            const tokenHashed = hashToken(rawToken);
            user = await UserModel.findUnverifiedUserByToken(tokenHashed);
        } else {
            user = await UserModel.findUserByEmail({ email })
        }

        if (!user) {
            return false
        }

        const { token, tokenHash, tokenExpirationAt } = generateToken();

        const result = await UserModel.saveVerificationTokenWithCooldown(user.email, tokenHash, tokenExpirationAt, EMAIL_RESEND_TOKEN_COOLDOWN);

        if (result) {
            void EmailService.sendVerificationEmail(user.email, token).catch((err) => {
                console.log('[auth] Email de verificacion no pudo ser enviado')
            })
        }
        return result;
    }


    static async requestPasswordReset(email) {
        const { token, tokenHash, tokenExpirationAt } = generateToken();

        //const result = await UserModel.saveResetToken(email, tokenHash, tokenExpirationAt);
        const result = await UserModel.savePasswordResetWithCooldown(email, tokenHash, tokenExpirationAt, EMAIL_RESEND_TOKEN_COOLDOWN);


        if (result) {
            void EmailService.sendRecoverAccess(email, token).catch((err) => {
                console.log('No se pudo enviar correo recuperación')
            })
        }

        return result;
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