import { sendEmail } from "../utils/mailer.js";

export default class EmailVerification {
    static async sendVerificationEmail(email, token) {
        const verificationUrl = `${process.env.FRONTEND_URL}/users/verify?token=${token}`;

        await sendEmail({
            to: email, // list of recipients
            subject: "Verifica tu email", // subject line
            html: `<h1>Bienvenido a TurboPos</h1>
                <p>Haz click en el siguiente enlace para verificar tu correo electrónico: <a href="${verificationUrl}">Verificar correo</a></p>
                <p>Este enlace vencerá en los proximos 30 minutos</p>
            `, // HTML body
        });

    }
}