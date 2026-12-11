import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { loginRequest } from '../services/auth.service.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Login view for HidraMax POS following the Turbo POS design system.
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
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Iniciar sesión — HidraMax POS';
  }, []);

  const handleEmailChange = (event) => {
    setEmail(event.target.value);
    if (status) setStatus(null);
  };

  const handlePasswordChange = (event) => {
    setPassword(event.target.value);
    if (status) setStatus(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    setShowNotice(false);
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password.trim()) {
      setStatus({
        type: 'error',
        message: 'Ingresa tu correo y contraseña para continuar.',
      });
      return;
    }

    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setStatus({
        type: 'error',
        message: 'Ingresa un correo electrónico válido.',
      });
      return;
    }

    if (onLogin) {
      setStatus(null);
      onLogin({
        email: trimmedEmail,
        password,
        rememberTerminal,
      });
      return;
    }

    setStatus(null);
    setIsSubmitting(true);
    try {
      const data = await loginRequest({ email: trimmedEmail, password });
      setUser(data?.user ?? { name: trimmedEmail.split('@')[0], email: trimmedEmail });
      const fromLocation = location.state?.from;
      const redirectTo =
        typeof fromLocation?.pathname === 'string' && fromLocation.pathname.startsWith('/admin')
          ? `${fromLocation.pathname}${fromLocation.search ?? ''}${fromLocation.hash ?? ''}`
          : '/admin';
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setStatus({
        type: 'error',
        message: error.message || 'Ocurrió un error al iniciar sesión.',
      });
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
        <header className="flex flex-col items-center gap-gutter-sm text-center">
          <div className="w-12 h-12 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary-container dark:text-dark-on-primary-container flex items-center justify-center transition-colors duration-state-change ease-state-change">
            <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
              local_drink
            </span>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              HidraMax POS
            </span>
            <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Control de mostrador y punto de venta
            </span>
          </div>
        </header>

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
              className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-success-container text-on-success-container dark:bg-on-success-container dark:text-success-container font-body text-body-md"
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
            <label htmlFor="login-email" className="flex flex-col gap-gutter-xs w-full">
              <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                Correo electrónico
              </span>
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined text-[20px] text-light-outline dark:text-dark-outline absolute left-3 pointer-events-none"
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
                  placeholder="nombre@hidramax.mx"
                  className="w-full min-h-[44px] pl-10 pr-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none dark:bg-dark-surface-container-lowest dark:border-dark-outline-variant dark:text-dark-on-surface dark:placeholder:text-dark-outline dark:focus:border-dark-primary dark:focus:ring-dark-primary/20"
                />
              </div>
            </label>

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
                  className="material-symbols-outlined text-[20px] text-light-outline dark:text-dark-outline absolute left-3 pointer-events-none"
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
                  placeholder="Ingresa tu contraseña"
                  className="w-full min-h-[44px] pl-10 pr-12 py-gutter-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none dark:bg-dark-surface-container-lowest dark:border-dark-outline-variant dark:text-dark-on-surface dark:placeholder:text-dark-outline dark:focus:border-dark-primary dark:focus:ring-dark-primary/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-pressed={showPassword}
                  className="absolute right-1.5 inline-flex items-center justify-center w-9 h-9 rounded-md text-light-on-surface-variant hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container-high dark:focus-visible:ring-dark-primary cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            {/* Remember & Forgot Password */}
            <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
              <label className="inline-flex items-center gap-gutter-sm cursor-pointer">
                <input
                  type="checkbox"
                  disabled={isSubmitting}
                  checked={rememberTerminal}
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
              <p
                role="alert"
                className={
                  status.type === 'error'
                    ? 'px-gutter-md py-gutter-sm rounded-md bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container font-body text-body-md'
                    : 'px-gutter-md py-gutter-sm rounded-md bg-success-container text-on-success-container dark:bg-on-success-container dark:text-success-container font-body text-body-md'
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
                login
              </span>
              <span>{isSubmitting ? 'Iniciando sesión...' : 'Iniciar sesión'}</span>
            </button>
          </form>

          {/* Card Footer */}
          <footer className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center gap-gutter-xs">
            <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              ¿Nuevo cajero en turno?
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
