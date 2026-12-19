/**
 * Brand logo header for HidraMax POS used across authentication views.
 */
export default function Logo({
  title = 'TurboPOS',
  subtitle = 'Control de mostrador y punto de venta',
  className = '',
}) {
  return (
    <header
      className={`flex flex-col items-center gap-gutter-sm text-center ${className}`.trim()}
    >
      <div className="w-12 h-12 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary-container dark:text-dark-on-primary-container flex items-center justify-center transition-colors duration-state-change ease-state-change">
        <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
          local_drink
        </span>
      </div>
      <div className="flex flex-col gap-gutter-xs">
        <span className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
          {title}
        </span>
        {subtitle && (
          <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {subtitle}
          </span>
        )}
      </div>
    </header>
  );
}
