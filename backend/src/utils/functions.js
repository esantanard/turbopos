import crypto from 'node:crypto';

export const generateToken = () => {
    const token = crypto.randomBytes(32).toString('hex');//Este es el que le vamos a mandar al cliente a traves de Correo, para que valide
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex'); //Este es el que se guarda en la BD
    const tokenExpirationAt = new Date(Date.now() + 15 * 60 * 1000);

    return {
        token,
        tokenHash,
        tokenExpirationAt
    }
}

export const generateRefreshToken = (days = 30) => {
    const { token, tokenHash } = generateToken();
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

    return {
        token,
        tokenHash,
        expiresAt
    }
}

export const hashToken = (token) => {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    return tokenHash;
}