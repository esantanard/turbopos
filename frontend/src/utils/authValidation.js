const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function getPasswordChecks(value) {
  const val = String(value ?? '');
  return [
    {
      id: 'length',
      label: 'Entre 8 y 72 caracteres',
      met: val.length >= 8 && val.length <= 72,
    },
    {
      id: 'lowercase',
      label: 'Una letra minúscula',
      met: /[a-z]/.test(val),
    },
    {
      id: 'uppercase',
      label: 'Una letra mayúscula',
      met: /[A-Z]/.test(val),
    },
    {
      id: 'number',
      label: 'Un número',
      met: /\d/.test(val),
    },
    {
      id: 'special',
      label: 'Un carácter especial',
      met: /[^A-Za-z0-9\s]/.test(val),
    },
    {
      id: 'spaces',
      label: 'Sin espacios',
      met: val.length > 0 && !/\s/.test(val),
    },
  ];
}

export function validateName(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return 'El nombre es requerido';
  if (trimmed.length < 3) return 'El nombre debe contener al menos 3 caracteres';
  if (trimmed.length > 50) return 'El nombre no puede superar los 50 caracteres';
  return '';
}

export function validateEmail(value) {
  const trimmed = String(value ?? '').trim().toLowerCase();
  if (!trimmed) return 'El correo es requerido';
  if (trimmed.length > 254) return 'El correo es demasiado largo';
  if (!EMAIL_REGEX.test(trimmed)) return 'El correo no es válido';
  return '';
}

export function validatePassword(value) {
  const val = String(value ?? '');
  if (!val) return 'La contraseña es requerida';
  if (val.length < 8) return 'La contraseña debe tener al menos 8 caracteres';
  if (val.length > 72) return 'La contraseña no puede superar los 72 caracteres';
  if (/\s/.test(val)) return 'La contraseña no puede contener espacios';
  if (!/[a-z]/.test(val)) return 'Debe incluir al menos una letra minúscula';
  if (!/[A-Z]/.test(val)) return 'Debe incluir al menos una letra mayúscula';
  if (!/\d/.test(val)) return 'Debe incluir al menos un número';
  if (!/[^A-Za-z0-9\s]/.test(val)) return 'Debe incluir al menos un carácter especial';
  return '';
}

export function validateConfirmPassword(confirmPassword, password) {
  const confirmVal = String(confirmPassword ?? '');
  if (!confirmVal) return 'Confirma tu contraseña';
  if (confirmVal !== String(password ?? '')) return 'Las contraseñas no coinciden';
  return '';
}

export function validateCompanyName(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return '';
  if (trimmed.length > 255) return 'El nombre de la empresa no puede superar los 255 caracteres';
  return '';
}

export function validateTaxId(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length !== 9 && digits.length !== 11) {
    return 'Ingresa un RNC (9 dígitos) o cédula (11 dígitos) válido';
  }
  return '';
}

function compactErrors(rawErrors) {
  const errors = {};
  for (const [key, message] of Object.entries(rawErrors)) {
    if (message) errors[key] = message;
  }
  return errors;
}

export function validateLoginForm({ email, password }) {
  return compactErrors({
    email: validateEmail(email),
    password: validatePassword(password),
  });
}

export function validateRegisterForm({
  name,
  email,
  password,
  confirmPassword,
  companyName,
  taxId,
}) {
  return compactErrors({
    name: validateName(name),
    email: validateEmail(email),
    password: validatePassword(password),
    confirmPassword: validateConfirmPassword(confirmPassword, password),
    companyName: validateCompanyName(companyName),
    taxId: validateTaxId(taxId),
  });
}

export function validateForgotPasswordForm({ email }) {
  return compactErrors({
    email: validateEmail(email),
  });
}

export function validateResetPasswordForm({ password, confirmPassword }) {
  return compactErrors({
    password: validatePassword(password),
    confirmPassword: validateConfirmPassword(confirmPassword, password),
  });
}

export function validateVerifyEmailForm({ email }) {
  return compactErrors({
    email: validateEmail(email),
  });
}
