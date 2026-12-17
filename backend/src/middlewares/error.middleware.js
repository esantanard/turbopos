import AppError from "../utils/appError.js";

const isProduction = process.env.NODE_ENV === 'production';

const MYSQL_ERRORS = {
    ER_DUP_ENTRY: {
        status: 409, code: 'Duplicate entry', message: 'El recurso ya existe'
    },
    ER_NO_REFERENCED_ROW_2: { status: 400, code: 'FOREIGN_KEY_VIOLATION', message: 'Referencia a recurso inexistente' },
    ECONNREFUSED: { status: 503, code: 'DB_UNAVAILABLE', message: 'Servidor de base de datos no disponible', operational: false }
}

function normalizeError(err) {
    if (err instanceof AppError) return err

    if (err?.isJoi) {
        const errors = err.details.reduce((acc, detail) => {
            const key = detail.path.join('.') || detail.context?.key || "general";
            if (!acc[key]) {
                acc[key] = detail.message
            }
            return acc;
        }, {});

        return new AppError('Datos invalidos', 400, { code: 'VALIDATION_ERROR', errors })
    }

    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return new AppError('El cuerpo de la peticion no es un JSON válido', 400, { code: 'INVALID_JSON' })
    }


    const mysql = MYSQL_ERRORS[err?.code];
    if (mysql) {
        return new AppError(mysql.message, mysql.status, {
            code: mysql.code,
            isOperational: mysql.operational ?? true
        })
    }

    if (err?.name === 'TokenExpiredError') {
        return new AppError('La sesion ha expirado', 401, { code: 'TOKEN_EXPIRED' })
    }

    if (err?.name === 'JsonWebTokenError') {
        return new AppError('Token de sesión invalido', 401, { code: 'INVALID_TOKEN' })
    }

    return new AppError(err?.message || 'Error interno del servidor', 500, {
        code: 'INTERNAL_ERROR',
        isOperational: false
    })
}

export function notFoundHandler(req, res) {
    return res.status(404).json({
        ok: false,
        message: 'Endpoint no encontrado',
        code: 'ROUTE_NOT_FOUND'
    })
}

export function errorHandler(err, req, res, next) {
    if (res.headersSent) return next(err)

    const appError = normalizeError(err);
    const status = appError.statusCode || 500;

    if (!appError.isOperational || status >= 500) {
        console.error('[ERROR]', {
            method: req.method,
            path: req.originalUrl,
            status,
            code: appError.code,
            mysqlCode: err?.code,
            message: err?.message,
            stack: err?.stack,
        });
    }

    const message = !isProduction || appError.isOperational ? appError.message : 'Error interno del servidor';

    const body = {
        ok: false,
        message,
        code: appError.code || 'INTERNAL_ERROR'
    };
    if (appError.errors) body.errors = appError.errors

    return res.status(status).json(body);
}
