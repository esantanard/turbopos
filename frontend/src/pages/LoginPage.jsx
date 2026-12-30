import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import Logo from '../components/Logo.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { loginRequest } from '../services/auth.service.js';
import {
  validateEmail,
  validateLoginForm,
  validatePassword,
} from '../utils/authValidation.js';

/**
 * Login view for TurboPOS following the Turbo POS design system.
 */
export default function LoginPage({ onLogin, onForgotPassword, onCreateAccount }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { setUser } = useAuth();
  const isAccountVerified =
    searchParams.get('verified') === 'true' || Boolean(location.state?.verified);
  const isPasswordReset =
    searchParams.get('reset') === 'true' || Boolean(location.state?.passwordReset);
  const noticeConfig = isAccountVerified
    ? {
      icon: 'verified',
      message:
        location.state?.verifiedMessage ||
        '¡Cuenta confirmada! Tu correo electrónico ha sido verificado. Ya puedes iniciar sesión.',
    }
    : isPasswordReset
      ? {
        icon: 'check_circle',
        message:
          location.state?.resetMessage ||
          '¡Contraseña restablecida! Ya puedes iniciar sesión con tu nueva contraseña.',
      }
      : null;
  const [showNotice, setShowNotice] = useState(Boolean(noticeConfig));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberTerminal, setRememberTerminal] = useState(true);
  const [status, setStatus] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Iniciar sesión — TurboPOS';
  }, []);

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

  const handleEmailChange = (event) => {
    const nextValue = event.target.value;
    setEmail(nextValue);
    if (status) setStatus(null);
    if (touched.email || fieldErrors.email) {
      setFieldError('email', validateEmail(nextValue));
    }
  };

  const handleEmailBlur = () => {
    setTouched((prev) => ({ ...prev, email: true }));
    setFieldError('email', validateEmail(email));
  };

  const handlePasswordChange = (event) => {
    const nextValue = event.target.value;
    setPassword(nextValue);
    if (status) setStatus(null);
    if (touched.password || fieldErrors.password) {
      setFieldError('password', validatePassword(nextValue));
    }
  };

  const handlePasswordBlur = () => {
    setTouched((prev) => ({ ...prev, password: true }));
    setFieldError('password', validatePassword(password));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    setShowNotice(false);
    setStatus(null);
    setTouched({ email: true, password: true });

    const validationErrors = validateLoginForm({ email, password });
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      const firstInvalid = validationErrors.email ? 'login-email' : 'login-password';
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    const trimmedEmail = email.trim();
    setFieldErrors({});

    if (onLogin) {
      onLogin({
        email: trimmedEmail,
        password,
        rememberTerminal,
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await loginRequest({ email: trimmedEmail, password });
      if (!data?.user) {
        throw new Error('Respuesta inválida del servidor.');
      }
      setUser(data?.user ?? { name: trimmedEmail.split('@')[0], email: trimmedEmail });
      const fromLocation = location.state?.from;
      const fromPath = typeof fromLocation?.pathname === 'string' ? fromLocation.pathname : '';
      const isValidTarget =
        fromPath === '/app/pos' ||
        fromPath.startsWith('/app/pos/') ||
        fromPath === '/app/admin' ||
        fromPath.startsWith('/app/admin/');
      const redirectTo = isValidTarget
        ? `${fromPath}${fromLocation.search ?? ''}${fromLocation.hash ?? ''}`
        : '/app/pos';
      navigate(redirectTo, { replace: true });
    } catch (error) {
      if (error?.errors && typeof error.errors === 'object' && !Array.isArray(error.errors)) {
        const nextFieldErrors = {};
        if (typeof error.errors.email === 'string' && error.errors.email) {
          nextFieldErrors.email = error.errors.email;
        }
        if (typeof error.errors.password === 'string' && error.errors.password) {
          nextFieldErrors.password = error.errors.password;
        }
        setFieldErrors(nextFieldErrors);

        const otherMessages = Object.entries(error.errors)
          .filter(([key, value]) => key !== 'email' && key !== 'password' && typeof value === 'string' && value)
          .map(([, value]) => value);

        if (otherMessages.length > 0) {
          setStatus({
            type: 'error',
            message: otherMessages[0],
            code: error?.code ?? null,
            ...(error?.code === 'EMAIL_NOT_VERIFIED' ? { email: trimmedEmail } : {}),
          });
        } else if (Object.keys(nextFieldErrors).length === 0) {
          setStatus({
            type: 'error',
            message: error.message || 'Ocurrió un error al iniciar sesión.',
            code: error?.code ?? null,
            ...(error?.code === 'EMAIL_NOT_VERIFIED' ? { email: trimmedEmail } : {}),
          });
        }
      } else {
        setFieldErrors({});
        setStatus({
          type: 'error',
          message: error.message || 'Ocurrió un error al iniciar sesión.',
          code: error?.code ?? null,
          ...(error?.code === 'EMAIL_NOT_VERIFIED' ? { email: trimmedEmail } : {}),
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPasswordClick = (event) => {
    if (onForgotPassword) {
      event.preventDefault();
      onForgotPassword();
    }
  };

  const handleCreateAccountClick = (event) => {
    if (onCreateAccount) {
      event.preventDefault();
      onCreateAccount();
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
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              Iniciar sesión
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              Ingresa con tu cuenta de cajero o encargado para abrir turno en caja.
            </p>
          </div>

          {showNotice && noticeConfig && (
            <div
              role="status"
              className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container font-body text-body-md"
            >
              <span
                className="material-symbols-outlined text-[20px] shrink-0 mt-0.5"
                aria-hidden="true"
              >
                {noticeConfig.icon}
              </span>
              <span className="flex-1">{noticeConfig.message}</span>
            </div>
          )}

          <form className="flex flex-col gap-gutter-md" onSubmit={handleSubmit} noValidate>
            {/* Email */}
            <div className="flex flex-col gap-gutter-xs w-full">
              <label
                htmlFor="login-email"
                className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
              >
                Correo electrónico
              </label>
              <div className="relative flex items-center">
                <span
                  className={`material-symbols-outlined text-[20px] absolute left-3 pointer-events-none ${fieldErrors.email
                    ? 'text-light-error dark:text-dark-error'
                    : 'text-light-outline dark:text-dark-outline'
                    }`}
                  aria-hidden="true"
                >
                  mail
                </span>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  disabled={isSubmitting}
                  value={email}
                  onChange={handleEmailChange}
                  onBlur={handleEmailBlur}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                  placeholder="nombre@turbopos.mx"
                  className={`w-full min-h-[44px] pl-10 pr-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest border text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:ring-2 focus:outline-none dark:bg-dark-surface-container-lowest dark:text-dark-on-surface dark:placeholder:text-dark-outline ${fieldErrors.email
                    ? 'border-light-error focus:border-light-error focus:ring-light-error/20 dark:border-dark-error dark:focus:border-dark-error dark:focus:ring-dark-error/20'
                    : 'border-light-outline-variant focus:border-light-primary focus:ring-light-primary/20 dark:border-dark-outline-variant dark:focus:border-dark-primary dark:focus:ring-dark-primary/20'
                    }`}
                />
              </div>
              {fieldErrors.email && (
                <p
                  id="login-email-error"
                  role="alert"
                  className="flex items-start gap-gutter-xs font-label text-label-sm text-light-error dark:text-dark-error animate-fade-slide-in"
                >
                  <span
                    className="material-symbols-outlined text-[16px] shrink-0"
                    aria-hidden="true"
                  >
                    error
                  </span>
                  <span>{fieldErrors.email}</span>
                </p>
              )}
            </div>

            {/* Password */}
            <div className="flex flex-col gap-gutter-xs w-full">
              <label
                htmlFor="login-password"
                className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
              >
                Contraseña
              </label>
              <div className="relative flex items-center">
                <span
                  className={`material-symbols-outlined text-[20px] absolute left-3 pointer-events-none ${fieldErrors.password
                    ? 'text-light-error dark:text-dark-error'
                    : 'text-light-outline dark:text-dark-outline'
                    }`}
                  aria-hidden="true"
                >
                  lock
                </span>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  disabled={isSubmitting}
                  value={password}
                  onChange={handlePasswordChange}
                  onBlur={handlePasswordBlur}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                  placeholder="Ingresa tu contraseña"
                  className={`w-full min-h-[44px] pl-10 pr-12 py-gutter-sm rounded-md bg-light-surface-container-lowest border text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:ring-2 focus:outline-none dark:bg-dark-surface-container-lowest dark:text-dark-on-surface dark:placeholder:text-dark-outline ${fieldErrors.password
                    ? 'border-light-error focus:border-light-error focus:ring-light-error/20 dark:border-dark-error dark:focus:border-dark-error dark:focus:ring-dark-error/20'
                    : 'border-light-outline-variant focus:border-light-primary focus:ring-light-primary/20 dark:border-dark-outline-variant dark:focus:border-dark-primary dark:focus:ring-dark-primary/20'
                    }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-pressed={showPassword}
                  className="absolute right-0 inline-flex items-center justify-center w-[44px] h-[44px] rounded-md text-light-on-surface-variant hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container-high dark:focus-visible:ring-dark-primary cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
              {fieldErrors.password && (
                <p
                  id="login-password-error"
                  role="alert"
                  className="flex items-start gap-gutter-xs font-label text-label-sm text-light-error dark:text-dark-error animate-fade-slide-in"
                >
                  <span
                    className="material-symbols-outlined text-[16px] shrink-0"
                    aria-hidden="true"
                  >
                    error
                  </span>
                  <span>{fieldErrors.password}</span>
                </p>
              )}
            </div>

            {/* Remember & Forgot Password */}
            <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
              <label className="inline-flex items-center gap-gutter-sm cursor-pointer">
                <input
                  type="checkbox"
                  disabled={isSubmitting}
                  /*checked={rememberTerminal}*/
                  onChange={(event) => setRememberTerminal(event.target.checked)}
                  className="w-4 h-4 rounded-sm border border-light-outline-variant accent-light-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-1 dark:border-dark-outline-variant dark:accent-dark-primary dark:focus-visible:ring-dark-primary dark:focus-visible:ring-offset-dark-surface-container-low cursor-pointer"
                />
                <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Recordarme
                </span>
              </label>
              <Link
                to="/auth/forgot-password"
                onClick={handleForgotPasswordClick}
                className="font-label text-label-lg text-light-primary dark:text-dark-primary hover:underline"
              >
                ¿Olvidaste tu contraseña?
              </Link>
            </div>

            {/* Inline Status Message */}
            {status && (
              <div
                role="alert"
                className={
                  status.type === 'error'
                    ? 'px-gutter-md py-gutter-sm rounded-md bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container font-body text-body-md'
                    : 'px-gutter-md py-gutter-sm rounded-md bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container font-body text-body-md'
                }
              >
                <p className='inline-flex mr-3'>{status.message}</p>
                {status.code === 'EMAIL_NOT_VERIFIED' && (
                  <Link
                    to="/auth/verify"
                    state={{ email: status.email }}
                    className="mt-1 inline-flex font-label text-label-lg underline"
                  >
                    ¿No recibiste el correo?
                  </Link>
                )}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 dark:bg-dark-primary dark:text-dark-on-primary dark:hover:bg-dark-on-primary-container dark:focus-visible:ring-dark-primary dark:focus-visible:ring-offset-dark-surface-container-low active:scale-[0.98] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                login
              </span>
              <span>{isSubmitting ? 'Iniciando sesión...' : 'Iniciar sesión'}</span>
            </button>
          </form>

          {/* Card Footer */}
          <footer className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center gap-gutter-xs">
            <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              ¿Aún no tienes cuenta?
            </span>
            <Link
              to="/auth/register"
              onClick={handleCreateAccountClick}
              className="font-label text-label-lg text-light-primary dark:text-dark-primary hover:underline"
            >
              Crear cuenta
            </Link>
          </footer>
        </section>
      </main>
    </div>
  );
}
