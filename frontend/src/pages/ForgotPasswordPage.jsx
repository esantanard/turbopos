import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { requestPasswordResetRequest } from '../services/auth.service.js';

/**
 * Password recovery view for HidraMax POS following the Turbo POS design system.
 */
export default function ForgotPasswordPage({ onSubmit, onBackToLogin }) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Recuperar contraseña — HidraMax POS';
  }, []);

  const handleEmailChange = (event) => {
    setEmail(event.target.value);
    if (status) setStatus(null);
    if (fieldErrors.email) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.email;
        return next;
      });
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    const trimmedEmail = email.trim();

    if (onSubmit) {
      setStatus(null);
      setFieldErrors({});
      onSubmit({ email: trimmedEmail });
      return;
    }

    setStatus(null);
    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const data = await requestPasswordResetRequest({ email: trimmedEmail });
      setEmail('');
      setFieldErrors({});
      setStatus({
        type: 'success',
        message: data?.message
          ? `${data.message}. Revisa tu correo electrónico para restablecer tu contraseña.`
          : 'Correo enviado con éxito. Revisa tu correo electrónico para restablecer tu contraseña.',
      });
    } catch (error) {
      if (error?.errors && typeof error.errors === 'object' && !Array.isArray(error.errors)) {
        const nextFieldErrors = {};
        if (typeof error.errors.email === 'string' && error.errors.email) {
          nextFieldErrors.email = error.errors.email;
        }
        setFieldErrors(nextFieldErrors);

        const otherMessages = Object.entries(error.errors)
          .filter(([key, value]) => key !== 'email' && typeof value === 'string' && value)
          .map(([, value]) => value);

        if (otherMessages.length > 0) {
          setStatus({
            type: 'error',
            message: otherMessages[0],
          });
        } else if (Object.keys(nextFieldErrors).length === 0) {
          setStatus({
            type: 'error',
            message: error.message || 'Ocurrió un error al enviar el enlace de recuperación.',
          });
        }
      } else {
        setFieldErrors({});
        setStatus({
          type: 'error',
          message: error.message || 'Ocurrió un error al enviar el enlace de recuperación.',
        });
      }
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
              Recuperar contraseña
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              Ingresa tu correo electrónico y te enviaremos un enlace para restablecer tu
              contraseña.
            </p>
          </div>

          <form className="flex flex-col gap-gutter-md" onSubmit={handleSubmit} noValidate>
            {/* Email */}
            <div className="flex flex-col gap-gutter-xs w-full">
              <label
                htmlFor="forgot-email"
                className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
              >
                Correo electrónico
              </label>
              <div className="relative flex items-center">
                <span
                  className={`material-symbols-outlined text-[20px] absolute left-3 pointer-events-none ${
                    fieldErrors.email
                      ? 'text-light-error dark:text-dark-error'
                      : 'text-light-outline dark:text-dark-outline'
                  }`}
                  aria-hidden="true"
                >
                  mail
                </span>
                <input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  required
                  disabled={isSubmitting}
                  value={email}
                  onChange={handleEmailChange}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'forgot-email-error' : undefined}
                  placeholder="nombre@hidramax.mx"
                  className={`w-full min-h-[44px] pl-10 pr-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest border text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:ring-2 focus:outline-none dark:bg-dark-surface-container-lowest dark:text-dark-on-surface dark:placeholder:text-dark-outline ${
                    fieldErrors.email
                      ? 'border-light-error focus:border-light-error focus:ring-light-error/20 dark:border-dark-error dark:focus:border-dark-error dark:focus:ring-dark-error/20'
                      : 'border-light-outline-variant focus:border-light-primary focus:ring-light-primary/20 dark:border-dark-outline-variant dark:focus:border-dark-primary dark:focus:ring-dark-primary/20'
                  }`}
                />
              </div>
              {fieldErrors.email && (
                <p
                  id="forgot-email-error"
                  role="alert"
                  className="flex items-start gap-gutter-xs font-label text-label-sm text-light-error dark:text-dark-error"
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
                send
              </span>
              <span>{isSubmitting ? 'Enviando enlace...' : 'Enviar enlace de recuperación'}</span>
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
        </section>
      </main>
    </div>
  );
}
