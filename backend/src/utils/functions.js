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

export const companySlug = (text, maxLength = 100) => {
    const slug = String(text ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, maxLength)
        .replace(/-+$/g, "");

    return slug || 'negocio'
};


export const normalizeTaxId = (value) => {
    if (typeof value !== 'string') return null;

    const trimmed = value.trim();
    if (!trimmed) return null

    const digits = trimmed.replace(/[\s-]+/g, '');
    if (!/^\d+$/.test(digits)) return null;

    if (digits.length === 9) {
        return `${digits.slice(0, 3)}${digits.slice(3, 8)}${digits.slice(8)}`
    }

    if (digits.length === 11) {
        return `${digits.slice(0, 3)}${digits.slice(3, 10)}${digits.slice(10)}`
    }

    return null
}

export const normalizePhone = (value) => {
    if (typeof value !== 'string') return null;

    const trimmed = value.trim();
    if (!trimmed) return null;

    const hasPlus = trimmed.startsWith('+');
    const withoutPrefix = hasPlus ? trimmed.slice(1) : trimmed;
    const cleaned = withoutPrefix.replace(/[\s().-]+/g, '');

    if (!/^\d+$/.test(cleaned)) return null;
    if (cleaned.length < 7 || cleaned.length > 15) return null;

    return hasPlus ? `+${cleaned}` : cleaned;
}

export const isDuplicatedKeyErr = (err, keyName) => {
    if (err?.code !== 'ER_DUP_ENTRY') return false;
    if (!keyName) return true;

    const details = err?.sqlMessage || err?.message || '';
    return details.includes(keyName)
}

export function debug(value) {
    console.log(value)
    return;
}