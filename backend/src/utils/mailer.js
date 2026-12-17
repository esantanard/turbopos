import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
    host: process.env.MAILTRAP_HOST,
    port: process.env.MAILTRAP_PORT,
    auth: {
        user: process.env.MAILTRAP_USER,
        pass: process.env.MAILTRAP_PASS,
    },
});

export async function sendEmail({ to, subject, html }) {
    return await transporter.sendMail({
        from: '"Turbo Pos" <no-reply@turbopos.com>',
        to,
        subject,
        html
    })
}