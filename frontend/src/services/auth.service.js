import { normalizeTaxId } from '../utils/taxId.js';

const API_BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
const verificationCache = new Map();
const recoverTokenInFlight = new Map();
let refreshInFlight = null;
let currentUserInFlight = null;
let sessionExpiredHandler = null;

/**
 * Registers a callback invoked when an authenticated request cannot recover from a 401.
 */
export function setSessionExpiredHandler(handler) {
  sessionExpiredHandler = typeof handler === 'function' ? handler : null;
}

/**
 * Rotates the session cookies via POST /api/v1/auth/refresh-token (single-flight per tab).
 */
export function refreshSessionRequest() {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      let response;
      try {
        response = await fetch(`${API_BASE_URL}/api/v1/auth/refresh-token`, {
          method: 'POST',
          credentials: 'include',
        });
      } catch {
        return { status: 'error', user: null };
      }

      const data = await response.json().catch(() => null);

      if (response.ok) {
        return { status: 'ok', user: data?.user ?? null };
      }

      if (response.status === 409 || data?.code === 'REFRESH_RACE') {
        return { status: 'race', user: null };
      }

      if (response.status === 401 || response.status === 403) {
        return { status: 'unauthorized', code: data?.code ?? null, user: null };
      }

      return { status: 'error', user: null };
    })().finally(() => {
      refreshInFlight = null;
    });
  }

  return refreshInFlight;
}

/**
 * Executes a credentialed fetch and automatically retries once after refreshing on HTTP 401.
 */
export async function fetchWithAuth(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const requestOptions = {
    ...options,
    credentials: 'include',
  };

  const response = await fetch(url, requestOptions);
  if (response.status !== 401) {
    return response;
  }

  const refreshResult = await refreshSessionRequest();

  if (refreshResult.status === 'ok' || refreshResult.status === 'race') {
    const retryResponse = await fetch(url, requestOptions);
    if (retryResponse.status === 401) {
      sessionExpiredHandler?.();
    }
    return retryResponse;
  }

  if (refreshResult.status === 'unauthorized') {
    sessionExpiredHandler?.();
  }

  return response;
}

async function postJson(path, payload, fallbackErrorMessage) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(payload),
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
      (response.status >= 500
        ? 'Error del servidor. Intenta de nuevo más tarde.'
        : fallbackErrorMessage),
    );
    error.status = response.status;
    if (typeof data?.code === 'string' && data.code) {
      error.code = data.code;
    }
    if (fieldErrors) {
      error.errors = fieldErrors;
    }
    throw error;
  }

  return data;
}

/**
 * Authenticates a user against POST /api/v1/auth/login and stores the session cookie.
 */
export function loginRequest({ email, password }) {
  return postJson('/api/v1/auth/login', { email, password }, 'Correo o contraseña inválidos.');
}

/**
 * Registers a new user against POST /api/v1/auth/register.
 */
export function registerRequest({ name, email, password, confirmPassword, companyName, taxId }) {
  const trimmedCompanyName = typeof companyName === 'string' ? companyName.trim() : '';
  const cleanedTaxId = typeof taxId === 'string' ? normalizeTaxId(taxId) : '';
  const payload = {
    name,
    email,
    password,
    confirmPassword,
    ...(trimmedCompanyName ? { companyName: trimmedCompanyName } : {}),
    ...(cleanedTaxId ? { taxId: cleanedTaxId } : {}),
  };

  return postJson(
    '/api/v1/auth/register',
    payload,
    'No se pudo completar el registro.',
  );
}

/**
 * Fetches the currently authenticated session ({ user, tenant }) from GET /api/v1/auth/me,
 * transparently refreshing the access token once if it has expired.
 */
export function getCurrentSessionRequest() {
  if (!currentUserInFlight) {
    currentUserInFlight = (async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/v1/auth/me`, {
          method: 'GET',
          credentials: 'include',
        });

        if (response.ok) {
          const data = await response.json().catch(() => null);
          return data?.user ? { user: data.user, tenant: data?.tenant ?? null } : null;
        }

        if (response.status !== 401) {
          return null;
        }

        const refreshResult = await refreshSessionRequest();

        if (refreshResult.status === 'race' || refreshResult.status === 'ok') {
          const retryResponse = await fetch(`${API_BASE_URL}/api/v1/auth/me`, {
            method: 'GET',
            credentials: 'include',
          });

          if (retryResponse.ok) {
            const retryData = await retryResponse.json().catch(() => null);
            return retryData?.user
              ? { user: retryData.user, tenant: retryData?.tenant ?? null }
              : null;
          }

          if (refreshResult.status === 'ok' && refreshResult.user) {
            return { user: refreshResult.user, tenant: null };
          }

          return null;
        }

        return null;
      } catch {
        return null;
      }
    })().finally(() => {
      currentUserInFlight = null;
    });
  }

  return currentUserInFlight;
}

/**
 * Fetches the currently authenticated user from GET /api/v1/auth/me.
 */
export async function getCurrentUserRequest() {
  const session = await getCurrentSessionRequest();
  return session?.user ?? null;
}

/**
 * Clears the active session cookie via POST /api/v1/auth/logout.
 */
export async function logoutRequest() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    });

    return await response.json().catch(() => null);
  } catch {
    return null;
  }
}

/**
 * Verifies a user's email token against GET /api/v1/auth/verify, deduplicated per token.
 */
export function verifyAccountRequest(token) {
  if (!verificationCache.has(token)) {
    const promise = (async () => {
      let response;
      try {
        response = await fetch(
          `${API_BASE_URL}/api/v1/auth/verify?token=${encodeURIComponent(token)}`,
          {
            method: 'GET',
            credentials: 'include',
          },
        );
      } catch {
        verificationCache.delete(token);
        throw new Error(
          'No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.',
        );
      }

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const error = new Error(
          data?.message ||
          (response.status >= 500
            ? 'Error del servidor. Intenta de nuevo más tarde.'
            : 'El enlace de verificación es inválido o ha expirado.'),
        );
        error.status = response.status;
        throw error;
      }

      return data;
    })();

    verificationCache.set(token, promise);
  }

  return verificationCache.get(token);
}

/**
 * Requests a password recovery email via POST /api/v1/auth/recover.
 */
export function requestPasswordResetRequest({ email }) {
  return postJson(
    '/api/v1/auth/recover',
    { email },
    'No se pudo enviar el enlace de recuperación.',
  );
}

/**
 * Validates a password recovery token against GET /api/v1/auth/recover.
 */
export function verifyRecoverTokenRequest(token) {
  if (!recoverTokenInFlight.has(token)) {
    const promise = (async () => {
      let response;
      try {
        response = await fetch(
          `${API_BASE_URL}/api/v1/auth/recover?token=${encodeURIComponent(token)}`,
          {
            method: 'GET',
            credentials: 'include',
          },
        );
      } catch {
        throw new Error(
          'No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.',
        );
      }

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const error = new Error(
          data?.message ||
          data?.error ||
          (response.status >= 500
            ? 'Error del servidor. Intenta de nuevo más tarde.'
            : 'El enlace de recuperación es inválido o ha expirado.'),
        );
        error.status = response.status;
        throw error;
      }

      return data;
    })().finally(() => {
      recoverTokenInFlight.delete(token);
    });

    recoverTokenInFlight.set(token, promise);
  }

  return recoverTokenInFlight.get(token);
}

/**
 * Submits a new password with a recovery token to POST /api/v1/auth/reset-password.
 */
export function resetPasswordRequest({ token, password, confirmPassword }) {
  return postJson(
    '/api/v1/auth/reset-password',
    { token, password, confirmPassword },
    'No se pudo restablecer la contraseña.',
  );
}

/**
 * Requests a new verification email via POST /api/v1/auth/resend-verification
 * using either an existing token or an email address.
 */
export function resendVerificationRequest(params) {
  const payload =
    typeof params === 'string'
      ? { token: params }
      : params?.token
        ? { token: params.token }
        : { email: params?.email };

  return postJson(
    '/api/v1/auth/resend-verification',
    payload,
    'No se pudo reenviar el correo de verificación.',
  );
}
