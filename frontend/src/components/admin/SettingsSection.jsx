import { useState } from 'react';
import { useOutletContext } from 'react-router';
import { isValidTaxId } from '../../data/adminData.js';
import { MAX_TAX_ID_LENGTH, formatTaxId } from '../../utils/taxId.js';

/**
 * Business identity, fiscal settings, operational defaults, and owner-only
 * multi-company management panel (/app/admin/configuracion).
 */
export default function SettingsSection() {
  const {
    tenants,
    activeTenant,
    isOwner,
    onSwitchTenant,
    onAddCompany,
    onSaveTenant,
  } = useOutletContext();

  const [draft, setDraft] = useState(null);
  const current = draft || activeTenant;
  const isDirty = draft !== null;
  const rncValid = !current.taxId || isValidTaxId(current.taxId);

  const updateField = (field, value) => {
    setDraft((prev) => ({ ...(prev || activeTenant), [field]: value }));
  };

  const handleSave = () => {
    if (!draft || !rncValid) return;
    onSaveTenant(draft);
    setDraft(null);
  };

  const handleSwitch = (tenantId) => {
    setDraft(null);
    onSwitchTenant(tenantId);
  };

  const statusLabel =
    activeTenant.status === 'trial'
      ? 'Prueba'
      : activeTenant.status === 'suspended'
        ? 'Suspendido'
        : 'Activo';
  const statusCls =
    activeTenant.status === 'trial'
      ? 'bg-warning-container text-on-warning-container dark:bg-dark-warning-container dark:text-dark-on-warning-container'
      : activeTenant.status === 'suspended'
        ? 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container'
        : 'bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container';

  return (
    <div className="max-w-[1440px] mx-auto flex flex-col gap-5 animate-fade-slide-in">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.85fr)] gap-5 items-start">
        <div className="flex flex-col gap-5">
          {/* Owner-only Multi-Company Panel */}
          {isOwner && (
            <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h2 className="font-headline text-[16px] font-bold text-light-on-surface dark:text-dark-on-surface">
                    Mis empresas ({tenants.length})
                  </h2>
                  <p className="font-body text-[12.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Administra los negocios asociados a tu cuenta de propietario.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onAddCompany}
                  className="min-h-[44px] px-4 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[13.5px] font-semibold inline-flex items-center gap-2 hover:bg-light-primary-container cursor-pointer transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-[19px]" aria-hidden="true">add_business</span>
                  <span>Agregar empresa</span>
                </button>
              </div>

              <div>
                {tenants.map((t, idx) => {
                  const isActive = t.id === activeTenant.id;
                  const tStatusLabel = t.status === 'trial' ? 'Prueba' : 'Activo';
                  const tStatusCls =
                    t.status === 'trial'
                      ? 'bg-warning-container text-on-warning-container dark:bg-dark-warning-container dark:text-dark-on-warning-container'
                      : 'bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container';

                  return (
                    <div
                      key={t.id}
                      className={`px-5 py-3.5 flex items-center justify-between gap-3 flex-wrap ${
                        idx > 0 ? 'border-t border-light-outline-variant dark:border-dark-outline-variant' : ''
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-body text-[14px] font-bold text-light-on-surface dark:text-dark-on-surface">
                            {t.name}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-surface dark:bg-dark-secondary-container dark:text-dark-on-primary-container font-label text-[11.5px] font-semibold capitalize">
                            {t.plan}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full font-label text-[11.5px] font-semibold ${tStatusCls}`}>
                            {tStatusLabel}
                          </span>
                        </div>
                        <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                          <span className="font-mono">{t.taxId ? `RNC ${t.taxId}` : 'Sin RNC'}</span> ·{' '}
                          {t.address || 'Sin dirección'}
                        </p>
                      </div>

                      {isActive ? (
                        <span className="px-2.5 py-1 rounded-full bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container font-label text-[12px] font-semibold inline-flex items-center gap-1 shrink-0">
                          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">check</span>
                          Activa
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSwitch(t.id)}
                          className="min-h-[44px] px-3.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-[13px] font-semibold hover:border-light-primary hover:text-light-primary dark:hover:border-dark-primary dark:hover:text-dark-primary cursor-pointer shrink-0 transition-colors duration-state-change"
                        >
                          Cambiar
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Commercial & fiscal identity */}
          <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <h2 className="font-headline text-[16px] font-bold text-light-on-surface dark:text-dark-on-surface">
                Identidad comercial y fiscal
              </h2>
              <p className="font-body text-[12.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Datos mostrados en el encabezado del ticket y en reportes fiscales.
              </p>
            </div>
            <div className="px-5 py-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="cfg-name" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Nombre comercial
                </label>
                <input
                  id="cfg-name"
                  value={current.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="cfg-legal" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Razón social
                </label>
                <input
                  id="cfg-legal"
                  disabled={!isOwner}
                  value={current.legalName}
                  onChange={(e) => updateField('legalName', e.target.value)}
                  className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] disabled:bg-light-surface-container-low dark:disabled:bg-dark-surface-container disabled:cursor-not-allowed focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="cfg-taxid" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  RNC / Cédula fiscal
                </label>
                <input
                  id="cfg-taxid"
                  disabled={!isOwner}
                  maxLength={MAX_TAX_ID_LENGTH}
                  value={current.taxId}
                  onChange={(e) => updateField('taxId', formatTaxId(e.target.value))}
                  className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-mono text-[13.5px] disabled:bg-light-surface-container-low dark:disabled:bg-dark-surface-container disabled:cursor-not-allowed focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                />
                <span
                  className={`font-body text-[11.5px] ${
                    !current.taxId
                      ? 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      : rncValid
                        ? 'text-success font-semibold'
                        : 'text-light-error dark:text-dark-error font-semibold'
                  }`}
                >
                  {!current.taxId
                    ? 'Opcional para cuentas individuales'
                    : rncValid
                      ? 'Formato RNC/Cédula válido (9 u 11 dígitos)'
                      : 'Ingresa 9 (RNC) u 11 (Cédula) dígitos'}
                </span>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="cfg-phone" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Teléfono
                </label>
                <input
                  id="cfg-phone"
                  value={current.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 flex flex-col gap-1.5">
                <label htmlFor="cfg-address" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Dirección física
                </label>
                <input
                  id="cfg-address"
                  value={current.address}
                  onChange={(e) => updateField('address', e.target.value)}
                  className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Operational defaults */}
          <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <h2 className="font-headline text-[16px] font-bold text-light-on-surface dark:text-dark-on-surface">
                Parámetros operativos y de cobro
              </h2>
              <p className="font-body text-[12.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Configuración global aplicada a las cajas activas del negocio.
              </p>
            </div>
            <div className="px-5 py-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="cfg-currency" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Moneda
                </label>
                <select
                  id="cfg-currency"
                  disabled={!isOwner}
                  value={current.currency}
                  onChange={(e) => updateField('currency', e.target.value)}
                  className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] disabled:bg-light-surface-container-low dark:disabled:bg-dark-surface-container disabled:cursor-not-allowed focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                >
                  <option value="DOP">DOP · Peso dominicano ($)</option>
                  <option value="USD">USD · Dólar estadounidense ($)</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="cfg-tz" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Zona horaria
                </label>
                <select
                  id="cfg-tz"
                  value={current.timezone}
                  onChange={(e) => updateField('timezone', e.target.value)}
                  className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                >
                  <option value="America/Santo_Domingo">America/Santo_Domingo (AST)</option>
                  <option value="America/Mexico_City">America/Mexico_City (CST)</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="cfg-taxrate" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Impuesto (ITBIS / IVA %)
                </label>
                <input
                  id="cfg-taxrate"
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  disabled={!isOwner}
                  value={current.taxRate}
                  onChange={(e) => updateField('taxRate', e.target.value)}
                  className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-mono text-[13.5px] disabled:bg-light-surface-container-low dark:disabled:bg-dark-surface-container disabled:cursor-not-allowed focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="cfg-folio" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Prefijo de folio
                </label>
                <input
                  id="cfg-folio"
                  value={current.folioPrefix}
                  onChange={(e) => updateField('folioPrefix', e.target.value)}
                  className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-mono text-[13.5px] focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 flex flex-col gap-1.5">
                <label htmlFor="cfg-fund" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Fondo inicial sugerido al abrir caja
                </label>
                <input
                  id="cfg-fund"
                  type="number"
                  step="50"
                  min="0"
                  value={current.openingFund}
                  onChange={(e) => updateField('openingFund', e.target.value)}
                  className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-mono text-[13.5px] focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right: Plan summary */}
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-light-outline-variant dark:border-dark-outline-variant">
            <h2 className="font-headline text-[16px] font-bold text-light-on-surface dark:text-dark-on-surface">
              Plan y estado de cuenta
            </h2>
          </div>
          <div className="px-5 py-4 flex flex-col gap-3">
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Plan actual</span>
              <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-surface dark:bg-dark-secondary-container dark:text-dark-on-primary-container font-label text-[12px] font-semibold capitalize">
                {activeTenant.plan}
              </span>
            </div>
            <div className="pt-2.5 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between text-[13px]">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Estado</span>
              <span className={`px-2.5 py-0.5 rounded-full font-label text-[12px] font-semibold ${statusCls}`}>
                {statusLabel}
              </span>
            </div>
            <div className="pt-2.5 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3 text-[13px]">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Identificador (slug)</span>
              <span className="font-mono text-[12px] text-light-on-surface dark:text-dark-on-surface truncate">
                {activeTenant.slug}
              </span>
            </div>
            <div className="pt-2.5 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between text-[13px]">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Tipo de negocio</span>
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {activeTenant.type === 'individual' ? 'Individual' : 'Empresa / Negocio'}
              </span>
            </div>

            {!isOwner ? (
              <div className="mt-1 px-3.5 py-2.5 rounded-md bg-warning-container text-on-warning-container dark:bg-dark-warning-container dark:text-dark-on-warning-container flex items-start gap-2 font-body text-[12.5px]">
                <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">lock</span>
                <span>Los campos fiscales y de moneda solo pueden ser modificados por el Propietario del negocio.</span>
              </div>
            ) : (
              <div className="mt-1 px-3.5 py-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-primary-tint dark:bg-dark-primary-tint flex items-start gap-2 font-body text-[12.5px] text-light-on-surface dark:text-dark-on-surface">
                <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary shrink-0 mt-0.5" aria-hidden="true">info</span>
                <span>Los cambios se reflejan de inmediato en la barra lateral y en nuevos comprobantes.</span>
              </div>
            )}
          </div>
        </section>
      </div>

      {isDirty && (
        <div className="sticky bottom-3 px-4 py-3 rounded-lg border border-light-primary dark:border-dark-primary bg-light-surface-container-lowest dark:bg-dark-surface-container-low shadow-[var(--shadow-overlay-light)] dark:shadow-[var(--shadow-overlay-dark)] flex items-center justify-between gap-3 flex-wrap animate-fade-slide-in">
          <span className="inline-flex items-center gap-2 font-body text-[13.5px] font-semibold text-light-on-surface dark:text-dark-on-surface">
            <span className="w-2 h-2 rounded-full bg-warning" aria-hidden="true" />
            Tienes cambios sin guardar en la configuración
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="min-h-[44px] px-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-[13.5px] font-semibold cursor-pointer"
            >
              Descartar
            </button>
            <button
              type="button"
              disabled={!rncValid}
              onClick={handleSave}
              className="min-h-[44px] px-4 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[13.5px] font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              Guardar cambios
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
