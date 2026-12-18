import { describe, it, expect } from 'vitest';
import AppError from '../../../src/utils/appError.js';

describe('AppError', () => {
  it('sets default statusCode, metadata, name, and Error inheritance', () => {
    const err = new AppError('Something failed');

    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(AppError);
    expect(err.name).toBe('AppError');
    expect(err.message).toBe('Something failed');
    expect(err.statusCode).toBe(500);
    expect(err.code).toBeNull();
    expect(err.errors).toBeNull();
    expect(err.isOperational).toBe(true);
  });

  it('applies custom statusCode, code, errors, and isOperational options', () => {
    const fieldErrors = { email: 'El correo no es válido' };
    const err = new AppError('Datos invalidos', 400, {
      code: 'VALIDATION_ERROR',
      errors: fieldErrors,
      isOperational: false,
    });

    expect(err.statusCode).toBe(400);
    expect(err.code).toBe('VALIDATION_ERROR');
    expect(err.errors).toEqual(fieldErrors);
    expect(err.isOperational).toBe(false);
  });
});
