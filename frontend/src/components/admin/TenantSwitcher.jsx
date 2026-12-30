import { useEffect, useRef, useState } from 'react';

/**
 * Sidebar active-tenant display. For owners, renders a switcher trigger opening
 * a fixed-position popover (never clipped by sidebar overflow) to switch businesses
 * or launch the "Agregar empresa" flow.
 */
export default function TenantSwitcher({
  tenants,
  activeTenant,
  isOwner,
  collapsed,
  onSwitchTenant,
  onAddCompany,
}) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 72, left: 12 });
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handleClickOutside = (event) => {
      if (
        popoverRef.current?.contains(event.target) ||
        triggerRef.current?.contains(event.target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  if (collapsed || !activeTenant) return null;

  const isMenuOpen = open && isOwner;

  const handleToggle = () => {
    if (!isOwner) return;
    if (!open && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const top = Math.max(12, Math.min(rect.bottom + 6, window.innerHeight - 360));
      const left = Math.max(12, Math.min(rect.left, window.innerWidth - 300));
      setPosition({ top, left });
    }
    setOpen((prev) => !prev);
  };

  if (!isOwner) {
    return (
      <div className="px-3.5 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1 shrink-0">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <span className="font-body text-[13px] font-bold text-light-on-surface dark:text-dark-on-surface truncate">
            {activeTenant.name}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-surface dark:bg-dark-secondary-container dark:text-dark-on-primary-container font-label text-[11px] font-semibold capitalize shrink-0">
            {activeTenant.plan}
          </span>
        </div>
        <span className="font-mono text-[11.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
          {activeTenant.taxId ? `RNC ${activeTenant.taxId}` : 'Sin RNC registrado'}
        </span>
      </div>
    );
  }

  return (
    <div className="px-2.5 py-2 border-b border-light-outline-variant dark:border-dark-outline-variant shrink-0">
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        aria-haspopup="menu"
        aria-expanded={isMenuOpen}
        title="Cambiar o agregar empresa"
        className={`w-full min-h-[48px] px-2.5 py-2 rounded-md border text-left flex items-center justify-between gap-2 cursor-pointer transition-colors duration-state-change ${
          isMenuOpen
            ? 'bg-light-surface-container-lowest border-light-primary dark:bg-dark-surface-container-low dark:border-dark-primary'
            : 'bg-transparent border-transparent hover:bg-light-surface-container hover:border-light-outline-variant dark:hover:bg-dark-surface-container-high dark:hover:border-dark-outline-variant'
        }`}
      >
        <div className="flex flex-col gap-0.5 min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <span className="font-body text-[13px] font-bold text-light-on-surface dark:text-dark-on-surface truncate">
              {activeTenant.name}
            </span>
            <span className="px-1.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-surface dark:bg-dark-secondary-container dark:text-dark-on-primary-container font-label text-[10.5px] font-semibold capitalize shrink-0">
              {activeTenant.plan}
            </span>
          </div>
          <span className="font-mono text-[11.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
            {activeTenant.taxId ? `RNC ${activeTenant.taxId}` : 'Sin RNC registrado'}
          </span>
        </div>
        <span
          className="material-symbols-outlined text-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0"
          aria-hidden="true"
        >
          unfold_more
        </span>
      </button>

      {isMenuOpen && (
        <div
          ref={popoverRef}
          role="menu"
          aria-label="Mis empresas"
          style={{ top: `${position.top}px`, left: `${position.left}px` }}
          className="fixed z-50 w-[288px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low shadow-[var(--shadow-overlay-light)] dark:shadow-[var(--shadow-overlay-dark)] overflow-hidden animate-pop-in origin-top-left"
        >
          <div className="px-3.5 py-2.5 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span>Mis empresas</span>
            <span className="font-mono">{tenants.length}</span>
          </div>

          <div className="max-h-[260px] p-1.5 flex flex-col gap-0.5 scroll-area">
            {tenants.map((t) => {
              const isActive = t.id === activeTenant.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isActive}
                  onClick={() => {
                    setOpen(false);
                    onSwitchTenant(t.id);
                  }}
                  className={`w-full min-h-[48px] px-2.5 py-2 rounded-md flex items-center justify-between gap-2.5 text-left cursor-pointer transition-colors duration-state-change ${
                    isActive
                      ? 'bg-light-primary-tint dark:bg-dark-primary-tint'
                      : 'hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high'
                  }`}
                >
                  <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <span className="font-body text-[13px] font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                        {t.name}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full font-label text-[10.5px] font-semibold capitalize shrink-0 ${
                          t.status === 'trial'
                            ? 'bg-warning-container text-on-warning-container dark:bg-dark-warning-container dark:text-dark-on-warning-container'
                            : 'bg-light-surface-container text-light-on-surface-variant dark:bg-dark-surface-container-high dark:text-dark-on-surface-variant'
                        }`}
                      >
                        {t.status === 'trial' ? 'Prueba' : t.plan}
                      </span>
                    </div>
                    <span className="font-mono text-[11.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {t.taxId ? `RNC ${t.taxId}` : 'Sin RNC'}
                    </span>
                  </div>
                  {isActive && (
                    <span
                      className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary shrink-0"
                      aria-hidden="true"
                    >
                      check
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="p-2 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onAddCompany();
              }}
              className="w-full min-h-[44px] px-3 rounded-md bg-light-primary text-light-on-primary hover:bg-light-primary-container dark:bg-dark-primary dark:text-dark-on-primary font-label text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                add_business
              </span>
              <span>Agregar empresa</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
