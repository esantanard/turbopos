import { useState } from 'react';
import AdminDrawer from './AdminDrawer.jsx';
import { isValidTaxId } from '../../data/adminData.js';
import { MAX_TAX_ID_LENGTH, formatTaxId } from '../../utils/taxId.js';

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
  const [error, setError] = useState('');

  const trimmedTaxId = taxId.trim();
  const taxIdValid = !trimmedTaxId || isValidTaxId(trimmedTaxId);

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Ingresa el nombre comercial de la empresa.');
      return;
    }
    if (!taxIdValid) {
      setError('Verifica el RNC/Cédula: debe tener 9 u 11 dígitos.');
      return;
    }
    setError('');
    onCreate({
      type,
      name: trimmedName,
      legalName: legalName.trim() || trimmedName,
      taxId: trimmedTaxId,
      phone: phone.trim(),
      address: address.trim(),
      currency,
      timezone,
      taxRate: Number(taxRate || 0).toFixed(2),
    });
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
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-[13.5px] font-semibold hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="new-tenant-form"
              className="min-h-[44px] px-4 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[13.5px] font-semibold hover:bg-light-primary-container cursor-pointer"
            >
              Crear empresa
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
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
          >
            <option value="business">Empresa / Negocio</option>
            <option value="individual">Individual</option>
          </select>
        </div>

        <div className="sm:col-span-2 flex flex-col gap-1.5">
          <label htmlFor="nt-name" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Nombre comercial
          </label>
          <input
            id="nt-name"
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            placeholder="Ej. Minimarket Costa Norte"
            className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2 flex flex-col gap-1.5">
          <label htmlFor="nt-legal" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Razón social
          </label>
          <input
            id="nt-legal"
            value={legalName}
            onChange={(e) => setLegalName(e.target.value)}
            placeholder="Ej. Minimarket Costa Norte EIRL"
            className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="nt-taxid" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            RNC / Cédula fiscal
          </label>
          <input
            id="nt-taxid"
            value={taxId}
            maxLength={MAX_TAX_ID_LENGTH}
            onChange={(e) => setTaxId(formatTaxId(e.target.value))}
            placeholder="131-56789-5"
            className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-mono text-[13.5px] placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
          />
          <span
            className={`font-body text-[11.5px] ${
              !trimmedTaxId
                ? 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                : taxIdValid
                  ? 'text-success font-semibold'
                  : 'text-light-error dark:text-dark-error font-semibold'
            }`}
          >
            {!trimmedTaxId
              ? 'Opcional · 9 (RNC) u 11 (Cédula) dígitos'
              : taxIdValid
                ? 'Formato RNC/Cédula válido'
                : 'Ingresa 9 (RNC) u 11 (Cédula) dígitos'}
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="nt-phone" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Teléfono
          </label>
          <input
            id="nt-phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="809-555-0105"
            className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2 flex flex-col gap-1.5">
          <label htmlFor="nt-address" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Dirección física
          </label>
          <input
            id="nt-address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Av. Gregorio Luperón 23, Puerto Plata"
            className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="nt-currency" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Moneda
          </label>
          <select
            id="nt-currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
          >
            <option value="DOP">DOP · Peso dominicano ($)</option>
            <option value="USD">USD · Dólar estadounidense ($)</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="nt-tz" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Zona horaria
          </label>
          <select
            id="nt-tz"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
          >
            <option value="America/Santo_Domingo">America/Santo_Domingo</option>
            <option value="America/Mexico_City">America/Mexico_City</option>
          </select>
        </div>

        <div className="sm:col-span-2 flex flex-col gap-1.5">
          <label htmlFor="nt-taxrate" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Impuesto (ITBIS / IVA %)
          </label>
          <input
            id="nt-taxrate"
            type="number"
            step="0.01"
            min="0"
            max="100"
            value={taxRate}
            onChange={(e) => setTaxRate(e.target.value)}
            className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-mono text-[13.5px] focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="sm:col-span-2 px-3.5 py-2.5 rounded-md bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container font-body text-[13px] font-semibold"
          >
            {error}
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
