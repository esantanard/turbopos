import rateLimit from "express-rate-limit";

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 100, // Limit each IP to 100 requests per `window` (here, per 15 minutes)
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
    message: {
        error: "Haz hecho demasiadas llamadas en poco tiempo, intenta nuevamente mas tarde"
    },
    skip: (req) => req.path === "/.well-known/appspecific/com.chrome.devtools"
});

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

export default limiter