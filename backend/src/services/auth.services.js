import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import UserModel from "../models/users.models.js";
import { config } from '../config.js';
import { compare, hash } from 'bcrypt';
import EmailService from './email.services.js';
import AuthController from '../controllers/auth.controller.js';
import { generateToken, hashToken } from '../utils/functions.js';

export default class AuthService {
    static async login(email, password) {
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
            expiresIn: "1h"
        });

        return {
            status: "ok",
            token,
            user: userData,
        };
    }

    static signup = async ({ name, email, password }) => {
        const public_id = crypto.randomUUID();
        const hashedPassword = await hash(password, 10);
        const { token,
            tokenHash,
            tokenExpirationAt } = generateToken()

        const result = await UserModel.create({ name, public_id, email, hashedPassword, tokenHash, tokenExpirationAt });

        await EmailService.sendVerificationEmail(email, token);

        return result;
    }

    static async resetPassword(token, newPassword) {
        const tokenHash = hashToken(token);
        const user = await UserModel.findValidToken(tokenHash);

        if (!user) {
            return false
        }

        const hashedPassword = await hash(newPassword, 10);

        return UserModel.resetPassword(user.id, hashedPassword);
    }

    static async requestPasswordReset(email) {
        const { token, tokenHash, tokenExpirationAt } = generateToken();

        const result = await UserModel.saveResetToken(email, tokenHash, tokenExpirationAt);

        await EmailService.sendRecoverAccess(email, token);

        return result;
    }

    static async verifyJwtToken(token) {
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