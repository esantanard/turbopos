import { useTheme } from '../hooks/useTheme.js';

/**
 * Accessible theme toggle button switching between light and dark POS themes.
 */
export default function ThemeToggle({ className = '', iconOnly = false }) {
  const { isDark, toggleTheme } = useTheme();
  const label = isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
  const sizeClasses = iconOnly
    ? 'w-[44px] h-[44px]'
    : 'gap-gutter-sm min-h-[44px] px-gutter-md py-gutter-sm';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={isDark}
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center ${sizeClasses} rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 dark:border-dark-outline-variant dark:bg-dark-surface-container-low dark:text-dark-on-surface dark:hover:bg-dark-surface-container-high dark:focus-visible:ring-dark-primary dark:focus-visible:ring-offset-dark-surface active:scale-[0.98] cursor-pointer ${className}`.trim()}
    >
      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
        {isDark ? 'light_mode' : 'dark_mode'}
      </span>
      {!iconOnly && (
        <span className="hidden sm:inline">{isDark ? 'Modo claro' : 'Modo oscuro'}</span>
      )}
    </button>
  );
}
