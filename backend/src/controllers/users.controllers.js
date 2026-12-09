import crypto from "node:crypto";
import UserModel from "../models/users.models.js";

export default class UserController {
    static getUsers = async (req, res) => {
        const result = await UserModel.findUsers();
        return res.json(result)
    }

    static addUsers = async (req, res) => {
        const { name, email, password } = req.body;
        const user = await UserModel.findUserByEmail({ email });
        try {
            if (user) {
                res.status(400)
                    .json(
                        { message: "El usuario ya existe" }
                    )
            }
            const result = await UserModel.create({ name, email, password });
            return res.status(201).json({
                id: result.public_id,
                message: "Usuario agregado correctamente"
            }
            );
        } catch (err) {
            res.status(500).json({
                message: "Error desconocido"
            })
        }
    }

    static updateUsers = async (req, res) => {
        const { public_id } = req.params;
        const { name, email, password } = req.body;

        if (!name && !email && !password) {
            return res.status(400).json({ message: "Debe enviar al menos un campo para actualizar" });
        }

        try {
            const updated = await UserModel.updateUserModel({ public_id, name, email, password });

            if (!updated) {
                return res.status(404).json({ message: "Usuario no encontrado" });
            }

            return res.status(200).json({ message: "Usuario actualizado exitosamente" });
        } catch (error) {
            if (error.code === "ER_DUP_ENTRY") {
                return res.status(409).json({ message: "El email ya está en uso" });
            }
            throw error;
        }
    };

    static verifyUsers = async (req, res) => {
        const { token } = req.query;
        const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

        try {
            const user = await UserModel.findValidToken(tokenHash);

            if (!user) {
                res.status(400).json({
                    ok: false,
                    message: "Enlace invalido o expirado"
                })
                return
            }
            const result = await UserModel.verifyUser(user.id)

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
}
