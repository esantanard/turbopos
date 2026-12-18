import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import ThemeToggle from '../components/ThemeToggle.jsx';
import {
  resendVerificationRequest,
  verifyAccountRequest,
} from '../services/auth.service.js';

/**
 * Email verification handler view that verifies the token and redirects to login.
 */
export default function VerifyAccountPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token')?.trim() ?? '';
  const [verificationError, setVerificationError] = useState({ token: '', message: null });
  const [resendState, setResendState] = useState({ token: '', status: null });
  const [isResending, setIsResending] = useState(false);

  const errorMessage = verificationError.token === token ? verificationError.message : null;
  const resendStatus = resendState.token === token ? resendState.status : null;

  useEffect(() => {
    if (resendStatus?.type === 'success') {
      document.title = 'Correo reenviado — HidraMax POS';
    } else if (errorMessage) {
      document.title = 'Error de verificación — HidraMax POS';
    } else {
      document.title = 'Verificando cuenta — HidraMax POS';
    }
  }, [errorMessage, resendStatus]);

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
        setVerificationError({
          token,
          message: error.message || 'El enlace de verificación es inválido o ha expirado.',
        });
      });

    return () => {
      active = false;
    };
  }, [token, navigate]);

  const handleResendVerification = async () => {
    if (isResending || !token) return;

    setResendState({ token, status: null });
    setIsResending(true);
    try {
      const data = await resendVerificationRequest(token);
      setResendState({
        token,
        status: {
          type: 'success',
          message: data?.message
            ? `${data.message}. Revisa tu correo electrónico para confirmar tu cuenta.`
            : 'Si el correo existe en el sistema, recibirás un enlace para veritificar tu contraseña.',
        },
      });
    } catch (error) {
      setResendState({
        token,
        status: {
          type: 'error',
          message: error.message || 'No se pudo reenviar el correo de verificación.',
        },
      });
    } finally {
      setIsResending(false);
    }
  };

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
          {resendStatus?.type === 'success' ? (
            <>
              <div className="w-16 h-16 rounded-full flex items-center justify-center bg-success-container text-on-success-container dark:bg-on-success-container dark:text-success-container">
                <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
                  mark_email_unread
                </span>
              </div>

              <div role="status" aria-live="polite" className="flex flex-col gap-gutter-xs">
                <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
                  Correo reenviado
                </h1>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                  {resendStatus.message}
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
            </>
          ) : !errorMessage ? (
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

              {resendStatus?.type === 'error' && (
                <p
                  role="alert"
                  className="w-full px-gutter-md py-gutter-sm rounded-md bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container font-body text-body-md"
                >
                  {resendStatus.message}
                </p>
              )}

              <button
                type="button"
                onClick={handleResendVerification}
                disabled={isResending}
                className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 dark:bg-dark-primary dark:text-dark-on-primary dark:hover:bg-dark-on-primary-container dark:focus-visible:ring-dark-primary dark:focus-visible:ring-offset-dark-surface-container-low active:scale-[0.98] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  send
                </span>
                <span>{isResending ? 'Reenviando...' : 'Reenviar enlace de verificación'}</span>
              </button>

              <footer className="w-full pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-center gap-x-gutter-sm gap-y-gutter-xs">
                <Link
                  to="/auth/login"
                  className="font-label text-label-lg text-light-primary dark:text-dark-primary hover:underline"
                >
                  Volver a iniciar sesión
                </Link>
                <span
                  aria-hidden="true"
                  className="text-light-outline-variant dark:text-dark-outline-variant"
                >
                  ·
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
