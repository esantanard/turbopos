import rateLimit from "express-rate-limit";

const GLOBAL_LIMITER_OPTIONS = {
    windowMs: 15 * 60 * 1000,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => req.path === "/.well-known/appspecific/com.chrome.devtools"
}

const limiter = rateLimit({
    ...GLOBAL_LIMITER_OPTIONS,
    limit: 50,
    message: {
        ok: false,
        code: 'TOO_MANY_REQUESTS',
        error: "Haz hecho demasiadas llamadas en poco tiempo, intenta nuevamente mas tarde"
    },
});
/*
export const verificationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 5, // Limit each IP to 100 requests per `window` (here, per 15 minutes)
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
    message: {
        error: "Haz hecho demasiadas llamadas en poco tiempo, intenta nuevamente mas tarde"
    },
    skip: (req) => req.path === "/.well-known/appspecific/com.chrome.devtools"
})
*/
const authLimiter = (limit, error) => rateLimit({
    ...GLOBAL_LIMITER_OPTIONS,
    limit,
    message: {
        ok: false,
        code: 'TOO_MANY_REQUESTS',
        error
    }
})

export class AuthLimiter {
    static login = authLimiter(5, 'Demasiados intentos fallidos, intenta nuevamente mas tarde');

    static register = authLimiter(5, 'Has intentado registrarte demasiadas veces. Intenta más tarde');

    static resendVerification = authLimiter(5, 'Has solicitado demasiados correos de verificación. Intenta nuevamente mas tarde');

    static passwordRecovery = authLimiter(5, 'Has solicitado demasiados correos de recuperación. Intenta nuevamente mas tarde');

    static passwordReset = authLimiter(5, 'Has intentado reestablecer la contraseña demasiadas veces. Intenta más tarde');
}

export default limiter