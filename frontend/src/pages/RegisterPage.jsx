import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import Logo from '../components/Logo.jsx';
import PasswordChecklist from '../components/PasswordChecklist.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { registerRequest } from '../services/auth.service.js';
import {
  validateCompanyName,
  validateConfirmPassword,
  validateEmail,
  validateName,
  validatePassword,
  validateRegisterForm,
  validateTaxId,
} from '../utils/authValidation.js';
import { formatTaxId, MAX_TAX_ID_LENGTH, normalizeTaxId } from '../utils/taxId.js';

const VALIDATED_FIELDS = ['name', 'email', 'password', 'confirmPassword', 'companyName', 'taxId'];
const FIELD_ELEMENT_IDS = {
  name: 'signup-name',
  email: 'signup-email',
  password: 'signup-password',
  confirmPassword: 'signup-password-confirm',
  companyName: 'signup-company-name',
  taxId: 'signup-tax-id',
};

function getInputBorderClasses(hasError) {
  return hasError
    ? 'border-light-error focus:border-light-error focus:ring-light-error/20 dark:border-dark-error dark:focus:border-dark-error dark:focus:ring-dark-error/20'
    : 'border-light-outline-variant focus:border-light-primary focus:ring-light-primary/20 dark:border-dark-outline-variant dark:focus:border-dark-primary dark:focus:ring-dark-primary/20';
}

function getIconColorClasses(hasError) {
  return hasError
    ? 'text-light-error dark:text-dark-error'
    : 'text-light-outline dark:text-dark-outline';
}

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className="flex items-start gap-gutter-xs font-label text-label-sm text-light-error dark:text-dark-error animate-fade-slide-in"
    >
      <span className="material-symbols-outlined text-[16px] shrink-0" aria-hidden="true">
        error
      </span>
      <span>{message}</span>
    </p>
  );
}

/**
 * Registration view for TurboPOS following the Turbo POS design system.
 */
export default function RegisterPage({ onRegister, onSignIn }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [taxId, setTaxId] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [status, setStatus] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Crear cuenta — TurboPOS';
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

  const validateSingleField = (field, values = {}) => {
    const nextName = values.name ?? name;
    const nextEmail = values.email ?? email;
    const nextPassword = values.password ?? password;
    const nextConfirm = values.confirmPassword ?? confirmPassword;
    const nextCompany = values.companyName ?? companyName;
    const nextTaxId = values.taxId ?? taxId;

    switch (field) {
      case 'name':
        return validateName(nextName);
      case 'email':
        return validateEmail(nextEmail);
      case 'password':
        return validatePassword(nextPassword);
      case 'confirmPassword':
        return validateConfirmPassword(nextConfirm, nextPassword);
      case 'companyName':
        return validateCompanyName(nextCompany);
      case 'taxId':
        return validateTaxId(nextTaxId);
      default:
        return '';
    }
  };

  const handleFieldBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setFieldError(field, validateSingleField(field));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    setStatus(null);
    setTouched({
      name: true,
      email: true,
      password: true,
      confirmPassword: true,
      companyName: true,
      taxId: true,
    });

    const validationErrors = validateRegisterForm({
      name,
      email,
      password,
      confirmPassword,
      companyName,
      taxId,
    });
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      const firstField = VALIDATED_FIELDS.find((key) => validationErrors[key]);
      if (firstField) {
        document.getElementById(FIELD_ELEMENT_IDS[firstField])?.focus();
      }
      return;
    }

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedCompanyName = companyName.trim();
    const cleanedTaxId = normalizeTaxId(taxId);
    const optionalFields = {
      ...(trimmedCompanyName ? { companyName: trimmedCompanyName } : {}),
      ...(cleanedTaxId ? { taxId: cleanedTaxId } : {}),
    };

    setFieldErrors({});

    if (onRegister) {
      onRegister({
        name: trimmedName,
        email: trimmedEmail,
        role: 'cajero',
        password,
        confirmPassword,
        ...optionalFields,
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await registerRequest({
        name: trimmedName,
        email: trimmedEmail,
        password,
        confirmPassword,
        ...optionalFields,
      });
      setName('');
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setCompanyName('');
      setTaxId('');
      setTouched({});
      setPasswordFocused(false);
      setFieldErrors({});
      setStatus({
        type: 'success',
        email: trimmedEmail,
        message: data?.message
          ? `${data.message}. Revisa tu correo electrónico para confirmar tu cuenta.`
          : 'Cuenta creada correctamente. Revisa tu correo electrónico para confirmar tu cuenta.',
      });
    } catch (error) {
      if (error?.errors && typeof error.errors === 'object' && !Array.isArray(error.errors)) {
        const nextFieldErrors = {};
        for (const key of VALIDATED_FIELDS) {
          if (typeof error.errors[key] === 'string' && error.errors[key]) {
            nextFieldErrors[key] = error.errors[key];
          }
        }
        setFieldErrors(nextFieldErrors);

        const otherMessages = Object.entries(error.errors)
          .filter(
            ([key, value]) =>
              !VALIDATED_FIELDS.includes(key) && typeof value === 'string' && value,
          )
          .map(([, value]) => value);

        if (otherMessages.length > 0) {
          setStatus({
            type: 'error',
            message: otherMessages[0],
          });
        } else if (Object.keys(nextFieldErrors).length === 0) {
          setStatus({
            type: 'error',
            message: error.message || 'Ocurrió un error al crear la cuenta.',
          });
        }
      } else {
        setFieldErrors({});
        setStatus({
          type: 'error',
          message: error.message || 'Ocurrió un error al crear la cuenta.',
        });
      }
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
    <div className="relative min-h-screen flex flex-col justify-center items-center bg-light-surface dark:bg-dark-surface p-page-margin py-16 sm:py-gutter-xl transition-colors duration-state-change ease-state-change">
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
              Crear cuenta
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              Registra un nuevo usuario para operar cobros y cortes en tienda.
            </p>
          </div>

          <form className="flex flex-col gap-gutter-md" onSubmit={handleSubmit} noValidate>
            {/* Full Name */}
            <div className="flex flex-col gap-gutter-xs w-full">
              <label
                htmlFor="signup-name"
                className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
              >
                Nombre completo
              </label>
              <div className="relative flex items-center">
                <span
                  className={`material-symbols-outlined text-[20px] absolute left-3 pointer-events-none ${getIconColorClasses(Boolean(fieldErrors.name))}`}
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
                    const nextValue = event.target.value;
                    setName(nextValue);
                    if (status) setStatus(null);
                    if (touched.name || fieldErrors.name) {
                      setFieldError('name', validateName(nextValue));
                    }
                  }}
                  onBlur={() => handleFieldBlur('name')}
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={fieldErrors.name ? 'signup-name-error' : undefined}
                  placeholder="Ej. Sofía Hernández"
                  className={`w-full min-h-[44px] pl-10 pr-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest border text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:ring-2 focus:outline-none dark:bg-dark-surface-container-lowest dark:text-dark-on-surface dark:placeholder:text-dark-outline ${getInputBorderClasses(Boolean(fieldErrors.name))}`}
                />
              </div>
              <FieldError id="signup-name-error" message={fieldErrors.name} />
            </div>

            {/* Email */}
            <div className="flex flex-col gap-gutter-xs w-full">
              <label
                htmlFor="signup-email"
                className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
              >
                Correo electrónico
              </label>
              <div className="relative flex items-center">
                <span
                  className={`material-symbols-outlined text-[20px] absolute left-3 pointer-events-none ${getIconColorClasses(Boolean(fieldErrors.email))}`}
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
                    const nextValue = event.target.value;
                    setEmail(nextValue);
                    if (status) setStatus(null);
                    if (touched.email || fieldErrors.email) {
                      setFieldError('email', validateEmail(nextValue));
                    }
                  }}
                  onBlur={() => handleFieldBlur('email')}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'signup-email-error' : undefined}
                  placeholder="sofia.h@turbopos.mx"
                  className={`w-full min-h-[44px] pl-10 pr-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest border text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:ring-2 focus:outline-none dark:bg-dark-surface-container-lowest dark:text-dark-on-surface dark:placeholder:text-dark-outline ${getInputBorderClasses(Boolean(fieldErrors.email))}`}
                />
              </div>
              <FieldError id="signup-email-error" message={fieldErrors.email} />
            </div>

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
                  className={`material-symbols-outlined text-[20px] absolute left-3 pointer-events-none ${getIconColorClasses(Boolean(fieldErrors.password))}`}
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
                    const nextValue = event.target.value;
                    setPassword(nextValue);
                    if (status) setStatus(null);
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
                    handleFieldBlur('password');
                  }}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'signup-password-error' : undefined}
                  placeholder="Mínimo 8 caracteres"
                  className={`w-full min-h-[44px] pl-10 pr-12 py-gutter-sm rounded-md bg-light-surface-container-lowest border text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:ring-2 focus:outline-none dark:bg-dark-surface-container-lowest dark:text-dark-on-surface dark:placeholder:text-dark-outline ${getInputBorderClasses(Boolean(fieldErrors.password))}`}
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
              <FieldError id="signup-password-error" message={fieldErrors.password} />
              <PasswordChecklist
                password={password}
                visible={passwordFocused || Boolean(password) || Boolean(touched.password)}
              />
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
                  className={`material-symbols-outlined text-[20px] absolute left-3 pointer-events-none ${getIconColorClasses(Boolean(fieldErrors.confirmPassword))}`}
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
                    const nextValue = event.target.value;
                    setConfirmPassword(nextValue);
                    if (status) setStatus(null);
                    if (touched.confirmPassword || fieldErrors.confirmPassword) {
                      setFieldError(
                        'confirmPassword',
                        validateConfirmPassword(nextValue, password),
                      );
                    }
                  }}
                  onBlur={() => handleFieldBlur('confirmPassword')}
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  aria-describedby={
                    fieldErrors.confirmPassword ? 'signup-password-confirm-error' : undefined
                  }
                  placeholder="Repite la contraseña"
                  className={`w-full min-h-[44px] pl-10 pr-12 py-gutter-sm rounded-md bg-light-surface-container-lowest border text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:ring-2 focus:outline-none dark:bg-dark-surface-container-lowest dark:text-dark-on-surface dark:placeholder:text-dark-outline ${getInputBorderClasses(Boolean(fieldErrors.confirmPassword))}`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-pressed={showConfirmPassword}
                  className="absolute right-0 inline-flex items-center justify-center w-[44px] h-[44px] rounded-md text-light-on-surface-variant hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container-high dark:focus-visible:ring-dark-primary cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {showConfirmPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
              <FieldError
                id="signup-password-confirm-error"
                message={fieldErrors.confirmPassword}
              />
            </div>

            {/* Optional Company Details */}
            <div className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
              {/* Company Name */}
              <div className="flex flex-col gap-gutter-xs w-full">
                <div className="flex items-baseline justify-between gap-gutter-sm">
                  <label
                    htmlFor="signup-company-name"
                    className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
                  >
                    Nombre de la empresa
                  </label>
                  <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Opcional
                  </span>
                </div>
                <div className="relative flex items-center">
                  <span
                    className={`material-symbols-outlined text-[20px] absolute left-3 pointer-events-none ${getIconColorClasses(Boolean(fieldErrors.companyName))}`}
                    aria-hidden="true"
                  >
                    business
                  </span>
                  <input
                    id="signup-company-name"
                    type="text"
                    autoComplete="organization"
                    maxLength={255}
                    disabled={isSubmitting}
                    value={companyName}
                    onChange={(event) => {
                      const nextValue = event.target.value;
                      setCompanyName(nextValue);
                      if (status) setStatus(null);
                      if (touched.companyName || fieldErrors.companyName) {
                        setFieldError('companyName', validateCompanyName(nextValue));
                      }
                    }}
                    onBlur={() => handleFieldBlur('companyName')}
                    aria-invalid={Boolean(fieldErrors.companyName)}
                    aria-describedby={
                      fieldErrors.companyName ? 'signup-company-name-error' : undefined
                    }
                    placeholder="Ej. Colmado La Esquina SRL"
                    className={`w-full min-h-[44px] pl-10 pr-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest border text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:ring-2 focus:outline-none dark:bg-dark-surface-container-lowest dark:text-dark-on-surface dark:placeholder:text-dark-outline ${getInputBorderClasses(Boolean(fieldErrors.companyName))}`}
                  />
                </div>
                <FieldError
                  id="signup-company-name-error"
                  message={fieldErrors.companyName}
                />
              </div>

              {/* Tax ID (RNC or Cédula) */}
              <div className="flex flex-col gap-gutter-xs w-full">
                <div className="flex items-baseline justify-between gap-gutter-sm">
                  <label
                    htmlFor="signup-tax-id"
                    className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
                  >
                    RNC o cédula
                  </label>
                  <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Opcional
                  </span>
                </div>
                <div className="relative flex items-center">
                  <span
                    className={`material-symbols-outlined text-[20px] absolute left-3 pointer-events-none ${getIconColorClasses(Boolean(fieldErrors.taxId))}`}
                    aria-hidden="true"
                  >
                    badge
                  </span>
                  <input
                    id="signup-tax-id"
                    type="text"
                    inputMode="numeric"
                    maxLength={MAX_TAX_ID_LENGTH}
                    disabled={isSubmitting}
                    value={taxId}
                    onChange={(event) => {
                      const formatted = formatTaxId(event.target.value);
                      setTaxId(formatted);
                      if (status) setStatus(null);
                      if (touched.taxId || fieldErrors.taxId) {
                        setFieldError('taxId', validateTaxId(formatted));
                      }
                    }}
                    onBlur={() => handleFieldBlur('taxId')}
                    aria-invalid={Boolean(fieldErrors.taxId)}
                    aria-describedby={fieldErrors.taxId ? 'signup-tax-id-error' : undefined}
                    placeholder="Ej. 131-12345-1 o 001-1234567-8"
                    className={`w-full min-h-[44px] pl-10 pr-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest border text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:ring-2 focus:outline-none dark:bg-dark-surface-container-lowest dark:text-dark-on-surface dark:placeholder:text-dark-outline ${getInputBorderClasses(Boolean(fieldErrors.taxId))}`}
                  />
                </div>
                <FieldError id="signup-tax-id-error" message={fieldErrors.taxId} />
              </div>
            </div>

            {/* Inline Status Message */}
            {status && (
              <div
                role={status.type === 'error' ? 'alert' : 'status'}
                className={
                  status.type === 'error'
                    ? 'px-gutter-md py-gutter-sm rounded-md bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container font-body text-body-md'
                    : 'px-gutter-md py-gutter-sm rounded-md bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container font-body text-body-md'
                }
              >
                <p>{status.message}</p>
                {status.type === 'success' && (
                  <p className="mt-1">
                    ¿No te llegó el correo?{' '}
                    <Link
                      to="/auth/verify"
                      state={{ email: status.email }}
                      className="font-label text-label-lg underline"
                    >
                      Reenviar verificación
                    </Link>
                  </p>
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
