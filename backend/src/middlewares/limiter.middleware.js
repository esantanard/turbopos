import rateLimit, { ipKeyGenerator } from "express-rate-limit";

const DEVICE_ID_PATTERN = /^[a-zA-Z0-9_-]{8,64}$/;

const GLOBAL_LIMITER_OPTIONS = {
    windowMs: 15 * 60 * 1000,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) =>
        req.path === "/.well-known/appspecific/com.chrome.devtools" ||
        (process.env.NODE_ENV === "test" && process.env.ENABLE_RATE_LIMIT_IN_TEST !== "true")
}

export function getMobileAwareKey(req) {
    const ipKey = ipKeyGenerator(req.ip);
    const platform = req.get('x-client-platform')?.trim().toLowerCase();
    const deviceId = req.get('x-device-id')?.trim()

    if (platform === 'mobile' && deviceId && DEVICE_ID_PATTERN.test(deviceId)) {
        return `${ipKey}:dev:${deviceId}`;
    }

    return ipKey;
}

const limiter = rateLimit({
    ...GLOBAL_LIMITER_OPTIONS,
    limit: 120,
    keyGenerator: getMobileAwareKey,
    message: {
        ok: false,
        code: 'TOO_MANY_REQUESTS',
        error: "Haz hecho demasiadas llamadas en poco tiempo, intenta nuevamente mas tarde"
    },
});

const authLimiter = (error, options = {}) => rateLimit({
    ...GLOBAL_LIMITER_OPTIONS,
    limit: 5,
    keyGenerator: (req) => ipKeyGenerator(req.ip),
    message: {
        ok: false,
        code: 'TOO_MANY_REQUESTS',
        error
    },
    ...options
})

export class AuthLimiter {
    static login = authLimiter('Demasiados intentos fallidos, intenta nuevamente mas tarde', {
        skipSuccessfulRequests: true
    });

    static register = authLimiter('Has intentado registrarte demasiadas veces. Intenta más tarde');

    static resendVerification = authLimiter('Has solicitado demasiados correos de verificación. Intenta nuevamente mas tarde');

    static passwordRecovery = authLimiter('Has solicitado demasiados correos de recuperación. Intenta nuevamente mas tarde');

    static passwordReset = authLimiter('Has intentado reestablecer la contraseña demasiadas veces. Intenta más tarde');
}

export default limiter