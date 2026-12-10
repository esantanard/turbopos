import jwt from 'jsonwebtoken';
import UserModel from "../models/users.models.js";
import { config } from '../config.js';
import { compare } from 'bcrypt';

export default class AuthService {
    static async login(email, password) {
        const user = await UserModel.findUserForLogin(email);

        if (!user || !await compare(password, user.password)) {
            return null;
        }

        const userData = {
            id: user.public_id,
            name: user.name,
            email: user.email,
        };

        const token = jwt.sign(userData, config.jwtSecretKey, {
            expiresIn: "1h"
        });

        return {
            token,
            user: userData,
        };
    }

    static async verifyToken(token) {
        try {
            const payload = jwt.verify(token, config.jwtSecretKey);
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