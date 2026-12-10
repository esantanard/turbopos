import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';

/**
 * User profile dropdown menu for the POS header showing session info and auth actions.
 */
export default function UserMenu() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const menuRef = useRef(null);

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

  const handleLogin = () => {
    setIsOpen(false);
    navigate('/auth/login');
  };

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
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label="Menú de usuario"
        title={user ? `${user.name} (${user.email})` : 'Menú de usuario'}
        className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 dark:border-dark-outline-variant dark:bg-dark-surface-container-low dark:text-dark-on-surface dark:hover:bg-dark-surface-container-high dark:focus-visible:ring-dark-primary dark:focus-visible:ring-offset-dark-surface active:scale-[0.98] cursor-pointer"
      >
        <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
          account_circle
        </span>
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="Opciones de sesión"
          className="absolute right-0 mt-gutter-xs w-64 rounded-md border border-light-outline-variant bg-light-surface-container-lowest dark:border-dark-outline-variant dark:bg-dark-surface-container-low shadow-lg z-30 overflow-hidden"
        >
          <div className="px-gutter-md py-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-gutter-sm">
            <div className="w-9 h-9 rounded-full bg-light-secondary-container text-light-on-secondary-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                person
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
                {user?.name || 'Sin sesión activa'}
              </p>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                {user?.email || 'Inicia sesión para continuar'}
              </p>
            </div>
          </div>

          <div className="p-gutter-xs flex flex-col gap-gutter-xs">
            <button
              type="button"
              role="menuitem"
              onClick={handleLogin}
              className="w-full flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm rounded-sm font-label text-label-lg text-light-on-surface hover:bg-light-surface-container-low dark:text-dark-on-surface dark:hover:bg-dark-surface-container-high transition-colors duration-state-change ease-state-change cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                login
              </span>
              <span>Iniciar sesión</span>
            </button>

            <button
              type="button"
              role="menuitem"
              disabled={!isAuthenticated || isLoggingOut}
              onClick={handleLogout}
              className="w-full flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm rounded-sm font-label text-label-lg text-light-error hover:bg-light-error-container/60 dark:text-dark-error dark:hover:bg-dark-error-container/40 transition-colors duration-state-change ease-state-change cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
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
