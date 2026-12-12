import crypto from "node:crypto";
import UserModel from "../models/users.models.js";
import AuthService from "../services/auth.services.js";

const COOKIE_OPTIONS = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
};

export default class AuthController {
    static login = async (req, res) => {
        const { email, password } = req.body;
        try {
            const result = await AuthService.login(email, password);

            if (!result) {
                return res.status(401).json({
                    message: "Correo o contraseña invalida"
                });
            }

            res.cookie("access_token", result.token, {
                ...COOKIE_OPTIONS,
                maxAge: 60 * 60 * 1000
            });

            res.status(200).json({
                ok: true,
                message: "Ingreso exitoso",
                user: result.user
            });

        } catch (err) {
            console.log(err);
            res.status(500).json({
                message: "Error inesperado"
            });
        }
    }

    static me = async (req, res) => {
        try {
            const token = req.cookies?.access_token;

            if (!token) {
                return res.status(401).json({
                    ok: false,
                    user: null,
                    message: "No autenticado"
                });
            }

            const user = await AuthService.verifyJwtToken(token);

            if (!user) {
                return res.status(401).json({
                    ok: false,
                    user: null,
                    message: "Sesión inválida o expirada"
                });
            }

            return res.status(200).json({
                ok: true,
                user
            });
        } catch (err) {
            console.log(err);
            return res.status(500).json({
                message: "Error inesperado"
            });
        }
    }

    static register = async (req, res) => {
        const { name, email, password } = req.body;
        try {
            const user = await UserModel.findUserByEmail({ email });
            if (user) {
                return res.status(400).json({
                    message: "El usuario ya existe"
                });
            }
            const result = await AuthService.signup({ name, email, password });
            return res.status(201).json({
                id: result.public_id,
                message: "Usuario agregado correctamente"
            });
        } catch (err) {
            console.log(err);
            return res.status(500).json({
                message: "Error desconocido"
            });
        }
    }


    static tokenHash(token) {
        const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
        return tokenHash;
    }

    static verify = async (req, res) => {
        const { token } = req.query;

        if (!token || typeof token !== "string") {
            return res.status(400).json({
                ok: false,
                message: "Token requerido"
            });
        }

        const tokenHash = this.tokenHash(token);

        try {
            const user = await UserModel.findValidToken(tokenHash);

            if (!user) {
                res.status(400).json({
                    ok: false,
                    message: "Enlace invalido o expirado"
                })
                return
            }
            await UserModel.verifyUser(user.id)

            return res.status(200).json({
                ok: true,
                message: "Email verificado con exito"
            })
        } catch (err) {
            res.status(500).json({
                message: "Ha habido un error inesperado"
            })
        }
    }

    static verifyRecoverToken = async (req, res) => {
        const { token } = req.query;

        if (!token || typeof token !== "string") {
            return res.status(400).json({
                ok: false,
                message: "Token requerido"
            });
        }

        const tokenHash = this.tokenHash(token);

        try {
            const user = await UserModel.findValidToken(tokenHash);

            if (!user) {
                res.status(400).json({
                    ok: false,
                    message: "Enlace invalido o expirado"
                })
                return
            }

            return res.json({
                ok: true,
                message: "Token valido"
            })
        } catch (err) {
            return res.status(500).json({
                message: "Error desconocido"
            });
        }
    }

    static async sendRecoverEmail(req, res) {
        const { email } = req.body;
        if (!email) {
            return res.status(400).json({ ok: false, message: "Email requerido" });
        }
        try {
            const user = await UserModel.findUserByEmail({ email });

            if (!user) {
                return res.status(400).json({
                    ok: false,
                    message: "Email no encontrado"
                });
            }

            await AuthService.requestPasswordReset(email);

            return res.status(200).json({
                ok: true,
                message: "Correo enviado con exito"
            });

        } catch (err) {
            console.log(err);
            return res.status(500).json({
                ok: false,
                message: "Error inesperado"
            });
        }
    }

    static resetPassword = async (req, res) => {
        const { token, password } = req.body;
        if (!token || typeof token !== "string") {
            return res.status(400).json({
                ok: false,
                message: "Token requerido"
            });
        }

        if (!password || typeof password !== "string" || password.length < 8) {
            return res.status(400).json({
                ok: false,
                message: "La contraseña debe tener al menos 8 caracteres"
            });
        }

        try {
            const updated = await AuthService.resetPassword(token, password);
            if (!updated) {
                return res.status(400).json({
                    ok: false,
                    message: "Enlace invalido o expirado"
                });
            }

            return res.status(200).json({
                ok: true,
                message: "Contraseña reestablecida correctamente"
            });
        } catch (err) {
            console.log(err);
            return res.status(500).json({
                ok: false,
                message: "Error inesperado"
            });
        }
    }

    static logout = (req, res) => {
        res.clearCookie("access_token", COOKIE_OPTIONS);

        return res.status(200).json({
            ok: true,
            message: "Sesión cerrada"
        });
    }
}