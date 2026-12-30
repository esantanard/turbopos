import { useState } from 'react';
import { useOutletContext } from 'react-router';
import {
  ADMIN_PERMISSIONS,
  countOverrides,
  getEffectivePermissions,
  getInitials,
  getRoleBySlug,
} from '../../data/adminData.js';

/**
 * Team members, roles, and granular permission overrides section (/app/admin/equipo).
 */
export default function TeamSection() {
  const {
    members,
    roles,
    can,
    currentUserEmail,
    onOpenMember,
    onOpenInvite,
    onOpenRole,
  } = useOutletContext();

  const [tab, setTab] = useState('miembros');
  const [search, setSearch] = useState('');
  const canManage = can('users.manage');

  const query = search.trim().toLowerCase();
  const filteredMembers = members.filter((m) => {
    if (!query) return true;
    const role = getRoleBySlug(roles, m.roleSlug);
    return `${m.name} ${m.email} ${role.name}`.toLowerCase().includes(query);
  });

  return (
    <div className="max-w-[1440px] mx-auto flex flex-col gap-4 animate-fade-slide-in">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div
          role="tablist"
          aria-label="Gestión de equipo"
          className="inline-flex items-center gap-1 p-1 rounded-md bg-light-surface-container dark:bg-dark-surface-container"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'miembros'}
            onClick={() => setTab('miembros')}
            className={`min-h-[40px] px-3.5 rounded-[9px] font-label text-[13.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors duration-state-change ${
              tab === 'miembros'
                ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface shadow-[var(--shadow-segmented-active-light)] dark:shadow-[var(--shadow-segmented-active-dark)]'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">group</span>
            <span>Miembros ({members.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === 'roles'}
            onClick={() => setTab('roles')}
            className={`min-h-[40px] px-3.5 rounded-[9px] font-label text-[13.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors duration-state-change ${
              tab === 'roles'
                ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface shadow-[var(--shadow-segmented-active-light)] dark:shadow-[var(--shadow-segmented-active-dark)]'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">admin_panel_settings</span>
            <span>Roles y plantillas ({roles.length})</span>
          </button>
        </div>

        {tab === 'miembros' && canManage && (
          <button
            type="button"
            onClick={onOpenInvite}
            className="min-h-[44px] px-4 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[13.5px] font-semibold inline-flex items-center gap-2 hover:bg-light-primary-container cursor-pointer transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">person_add</span>
            <span>Invitar miembro</span>
          </button>
        )}

        {tab === 'roles' && canManage && (
          <button
            type="button"
            onClick={() => onOpenRole('new')}
            className="min-h-[44px] px-4 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[13.5px] font-semibold inline-flex items-center gap-2 hover:bg-light-primary-container cursor-pointer transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">add</span>
            <span>Nuevo rol</span>
          </button>
        )}
      </div>

      {tab === 'miembros' ? (
        <>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative flex items-center flex-1 min-w-[240px] max-w-[340px]">
              <span
                className="material-symbols-outlined text-[20px] text-light-outline dark:text-dark-outline absolute left-3 pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                data-admin-search="true"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar miembro por nombre, correo o rol..."
                className="w-full min-h-[44px] pl-10 pr-3.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
              />
            </div>

            <div className="flex-1 min-w-[260px] px-3.5 py-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-primary-tint dark:bg-dark-primary-tint flex items-start gap-2.5 font-body text-[12.5px] text-light-on-surface dark:text-dark-on-surface">
              <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary shrink-0 mt-0.5" aria-hidden="true">
                verified_user
              </span>
              <span>
                Toca un miembro para editar su rol o configurar excepciones individuales (<strong>Permitir</strong> / <strong>Denegar</strong>). Un permiso denegado siempre prevalece sobre el rol base.
              </span>
            </div>
          </div>

          <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-hidden">
            <div className="w-full overflow-x-auto">
              <table className="w-full border-collapse min-w-[680px]">
                <thead>
                  <tr className="bg-light-surface-container-low dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant text-left">
                    <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Colaborador</th>
                    <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Rol base</th>
                    <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Excepciones de permisos</th>
                    <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Efectivos</th>
                    <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMembers.map((m) => {
                    const role = getRoleBySlug(roles, m.roleSlug);
                    const overrides = countOverrides(m);
                    const effectiveCount = getEffectivePermissions(m, roles).size;
                    const isCurrentUser =
                      Boolean(currentUserEmail) &&
                      m.email.toLowerCase() === currentUserEmail.toLowerCase();

                    return (
                      <tr
                        key={m.id}
                        onClick={() => onOpenMember(m.id)}
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onOpenMember(m.id);
                          }
                        }}
                        className="border-b last:border-b-0 border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-primary-tint dark:hover:bg-dark-primary-tint cursor-pointer transition-colors duration-state-change"
                      >
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-[38px] h-[38px] rounded-full bg-light-secondary-container text-light-on-surface dark:bg-dark-secondary-container dark:text-dark-on-primary-container font-headline text-[12.5px] font-extrabold inline-flex items-center justify-center shrink-0">
                              {getInitials(m.name)}
                            </div>
                            <div className="min-w-0">
                              <p className="font-body text-[13.5px] font-bold text-light-on-surface dark:text-dark-on-surface flex items-center gap-1.5 flex-wrap">
                                <span>{m.name}</span>
                                {isCurrentUser && (
                                  <span className="px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-surface dark:bg-dark-secondary-container dark:text-dark-on-primary-container font-label text-[11px] font-semibold">
                                    Tú
                                  </span>
                                )}
                              </p>
                              <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                                {m.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <span className="px-2.5 py-0.5 rounded-full bg-light-surface-container text-light-on-surface-variant dark:bg-dark-surface-container-high dark:text-dark-on-surface-variant font-label text-[12px] font-semibold">
                            {role.name}
                          </span>
                        </td>
                        <td className="px-4 py-2.5">
                          {overrides.total === 0 ? (
                            <span className="font-body text-[12.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              Hereda del rol
                            </span>
                          ) : (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {overrides.allow > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container font-label text-[11.5px] font-semibold">
                                  +{overrides.allow} permitido
                                </span>
                              )}
                              {overrides.deny > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container font-label text-[11.5px] font-semibold">
                                  −{overrides.deny} denegado
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                          {effectiveCount} / {ADMIN_PERMISSIONS.length}
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-label text-[12px] font-semibold ${
                              m.status === 'active'
                                ? 'bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container'
                                : 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container'
                            }`}
                          >
                            {m.status === 'active' ? 'Activo' : 'Suspendido'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-hidden">
          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse min-w-[660px]">
              <thead>
                <tr className="bg-light-surface-container-low dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant text-left">
                  <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Rol</th>
                  <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Descripción</th>
                  <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Origen</th>
                  <th className="px-4 py-2.5 text-right font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Permisos</th>
                  <th className="px-4 py-2.5 text-right font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Miembros</th>
                </tr>
              </thead>
              <tbody>
                {roles.map((r) => {
                  const memberCount = members.filter((m) => m.roleSlug === r.slug).length;
                  return (
                    <tr
                      key={r.slug}
                      onClick={() => onOpenRole(r.slug)}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onOpenRole(r.slug);
                        }
                      }}
                      className="border-b last:border-b-0 border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-primary-tint dark:hover:bg-dark-primary-tint cursor-pointer transition-colors duration-state-change"
                    >
                      <td className="px-4 py-3 font-body text-[13.5px] font-bold text-light-on-surface dark:text-dark-on-surface">
                        {r.name}
                      </td>
                      <td className="px-4 py-3 font-body text-[13.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {r.description}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-label text-[12px] font-semibold ${
                            r.isSystem
                              ? 'bg-light-surface-container text-light-on-surface-variant dark:bg-dark-surface-container-high dark:text-dark-on-surface-variant'
                              : 'bg-light-secondary-container text-light-on-surface dark:bg-dark-secondary-container dark:text-dark-on-primary-container'
                          }`}
                        >
                          {r.isSystem ? 'Sistema' : 'Personalizado'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                        {r.permissions.length} / {ADMIN_PERMISSIONS.length}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                        {memberCount}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
