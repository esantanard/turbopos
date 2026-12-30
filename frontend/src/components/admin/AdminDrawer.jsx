import { useEffect } from 'react';

/**
 * Reusable right-side slide-over drawer for TurboPOS Admin workflows.
 * Supports optional header leading slot, sub-tabs bar, scrollable body, and sticky footer.
 */
export default function AdminDrawer({
  title,
  subtitle,
  leading = null,
  tabs = null,
  footer = null,
  onClose,
  titleClassName = '',
  children,
}) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-drawer-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex justify-end bg-light-scrim dark:bg-dark-scrim"
    >
      <div className="w-full max-w-[500px] h-dvh bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-l border-light-outline-variant dark:border-dark-outline-variant shadow-[var(--shadow-overlay-light)] dark:shadow-[var(--shadow-overlay-dark)] flex flex-col animate-slide-left">
        <div className="px-5 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {leading}
            <div className="min-w-0">
              <h2
                id="admin-drawer-title"
                className={`font-headline text-[18px] font-extrabold leading-snug tracking-tight text-light-on-surface dark:text-dark-on-surface truncate ${titleClassName}`}
              >
                {title}
              </h2>
              {subtitle && (
                <p className="mt-0.5 font-body text-[12.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel"
            className="w-[44px] h-[44px] rounded-md text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container-high dark:hover:text-dark-on-surface inline-flex items-center justify-center cursor-pointer shrink-0 transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {tabs && (
          <div className="px-5 pt-2 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-5 shrink-0 overflow-x-auto no-scrollbar">
            {tabs}
          </div>
        )}

        <div className="flex-1 min-h-0 px-5 py-4 flex flex-col gap-4 scroll-area">
          {children}
        </div>

        {footer && (
          <div className="px-5 py-3 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-between gap-2.5 flex-wrap shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
