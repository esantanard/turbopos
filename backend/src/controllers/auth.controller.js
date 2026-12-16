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
            throw new AppError("Debes verificar tu cuenta", 400);
        }
        if (result.status === 'invalid') {
            throw new AppError("Contraseña o correo incorrecto", 400);
        }

        setSessionCookies(res, result)

        res.status(200).json({
            ok: true,
            message: "Ingreso exitoso",
            user: result.user
        });
    }

    static me = async (req, res) => {

        const token = req.cookies?.access_token;
        if (!token) {
            throw new AppError("No autenticado", 401);
        }

        const user = await AuthService.verifyJwtToken(token);
        if (!user) {
            throw new AppError("Sesión inválida o expirada", 401);
        }

        res.set("Cache-Control", "no-store");

        return res.status(200).json({
            ok: true,
            user
        });

    }

    static refreshToken = async (req, res) => {
        res.set("Cache-Control", "no-store");

        const refreshToken = req.cookies?.refresh_token;
        if (!refreshToken) {
            throw new AppError('No autenticado', 401, { code: 'NO_REFRESH_TOKEN' });
        }

        const result = await AuthService.refreshSession(refreshToken, {
            userAgent: req.get("user-agent") ?? null,
            ip: req.ip ?? null
        });

        if (result.status === 'ok') {
            setSessionCookies(res, result);
            return res.status(200).json({
                ok: true,
                user: result.user
            });
        }

        if (result.status === 'race') {
            throw new AppError('Sesión actualizada en otra solicitud', 409, { code: 'REFRESH_RACE' });
        }

        clearSessionCookies(res);

        if (result.status === 'reused') {
            throw new AppError('Sesión revocada por seguridad. Inicia sesión nuevamente.', 401, { code: 'REFRESH_TOKEN_REUSED' });
        }

        if (result.status === 'expired') {
            throw new AppError('Tu sesión ha expirado. Inicia sesión nuevamente.', 401, { code: 'REFRESH_TOKEN_EXPIRED' });
        }

        throw new AppError('Sesión inválida. Inicia sesión nuevamente.', 401, { code: 'REFRESH_TOKEN_INVALID' });
    }



    static register = async (req, res) => {
        const { name, email, password } = req.body;
        const user = await UserModel.findUserByEmail({ email });
        if (user) {
            throw new AppError("El usuario ya existe", 400);
        }

        const result = await AuthService.signup({ name, email, password });

        return res.status(201).json({
            id: result.public_id,
            message: "Usuario agregado correctamente"
        });
    }

    static verify = async (req, res) => {
        const { token } = req.query;
        if (!token || typeof token !== "string") {
            throw new AppError('Token requerido', 400)
        }

        const tokenHash = hashToken(token);

        const user = await UserModel.findUserByValidToken(tokenHash);
        if (!user) {
            throw new AppError('Enlace invalido o expirado', 400)
        }

        await UserModel.verifyUser(user.id)

        return res.status(200).json({
            ok: true,
            message: "Email verificado con exito"
        })
    }

    static verifyRecoverToken = async (req, res) => {
        const { token } = req.query;
        if (!token || typeof token !== "string") {
            throw new AppError('Token requerido', 400)
        }

        const tokenHash = hashToken(token);

        const user = await UserModel.findUserByValidToken(tokenHash);
        if (!user) {
            throw new AppError('Enlace invalido o expirado', 400)
        }

        return res.json({
            ok: true,
            message: "Token valido"
        })
    }

    static async sendRecoverEmail(req, res) {
        const { email } = req.body;
        if (!email) {
            throw new AppError('Email requerido', 400)
        }

        const user = await UserModel.findUserByEmail({ email });
        if (!user) {
            throw new AppError('Email no encontrado', 400);
        }

        await AuthService.requestPasswordReset(email);

        return res.status(200).json({
            ok: true,
            message: "Correo enviado con exito"
        });
    }

    static resendVerification = async (req, res) => {
        const { token } = req.body;
        if (!token || typeof token !== 'string') {
            throw new AppError('Token requerido', 400)
        }

        const result = await AuthService.resendVerification(token);
        if (!result) {
            throw new AppError("Enlace invalido o expirado", 400);
        }

        res.status(200).json({
            ok: true,
            message: "Email enviado con exito"
        })
    }

    static resetPassword = async (req, res) => {
        const { token, password } = req.body;
        if (!token || typeof token !== "string") {
            throw new AppError("Token requerido", 400);
        }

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
        const refreshToken = req.cookies?.refresh_token;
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