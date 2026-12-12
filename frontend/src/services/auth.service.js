const API_BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
const verificationCache = new Map();
const recoverTokenInFlight = new Map();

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
export function registerRequest({ name, email, password, confirmPassword }) {
  return postJson(
    '/api/v1/auth/register',
    { name, email, password, confirmPassword },
    'No se pudo completar el registro.',
  );
}

/**
 * Fetches the currently authenticated user from GET /api/v1/auth/me.
 */
export async function getCurrentUserRequest() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/auth/me`, {
      method: 'GET',
      credentials: 'include',
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json().catch(() => null);
    return data?.user ?? null;
  } catch {
    return null;
  }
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
export function resetPasswordRequest({ token, password }) {
  return postJson(
    '/api/v1/auth/reset-password',
    { token, password },
    'No se pudo restablecer la contraseña.',
  );
}
