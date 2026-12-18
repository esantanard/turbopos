import { describe, it, expect, vi } from 'vitest';
import Joi from 'joi';
import validatorMiddleware from '../../../src/middlewares/validate.middleware.js';

function createFakeRes() {
  return {
    statusCode: 200,
    payload: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.payload = data;
      return this;
    },
  };
}

describe('validatorMiddleware', () => {
  const schema = Joi.object({
    email: Joi.string().trim().lowercase().email().required(),
    name: Joi.string().min(3).required(),
  });

  it('calls next and strips unknown properties from req.body', () => {
    const middleware = validatorMiddleware(schema);
    const req = {
      body: {
        email: '  USER@Example.com ',
        name: 'Carlos',
        role: 'admin',
      },
    };
    const res = createFakeRes();
    const next = vi.fn();

    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.body).toEqual({
      email: 'user@example.com',
      name: 'Carlos',
    });
    expect(req.body).not.toHaveProperty('role');
  });

  it('validates req.query and assigns req.validatedQuery when source is "query"', () => {
    const querySchema = Joi.object({
      token: Joi.string().hex().length(4).required(),
    });
    const middleware = validatorMiddleware(querySchema, 'query');
    const req = {
      body: { untouched: true },
      query: { token: 'abcd', extra: 'ignore-me' },
    };
    const res = createFakeRes();
    const next = vi.fn();

    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.validatedQuery).toEqual({ token: 'abcd' });
    expect(req.body).toEqual({ untouched: true });
  });

  it('returns 400 with per-field errors and does not call next on validation failure', () => {
    const middleware = validatorMiddleware(schema);
    const req = {
      body: { email: 'invalid', name: 'ab' },
    };
    const res = createFakeRes();
    const next = vi.fn();

    middleware(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(400);
    expect(res.payload.ok).toBe(false);
    expect(Object.keys(res.payload.errors)).toEqual(
      expect.arrayContaining(['email', 'name'])
    );
  });
});
