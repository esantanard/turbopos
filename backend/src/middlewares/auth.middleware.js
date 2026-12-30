import AuthService from "../services/auth.services.js";
import AppError from "../utils/appError.js";


export function extractBearerToken(req) {
    const authHeader = req.headers?.authorization;
    if (typeof authHeader !== 'string') return null

    const match = authHeader.trim().match(/^Bearer\s+(?<token>[A-Za-z0-9\-._~+/]+=*)$/i);
    return match ? match[1].trim() : null
}

export function isMobileClient(req) {
    const platform = typeof req.get === 'function'
        ? req.get('x-client-platform')
        : req.headers?.['x-client-platform']

    return typeof platform === 'string' && platform.trim().toLowerCase() === 'mobile';
}

const AuthMiddleware = async (req, res, next) => {
    let token = req.cookies?.access_token;
    if (!token) {
        token = extractBearerToken(req);
    }

    if (!token) {
        return next(new AppError("No autenticado", 401));
    }

    const userData = await AuthService.verifyJwtToken(token);
    if (!userData) {
        return next(new AppError("Sesión invalida o expirada", 401))
    }

    req.user = userData.user;
    req.tenant = userData.tenant;
    return next();
}

export default AuthMiddleware;