import { describe, it, expect, vi } from 'vitest';
import TenantsValidator from '../../../src/validators/tenants.validator.js';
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

describe('TenantsValidator', () => {
  describe('create', () => {
    it('accepts a full valid payload matching NewTenantDrawer and normalizes fields', () => {
      const { error, value } = TenantsValidator.create.validate({
        type: '  BUSINESS  ',
        name: '  Minimarket Costa Norte  ',
        legalName: '  Minimarket Costa Norte EIRL  ',
        taxId: '  131-56789-5  ',
        phone: '  809-555-0105  ',
        address: '  Av. Gregorio Luperón 23, Puerto Plata  ',
        currency: '  dop  ',
        timezone: '  America/Santo_Domingo  ',
        taxRate: '18.00',
      });

      expect(error).toBeUndefined();
      expect(value).toEqual({
        type: 'business',
        name: 'Minimarket Costa Norte',
        legalName: 'Minimarket Costa Norte EIRL',
        taxId: '131-56789-5',
        phone: '809-555-0105',
        address: 'Av. Gregorio Luperón 23, Puerto Plata',
        currency: 'DOP',
        timezone: 'America/Santo_Domingo',
        taxRate: 18,
      });
    });

    it('accepts minimal payload with only name and applies defaults', () => {
      const { error, value } = TenantsValidator.create.validate({
        name: 'Colmado Central',
      });

      expect(error).toBeUndefined();
      expect(value).toEqual({
        type: 'business',
        name: 'Colmado Central',
        currency: 'DOP',
        timezone: 'America/Santo_Domingo',
        taxRate: 0,
      });
    });

    it.each([
      ['null', null],
      ['empty string', ''],
      ['whitespace only', '   '],
    ])('accepts optional fields when %s', (_label, optionalVal) => {
      const { error, value } = TenantsValidator.create.validate({
        name: 'Colmado Central',
        legalName: optionalVal,
        taxId: optionalVal,
        phone: optionalVal,
        address: optionalVal,
      });

      expect(error).toBeUndefined();
      const expected = optionalVal === '   ' ? '' : optionalVal;
      expect(value.legalName).toBe(expected);
      expect(value.taxId).toBe(expected);
      expect(value.phone).toBe(expected);
      expect(value.address).toBe(expected);
    });

    describe('type', () => {
      it.each([
        ['business', 'business'],
        ['individual', 'individual'],
        ['  BUSINESS  ', 'business'],
        [' Individual ', 'individual'],
      ])('accepts %j and normalizes to %j', (input, expected) => {
        const { error, value } = TenantsValidator.create.validate({
          name: 'Colmado Central',
          type: input,
        });

        expect(error).toBeUndefined();
        expect(value.type).toBe(expected);
      });

      it('rejects unsupported type values', () => {
        const { error } = TenantsValidator.create.validate({
          name: 'Colmado Central',
          type: 'enterprise',
        });

        expect(error.details[0].message).toBe(
          "El tipo de cuenta debe ser 'business' o 'individual'"
        );
      });

      it('rejects empty string type with Spanish message', () => {
        const { error } = TenantsValidator.create.validate({
          name: 'Colmado Central',
          type: '',
        });

        expect(error).toBeDefined();
        const messages = error.details.map((d) => d.message);
        expect(messages).toContain("El tipo de cuenta debe ser 'business' o 'individual'");
      });

      it('rejects non-string type with Spanish message', () => {
        const { error } = TenantsValidator.create.validate(
          {
            name: 'Colmado Central',
            type: 123,
          },
          { abortEarly: false }
        );

        const messages = error.details.map((d) => d.message);
        expect(messages).toContain("El tipo de cuenta debe ser 'business' o 'individual'");
        expect(messages).toContain('El tipo de cuenta debe ser un texto válido');
      });
    });

    describe('name', () => {
      it('requires name', () => {
        const { error } = TenantsValidator.create.validate({});
        expect(error.details[0].message).toBe('El nombre comercial es requerido');
      });

      it.each([
        ['empty string', '', 'El nombre comercial es requerido'],
        ['whitespace only', '   ', 'El nombre comercial es requerido'],
        ['1 character', 'A', 'El nombre comercial debe tener al menos 2 caracteres'],
        ['longer than 255 characters', 'a'.repeat(256), 'El nombre comercial no puede superar los 255 caracteres'],
        ['non-string', 12345, 'El nombre comercial debe ser un texto válido'],
      ])('rejects invalid name (%s)', (_label, name, expectedMessage) => {
        const { error } = TenantsValidator.create.validate({ name });
        expect(error.details[0].message).toBe(expectedMessage);
      });
    });

    describe('legalName', () => {
      it('accepts legalName up to 255 characters', () => {
        const legalName = 'a'.repeat(255);
        const { error, value } = TenantsValidator.create.validate({
          name: 'Colmado Central',
          legalName,
        });

        expect(error).toBeUndefined();
        expect(value.legalName).toBe(legalName);
      });

      it.each([
        ['longer than 255 characters', 'a'.repeat(256), 'La razón social no puede superar los 255 caracteres'],
        ['non-string', 999, 'La razón social debe ser un texto válido'],
      ])('rejects invalid legalName (%s)', (_label, legalName, expectedMessage) => {
        const { error } = TenantsValidator.create.validate({
          name: 'Colmado Central',
          legalName,
        });
        expect(error.details[0].message).toBe(expectedMessage);
      });
    });

    describe('taxId', () => {
      it.each([
        ['raw 9-digit RNC', '131567895', '131-56789-5'],
        ['hyphenated 9-digit RNC', '131-56789-5', '131-56789-5'],
        ['spaced 9-digit RNC', '131 56789 5', '131-56789-5'],
        ['raw 11-digit cédula', '00112345678', '001-1234567-8'],
        ['hyphenated 11-digit cédula', '001-1234567-8', '001-1234567-8'],
        ['spaced 11-digit cédula', '001 1234567 8', '001-1234567-8'],
      ])('accepts and normalizes %s', (_label, input, expected) => {
        const { error, value } = TenantsValidator.create.validate({
          name: 'Colmado Central',
          taxId: input,
        });

        expect(error).toBeUndefined();
        expect(value.taxId).toBe(expected);
      });

      it.each([
        ['8 digits', '12345678'],
        ['10 digits', '1234567890'],
        ['12 digits', '123456789012'],
        ['letters', 'abcdefghi'],
        ['only hyphens', '---'],
        ['longer than 30 characters', '1'.repeat(31)],
      ])('rejects invalid taxId (%s)', (_label, taxId) => {
        const { error } = TenantsValidator.create.validate({
          name: 'Colmado Central',
          taxId,
        });

        expect(error.details[0].message).toBe(
          'Ingresa un RNC (9 dígitos) o cédula (11 dígitos) válido'
        );
      });

      it('rejects non-string taxId with Spanish message', () => {
        const { error } = TenantsValidator.create.validate({
          name: 'Colmado Central',
          taxId: 131567895,
        });

        expect(error.details[0].message).toBe('El RNC o cédula debe ser un texto válido');
      });
    });

    describe('phone', () => {
      it.each([
        '809-555-0105',
        '+1 (809) 555-0105',
        '8095550105',
        '+52 55 1234 5678',
      ])('accepts valid phone %j', (phone) => {
        const { error, value } = TenantsValidator.create.validate({
          name: 'Colmado Central',
          phone,
        });

        expect(error).toBeUndefined();
        expect(value.phone).toBe(phone);
      });

      it.each([
        ['letters', '809-ABC-0105', 'Ingresa un número de teléfono válido'],
        ['only hyphens', '-------', 'Ingresa un número de teléfono válido'],
        ['fewer than 7 digits', '123456', 'Ingresa un número de teléfono válido'],
        ['more than 15 digits', '1234567890123456', 'Ingresa un número de teléfono válido'],
        ['misplaced plus sign', '809+555-0105', 'Ingresa un número de teléfono válido'],
        ['longer than 30 characters', '1'.repeat(31), 'El teléfono no puede superar los 30 caracteres'],
        ['non-string', 8095550105, 'El teléfono debe ser un texto válido'],
      ])('rejects invalid phone (%s)', (_label, phone, expectedMessage) => {
        const { error } = TenantsValidator.create.validate({
          name: 'Colmado Central',
          phone,
        });

        expect(error.details[0].message).toBe(expectedMessage);
      });
    });

    describe('address', () => {
      it('accepts address up to 255 characters', () => {
        const address = 'a'.repeat(255);
        const { error, value } = TenantsValidator.create.validate({
          name: 'Colmado Central',
          address,
        });

        expect(error).toBeUndefined();
        expect(value.address).toBe(address);
      });

      it.each([
        ['longer than 255 characters', 'a'.repeat(256), 'La dirección no puede superar los 255 caracteres'],
        ['non-string', 123, 'La dirección debe ser un texto válido'],
      ])('rejects invalid address (%s)', (_label, address, expectedMessage) => {
        const { error } = TenantsValidator.create.validate({
          name: 'Colmado Central',
          address,
        });

        expect(error.details[0].message).toBe(expectedMessage);
      });
    });

    describe('currency', () => {
      it.each([
        ['DOP', 'DOP'],
        ['USD', 'USD'],
        ['  dop ', 'DOP'],
        ['usd', 'USD'],
      ])('accepts %j and normalizes to %j', (input, expected) => {
        const { error, value } = TenantsValidator.create.validate({
          name: 'Colmado Central',
          currency: input,
        });

        expect(error).toBeUndefined();
        expect(value.currency).toBe(expected);
      });

      it('rejects unsupported currency', () => {
        const { error } = TenantsValidator.create.validate({
          name: 'Colmado Central',
          currency: 'EUR',
        });

        expect(error.details[0].message).toBe("La moneda debe ser 'DOP' o 'USD'");
      });

      it('rejects empty string currency with Spanish message', () => {
        const { error } = TenantsValidator.create.validate({
          name: 'Colmado Central',
          currency: '',
        });

        expect(error).toBeDefined();
        const messages = error.details.map((d) => d.message);
        expect(messages).toContain("La moneda debe ser 'DOP' o 'USD'");
      });

      it('rejects non-string currency with Spanish message', () => {
        const { error } = TenantsValidator.create.validate(
          {
            name: 'Colmado Central',
            currency: 840,
          },
          { abortEarly: false }
        );

        const messages = error.details.map((d) => d.message);
        expect(messages).toContain("La moneda debe ser 'DOP' o 'USD'");
        expect(messages).toContain('La moneda debe ser un texto válido');
      });
    });

    describe('timezone', () => {
      it.each(['America/Santo_Domingo', 'America/Mexico_City'])(
        'accepts supported timezone %j',
        (timezone) => {
          const { error, value } = TenantsValidator.create.validate({
            name: 'Colmado Central',
            timezone,
          });

          expect(error).toBeUndefined();
          expect(value.timezone).toBe(timezone);
        }
      );

      it('rejects unsupported timezone', () => {
        const { error } = TenantsValidator.create.validate({
          name: 'Colmado Central',
          timezone: 'UTC',
        });

        expect(error.details[0].message).toBe('La zona horaria no es válida');
      });

      it('rejects empty string timezone with Spanish message', () => {
        const { error } = TenantsValidator.create.validate({
          name: 'Colmado Central',
          timezone: '',
        });

        expect(error).toBeDefined();
        const messages = error.details.map((d) => d.message);
        expect(messages).toContain('La zona horaria no es válida');
      });

      it('rejects non-string timezone with Spanish message', () => {
        const { error } = TenantsValidator.create.validate(
          {
            name: 'Colmado Central',
            timezone: 123,
          },
          { abortEarly: false }
        );

        const messages = error.details.map((d) => d.message);
        expect(messages).toContain('La zona horaria no es válida');
        expect(messages).toContain('La zona horaria debe ser un texto válido');
      });
    });

    describe('taxRate', () => {
      it.each([
        [0, 0],
        [18, 18],
        [100, 100],
        ['18.00', 18],
        ['16.55', 16.55],
        [18.5, 18.5],
      ])('accepts %j and parses to %j', (input, expected) => {
        const { error, value } = TenantsValidator.create.validate({
          name: 'Colmado Central',
          taxRate: input,
        });

        expect(error).toBeUndefined();
        expect(value.taxRate).toBe(expected);
      });

      it.each([
        ['negative', -0.01, 'La tasa de impuesto no puede ser menor a 0'],
        ['above 100', 100.01, 'La tasa de impuesto no puede superar 100'],
        ['more than 2 decimals (number)', 18.125, 'La tasa de impuesto puede tener como máximo 2 decimales'],
        ['more than 2 decimals (string)', '18.123', 'La tasa de impuesto puede tener como máximo 2 decimales'],
        ['empty string', '', 'La tasa de impuesto debe ser un número válido'],
        ['null', null, 'La tasa de impuesto debe ser un número válido'],
        ['non-numeric string', 'abc', 'La tasa de impuesto debe ser un número válido'],
        ['boolean', true, 'La tasa de impuesto debe ser un número válido'],
      ])('rejects invalid taxRate (%s)', (_label, taxRate, expectedMessage) => {
        const { error } = TenantsValidator.create.validate({
          name: 'Colmado Central',
          taxRate,
        });

        expect(error.details[0].message).toBe(expectedMessage);
      });
    });

    describe('integration with validatorMiddleware', () => {
      it('strips unknown properties like plan, status, and owner_user_id', () => {
        const middleware = validatorMiddleware(TenantsValidator.create);
        const req = {
          body: {
            name: '  Ferretería Norte  ',
            taxId: '131123451',
            taxRate: '18.00',
            plan: 'enterprise',
            status: 'active',
            owner_user_id: 999,
          },
        };
        const res = createFakeRes();
        const next = vi.fn();

        middleware(req, res, next);

        expect(next).toHaveBeenCalledTimes(1);
        expect(req.body).toEqual({
          type: 'business',
          name: 'Ferretería Norte',
          taxId: '131-12345-1',
          currency: 'DOP',
          timezone: 'America/Santo_Domingo',
          taxRate: 18,
        });
        expect(req.body).not.toHaveProperty('plan');
        expect(req.body).not.toHaveProperty('status');
        expect(req.body).not.toHaveProperty('owner_user_id');
      });

      it('returns 400 with per-field errors when payload is invalid', () => {
        const middleware = validatorMiddleware(TenantsValidator.create);
        const req = {
          body: {
            name: 'A',
            type: 'invalid',
            taxId: '12345',
            phone: 'abc',
            currency: 'EUR',
            timezone: 'UTC',
            taxRate: 150,
          },
        };
        const res = createFakeRes();
        const next = vi.fn();

        middleware(req, res, next);

        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.payload.ok).toBe(false);
        expect(res.payload.errors).toEqual({
          name: 'El nombre comercial debe tener al menos 2 caracteres',
          type: "El tipo de cuenta debe ser 'business' o 'individual'",
          taxId: 'Ingresa un RNC (9 dígitos) o cédula (11 dígitos) válido',
          phone: 'Ingresa un número de teléfono válido',
          currency: "La moneda debe ser 'DOP' o 'USD'",
          timezone: 'La zona horaria no es válida',
          taxRate: 'La tasa de impuesto no puede superar 100',
        });
      });
    });
  });
});
