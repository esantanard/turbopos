import { describe, it, expect, vi, afterEach } from 'vitest';
import AppError from '../../../src/utils/appError.js';
import { errorHandler, notFoundHandler } from '../../../src/middlewares/error.middleware.js';

function createFakeReq(overrides = {}) {
  return {
    method: 'POST',
    originalUrl: '/api/v1/auth/login',
    ...overrides,
  };
}

function createFakeRes() {
  return {
    headersSent: false,
    statusCode: 200,
    payload: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.payload = body;
      return this;
    },
  };
}

describe('error.middleware', () => {
  const originalNodeEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
    vi.resetModules();
  });

  describe('notFoundHandler', () => {
    it('returns 404 with ROUTE_NOT_FOUND payload', () => {
      const res = createFakeRes();

      notFoundHandler(createFakeReq(), res);

      expect(res.statusCode).toBe(404);
      expect(res.payload).toEqual({
        ok: false,
        message: 'Endpoint no encontrado',
        code: 'ROUTE_NOT_FOUND',
      });
    });
  });

  describe('errorHandler', () => {
    it('delegates to next(err) when headers have already been sent', () => {
      const err = new Error('Late failure');
      const res = createFakeRes();
      res.headersSent = true;
      const next = vi.fn();

      errorHandler(err, createFakeReq(), res, next);

      expect(next).toHaveBeenCalledWith(err);
      expect(res.payload).toBeNull();
    });

    it('formats AppError status, message, code, and optional field errors', () => {
      const err = new AppError('Datos invalidos', 422, {
        code: 'CUSTOM_CODE',
        errors: { email: 'Inválido' },
      });
      const res = createFakeRes();

      errorHandler(err, createFakeReq(), res, vi.fn());

      expect(res.statusCode).toBe(422);
      expect(res.payload).toEqual({
        ok: false,
        message: 'Datos invalidos',
        code: 'CUSTOM_CODE',
        errors: { email: 'Inválido' },
      });
    });

    it('normalizes Joi validation errors into 400 VALIDATION_ERROR', () => {
      const joiErr = {
        isJoi: true,
        details: [
          { path: ['email'], message: 'El correo es requerido' },
          { path: ['email'], message: 'Segundo mensaje ignorado' },
          { path: ['password'], message: 'La contraseña es requerida' },
        ],
      };
      const res = createFakeRes();

      errorHandler(joiErr, createFakeReq(), res, vi.fn());

      expect(res.statusCode).toBe(400);
      expect(res.payload).toEqual({
        ok: false,
        message: 'Datos invalidos',
        code: 'VALIDATION_ERROR',
        errors: {
          email: 'El correo es requerido',
          password: 'La contraseña es requerida',
        },
      });
    });

    it('normalizes malformed JSON SyntaxError into 400 INVALID_JSON', () => {
      const syntaxErr = new SyntaxError('Unexpected token');
      syntaxErr.status = 400;
      syntaxErr.body = '{bad';
      const res = createFakeRes();

      errorHandler(syntaxErr, createFakeReq(), res, vi.fn());

      expect(res.statusCode).toBe(400);
      expect(res.payload).toEqual({
        ok: false,
        message: 'El cuerpo de la peticion no es un JSON válido',
        code: 'INVALID_JSON',
      });
    });

    it.each([
      ['ER_DUP_ENTRY', 409, 'Duplicate entry', 'El recurso ya existe'],
      ['ER_NO_REFERENCED_ROW_2', 400, 'FOREIGN_KEY_VIOLATION', 'Referencia a recurso inexistente'],
      ['ECONNREFUSED', 503, 'DB_UNAVAILABLE', 'Servidor de base de datos no disponible'],
    ])('normalizes MySQL error %s to HTTP %i', (mysqlCode, expectedStatus, expectedCode, expectedMessage) => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      const err = Object.assign(new Error('DB error'), { code: mysqlCode });
      const res = createFakeRes();

      errorHandler(err, createFakeReq(), res, vi.fn());

      expect(res.statusCode).toBe(expectedStatus);
      expect(res.payload).toEqual({
        ok: false,
        message: expectedMessage,
        code: expectedCode,
      });
    });

    it.each([
      ['TokenExpiredError', 401, 'TOKEN_EXPIRED', 'La sesion ha expirado'],
      ['JsonWebTokenError', 401, 'INVALID_TOKEN', 'Token de sesión invalido'],
    ])('normalizes JWT %s to HTTP 401', (errName, expectedStatus, expectedCode, expectedMessage) => {
      const err = new Error('jwt error');
      err.name = errName;
      const res = createFakeRes();

      errorHandler(err, createFakeReq(), res, vi.fn());

      expect(res.statusCode).toBe(expectedStatus);
      expect(res.payload).toEqual({
        ok: false,
        message: expectedMessage,
        code: expectedCode,
      });
    });

    it('normalizes unexpected errors into 500 INTERNAL_ERROR', () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const err = new Error('Boom internals');
      const res = createFakeRes();

      errorHandler(err, createFakeReq(), res, vi.fn());

      expect(errorSpy).toHaveBeenCalledTimes(1);
      expect(res.statusCode).toBe(500);
      expect(res.payload).toEqual({
        ok: false,
        message: 'Boom internals',
        code: 'INTERNAL_ERROR',
      });
    });

    it('hides non-operational error messages in production while preserving operational messages', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.resetModules();
      process.env.NODE_ENV = 'production';

      const { default: ProdAppError } = await import('../../../src/utils/appError.js');
      const { errorHandler: prodErrorHandler } = await import(
        '../../../src/middlewares/error.middleware.js'
      );

      const nonOpRes = createFakeRes();
      prodErrorHandler(new Error('Sensitive DB detail'), createFakeReq(), nonOpRes, vi.fn());
      expect(nonOpRes.statusCode).toBe(500);
      expect(nonOpRes.payload.message).toBe('Error interno del servidor');

      const opRes = createFakeRes();
      prodErrorHandler(
        new ProdAppError('Credenciales inválidas', 401, { code: 'AUTH_FAIL' }),
        createFakeReq(),
        opRes,
        vi.fn()
      );
      expect(opRes.statusCode).toBe(401);
      expect(opRes.payload.message).toBe('Credenciales inválidas');
    });
  });
});
