export default class AppError extends Error {
    constructor(message, statusCode = 500, { code = null, errors = null, isOperational = true } = {}) {
        super(message);
        this.name = 'AppError';
        this.statusCode = statusCode;
        this.code = code;
        this.errors = errors;
        this.isOperational = isOperational;
    }
}