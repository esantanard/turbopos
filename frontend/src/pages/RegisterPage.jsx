import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { registerRequest } from '../services/auth.service.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Registration view for HidraMax POS following the Turbo POS design system.
 */
export default function RegisterPage({ onRegister, onSignIn }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('cajero');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [status, setStatus] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Crear cuenta — HidraMax POS';
  }, []);

  const clearStatus = () => {
    if (status) setStatus(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail || !password) {
      setStatus({
        type: 'error',
        message: 'Completa todos los campos requeridos.',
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

    if (password.length < 8) {
      setStatus({
        type: 'error',
        message: 'La contraseña debe tener al menos 8 caracteres.',
      });
      return;
    }

    if (password !== confirmPassword) {
      setStatus({
        type: 'error',
        message: 'Las contraseñas no coinciden.',
      });
      return;
    }

    if (onRegister) {
      setStatus(null);
      onRegister({
        name: trimmedName,
        email: trimmedEmail,
        role,
        password,
      });
      return;
    }

    setStatus(null);
    setIsSubmitting(true);
    try {
      const data = await registerRequest({
        name: trimmedName,
        email: trimmedEmail,
        password,
      });
      setName('');
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setStatus({
        type: 'success',
        message: data?.message
          ? `${data.message}. Revisa tu correo electrónico para confirmar tu cuenta.`
          : 'Cuenta creada correctamente. Revisa tu correo electrónico para confirmar tu cuenta.',
      });
    } catch (error) {
      setStatus({
        type: 'error',
        message: error.message || 'Ocurrió un error al crear la cuenta.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignInClick = (event) => {
    if (onSignIn) {
      event.preventDefault();
      onSignIn();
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
              Crear cuenta
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              Registra un nuevo usuario para operar cobros y cortes en tienda.
            </p>
          </div>

          <form className="flex flex-col gap-gutter-md" onSubmit={handleSubmit} noValidate>
            {/* Full Name */}
            <label htmlFor="signup-name" className="flex flex-col gap-gutter-xs w-full">
              <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                Nombre completo
              </span>
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined text-[20px] text-light-outline dark:text-dark-outline absolute left-3 pointer-events-none"
                  aria-hidden="true"
                >
                  person
                </span>
                <input
                  id="signup-name"
                  type="text"
                  autoComplete="name"
                  required
                  disabled={isSubmitting}
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    clearStatus();
                  }}
                  placeholder="Ej. Sofía Hernández"
                  className="w-full min-h-[44px] pl-10 pr-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none dark:bg-dark-surface-container-lowest dark:border-dark-outline-variant dark:text-dark-on-surface dark:placeholder:text-dark-outline dark:focus:border-dark-primary dark:focus:ring-dark-primary/20"
                />
              </div>
            </label>

            {/* Email */}
            <label htmlFor="signup-email" className="flex flex-col gap-gutter-xs w-full">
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
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  required
                  disabled={isSubmitting}
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    clearStatus();
                  }}
                  placeholder="sofia.h@hidramax.mx"
                  className="w-full min-h-[44px] pl-10 pr-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none dark:bg-dark-surface-container-lowest dark:border-dark-outline-variant dark:text-dark-on-surface dark:placeholder:text-dark-outline dark:focus:border-dark-primary dark:focus:ring-dark-primary/20"
                />
              </div>
            </label>

            {/* Role */}
            <label htmlFor="signup-role" className="flex flex-col gap-gutter-xs w-full">
              <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                Rol en tienda
              </span>
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined text-[20px] text-light-outline dark:text-dark-outline absolute left-3 pointer-events-none"
                  aria-hidden="true"
                >
                  badge
                </span>
                <select
                  id="signup-role"
                  disabled={isSubmitting}
                  value={role}
                  onChange={(event) => {
                    setRole(event.target.value);
                    clearStatus();
                  }}
                  className="w-full min-h-[44px] appearance-none pl-10 pr-10 py-gutter-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none dark:bg-dark-surface-container-lowest dark:border-dark-outline-variant dark:text-dark-on-surface dark:focus:border-dark-primary dark:focus:ring-dark-primary/20 cursor-pointer"
                >
                  <option
                    value="cajero"
                    className="bg-light-surface-container-lowest text-light-on-surface dark:bg-dark-surface-container-lowest dark:text-dark-on-surface"
                  >
                    Cajero de mostrador
                  </option>
                  <option
                    value="encargado"
                    className="bg-light-surface-container-lowest text-light-on-surface dark:bg-dark-surface-container-lowest dark:text-dark-on-surface"
                  >
                    Encargado de turno
                  </option>
                </select>
                <span
                  className="material-symbols-outlined text-[20px] text-light-outline dark:text-dark-outline absolute right-3 pointer-events-none"
                  aria-hidden="true"
                >
                  expand_more
                </span>
              </div>
            </label>

            {/* Password */}
            <div className="flex flex-col gap-gutter-xs w-full">
              <label
                htmlFor="signup-password"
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
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  disabled={isSubmitting}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    clearStatus();
                  }}
                  placeholder="Mínimo 8 caracteres"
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

            {/* Confirm Password */}
            <div className="flex flex-col gap-gutter-xs w-full">
              <label
                htmlFor="signup-password-confirm"
                className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
              >
                Confirmar contraseña
              </label>
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined text-[20px] text-light-outline dark:text-dark-outline absolute left-3 pointer-events-none"
                  aria-hidden="true"
                >
                  lock
                </span>
                <input
                  id="signup-password-confirm"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  disabled={isSubmitting}
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value);
                    clearStatus();
                  }}
                  placeholder="Repite la contraseña"
                  className="w-full min-h-[44px] pl-10 pr-12 py-gutter-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none dark:bg-dark-surface-container-lowest dark:border-dark-outline-variant dark:text-dark-on-surface dark:placeholder:text-dark-outline dark:focus:border-dark-primary dark:focus:ring-dark-primary/20"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-pressed={showConfirmPassword}
                  className="absolute right-1.5 inline-flex items-center justify-center w-9 h-9 rounded-md text-light-on-surface-variant hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container-high dark:focus-visible:ring-dark-primary cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {showConfirmPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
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
                person_add
              </span>
              <span>{isSubmitting ? 'Creando cuenta...' : 'Crear cuenta'}</span>
            </button>
          </form>

          {/* Card Footer */}
          <footer className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center gap-gutter-xs">
            <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              ¿Ya tienes cuenta?
            </span>
            <Link
              to="/auth/login"
              onClick={handleSignInClick}
              className="font-label text-label-lg text-light-primary dark:text-dark-primary hover:underline"
            >
              Iniciar sesión
            </Link>
          </footer>
        </section>
      </main>
    </div>
  );
}
