import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import UserModel from "../models/users.models.js";
import { config } from '../config.js';
import { compare, hash } from 'bcrypt';
import EmailService from './email.services.js';
import AuthController from '../controllers/auth.controller.js';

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

    static generateToken() {
        const token = crypto.randomBytes(32).toString('hex');//Este es el que le vamos a mandar al cliente a traves de Correo, para que valide
        const tokenHash = crypto.createHash('sha256').update(token).digest('hex'); //Este es el que se guarda en la BD
        const tokenExpirationAt = new Date(Date.now() + 15 * 60 * 1000);

        return {
            token,
            tokenHash,
            tokenExpirationAt
        }
    }

    static async resetPassword(token, newPassword) {
        const tokenHash = AuthController.tokenHash(token);
        const user = await UserModel.findValidToken(tokenHash);

        if (!user) {
            return false
        }

        const hashedPassword = await hash(newPassword, 10);

        return UserModel.resetPassword(user.id, hashedPassword);
    }

    static async requestPasswordReset(email) {
        const { token, tokenHash, tokenExpirationAt } = this.generateToken();

        const result = await UserModel.saveResetToken(email, tokenHash, tokenExpirationAt);

        await EmailService.sendRecoverAccess(email, token);

        return result;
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