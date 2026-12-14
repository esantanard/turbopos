import { sendEmail } from "../utils/mailer.js";

export default class EmailService {
    static async sendVerificationEmail(email, token) {
        const verificationUrl = `${process.env.FRONTEND_URL}/auth/verify?token=${token}`;

        await sendEmail({
            to: email, // list of recipients
            subject: "Confirma tu cuenta", // subject line
            html: `<h1>Bienvenido a TurboPos</h1>
                <p>Haz click en el siguiente enlace para verificar tu correo electrónico: <a href="${verificationUrl}">Verificar correo</a></p>
                <p>Este enlace vencerá en los proximos 15 minutos</p>
            `, // HTML body
        });
    }

    static async sendRecoverAccess(email, token) {
        const recoverUrl = `${process.env.FRONTEND_URL}/auth/reset-password?token=${token}`;

        await sendEmail({
            to: email, // list of recipients
            subject: "Recupera tu acceso", // subject line
            html: `<h1>Bienvenido a TurboPos</h1>
                <p>Haz click en el siguiente enlace para reestablecer tu contraseña: <a href="${recoverUrl}">Restablecer contraseña</a></p>
                <p>Este enlace vencerá en los proximos 15 minutos</p>
            `, // HTML body
        });
    }
}