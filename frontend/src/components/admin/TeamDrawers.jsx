import { useState } from 'react';
import AdminDrawer from './AdminDrawer.jsx';
import TwoTapButton from './TwoTapButton.jsx';
import {
  ADMIN_MODULES,
  ADMIN_PERMISSIONS,
  countOverrides,
  getEffectivePermissions,
  getInitials,
  getRoleBySlug,
} from '../../data/adminData.js';

/**
 * Member detail drawer exposing role selector, sole-owner protection, suspension,
 * and the 3-state effective permission matrix (Heredado / Permitir / Denegar).
 */
export function MemberDetailDrawer({
  member,
  roles,
  allMembers,
  canManage,
  onChangeRole,
  onSetOverride,
  onResetOverrides,
  onToggleStatus,
  onClose,
}) {
  if (!member) return null;
  const role = getRoleBySlug(roles, member.roleSlug);
  const overridesCount = countOverrides(member);
  const effectiveCount = getEffectivePermissions(member, roles).size;
  const activeOwners = allMembers.filter((m) => m.roleSlug === 'owner' && m.status === 'active');
  const isLastOwner = member.roleSlug === 'owner' && member.status === 'active' && activeOwners.length <= 1;

  return (
    <AdminDrawer
      title={member.name}
      subtitle={member.email}
      leading={
        <div className="w-[44px] h-[44px] rounded-full bg-light-secondary-container text-light-on-surface dark:bg-dark-secondary-container dark:text-dark-on-primary-container font-headline text-[14px] font-extrabold inline-flex items-center justify-center shrink-0">
          {getInitials(member.name)}
        </div>
      }
      onClose={onClose}
      footer={
        <>
          {canManage && !isLastOwner ? (
            <TwoTapButton
              label={member.status === 'active' ? 'Suspender acceso' : 'Reactivar acceso'}
              armedLabel={member.status === 'active' ? 'Confirmar suspensión' : 'Confirmar reactivar'}
              onConfirm={() => onToggleStatus(member.id)}
            />
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[13.5px] font-semibold hover:bg-light-primary-container cursor-pointer"
          >
            Listo
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="md-role" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Rol base en el negocio
        </label>
        <select
          id="md-role"
          disabled={!canManage || isLastOwner}
          value={member.roleSlug}
          onChange={(e) => onChangeRole(member.id, e.target.value)}
          className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] disabled:bg-light-surface-container-low dark:disabled:bg-dark-surface-container disabled:cursor-not-allowed focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
        >
          {roles.map((r) => (
            <option key={r.slug} value={r.slug}>
              {r.name}
            </option>
          ))}
        </select>
        {isLastOwner && (
          <span className="font-body text-[11.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Es el único Propietario activo; no puede cambiarse ni suspenderse.
          </span>
        )}
      </div>

      <div className="px-3.5 py-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-primary-tint dark:bg-dark-primary-tint flex items-start gap-2.5 font-body text-[12.5px] text-light-on-surface dark:text-dark-on-surface">
        <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary mt-0.5 shrink-0" aria-hidden="true">
          rule
        </span>
        <span>
          Matriz de permisos efectivos (<strong>{effectiveCount}/{ADMIN_PERMISSIONS.length}</strong>). Un permiso marcado en <strong>Denegar</strong> prevalece sobre el rol <em>{role.name}</em>.
        </span>
      </div>

      <div className="flex items-center justify-between gap-2.5">
        <span className="font-body text-[12.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {overridesCount.total === 0
            ? 'Sin excepciones individuales'
            : `${overridesCount.allow} permitido · ${overridesCount.deny} denegado`}
        </span>
        {canManage && overridesCount.total > 0 && (
          <button
            type="button"
            onClick={() => onResetOverrides(member.id)}
            className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-[13px] font-semibold hover:border-light-primary hover:text-light-primary dark:hover:border-dark-primary dark:hover:text-dark-primary cursor-pointer"
          >
            Restablecer al rol
          </button>
        )}
      </div>

      <div>
        {ADMIN_MODULES.map((mod, mIdx) => {
          const modPerms = ADMIN_PERMISSIONS.filter((p) => p.module === mod.code);
          return (
            <div
              key={mod.code}
              className={mIdx > 0 ? 'border-t border-light-outline-variant dark:border-dark-outline-variant pt-1' : ''}
            >
              <div className="py-2 flex items-center justify-between">
                <span className="font-headline text-[13.5px] font-bold text-light-on-surface dark:text-dark-on-surface">
                  {mod.name}
                </span>
                <span className="font-mono text-[11.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {modPerms.length} permisos
                </span>
              </div>

              {modPerms.map((perm) => {
                const roleHas = role.permissions.includes(perm.code);
                const stateVal = member.overrides?.[perm.code] || 'inherited';
                const statusClass =
                  stateVal === 'allow'
                    ? 'bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container'
                    : stateVal === 'deny'
                      ? 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container'
                      : roleHas
                        ? 'bg-light-secondary-container text-light-on-surface dark:bg-dark-secondary-container dark:text-dark-on-primary-container'
                        : 'bg-light-surface-container text-light-on-surface-variant dark:bg-dark-surface-container-high dark:text-dark-on-surface-variant';
                const statusLabel =
                  stateVal === 'allow'
                    ? 'Permitido'
                    : stateVal === 'deny'
                      ? 'Denegado'
                      : roleHas
                        ? 'Rol: Sí'
                        : 'Rol: No';

                return (
                  <div
                    key={perm.code}
                    className="py-2.5 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="min-w-0">
                        <p className="font-body text-[13.5px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                          {perm.name}
                        </p>
                        <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {perm.code}
                        </p>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full font-label text-[12px] font-semibold shrink-0 ${statusClass}`}>
                        {statusLabel}
                      </span>
                    </div>

                    {canManage && (
                      <div
                        role="group"
                        aria-label={perm.name}
                        className="grid grid-cols-3 gap-1 p-1 rounded-md bg-light-surface-container dark:bg-dark-surface-container"
                      >
                        {[
                          { val: 'inherited', label: `Heredado (${roleHas ? 'Sí' : 'No'})` },
                          { val: 'allow', label: 'Permitir' },
                          { val: 'deny', label: 'Denegar' },
                        ].map((opt) => {
                          const isActive = stateVal === opt.val;
                          let activeStyle = 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface';
                          if (isActive && opt.val === 'inherited') {
                            activeStyle = 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface shadow-[var(--shadow-segmented-active-light)] dark:shadow-[var(--shadow-segmented-active-dark)]';
                          } else if (isActive && opt.val === 'allow') {
                            activeStyle = 'bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container';
                          } else if (isActive && opt.val === 'deny') {
                            activeStyle = 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container';
                          }
                          return (
                            <button
                              key={opt.val}
                              type="button"
                              onClick={() => onSetOverride(member.id, perm.code, opt.val)}
                              className={`min-h-[36px] px-1.5 rounded-[9px] font-label text-[12px] font-semibold cursor-pointer transition-colors duration-state-change whitespace-nowrap ${activeStyle}`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </AdminDrawer>
  );
}

/**
 * Slide-over drawer for inviting/adding a new team member to the business.
 */
export function InviteMemberDrawer({ roles, onInvite, onClose }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [roleSlug, setRoleSlug] = useState('cashier');
  const [error, setError] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!name.trim() || !email.trim()) {
      setError('Completa el nombre y el correo electrónico.');
      return;
    }
    setError('');
    onInvite({ name: name.trim(), email: email.trim(), roleSlug });
  };

  return (
    <AdminDrawer
      title="Invitar miembro"
      subtitle="Se agregará al negocio activo con los permisos del rol seleccionado."
      onClose={onClose}
      footer={
        <>
          <span />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-[13.5px] font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="admin-invite-form"
              className="min-h-[44px] px-4 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[13.5px] font-semibold cursor-pointer"
            >
              Agregar miembro
            </button>
          </div>
        </>
      }
    >
      <form id="admin-invite-form" onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="inv-name" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Nombre completo
          </label>
          <input
            id="inv-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej. Sofía Hernández"
            className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] placeholder:text-light-outline focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="inv-email" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Correo electrónico
          </label>
          <input
            id="inv-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="sofia@ejemplo.com"
            className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] placeholder:text-light-outline focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="inv-role" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Rol inicial
          </label>
          <select
            id="inv-role"
            value={roleSlug}
            onChange={(e) => setRoleSlug(e.target.value)}
            className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
          >
            {roles.map((r) => (
              <option key={r.slug} value={r.slug}>
                {r.name} — {r.description}
              </option>
            ))}
          </select>
        </div>
        {error && (
          <div role="alert" className="px-3.5 py-2.5 rounded-md bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container font-body text-[13px] font-semibold">
            {error}
          </div>
        )}
      </form>

      <div className="px-3.5 py-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-primary-tint dark:bg-dark-primary-tint flex items-start gap-2.5 font-body text-[12.5px] text-light-on-surface dark:text-dark-on-surface">
        <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary mt-0.5 shrink-0" aria-hidden="true">
          mail
        </span>
        <span>
          En producción se enviará un enlace de activación usando el servicio de correo y tokens de verificación.
        </span>
      </div>
    </AdminDrawer>
  );
}

/**
 * Slide-over drawer for inspecting system roles or creating/editing custom tenant roles.
 */
export function RoleDrawer({ role, canManage, onSave, onClose }) {
  const isNew = !role;
  const current = role || {
    slug: 'new',
    name: '',
    description: '',
    isSystem: false,
    permissions: ['pos.invoice', 'products.view'],
  };
  const canEdit = canManage && (isNew || !current.isSystem);

  const [name, setName] = useState(current.name);
  const [description, setDescription] = useState(current.description);
  const [selectedPerms, setSelectedPerms] = useState(() => new Set(current.permissions));
  const [error, setError] = useState('');

  const togglePerm = (code) => {
    if (!canEdit) return;
    setSelectedPerms((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!canEdit) return;
    if (!name.trim()) {
      setError('Ingresa un nombre para el rol.');
      return;
    }
    setError('');
    onSave({
      slug: isNew ? null : current.slug,
      name: name.trim(),
      description: description.trim() || 'Rol personalizado',
      permissions: Array.from(selectedPerms),
    });
  };

  return (
    <AdminDrawer
      title={isNew ? 'Nuevo rol personalizado' : current.name}
      subtitle={
        isNew
          ? 'Define una plantilla reutilizable de permisos para este negocio.'
          : current.isSystem
            ? 'Rol de sistema (solo lectura).'
            : 'Rol personalizado del negocio.'
      }
      onClose={onClose}
      footer={
        <>
          <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {selectedPerms.size} / {ADMIN_PERMISSIONS.length} permisos
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-[13.5px] font-semibold cursor-pointer"
            >
              Cerrar
            </button>
            {canEdit && (
              <button
                type="submit"
                form="admin-role-form"
                className="min-h-[44px] px-4 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[13.5px] font-semibold cursor-pointer"
              >
                {isNew ? 'Crear rol' : 'Guardar rol'}
              </button>
            )}
          </div>
        </>
      }
    >
      <form id="admin-role-form" onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="rf-name" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Nombre del rol
          </label>
          <input
            id="rf-name"
            disabled={!canEdit}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej. Encargado de turno"
            className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] disabled:bg-light-surface-container-low dark:disabled:bg-dark-surface-container disabled:cursor-not-allowed focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="rf-desc" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Descripción
          </label>
          <input
            id="rf-desc"
            disabled={!canEdit}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Alcance breve del rol"
            className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] disabled:bg-light-surface-container-low dark:disabled:bg-dark-surface-container disabled:cursor-not-allowed focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
          />
        </div>

        {error && (
          <div role="alert" className="px-3.5 py-2.5 rounded-md bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container font-body text-[13px] font-semibold">
            {error}
          </div>
        )}

        <div>
          {ADMIN_MODULES.map((mod, mIdx) => {
            const modPerms = ADMIN_PERMISSIONS.filter((p) => p.module === mod.code);
            return (
              <div
                key={mod.code}
                className={mIdx > 0 ? 'border-t border-light-outline-variant dark:border-dark-outline-variant pt-1' : ''}
              >
                <div className="py-2 font-headline text-[13.5px] font-bold text-light-on-surface dark:text-dark-on-surface">
                  {mod.name}
                </div>
                {modPerms.map((perm) => (
                  <label
                    key={perm.code}
                    className={`min-h-[44px] px-2 py-1.5 rounded-md flex items-center gap-2.5 ${
                      canEdit
                        ? 'cursor-pointer hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
                        : 'opacity-80 cursor-default'
                    }`}
                  >
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={selectedPerms.has(perm.code)}
                      onChange={() => togglePerm(perm.code)}
                      className="w-[18px] h-[18px] accent-light-primary dark:accent-dark-primary shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-body text-[13.5px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                        {perm.name}
                      </p>
                      <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {perm.code}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            );
          })}
        </div>
      </form>
    </AdminDrawer>
  );
}
