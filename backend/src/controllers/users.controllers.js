import { findUsers, findUserByEmail, insertUser, updateUserModel } from "../models/users.models.js";

export const getUsers = async (req, res) => {
    const result = await findUsers();
    return res.json(result)
}

export const addUsers = async (req, res) => {
    const { name, email, password } = req.body;
    const user = await findUserByEmail({ email });
    if (user) {
        res.status(400)
            .json(
                { message: "El usuario ya existe" }
            )
    }
    const result = await insertUser({ name, email, password });
    return res.status(201).json({
        message: "Usuario creado exitosamente"
    });
}

export const updateUsers = async (req, res) => {
    const { public_id } = req.params;
    const { name, email, password } = req.body;

    if (!name && !email && !password) {
        return res.status(400).json({ message: "Debe enviar al menos un campo para actualizar" });
    }

    try {
        const updated = await updateUserModel({ public_id, name, email, password });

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