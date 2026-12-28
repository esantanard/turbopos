import { describe, it, expect } from 'vitest';
import AuthValidator from '../../../src/validators/auth.validator.js';

const VALID_PASSWORD = 'Password1!';
const VALID_TOKEN = 'a'.repeat(64);

describe('AuthValidator', () => {
  describe('login', () => {
    it('accepts valid credentials and normalizes email by trimming and lowercasing', () => {
      const { error, value } = AuthValidator.login.validate({
        email: '  USER@Example.COM  ',
        password: VALID_PASSWORD,
      });

      expect(error).toBeUndefined();
      expect(value).toEqual({
        email: 'user@example.com',
        password: VALID_PASSWORD,
      });
    });

    it('rejects invalid email format', () => {
      const { error } = AuthValidator.login.validate({
        email: 'not-an-email',
        password: VALID_PASSWORD,
      });

      expect(error.details[0].message).toBe('El correo no es válido');
    });

    it.each([
      ['short', 'Ab1!', 'La contraseña debe tener al menos 8 caracteres'],
      ['too long', `Aa1!${'x'.repeat(70)}`, 'La contraseña no puede superar los 72 caracteres'],
      ['contains spaces', 'Pass word1!', 'La contraseña no puede contener espacios'],
      ['missing lowercase', 'PASSWORD1!', 'Debe incluir al menos una letra minúscula'],
      ['missing uppercase', 'password1!', 'Debe incluir al menos una letra mayúscula'],
      ['missing number', 'Password!', 'Debe incluir al menos un número'],
      ['missing special char', 'Password1', 'Debe incluir al menos un carácter especial'],
    ])('rejects weak password (%s)', (_label, password, expectedMessage) => {
      const { error } = AuthValidator.login.validate({
        email: 'user@example.com',
        password,
      });

      expect(error.details[0].message).toBe(expectedMessage);
    });
  });

  describe('register', () => {
    it('accepts valid registration payload and trims name and email', () => {
      const { error, value } = AuthValidator.register.validate({
        name: '  Ana Perez  ',
        email: '  Ana@Example.COM ',
        password: VALID_PASSWORD,
        confirmPassword: VALID_PASSWORD,
      });

      expect(error).toBeUndefined();
      expect(value).toEqual({
        name: 'Ana Perez',
        email: 'ana@example.com',
        password: VALID_PASSWORD,
        confirmPassword: VALID_PASSWORD,
      });
    });

    it('rejects names shorter than 3 characters', () => {
      const { error } = AuthValidator.register.validate({
        name: 'An',
        email: 'ana@example.com',
        password: VALID_PASSWORD,
        confirmPassword: VALID_PASSWORD,
      });

      expect(error.details[0].message).toBe('El nombre debe minimo contener 3 caracteres');
    });

    it('rejects names longer than 50 characters', () => {
      const { error } = AuthValidator.register.validate({
        name: 'a'.repeat(51),
        email: 'ana@example.com',
        password: VALID_PASSWORD,
        confirmPassword: VALID_PASSWORD,
      });

      expect(error).toBeDefined();
    });

    it('rejects mismatched confirmPassword', () => {
      const { error } = AuthValidator.register.validate({
        name: 'Ana Perez',
        email: 'ana@example.com',
        password: VALID_PASSWORD,
        confirmPassword: 'Different1!',
      });

      expect(error.details[0].message).toBe('Las contraseñas no coinciden');
    });

    it('requires confirmPassword', () => {
      const { error } = AuthValidator.register.validate({
        name: 'Ana Perez',
        email: 'ana@example.com',
        password: VALID_PASSWORD,
      });

      expect(error.details[0].message).toBe('Confirma tu contraseña');
    });

    it('accepts valid trimmed companyName and 9- or 11-digit taxId', () => {
      const rncRes = AuthValidator.register.validate({
        name: 'Ana Perez',
        email: 'ana@example.com',
        password: VALID_PASSWORD,
        confirmPassword: VALID_PASSWORD,
        companyName: `  ${'Colmado '.repeat(31).trim()}  `,
        taxId: '  131123451  ',
      });
      expect(rncRes.error).toBeUndefined();
      expect(rncRes.value.taxId).toBe('131123451');

      const maxCompany = 'a'.repeat(255);
      const cedulaRes = AuthValidator.register.validate({
        name: 'Ana Perez',
        email: 'ana@example.com',
        password: VALID_PASSWORD,
        confirmPassword: VALID_PASSWORD,
        companyName: `  ${maxCompany}  `,
        taxId: '  00112345678  ',
      });
      expect(cedulaRes.error).toBeUndefined();
      expect(cedulaRes.value.companyName).toBe(maxCompany);
      expect(cedulaRes.value.taxId).toBe('00112345678');
    });

    it.each([
      ['null', null],
      ['empty string', ''],
      ['whitespace only', '   '],
    ])('accepts optional companyName and taxId when %s', (_label, optionalVal) => {
      const { error, value } = AuthValidator.register.validate({
        name: 'Ana Perez',
        email: 'ana@example.com',
        password: VALID_PASSWORD,
        confirmPassword: VALID_PASSWORD,
        companyName: optionalVal,
        taxId: optionalVal,
      });

      expect(error).toBeUndefined();
      const expected = optionalVal === '   ' ? '' : optionalVal;
      expect(value.companyName).toBe(expected);
      expect(value.taxId).toBe(expected);
    });

    it('rejects companyName longer than 255 characters or non-string', () => {
      const tooLong = AuthValidator.register.validate({
        name: 'Ana Perez',
        email: 'ana@example.com',
        password: VALID_PASSWORD,
        confirmPassword: VALID_PASSWORD,
        companyName: 'a'.repeat(256),
      });
      expect(tooLong.error.details[0].message).toBe(
        'El nombre de la empresa no puede superar los 255 caracteres'
      );

      const nonString = AuthValidator.register.validate({
        name: 'Ana Perez',
        email: 'ana@example.com',
        password: VALID_PASSWORD,
        confirmPassword: VALID_PASSWORD,
        companyName: 12345,
      });
      expect(nonString.error.details[0].message).toBe(
        'El nombre de la empresa debe ser un texto válido'
      );
    });

    it.each([
      ['8 digits', '12345678'],
      ['10 digits', '1234567890'],
      ['12 digits', '123456789012'],
      ['hyphenated cédula', '001-1234567-8'],
      ['letters', 'abcdefghi'],
    ])('rejects invalid taxId (%s)', (_label, taxId) => {
      const { error } = AuthValidator.register.validate({
        name: 'Ana Perez',
        email: 'ana@example.com',
        password: VALID_PASSWORD,
        confirmPassword: VALID_PASSWORD,
        taxId,
      });

      expect(error.details[0].message).toBe(
        'Ingresa un RNC (9 dígitos) o cédula (11 dígitos) válido'
      );
    });

    it('rejects non-string taxId with Spanish message', () => {
      const { error } = AuthValidator.register.validate({
        name: 'Ana Perez',
        email: 'ana@example.com',
        password: VALID_PASSWORD,
        confirmPassword: VALID_PASSWORD,
        taxId: 131123451,
      });

      expect(error.details[0].message).toBe(
        'El RNC o cédula debe ser un texto válido'
      );
    });
  });

  describe('reset', () => {
    it('accepts valid token and matching strong passwords', () => {
      const { error } = AuthValidator.reset.validate({
        token: VALID_TOKEN,
        password: VALID_PASSWORD,
        confirmPassword: VALID_PASSWORD,
      });

      expect(error).toBeUndefined();
    });

    it('rejects mismatched passwords', () => {
      const { error } = AuthValidator.reset.validate({
        token: VALID_TOKEN,
        password: VALID_PASSWORD,
        confirmPassword: 'OtherPassword1!',
      });

      expect(error.details[0].message).toBe('Las contraseñas no coinciden');
    });

    it('rejects invalid token length or non-hex token', () => {
      const shortRes = AuthValidator.reset.validate({
        token: 'abc',
        password: VALID_PASSWORD,
        confirmPassword: VALID_PASSWORD,
      });
      const nonHexRes = AuthValidator.reset.validate({
        token: 'z'.repeat(64),
        password: VALID_PASSWORD,
        confirmPassword: VALID_PASSWORD,
      });

      expect(shortRes.error).toBeDefined();
      expect(nonHexRes.error).toBeDefined();
    });
  });

  describe('verify and verifyRecoverToken', () => {
    it.each([
      ['verify', AuthValidator.verify],
      ['verifyRecoverToken', AuthValidator.verifyRecoverToken],
    ])('%s accepts 64-char hex token and rejects invalid ones', (_name, schema) => {
      expect(schema.validate({ token: VALID_TOKEN }).error).toBeUndefined();
      expect(schema.validate({}).error.details[0].message).toBe('Token requerido');
      expect(schema.validate({ token: '' }).error.details[0].message).toBe('Token requerido');
      expect(schema.validate({ token: 'g'.repeat(64) }).error.details[0].message).toBe('Token invalido');
      expect(schema.validate({ token: 'a'.repeat(63) }).error.details[0].message).toBe('Token invalido');
    });
  });

  describe('resendVerification', () => {
    it('accepts a valid 64-char hex token', () => {
      expect(AuthValidator.resendVerification.validate({ token: VALID_TOKEN }).error).toBeUndefined();
    });

    it('accepts and normalizes email', () => {
      const { error, value } = AuthValidator.resendVerification.validate({
        email: '  Ana@Example.COM ',
      });

      expect(error).toBeUndefined();
      expect(value).toEqual({ email: 'ana@example.com' });
    });

    it('rejects empty payload without token or email', () => {
      const { error } = AuthValidator.resendVerification.validate({});
      expect(error).toBeDefined();
    });

    it('rejects payload containing both token and email', () => {
      const { error } = AuthValidator.resendVerification.validate({
        token: VALID_TOKEN,
        email: 'ana@example.com',
      });
      expect(error).toBeDefined();
    });

    it('rejects invalid token values', () => {
      expect(AuthValidator.resendVerification.validate({ token: '' }).error).toBeDefined();
      expect(
        AuthValidator.resendVerification.validate({ token: 'g'.repeat(64) }).error.details[0].message
      ).toBe('Token invalido');
      expect(
        AuthValidator.resendVerification.validate({ token: 'a'.repeat(63) }).error.details[0].message
      ).toBe('Token invalido');
    });

    it('rejects invalid email format', () => {
      const { error } = AuthValidator.resendVerification.validate({ email: 'bad' });
      expect(error.details[0].message).toBe('El correo no es válido');
    });
  });

  describe('forgot', () => {
    it('accepts and normalizes email, and rejects missing/invalid email', () => {
      const valid = AuthValidator.forgot.validate({ email: '  Test@Mail.com ' });
      expect(valid.error).toBeUndefined();
      expect(valid.value.email).toBe('test@mail.com');

      const missing = AuthValidator.forgot.validate({});
      expect(missing.error.details[0].message).toBe('El correo es requerido');

      const invalid = AuthValidator.forgot.validate({ email: 'bad' });
      expect(invalid.error.details[0].message).toBe('El correo no es válido');
    });
  });
});
