import { getPasswordChecks } from '../utils/authValidation.js';

/**
 * Live password requirements checklist aligned 1:1 with backend AuthValidator rules.
 */
export default function PasswordChecklist({ password, visible = true }) {
  if (!visible) return null;

  const checks = getPasswordChecks(password);

  return (
    <div
      aria-live="polite"
      className="rounded-md border border-light-outline-variant bg-light-surface-container-low dark:border-dark-outline-variant dark:bg-dark-surface-container px-3 py-2.5 animate-fade-slide-in"
    >
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1.5">
        {checks.map((item) => (
          <li
            key={item.id}
            className={`flex items-center gap-1.5 font-label text-label-sm transition-colors duration-state-change ease-state-change ${
              item.met
                ? 'text-success dark:text-dark-on-success-container'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            <span
              className={`material-symbols-outlined text-[16px] shrink-0 ${
                item.met ? 'filled' : ''
              }`}
              aria-hidden="true"
            >
              {item.met ? 'check_circle' : 'radio_button_unchecked'}
            </span>
            <span>{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
