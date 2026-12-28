import { api, normalizeApiError, refreshSessionTokens } from './api';
import { normalizeTaxId } from '../utils/taxId';
import { getAccessToken, getRefreshToken } from '../utils/tokens';

/**
 * Authenticates against POST /api/v1/auth/login with X-Client-Platform: mobile.
 * Returns { ok, message, user, access_token, refresh_token }.
 */
export async function loginRequest({ email, password }) {
  try {
    const { data } = await api.post('/auth/login', { email, password });
    return data;
  } catch (error) {
    throw normalizeApiError(error, 'Correo o contraseña inválidos.');
  }
}

/**
 * Registers a new user against POST /api/v1/auth/register.
 * Backend Joi validator requires name, email, password and confirmPassword.
 * Supports optional companyName and taxId (omitted when empty).
 */
export async function registerRequest({
  name,
  email,
  password,
  confirmPassword,
  companyName,
  taxId,
}) {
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

  try {
    const { data } = await api.post('/auth/register', payload);
    return data;
  } catch (error) {
    throw normalizeApiError(error, 'No se pudo completar el registro.');
  }
}

/**
 * Reads the active session user from GET /api/v1/auth/me.
 * Automatically refreshes once when the access token has expired.
 */
export async function getCurrentUserRequest() {
  const accessToken = await getAccessToken();
  const refreshToken = await getRefreshToken();

  if (!accessToken && !refreshToken) {
    return null;
  }

  try {
    if (!accessToken && refreshToken) {
      const refreshResult = await refreshSessionTokens();
      if (refreshResult.status !== 'ok') {
        return null;
      }
      if (refreshResult.user) {
        return refreshResult.user;
      }
    }

    const { data } = await api.get('/auth/me');
    return data?.user ?? null;
  } catch {
    return null;
  }
}

/**
 * Rotates tokens via POST /api/v1/auth/refresh-token (single-flight).
 */
export function refreshSessionRequest() {
  return refreshSessionTokens();
}

/**
 * Revokes the active refresh token via POST /api/v1/auth/logout.
 * Sends Authorization: Bearer <refreshToken> (skipping access token header)
 * plus { refreshToken } in the JSON body to match backend AuthController.logout.
 */
export async function logoutRequest() {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) {
    return null;
  }

  try {
    const { data } = await api.post(
      '/auth/logout',
      { refreshToken },
      {
        _skipAuthHeader: true,
        headers: {
          Authorization: `Bearer ${refreshToken}`,
        },
      },
    );
    return data;
  } catch {
    return null;
  }
}

/**
 * Verifies an email verification token via GET /api/v1/auth/verify?token=...
 */
export async function verifyAccountRequest(token) {
  try {
    const { data } = await api.get('/auth/verify', {
      params: { token },
    });
    return data;
  } catch (error) {
    throw normalizeApiError(error, 'El enlace de verificación es inválido o ha expirado.');
  }
}

/**
 * Requests a new verification email via POST /api/v1/auth/resend-verification.
 * Backend Joi enforces XOR between token and email.
 */
export async function resendVerificationRequest(params) {
  const payload =
    typeof params === 'string'
      ? { token: params }
      : params?.token
        ? { token: params.token }
        : { email: params?.email };

  try {
    const { data } = await api.post('/auth/resend-verification', payload);
    return data;
  } catch (error) {
    throw normalizeApiError(error, 'No se pudo reenviar el correo de verificación.');
  }
}

/**
 * Sends a password recovery email via POST /api/v1/auth/recover.
 */
export async function requestPasswordResetRequest({ email }) {
  try {
    const { data } = await api.post('/auth/recover', { email });
    return data;
  } catch (error) {
    throw normalizeApiError(error, 'No se pudo enviar el enlace de recuperación.');
  }
}

/**
 * Validates a recovery token via GET /api/v1/auth/recover?token=...
 */
export async function verifyRecoverTokenRequest(token) {
  try {
    const { data } = await api.get('/auth/recover', {
      params: { token },
    });
    return data;
  } catch (error) {
    throw normalizeApiError(error, 'El enlace de recuperación es inválido o ha expirado.');
  }
}

/**
 * Resets password via POST /api/v1/auth/reset-password.
 * Backend Joi requires token, password and confirmPassword.
 */
export async function resetPasswordRequest({ token, password, confirmPassword }) {
  try {
    const { data } = await api.post('/auth/reset-password', {
      token,
      password,
      confirmPassword,
    });
    return data;
  } catch (error) {
    throw normalizeApiError(error, 'No se pudo restablecer la contraseña.');
  }
}
