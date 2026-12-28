import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import Logo from '../components/Logo.jsx';
import PasswordChecklist from '../components/PasswordChecklist.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { resetPasswordRequest, verifyRecoverTokenRequest } from '../services/auth.service.js';
import {
  validateConfirmPassword,
  validatePassword,
  validateResetPasswordForm,
} from '../utils/authValidation.js';

function PasswordField({
  id,
  label,
  value,
  onChange,
  onFocus,
  onBlur,
  visible,
  onToggleVisibility,
  placeholder,
  error,
  disabled = false,
}) {
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-col gap-gutter-xs w-full">
      <label
        htmlFor={id}
        className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
      >
        {label}
      </label>
      <div className="relative flex items-center">
        <span
          className={`material-symbols-outlined text-[20px] absolute left-3 pointer-events-none ${
            error
              ? 'text-light-error dark:text-dark-error'
              : 'text-light-outline dark:text-dark-outline'
          }`}
          aria-hidden="true"
        >
          lock
        </span>
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          autoComplete="new-password"
          required
          disabled={disabled}
          value={value}
          onChange={onChange}
          onFocus={onFocus}
          onBlur={onBlur}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          placeholder={placeholder}
          className={`w-full min-h-[44px] pl-10 pr-12 py-gutter-sm rounded-md bg-light-surface-container-lowest border text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:ring-2 focus:outline-none dark:bg-dark-surface-container-lowest dark:text-dark-on-surface dark:placeholder:text-dark-outline ${
            error
              ? 'border-light-error focus:border-light-error focus:ring-light-error/20 dark:border-dark-error dark:focus:border-dark-error dark:focus:ring-dark-error/20'
              : 'border-light-outline-variant focus:border-light-primary focus:ring-light-primary/20 dark:border-dark-outline-variant dark:focus:border-dark-primary dark:focus:ring-dark-primary/20'
          }`}
        />
        <button
          type="button"
          onClick={onToggleVisibility}
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-pressed={visible}
          className="absolute right-0 inline-flex items-center justify-center w-[44px] h-[44px] rounded-md text-light-on-surface-variant hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container-high dark:focus-visible:ring-dark-primary cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            {visible ? 'visibility_off' : 'visibility'}
          </span>
        </button>
      </div>
      {error && (
        <p
          id={errorId}
          role="alert"
          className="flex items-start gap-gutter-xs font-label text-label-sm text-light-error dark:text-dark-error animate-fade-slide-in"
        >
          <span className="material-symbols-outlined text-[16px] shrink-0" aria-hidden="true">
            error
          </span>
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

/**
 * Password reset view for TurboPOS following the Turbo POS design system.
 */
export default function ResetPasswordPage({ onResetPassword, onBackToLogin }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token')?.trim() ?? '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [status, setStatus] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [tokenValidation, setTokenValidation] = useState({
    token: '',
    status: 'checking',
    error: null,
  });

  const tokenStatus = onResetPassword
    ? 'valid'
    : !token
      ? 'invalid'
      : tokenValidation.token === token
        ? tokenValidation.status
        : 'checking';

  const tokenError = onResetPassword
    ? null
    : !token
      ? 'No se detectó un token de recuperación en el enlace.'
      : tokenValidation.token === token
        ? tokenValidation.error
        : null;

  useEffect(() => {
    if (tokenStatus === 'invalid') {
      document.title = 'Enlace no válido — TurboPOS';
    } else if (tokenStatus === 'checking') {
      document.title = 'Verificando enlace — TurboPOS';
    } else {
      document.title = 'Restablecer contraseña — TurboPOS';
    }
  }, [tokenStatus]);

  useEffect(() => {
    if (onResetPassword || !token) return undefined;

    let active = true;

    verifyRecoverTokenRequest(token)
      .then(() => {
        if (!active) return;
        setTokenValidation({ token, status: 'valid', error: null });
      })
      .catch((error) => {
        if (!active) return;
        setTokenValidation({
          token,
          status: 'invalid',
          error: error.message || 'El enlace de recuperación es inválido o ha expirado.',
        });
      });

    return () => {
      active = false;
    };
  }, [token, onResetPassword]);

  const clearStatus = () => {
    if (status) setStatus(null);
  };

  const setFieldError = (field, message) => {
    setFieldErrors((prev) => {
      if (!message) {
        if (!prev[field]) return prev;
        const next = { ...prev };
        delete next[field];
        return next;
      }
      if (prev[field] === message) return prev;
      return { ...prev, [field]: message };
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    setStatus(null);
    setTouched({ password: true, confirmPassword: true });

    const validationErrors = validateResetPasswordForm({ password, confirmPassword });
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      const firstInvalid = validationErrors.password
        ? 'reset-password'
        : 'reset-password-confirm';
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    if (!token && !onResetPassword) {
      setStatus({
        type: 'error',
        message: 'El enlace de recuperación no contiene un token válido. Solicita uno nuevo.',
      });
      return;
    }

    setFieldErrors({});

    if (onResetPassword) {
      onResetPassword({ token, password, confirmPassword });
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await resetPasswordRequest({ token, password, confirmPassword });
      navigate('/auth/login?reset=true', {
        replace: true,
        state: {
          passwordReset: true,
          resetMessage:
            data?.message ||
            'Tu contraseña ha sido restablecida correctamente. Ya puedes iniciar sesión.',
        },
      });
    } catch (error) {
      setStatus({
        type: 'error',
        message: error.message || 'Ocurrió un error al restablecer la contraseña.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackToLoginClick = (event) => {
    if (onBackToLogin) {
      event.preventDefault();
      onBackToLogin();
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-center items-center bg-light-surface dark:bg-dark-surface p-page-margin pt-16 sm:pt-page-margin transition-colors duration-state-change ease-state-change">
      <div className="absolute top-page-margin right-page-margin">
        <ThemeToggle />
      </div>

      <main className="w-full max-w-md flex flex-col gap-gutter-lg">
        {/* Brand Header */}
        <Logo />

        {/* Auth Card */}
        <section className="p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant dark:bg-dark-surface-container-low dark:border-dark-outline-variant flex flex-col gap-gutter-lg transition-colors duration-state-change ease-state-change">
          {tokenStatus === 'checking' && (
            <div className="flex flex-col items-center text-center gap-gutter-lg">
              <div className="w-16 h-16 rounded-full flex items-center justify-center bg-light-secondary-container text-light-on-secondary-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container animate-pulse">
                <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
                  lock_reset
                </span>
              </div>

              <div role="status" aria-live="polite" className="flex flex-col gap-gutter-xs">
                <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
                  Verificando enlace...
                </h1>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                  Estamos validando tu enlace de recuperación, un momento por favor.
                </p>
              </div>
            </div>
          )}

          {tokenStatus === 'invalid' && (
            <div className="flex flex-col items-center text-center gap-gutter-lg">
              <div className="w-16 h-16 rounded-full flex items-center justify-center bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container">
                <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
                  error
                </span>
              </div>

              <div role="alert" className="flex flex-col gap-gutter-xs">
                <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
                  Enlace no válido
                </h1>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                  {tokenError}
                </p>
              </div>

              <Link
                to="/auth/forgot-password"
                className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 dark:bg-dark-primary dark:text-dark-on-primary dark:hover:bg-dark-on-primary-container dark:focus-visible:ring-dark-primary dark:focus-visible:ring-offset-dark-surface-container-low active:scale-[0.98]"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  send
                </span>
                <span>Solicitar nuevo enlace</span>
              </Link>

              <footer className="w-full pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center gap-gutter-xs">
                <Link
                  to="/auth/login"
                  onClick={handleBackToLoginClick}
                  className="font-label text-label-lg text-light-primary dark:text-dark-primary hover:underline"
                >
                  Volver a iniciar sesión
                </Link>
              </footer>
            </div>
          )}

          {tokenStatus === 'valid' && (
            <>
              <div className="flex flex-col gap-gutter-xs">
                <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
                  Restablecer contraseña
                </h1>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                  Crea una nueva contraseña segura para recuperar el acceso a tu cuenta.
                </p>
              </div>

              <form className="flex flex-col gap-gutter-md" onSubmit={handleSubmit} noValidate>
                <PasswordField
                  id="reset-password"
                  label="Nueva contraseña"
                  disabled={isSubmitting}
                  value={password}
                  onChange={(event) => {
                    const nextValue = event.target.value;
                    setPassword(nextValue);
                    clearStatus();
                    if (touched.password || fieldErrors.password) {
                      setFieldError('password', validatePassword(nextValue));
                    }
                    if (touched.confirmPassword || fieldErrors.confirmPassword || confirmPassword) {
                      setFieldError(
                        'confirmPassword',
                        validateConfirmPassword(confirmPassword, nextValue),
                      );
                    }
                  }}
                  onFocus={() => setPasswordFocused(true)}
                  onBlur={() => {
                    setPasswordFocused(false);
                    setTouched((prev) => ({ ...prev, password: true }));
                    setFieldError('password', validatePassword(password));
                  }}
                  error={fieldErrors.password}
                  visible={showPassword}
                  onToggleVisibility={() => setShowPassword((prev) => !prev)}
                  placeholder="Mínimo 8 caracteres"
                />

                <PasswordChecklist
                  password={password}
                  visible={passwordFocused || Boolean(password) || Boolean(touched.password)}
                />

                <PasswordField
                  id="reset-password-confirm"
                  label="Confirmar nueva contraseña"
                  disabled={isSubmitting}
                  value={confirmPassword}
                  onChange={(event) => {
                    const nextValue = event.target.value;
                    setConfirmPassword(nextValue);
                    clearStatus();
                    if (touched.confirmPassword || fieldErrors.confirmPassword) {
                      setFieldError(
                        'confirmPassword',
                        validateConfirmPassword(nextValue, password),
                      );
                    }
                  }}
                  onBlur={() => {
                    setTouched((prev) => ({ ...prev, confirmPassword: true }));
                    setFieldError(
                      'confirmPassword',
                      validateConfirmPassword(confirmPassword, password),
                    );
                  }}
                  error={fieldErrors.confirmPassword}
                  visible={showConfirmPassword}
                  onToggleVisibility={() => setShowConfirmPassword((prev) => !prev)}
                  placeholder="Repite la nueva contraseña"
                />

                {/* Inline Status Message */}
                {status && (
                  <p
                    role="alert"
                    className={
                      status.type === 'error'
                        ? 'px-gutter-md py-gutter-sm rounded-md bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container font-body text-body-md'
                        : 'px-gutter-md py-gutter-sm rounded-md bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container font-body text-body-md'
                    }
                  >
                    {status.message}
                  </p>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 dark:bg-dark-primary dark:text-dark-on-primary dark:hover:bg-dark-on-primary-container dark:focus-visible:ring-dark-primary dark:focus-visible:ring-offset-dark-surface-container-low active:scale-[0.98] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    lock_reset
                  </span>
                  <span>{isSubmitting ? 'Restableciendo...' : 'Restablecer contraseña'}</span>
                </button>
              </form>

              {/* Card Footer */}
              <footer className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center gap-gutter-xs">
                <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  ¿Recordaste tu contraseña?
                </span>
                <Link
                  to="/auth/login"
                  onClick={handleBackToLoginClick}
                  className="font-label text-label-lg text-light-primary dark:text-dark-primary hover:underline"
                >
                  Volver a iniciar sesión
                </Link>
              </footer>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
