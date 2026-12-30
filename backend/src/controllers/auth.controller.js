import { extractBearerToken, isMobileClient } from "../middlewares/auth.middleware.js";
import { AuthTokens } from "../models/authTokens.models.js";
import UserModel from "../models/users.models.js";
import AuthService from "../services/auth.services.js";
import AppError from "../utils/appError.js";
import { hashToken } from "../utils/functions.js";

const ACCESS_COOKIE_OPTIONS = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: '/'
};

const REFRESH_COOKIE_OPTIONS = {
    ...ACCESS_COOKIE_OPTIONS,
    path: '/api/v1/auth/'
}

const ACCESS_MAX_AGE = 15 * 60 * 1000;
const REFRESH_MAX_AGE = 30 * 24 * 60 * 60 * 1000;

function setSessionCookies(res, session) {
    res.cookie("access_token", session.token, {
        ...ACCESS_COOKIE_OPTIONS,
        maxAge: ACCESS_MAX_AGE
    });
    res.cookie("refresh_token", session.refreshToken, {
        ...REFRESH_COOKIE_OPTIONS,
        maxAge: REFRESH_MAX_AGE
    })
}

function clearSessionCookies(res) {
    res.clearCookie("access_token", ACCESS_COOKIE_OPTIONS);
    res.clearCookie("refresh_token", REFRESH_COOKIE_OPTIONS)
}

export default class AuthController {
    static login = async (req, res) => {
        const { email, password } = req.body;

        const result = await AuthService.login(email, password, {
            userAgent: req.get("user-agent") ?? null,
            ip: req.ip ?? null
        });
        if (result.status === 'unverified') {
            throw new AppError("Debes verificar tu cuenta", 403, { code: 'EMAIL_NOT_VERIFIED' });
        }
        if (result.status === 'invalid') {
            throw new AppError("Contraseña o correo incorrecto", 401);
        }

        if (isMobileClient(req)) {
            res.set("Cache-Control", "no-store");
            return res.status(200).json({
                ok: true,
                message: "Ingreso exitoso",
                user: result.user,
                access_token: result.token,
                refresh_token: result.refreshToken
            })
        }

        setSessionCookies(res, result)

        res.status(200).json({
            ok: true,
            message: "Ingreso exitoso",
            user: result.user
        });
    }

    static me = async (req, res) => {
        res.set("Cache-Control", "no-store");

        const { id: _userId, ...publicUser } = req.user;
        const { id: _tenantId, ...publicTenant } = req.tenant ?? {};

        return res.status(200).json({
            ok: true,
            user: publicUser,
            tenant: req.tenant ? publicTenant : null
        });
    }

    static refreshToken = async (req, res) => {
        res.set("Cache-Control", "no-store");

        const mobile = isMobileClient(req);
        const rawBodyRefreshToken = req.body?.refresh_token ?? req.body?.refreshToken;
        const bodyRefreshToken =
            typeof rawBodyRefreshToken === 'string' && rawBodyRefreshToken.trim()
                ? rawBodyRefreshToken.trim()
                : null;

        const refreshToken = mobile ?
            (extractBearerToken(req) || bodyRefreshToken || req.cookies?.refresh_token) : (req.cookies?.refresh_token || extractBearerToken(req))

        if (!refreshToken) {
            throw new AppError('No autenticado', 401, { code: 'NO_REFRESH_TOKEN' });
        }

        const result = await AuthService.refreshSession(refreshToken, {
            userAgent: req.get("user-agent") ?? null,
            ip: req.ip ?? null
        });

        if (result.status === 'ok') {
            if (mobile) {
                res.set("Cache-Control", "no-store");
                return res.status(200).json({
                    ok: true,
                    message: "Ingreso exitoso",
                    user: result.user,
                    access_token: result.token,
                    refresh_token: result.refreshToken
                })
            }

            setSessionCookies(res, result);
            return res.status(200).json({
                ok: true,
                user: result.user
            });
        }

        if (result.status === 'race') {
            throw new AppError('Sesión actualizada en otra solicitud', 409, { code: 'REFRESH_RACE' });
        }

        if (!mobile) {
            clearSessionCookies(res);
        }

        if (result.status === 'reused') {
            throw new AppError('Sesión revocada por seguridad. Inicia sesión nuevamente.', 401, { code: 'REFRESH_TOKEN_REUSED' });
        }

        if (result.status === 'expired') {
            throw new AppError('Tu sesión ha expirado. Inicia sesión nuevamente.', 401, { code: 'REFRESH_TOKEN_EXPIRED' });
        }

        throw new AppError('Sesión inválida. Inicia sesión nuevamente.', 401, { code: 'REFRESH_TOKEN_INVALID' });
    }

    static register = async (req, res) => {
        const { name, email, password, companyName, taxId } = req.body;

        const user = await UserModel.findUserByEmail({ email });
        if (user) {
            throw new AppError("El usuario ya existe", 400);
        }

        const result = await AuthService.signup({ name, email, password, companyName, taxId });

        return res.status(201).json({
            id: result.public_id,
            message: "Usuario agregado correctamente"
        });
    }

    static verify = async (req, res) => {
        const { token } = req.validatedQuery;

        const verified = await AuthService.verifyEmail(token);
        if (!verified) {
            throw new AppError('Enlace invalido o expirado', 400)
        }

        return res.status(200).json({
            ok: true,
            message: "Email verificado con exito"
        })
    }

    static verifyRecoverToken = async (req, res) => {
        const { token } = req.validatedQuery;
        const tokenHash = hashToken(token);

        const validToken = await AuthTokens.findValidToken({ tokenHash, type: 'password_reset' });
        if (!validToken) {
            throw new AppError('Enlace invalido o expirado', 400)
        }

        return res.json({
            ok: true,
            message: "Token valido"
        })
    }

    static async sendRecoverEmail(req, res) {
        const { email } = req.body;

        await AuthService.requestPasswordReset(email);

        return res.status(200).json({
            ok: true,
            message: 'Si el correo existe en el sistema, recibirás un enlace para restablecer tu contraseña.'
        });
    }

    static resendVerification = async (req, res) => {
        const { token, email } = req.body ?? {};

        await AuthService.resendVerification(token ?? null, email ?? null);

        res.status(200).json({
            ok: true,
            message: "Si exite un correo en nuestro sistema, recibirás un correo"
        })
    }

    static resetPassword = async (req, res) => {
        const { token, password } = req.body;

        const updated = await AuthService.resetPassword(token, password);
        if (!updated) {
            throw new AppError("Enlace invalido o expirado", 400);
        }

        clearSessionCookies(res);

        return res.status(200).json({
            ok: true,
            message: "Contraseña reestablecida correctamente"
        });

    }

    static logout = async (req, res) => {

        const bodyRefreshToken =
            typeof req.body?.refreshToken === 'string'
                ? req.body?.refreshToken.trim()
                : null;

        const refreshToken = req.cookies?.refresh_token || extractBearerToken(req) || bodyRefreshToken;

        if (refreshToken) {
            await AuthService.revokeRefreshToken(refreshToken);
        }

        clearSessionCookies(res);

        return res.status(200).json({
            ok: true,
            message: "Sesión cerrada"
        });
    }
}