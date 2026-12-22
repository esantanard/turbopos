export const MAX_TAX_ID_DIGITS = 11;
export const MAX_TAX_ID_LENGTH = 13;

/**
 * Strips non-digits, caps at 11 digits, and formats Dominican RNC (9 digits: XXX-XXXXX-X)
 * or Cédula (11 digits: XXX-XXXXXXX-X) with automatic hyphens.
 */
export function formatTaxId(value) {
  const digits = String(value ?? '')
    .replace(/\D/g, '')
    .slice(0, MAX_TAX_ID_DIGITS);

  if (digits.length <= 3) {
    return digits;
  }

  if (digits.length <= 8) {
    return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  }

  if (digits.length === 9) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 8)}-${digits.slice(8)}`;
  }

  if (digits.length === 10) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 10)}`;
  }

  return `${digits.slice(0, 3)}-${digits.slice(3, 10)}-${digits.slice(10)}`;
}
