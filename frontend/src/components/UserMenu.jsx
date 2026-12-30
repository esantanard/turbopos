import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { formatRoleName, getInitials } from '../data/adminData.js';
import { useAuth } from '../hooks/useAuth.js';

/**
 * Circular avatar button (#user-btn) and session dropdown menu for TurboPOS POS & Admin headers.
 */
export default function UserMenu({
  mode = 'pos',
  shiftClosed = false,
  registerLabel = 'Caja 01',
  tenantName,
  onAddCompany,
}) {
  const { user, primaryRole, isOwner, hasAdminAccess, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const menuRef = useRef(null);

  const initials = getInitials(user?.name);
  const roleLabel = formatRoleName(primaryRole || user?.role);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const handleLogout = async () => {
    if (!isAuthenticated || isLoggingOut) return;

    setIsLoggingOut(true);
    try {
      await logout();
      setIsOpen(false);
      navigate('/auth/login', { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        id="user-btn"
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={user?.name ? `Sesión de ${user.name}` : 'Menú de usuario'}
        title={user ? `${user.name} (${user.email})` : 'Menú de usuario'}
        className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-full border border-light-outline-variant bg-light-secondary-container text-light-on-surface font-headline text-[13px] font-extrabold tracking-tight transition-colors duration-state-change ease-state-change hover:border-light-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 dark:border-dark-outline-variant dark:bg-dark-secondary-container dark:text-dark-on-primary-container dark:hover:border-dark-primary dark:focus-visible:ring-dark-primary dark:focus-visible:ring-offset-dark-surface active:scale-[0.98] cursor-pointer shrink-0"
      >
        {initials ? (
          <span>{initials}</span>
        ) : (
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            account_circle
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="Opciones de sesión"
          className="absolute right-0 mt-gutter-xs w-72 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest dark:border-dark-outline-variant dark:bg-dark-surface-container-low shadow-[var(--shadow-overlay-light)] dark:shadow-[var(--shadow-overlay-dark)] z-40 overflow-hidden animate-pop-in origin-top-right"
        >
          {/* Header block: avatar, name, email */}
          <div className="px-gutter-md py-3.5 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-light-secondary-container text-light-on-surface dark:bg-dark-secondary-container dark:text-dark-on-primary-container font-headline text-[14px] font-extrabold flex items-center justify-center shrink-0">
              {initials ? (
                <span>{initials}</span>
              ) : (
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  person
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-headline text-[14.5px] font-bold text-light-on-surface dark:text-dark-on-surface truncate leading-tight">
                {user?.name || 'Cajero activo'}
              </p>
              <p className="font-body text-[12.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate mt-0.5">
                {user?.email || 'Sin correo registrado'}
              </p>
            </div>
          </div>

          {/* Session details (hairline-separated, no nested cards) */}
          <dl className="px-gutter-md py-2.5 border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2 text-[12.5px]">
            {tenantName && (
              <div className="flex items-center justify-between gap-3">
                <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Negocio
                </dt>
                <dd className="font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                  {tenantName}
                </dd>
              </div>
            )}

            <div className="flex items-center justify-between gap-3">
              <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Caja y turno
              </dt>
              <dd className="inline-flex items-center gap-1.5 font-semibold text-light-on-surface dark:text-dark-on-surface">
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full ${
                    shiftClosed ? 'bg-warning' : 'bg-success'
                  }`}
                />
                <span>
                  {registerLabel} · {shiftClosed ? 'Turno cerrado' : 'Turno abierto'}
                </span>
              </dd>
            </div>

            <div className="flex items-center justify-between gap-3">
              <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Rol
              </dt>
              <dd className="font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                {roleLabel}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-3">
              <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Sesión
              </dt>
              <dd className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isAuthenticated ? 'Autenticada' : 'Sin sesión'}
              </dd>
            </div>
          </dl>

          {/* Footer actions */}
          <div className="p-2 flex flex-col gap-1">
            {mode === 'pos' && hasAdminAccess && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsOpen(false);
                  navigate('/app/admin');
                }}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg text-light-on-surface dark:text-dark-on-surface hover:border-light-primary hover:bg-light-primary-tint hover:text-light-primary dark:hover:border-dark-primary dark:hover:bg-dark-primary-tint dark:hover:text-dark-primary transition-colors duration-state-change ease-state-change cursor-pointer"
              >
                <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                  admin_panel_settings
                </span>
                <span>Ir a administración</span>
              </button>
            )}

            {mode === 'admin' && isOwner && onAddCompany && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsOpen(false);
                  onAddCompany();
                }}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg text-light-on-surface dark:text-dark-on-surface hover:border-light-primary hover:bg-light-primary-tint hover:text-light-primary dark:hover:border-dark-primary dark:hover:bg-dark-primary-tint dark:hover:text-dark-primary transition-colors duration-state-change ease-state-change cursor-pointer"
              >
                <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                  add_business
                </span>
                <span>Agregar empresa</span>
              </button>
            )}

            {mode === 'admin' && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsOpen(false);
                  navigate('/app/pos');
                }}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg text-light-on-surface dark:text-dark-on-surface hover:border-light-primary hover:bg-light-primary-tint hover:text-light-primary dark:hover:border-dark-primary dark:hover:bg-dark-primary-tint dark:hover:text-dark-primary transition-colors duration-state-change ease-state-change cursor-pointer"
              >
                <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                  point_of_sale
                </span>
                <span>Ir a punto de venta</span>
              </button>
            )}

            <button
              type="button"
              role="menuitem"
              disabled={!isAuthenticated || isLoggingOut}
              onClick={handleLogout}
              className="w-full min-h-[44px] flex items-center justify-center gap-2 px-3 rounded-md font-label text-label-lg text-light-error hover:bg-light-error-container/70 dark:text-dark-error dark:hover:bg-dark-error-container/60 transition-colors duration-state-change ease-state-change cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                logout
              </span>
              <span>{isLoggingOut ? 'Cerrando sesión...' : 'Cerrar sesión'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
