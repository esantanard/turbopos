import { useState } from 'react';
import AdminDrawer from './AdminDrawer.jsx';
import { MAX_TAX_ID_LENGTH, formatTaxId } from '../../utils/taxId.js';
import {
  MAX_PHONE_LENGTH,
  MAX_TEXT_LENGTH,
  sanitizeAddressInput,
  sanitizeBusinessTextInput,
  sanitizePhoneInput,
  sanitizeTaxRateInput,
  validateNewTenantForm,
  validateTenantAddress,
  validateTenantCurrency,
  validateTenantLegalName,
  validateTenantName,
  validateTenantPhone,
  validateTenantTaxId,
  validateTenantTaxRate,
  validateTenantTimezone,
  validateTenantType,
} from '../../utils/tenantValidation.js';

const VALIDATED_FIELDS = [
  'type',
  'name',
  'legalName',
  'taxId',
  'phone',
  'address',
  'currency',
  'timezone',
  'taxRate',
];

const FIELD_ELEMENT_IDS = {
  type: 'nt-type',
  name: 'nt-name',
  legalName: 'nt-legal',
  taxId: 'nt-taxid',
  phone: 'nt-phone',
  address: 'nt-address',
  currency: 'nt-currency',
  timezone: 'nt-tz',
  taxRate: 'nt-taxrate',
};

function getInputBorderClasses(hasError) {
  return hasError
    ? 'border-light-error focus:border-light-error dark:border-dark-error dark:focus:border-dark-error'
    : 'border-light-outline-variant dark:border-dark-outline-variant focus:border-light-primary dark:focus:border-dark-primary';
}

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className="flex items-start gap-1 font-body text-[11.5px] font-semibold text-light-error dark:text-dark-error animate-fade-slide-in"
    >
      <span className="material-symbols-outlined text-[15px] shrink-0 mt-px" aria-hidden="true">
        error
      </span>
      <span>{message}</span>
    </p>
  );
}

/**
 * Owner-only slide-over drawer to register a new tenant/company in the active session.
 */
export default function NewTenantDrawer({ onCreate, onClose }) {
  const [type, setType] = useState('business');
  const [name, setName] = useState('');
  const [legalName, setLegalName] = useState('');
  const [taxId, setTaxId] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [currency, setCurrency] = useState('DOP');
  const [timezone, setTimezone] = useState('America/Santo_Domingo');
  const [taxRate, setTaxRate] = useState('18.00');
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const trimmedTaxId = taxId.trim();
  const taxIdValid = !trimmedTaxId || !validateTenantTaxId(trimmedTaxId);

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
    switch (field) {
      case 'type':
        return validateTenantType(values.type ?? type);
      case 'name':
        return validateTenantName(values.name ?? name);
      case 'legalName':
        return validateTenantLegalName(values.legalName ?? legalName);
      case 'taxId':
        return validateTenantTaxId(values.taxId ?? taxId);
      case 'phone':
        return validateTenantPhone(values.phone ?? phone);
      case 'address':
        return validateTenantAddress(values.address ?? address);
      case 'currency':
        return validateTenantCurrency(values.currency ?? currency);
      case 'timezone':
        return validateTenantTimezone(values.timezone ?? timezone);
      case 'taxRate':
        return validateTenantTaxRate(values.taxRate ?? taxRate);
      default:
        return '';
    }
  };

  const handleFieldBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setFieldError(field, validateSingleField(field));
  };

  const handleFieldChange = (field, value, setter) => {
    setter(value);
    if (submitError) setSubmitError('');
    if (touched[field] || fieldErrors[field]) {
      setFieldError(field, validateSingleField(field, { [field]: value }));
    }
  };

  const focusFirstError = (errors) => {
    const firstField = VALIDATED_FIELDS.find((key) => errors[key]);
    if (firstField) {
      document.getElementById(FIELD_ELEMENT_IDS[firstField])?.focus();
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    setSubmitError('');
    setTouched(
      VALIDATED_FIELDS.reduce((acc, field) => {
        acc[field] = true;
        return acc;
      }, {}),
    );

    const validationErrors = validateNewTenantForm({
      type,
      name,
      legalName,
      taxId,
      phone,
      address,
      currency,
      timezone,
      taxRate,
    });

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      focusFirstError(validationErrors);
      return;
    }

    setFieldErrors({});
    const payload = {
      type: type.trim().toLowerCase(),
      name: name.trim(),
      legalName: legalName.trim(),
      taxId: taxId.trim(),
      phone: phone.trim(),
      address: address.trim(),
      currency: currency.trim().toUpperCase(),
      timezone: timezone.trim(),
      taxRate: Number(String(taxRate).trim()).toFixed(2),
    };

    setIsSubmitting(true);
    try {
      await onCreate(payload);
    } catch (err) {
      if (err?.errors && typeof err.errors === 'object' && !Array.isArray(err.errors)) {
        const nextFieldErrors = {};
        for (const key of VALIDATED_FIELDS) {
          if (typeof err.errors[key] === 'string' && err.errors[key]) {
            nextFieldErrors[key] = err.errors[key];
          }
        }
        setFieldErrors(nextFieldErrors);

        const otherMessages = Object.entries(err.errors)
          .filter(
            ([key, value]) =>
              !VALIDATED_FIELDS.includes(key) && typeof value === 'string' && value,
          )
          .map(([, value]) => value);

        if (Object.keys(nextFieldErrors).length > 0) {
          focusFirstError(nextFieldErrors);
        }

        if (otherMessages.length > 0) {
          setSubmitError(otherMessages[0]);
        } else if (Object.keys(nextFieldErrors).length === 0) {
          setSubmitError(err.message || 'Ocurrió un error al crear la empresa.');
        }
      } else {
        setSubmitError(err?.message || 'Ocurrió un error al crear la empresa.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AdminDrawer
      title="Agregar empresa"
      subtitle="Crea un nuevo negocio bajo tu cuenta de propietario."
      onClose={onClose}
      footer={
        <>
          <span />
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-[13.5px] font-semibold hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="new-tenant-form"
              disabled={isSubmitting}
              className="min-h-[44px] px-4 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[13.5px] font-semibold hover:bg-light-primary-container disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmitting ? 'Creando...' : 'Crear empresa'}
            </button>
          </div>
        </>
      }
    >
      <form id="new-tenant-form" onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5" noValidate>
        <div className="sm:col-span-2 flex flex-col gap-1.5">
          <label htmlFor="nt-type" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Tipo de cuenta
          </label>
          <select
            id="nt-type"
            disabled={isSubmitting}
            value={type}
            onChange={(e) => handleFieldChange('type', e.target.value, setType)}
            onBlur={() => handleFieldBlur('type')}
            aria-invalid={Boolean(fieldErrors.type)}
            aria-describedby={fieldErrors.type ? 'nt-type-error' : undefined}
            className={`min-h-[44px] px-3 rounded-md border bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none ${getInputBorderClasses(Boolean(fieldErrors.type))}`}
          >
            <option value="business">Empresa / Negocio</option>
            <option value="individual">Individual</option>
          </select>
          <FieldError id="nt-type-error" message={fieldErrors.type} />
        </div>

        <div className="sm:col-span-2 flex flex-col gap-1.5">
          <label htmlFor="nt-name" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Nombre comercial
          </label>
          <input
            id="nt-name"
            required
            minLength={2}
            maxLength={MAX_TEXT_LENGTH}
            disabled={isSubmitting}
            value={name}
            onChange={(e) => handleFieldChange('name', sanitizeBusinessTextInput(e.target.value), setName)}
            onBlur={() => handleFieldBlur('name')}
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? 'nt-name-error' : undefined}
            placeholder="Ej. Minimarket Costa Norte"
            className={`min-h-[44px] px-3 rounded-md border bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] placeholder:text-light-outline dark:placeholder:text-dark-outline disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none ${getInputBorderClasses(Boolean(fieldErrors.name))}`}
          />
          <FieldError id="nt-name-error" message={fieldErrors.name} />
        </div>

        <div className="sm:col-span-2 flex flex-col gap-1.5">
          <label htmlFor="nt-legal" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Razón social
          </label>
          <input
            id="nt-legal"
            maxLength={MAX_TEXT_LENGTH}
            disabled={isSubmitting}
            value={legalName}
            onChange={(e) => handleFieldChange('legalName', sanitizeBusinessTextInput(e.target.value), setLegalName)}
            onBlur={() => handleFieldBlur('legalName')}
            aria-invalid={Boolean(fieldErrors.legalName)}
            aria-describedby={fieldErrors.legalName ? 'nt-legal-error' : undefined}
            placeholder="Ej. Minimarket Costa Norte EIRL"
            className={`min-h-[44px] px-3 rounded-md border bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] placeholder:text-light-outline dark:placeholder:text-dark-outline disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none ${getInputBorderClasses(Boolean(fieldErrors.legalName))}`}
          />
          <FieldError id="nt-legal-error" message={fieldErrors.legalName} />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="nt-taxid" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            RNC / Cédula fiscal
          </label>
          <input
            id="nt-taxid"
            inputMode="numeric"
            maxLength={MAX_TAX_ID_LENGTH}
            disabled={isSubmitting}
            value={taxId}
            onChange={(e) => handleFieldChange('taxId', formatTaxId(e.target.value), setTaxId)}
            onBlur={() => handleFieldBlur('taxId')}
            aria-invalid={Boolean(fieldErrors.taxId)}
            aria-describedby={fieldErrors.taxId ? 'nt-taxid-error' : 'nt-taxid-helper'}
            placeholder="131-56789-5"
            className={`min-h-[44px] px-3 rounded-md border bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-mono text-[13.5px] placeholder:text-light-outline dark:placeholder:text-dark-outline disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none ${getInputBorderClasses(Boolean(fieldErrors.taxId))}`}
          />
          {fieldErrors.taxId ? (
            <FieldError id="nt-taxid-error" message={fieldErrors.taxId} />
          ) : (
            <span
              id="nt-taxid-helper"
              className={`font-body text-[11.5px] ${
                trimmedTaxId && taxIdValid
                  ? 'text-success font-semibold'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {trimmedTaxId && taxIdValid
                ? 'Formato RNC/Cédula válido'
                : 'Opcional · 9 (RNC) u 11 (Cédula) dígitos'}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="nt-phone" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Teléfono
          </label>
          <input
            id="nt-phone"
            type="tel"
            inputMode="tel"
            maxLength={MAX_PHONE_LENGTH}
            disabled={isSubmitting}
            value={phone}
            onChange={(e) => handleFieldChange('phone', sanitizePhoneInput(e.target.value), setPhone)}
            onBlur={() => handleFieldBlur('phone')}
            aria-invalid={Boolean(fieldErrors.phone)}
            aria-describedby={fieldErrors.phone ? 'nt-phone-error' : 'nt-phone-helper'}
            placeholder="+1 809-555-0105"
            className={`min-h-[44px] px-3 rounded-md border bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] placeholder:text-light-outline dark:placeholder:text-dark-outline disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none ${getInputBorderClasses(Boolean(fieldErrors.phone))}`}
          />
          {fieldErrors.phone ? (
            <FieldError id="nt-phone-error" message={fieldErrors.phone} />
          ) : (
            <span
              id="nt-phone-helper"
              className="font-body text-[11.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              Opcional · 7 a 15 dígitos
            </span>
          )}
        </div>

        <div className="sm:col-span-2 flex flex-col gap-1.5">
          <label htmlFor="nt-address" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Dirección física
          </label>
          <input
            id="nt-address"
            maxLength={MAX_TEXT_LENGTH}
            disabled={isSubmitting}
            value={address}
            onChange={(e) => handleFieldChange('address', sanitizeAddressInput(e.target.value), setAddress)}
            onBlur={() => handleFieldBlur('address')}
            aria-invalid={Boolean(fieldErrors.address)}
            aria-describedby={fieldErrors.address ? 'nt-address-error' : undefined}
            placeholder="Av. Gregorio Luperón 23, Puerto Plata"
            className={`min-h-[44px] px-3 rounded-md border bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] placeholder:text-light-outline dark:placeholder:text-dark-outline disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none ${getInputBorderClasses(Boolean(fieldErrors.address))}`}
          />
          <FieldError id="nt-address-error" message={fieldErrors.address} />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="nt-currency" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Moneda
          </label>
          <select
            id="nt-currency"
            disabled={isSubmitting}
            value={currency}
            onChange={(e) => handleFieldChange('currency', e.target.value, setCurrency)}
            onBlur={() => handleFieldBlur('currency')}
            aria-invalid={Boolean(fieldErrors.currency)}
            aria-describedby={fieldErrors.currency ? 'nt-currency-error' : undefined}
            className={`min-h-[44px] px-3 rounded-md border bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none ${getInputBorderClasses(Boolean(fieldErrors.currency))}`}
          >
            <option value="DOP">DOP · Peso dominicano ($)</option>
            <option value="USD">USD · Dólar estadounidense ($)</option>
          </select>
          <FieldError id="nt-currency-error" message={fieldErrors.currency} />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="nt-tz" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Zona horaria
          </label>
          <select
            id="nt-tz"
            disabled={isSubmitting}
            value={timezone}
            onChange={(e) => handleFieldChange('timezone', e.target.value, setTimezone)}
            onBlur={() => handleFieldBlur('timezone')}
            aria-invalid={Boolean(fieldErrors.timezone)}
            aria-describedby={fieldErrors.timezone ? 'nt-tz-error' : undefined}
            className={`min-h-[44px] px-3 rounded-md border bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none ${getInputBorderClasses(Boolean(fieldErrors.timezone))}`}
          >
            <option value="America/Santo_Domingo">America/Santo_Domingo</option>
            <option value="America/Mexico_City">America/Mexico_City</option>
          </select>
          <FieldError id="nt-tz-error" message={fieldErrors.timezone} />
        </div>

        <div className="sm:col-span-2 flex flex-col gap-1.5">
          <label htmlFor="nt-taxrate" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Impuesto (ITBIS / IVA %)
          </label>
          <input
            id="nt-taxrate"
            type="text"
            inputMode="decimal"
            disabled={isSubmitting}
            value={taxRate}
            onChange={(e) => handleFieldChange('taxRate', sanitizeTaxRateInput(e.target.value), setTaxRate)}
            onBlur={() => handleFieldBlur('taxRate')}
            aria-invalid={Boolean(fieldErrors.taxRate)}
            aria-describedby={fieldErrors.taxRate ? 'nt-taxrate-error' : 'nt-taxrate-helper'}
            className={`min-h-[44px] px-3 rounded-md border bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-mono text-[13.5px] disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none ${getInputBorderClasses(Boolean(fieldErrors.taxRate))}`}
          />
          {fieldErrors.taxRate ? (
            <FieldError id="nt-taxrate-error" message={fieldErrors.taxRate} />
          ) : (
            <span
              id="nt-taxrate-helper"
              className="font-body text-[11.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              Entre 0 y 100 · máximo 2 decimales
            </span>
          )}
        </div>

        {submitError && (
          <div
            role="alert"
            className="sm:col-span-2 px-3.5 py-2.5 rounded-md bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container font-body text-[13px] font-semibold"
          >
            {submitError}
          </div>
        )}
      </form>

      <div className="px-3.5 py-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-primary-tint dark:bg-dark-primary-tint flex items-start gap-2.5 font-body text-[12.5px] text-light-on-surface dark:text-dark-on-surface">
        <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary mt-0.5 shrink-0" aria-hidden="true">
          info
        </span>
        <span>
          Al crear la empresa quedarás asignado como <strong>Propietario</strong> y pasarás a gestionarla automáticamente.
        </span>
      </div>
    </AdminDrawer>
  );
}
