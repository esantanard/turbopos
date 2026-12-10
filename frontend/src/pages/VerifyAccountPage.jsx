import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { verifyAccountRequest } from '../services/auth.service.js';

/**
 * Email verification handler view that verifies the token and redirects to login.
 */
export default function VerifyAccountPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token')?.trim() ?? '';
  const [errorMessage, setErrorMessage] = useState(null);

  useEffect(() => {
    document.title = errorMessage
      ? 'Error de verificación — HidraMax POS'
      : 'Verificando cuenta — HidraMax POS';
  }, [errorMessage]);

  useEffect(() => {
    if (!token) return undefined;

    let active = true;

    verifyAccountRequest(token)
      .then((data) => {
        if (!active) return;
        navigate('/auth/login?verified=true', {
          replace: true,
          state: {
            verified: true,
            verifiedMessage:
              data?.message ||
              '¡Cuenta confirmada! Tu correo electrónico ha sido verificado. Ya puedes iniciar sesión.',
          },
        });
      })
      .catch((error) => {
        if (!active) return;
        setErrorMessage(
          error.message || 'El enlace de verificación es inválido o ha expirado.',
        );
      });

    return () => {
      active = false;
    };
  }, [token, navigate]);

  if (!token) {
    return <Navigate to="/auth/login" replace />;
  }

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

        {/* Verification Card */}
        <section className="p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant dark:bg-dark-surface-container-low dark:border-dark-outline-variant flex flex-col items-center text-center gap-gutter-lg transition-colors duration-state-change ease-state-change">
          {!errorMessage ? (
            <>
              <div className="w-16 h-16 rounded-full flex items-center justify-center bg-light-secondary-container text-light-on-secondary-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container animate-pulse">
                <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
                  mark_email_read
                </span>
              </div>

              <div role="status" aria-live="polite" className="flex flex-col gap-gutter-xs">
                <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
                  Verificando tu cuenta...
                </h1>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                  Estamos confirmando tu correo electrónico, un momento por favor.
                </p>
              </div>
            </>
          ) : (
            <>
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
                  {errorMessage}
                </p>
              </div>

              <Link
                to="/auth/login"
                className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 dark:bg-dark-primary dark:text-dark-on-primary dark:hover:bg-dark-on-primary-container dark:focus-visible:ring-dark-primary dark:focus-visible:ring-offset-dark-surface-container-low active:scale-[0.98]"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  login
                </span>
                <span>Ir a iniciar sesión</span>
              </Link>

              <footer className="w-full pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center gap-gutter-xs">
                <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  ¿Necesitas otro enlace?
                </span>
                <Link
                  to="/auth/register"
                  className="font-label text-label-lg text-light-primary dark:text-dark-primary hover:underline"
                >
                  Crear una cuenta nueva
                </Link>
              </footer>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
