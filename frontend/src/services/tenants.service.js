import { fetchWithAuth } from './auth.service.js';

function trimOrNull(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed || null;
}

/**
 * Registers a new tenant/company via POST /api/v1/tenants.
 */
export async function createTenantRequest(payload) {
  const requestBody = {
    type: typeof payload?.type === 'string' ? payload.type.trim().toLowerCase() : 'business',
    name: typeof payload?.name === 'string' ? payload.name.trim() : '',
    legalName: trimOrNull(payload?.legalName),
    taxId: trimOrNull(payload?.taxId),
    phone: trimOrNull(payload?.phone),
    address: trimOrNull(payload?.address),
    currency: typeof payload?.currency === 'string' ? payload.currency.trim().toUpperCase() : 'DOP',
    timezone: typeof payload?.timezone === 'string' ? payload.timezone.trim() : 'America/Santo_Domingo',
    taxRate: Number(payload?.taxRate),
  };

  let response;
  try {
    response = await fetchWithAuth('/api/v1/tenants', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });
  } catch {
    throw new Error(
      'No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.',
    );
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const fieldErrors =
      data?.errors && typeof data.errors === 'object' && !Array.isArray(data.errors)
        ? data.errors
        : null;
    const firstFieldError = fieldErrors
      ? (typeof fieldErrors.general === 'string' && fieldErrors.general) ||
        Object.values(fieldErrors).find((msg) => typeof msg === 'string' && msg.length > 0)
      : null;

    const error = new Error(
      data?.message ||
        data?.error ||
        firstFieldError ||
        (response.status === 401
          ? 'Tu sesión ha expirado. Inicia sesión nuevamente.'
          : response.status >= 500
            ? 'Error del servidor. Intenta de nuevo más tarde.'
            : 'No se pudo crear la empresa.'),
    );
    error.status = response.status;
    if (typeof data?.code === 'string' && data.code) {
      error.code = data.code;
    }
    if (fieldErrors) {
      error.errors = fieldErrors;
    } else if (data?.code === 'DUPLICATED_TAX_ID') {
      error.errors = { taxId: error.message };
    }
    throw error;
  }

  return data;
}
