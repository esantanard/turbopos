import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import Logo from '../components/Logo.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import {
  resendVerificationRequest,
  verifyAccountRequest,
} from '../services/auth.service.js';
import {
  validateEmail,
  validateVerifyEmailForm,
} from '../utils/authValidation.js';

/**
 * Email verification handler view that verifies the token and redirects to login,
 * or allows requesting a new verification link by email when no token is provided.
 */
export default function VerifyAccountPage() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token')?.trim() ?? '';
  const [email, setEmail] = useState(() =>
    typeof location.state?.email === 'string' ? location.state.email : '',
  );
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [verificationError, setVerificationError] = useState({ token: '', message: null });
  const [resendState, setResendState] = useState({ token: '', status: null });
  const [isResending, setIsResending] = useState(false);

  const errorMessage = verificationError.token === token ? verificationError.message : null;
  const resendStatus = resendState.token === token ? resendState.status : null;
  const showEmailForm = !token && resendStatus?.type !== 'success';

  useEffect(() => {
    if (resendStatus?.type === 'success') {
      document.title = 'Correo reenviado — TurboPOS';
    } else if (!token) {
      document.title = 'Reenviar verificación — TurboPOS';
    } else if (errorMessage) {
      document.title = 'Error de verificación — TurboPOS';
    } else {
      document.title = 'Verificando cuenta — TurboPOS';
    }
  }, [token, errorMessage, resendStatus]);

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
      const data = await resendVerificationRequest({ token });
      setResendState({
        token,
        status: {
          type: 'success',
          message: data?.message
            ? `${data.message}. Revisa tu correo electrónico para confirmar tu cuenta.`
            : 'Si el correo existe en el sistema, recibirás un enlace para verificar tu cuenta.',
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
    if (resendState.token === '' && resendState.status) {
      setResendState({ token: '', status: null });
    }
    if (touched.email || fieldErrors.email) {
      setFieldError('email', validateEmail(nextValue));
    }
  };

  const handleEmailBlur = () => {
    setTouched((prev) => ({ ...prev, email: true }));
    setFieldError('email', validateEmail(email));
  };

  const handleEmailResendSubmit = async (event) => {
    event.preventDefault();
    if (isResending) return;

    setTouched({ email: true });
    setResendState({ token: '', status: null });

    const validationErrors = validateVerifyEmailForm({ email });
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      document.getElementById('verify-email')?.focus();
      return;
    }

    const trimmedEmail = email.trim();
    setFieldErrors({});
    setIsResending(true);
    try {
      const data = await resendVerificationRequest({ email: trimmedEmail });
      setEmail('');
      setTouched({});
      setFieldErrors({});
      setResendState({
        token: '',
        status: {
          type: 'success',
          message: data?.message
            ? `${data.message}. Revisa tu correo electrónico para confirmar tu cuenta.`
            : 'Si el correo existe en el sistema, recibirás un enlace para verificar tu cuenta.',
        },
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
          setResendState({
            token: '',
            status: {
              type: 'error',
              message: otherMessages[0],
            },
          });
        } else if (Object.keys(nextFieldErrors).length === 0) {
          setResendState({
            token: '',
            status: {
              type: 'error',
              message: error.message || 'No se pudo reenviar el correo de verificación.',
            },
          });
        }
      } else {
        setFieldErrors({});
        setResendState({
          token: '',
          status: {
            type: 'error',
            message: error.message || 'No se pudo reenviar el correo de verificación.',
          },
        });
      }
    } finally {
      setIsResending(false);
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

        {/* Verification Card */}
        <section
          className={`p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant dark:bg-dark-surface-container-low dark:border-dark-outline-variant flex flex-col ${
            showEmailForm ? '' : 'items-center text-center '
          }gap-gutter-lg transition-colors duration-state-change ease-state-change`}
        >
          {resendStatus?.type === 'success' ? (
            <>
              <div className="w-16 h-16 rounded-full flex items-center justify-center bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container">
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
          ) : showEmailForm ? (
            <>
              <div className="flex flex-col gap-gutter-xs">
                <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
                  Reenviar verificación
                </h1>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                  Ingresa tu correo electrónico y te enviaremos un nuevo enlace para verificar tu
                  cuenta.
                </p>
              </div>

              <form
                className="flex flex-col gap-gutter-md"
                onSubmit={handleEmailResendSubmit}
                noValidate
              >
                <div className="flex flex-col gap-gutter-xs w-full">
                  <label
                    htmlFor="verify-email"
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
                      id="verify-email"
                      type="email"
                      autoComplete="email"
                      required
                      disabled={isResending}
                      value={email}
                      onChange={handleEmailChange}
                      onBlur={handleEmailBlur}
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? 'verify-email-error' : undefined}
                      placeholder="nombre@turbopos.mx"
                      className={`w-full min-h-[44px] pl-10 pr-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest border text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:ring-2 focus:outline-none dark:bg-dark-surface-container-lowest dark:text-dark-on-surface dark:placeholder:text-dark-outline ${
                        fieldErrors.email
                          ? 'border-light-error focus:border-light-error focus:ring-light-error/20 dark:border-dark-error dark:focus:border-dark-error dark:focus:ring-dark-error/20'
                          : 'border-light-outline-variant focus:border-light-primary focus:ring-light-primary/20 dark:border-dark-outline-variant dark:focus:border-dark-primary dark:focus:ring-dark-primary/20'
                      }`}
                    />
                  </div>
                  {fieldErrors.email && (
                    <p
                      id="verify-email-error"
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

                {resendStatus?.type === 'error' && (
                  <p
                    role="alert"
                    className="px-gutter-md py-gutter-sm rounded-md bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container font-body text-body-md"
                  >
                    {resendStatus.message}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isResending}
                  className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 dark:bg-dark-primary dark:text-dark-on-primary dark:hover:bg-dark-on-primary-container dark:focus-visible:ring-dark-primary dark:focus-visible:ring-offset-dark-surface-container-low active:scale-[0.98] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    send
                  </span>
                  <span>
                    {isResending ? 'Enviando enlace...' : 'Reenviar enlace de verificación'}
                  </span>
                </button>
              </form>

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

              <Link
                to="/auth/verify"
                className="font-label text-label-lg text-light-primary dark:text-dark-primary hover:underline"
              >
                Reenviar con tu correo
              </Link>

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
