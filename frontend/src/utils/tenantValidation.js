export const TENANT_TYPES = ['business', 'individual'];
export const SUPPORTED_CURRENCIES = ['DOP', 'USD'];
export const SUPPORTED_TIMEZONES = ['America/Santo_Domingo', 'America/Mexico_City'];

export const MAX_TEXT_LENGTH = 255;
export const MAX_PHONE_DIGITS = 15;
export const MAX_PHONE_LENGTH = 30;

const PHONE_PATTERN = /^\+?[\d\s().-]+$/;

export function sanitizeBusinessTextInput(value, maxLength = MAX_TEXT_LENGTH) {
  return String(value ?? '')
    .replace(/[^\p{L}0-9 .,&'/-]/gu, '')
    .slice(0, maxLength);
}

export function sanitizeAddressInput(value, maxLength = MAX_TEXT_LENGTH) {
  return String(value ?? '')
    .replace(/[^\p{L}0-9 .,#/º°'-]/gu, '')
    .slice(0, maxLength);
}

export function sanitizePhoneInput(value) {
  const raw = String(value ?? '');
  let result = '';
  let digitCount = 0;

  for (const char of raw) {
    if (result.length >= MAX_PHONE_LENGTH) break;

    if (char === '+' && result.length === 0) {
      result += char;
    } else if (char >= '0' && char <= '9') {
      if (digitCount < MAX_PHONE_DIGITS) {
        result += char;
        digitCount += 1;
      }
    } else if (char === '(') {
      if (digitCount < MAX_PHONE_DIGITS) {
        result += char;
      }
    } else if (
      (char === ' ' || char === '-' || char === ')' || char === '.') &&
      result.length > 0 &&
      digitCount < MAX_PHONE_DIGITS
    ) {
      result += char;
    }
  }

  return result;
}

export function sanitizeTaxRateInput(value) {
  const cleaned = String(value ?? '').replace(/,/g, '.').replace(/[^0-9.]/g, '');
  if (!cleaned) return '';

  const firstDotIndex = cleaned.indexOf('.');
  const hasDot = firstDotIndex !== -1;

  let intPart = hasDot ? cleaned.slice(0, firstDotIndex) : cleaned;
  let decPart = hasDot ? cleaned.slice(firstDotIndex + 1).replace(/\./g, '') : '';

  if (hasDot && !intPart) {
    intPart = '0';
  }

  intPart = intPart.replace(/^0+(?=\d)/, '');

  while (intPart.length > 1 && Number(intPart) > 100) {
    intPart = intPart.slice(0, -1);
  }

  if (hasDot) {
    decPart = decPart.slice(0, 2);
    if (intPart === '100') {
      decPart = decPart.replace(/[^0]/g, '').slice(0, 2);
    }
    return `${intPart}.${decPart}`;
  }

  return intPart;
}

export function validateTenantType(value) {
  const normalized = String(value ?? '').trim().toLowerCase();
  if (!normalized) return 'El tipo de cuenta es requerido';
  if (!TENANT_TYPES.includes(normalized)) {
    return "El tipo de cuenta debe ser 'business' o 'individual'";
  }
  return '';
}

export function validateTenantName(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return 'El nombre comercial es requerido';
  if (trimmed.length < 2) return 'El nombre comercial debe tener al menos 2 caracteres';
  if (trimmed.length > 255) return 'El nombre comercial no puede superar los 255 caracteres';
  return '';
}

export function validateTenantLegalName(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return '';
  if (trimmed.length > 255) return 'La razón social no puede superar los 255 caracteres';
  return '';
}

export function validateTenantTaxId(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return '';
  if (trimmed.length > 30) {
    return 'Ingresa un RNC (9 dígitos) o cédula (11 dígitos) válido';
  }
  const digits = trimmed.replace(/[\s-]+/g, '');
  if (!/^\d+$/.test(digits) || (digits.length !== 9 && digits.length !== 11)) {
    return 'Ingresa un RNC (9 dígitos) o cédula (11 dígitos) válido';
  }
  return '';
}

export function validateTenantPhone(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return '';
  if (trimmed.length > 30) return 'El teléfono no puede superar los 30 caracteres';
  if (!PHONE_PATTERN.test(trimmed)) return 'Ingresa un número de teléfono válido';
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) {
    return 'Ingresa un número de teléfono válido';
  }
  return '';
}

export function validateTenantAddress(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return '';
  if (trimmed.length > 255) return 'La dirección no puede superar los 255 caracteres';
  return '';
}

export function validateTenantCurrency(value) {
  const normalized = String(value ?? '').trim().toUpperCase();
  if (!normalized) return 'La moneda es requerida';
  if (!SUPPORTED_CURRENCIES.includes(normalized)) {
    return "La moneda debe ser 'DOP' o 'USD'";
  }
  return '';
}

export function validateTenantTimezone(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return 'La zona horaria es requerida';
  if (trimmed.length > 64) return 'La zona horaria no puede superar los 64 caracteres';
  if (!SUPPORTED_TIMEZONES.includes(trimmed)) {
    return 'La zona horaria no es válida';
  }
  return '';
}

export function validateTenantTaxRate(value) {
  const raw = typeof value === 'number' ? String(value) : String(value ?? '').trim();
  if (!raw) return 'La tasa de impuesto debe ser un número válido';
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return 'La tasa de impuesto debe ser un número válido';
  if (parsed < 0) return 'La tasa de impuesto no puede ser menor a 0';
  if (parsed > 100) return 'La tasa de impuesto no puede superar 100';
  if (Math.abs(parsed * 100 - Math.round(parsed * 100)) > 1e-8) {
    return 'La tasa de impuesto puede tener como máximo 2 decimales';
  }
  return '';
}

function compactErrors(rawErrors) {
  const errors = {};
  for (const [key, message] of Object.entries(rawErrors)) {
    if (message) errors[key] = message;
  }
  return errors;
}

export function validateNewTenantForm({
  type,
  name,
  legalName,
  taxId,
  phone,
  address,
  currency,
  timezone,
  taxRate,
}) {
  return compactErrors({
    type: validateTenantType(type),
    name: validateTenantName(name),
    legalName: validateTenantLegalName(legalName),
    taxId: validateTenantTaxId(taxId),
    phone: validateTenantPhone(phone),
    address: validateTenantAddress(address),
    currency: validateTenantCurrency(currency),
    timezone: validateTenantTimezone(timezone),
    taxRate: validateTenantTaxRate(taxRate),
  });
}
