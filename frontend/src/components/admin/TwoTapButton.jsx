import { useEffect, useRef, useState } from 'react';

/**
 * Inline two-tap destructive button that arms in crimson for 3.5 seconds before executing.
 */
export default function TwoTapButton({
  label,
  armedLabel,
  onConfirm,
  disabled = false,
  icon = null,
  className = '',
}) {
  const [armed, setArmed] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleClick = () => {
    if (disabled) return;
    if (!armed) {
      setArmed(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setArmed(false), 3500);
      return;
    }
    if (timerRef.current) clearTimeout(timerRef.current);
    setArmed(false);
    onConfirm();
  };

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={handleClick}
      className={`${
        armed
          ? 'min-h-[44px] px-4 rounded-md border border-light-tertiary-container bg-light-tertiary-container text-white font-label text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors duration-state-change whitespace-nowrap'
          : 'min-h-[44px] px-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-transparent text-light-error dark:text-dark-error hover:bg-light-error-container hover:border-light-error hover:text-light-on-error-container dark:hover:bg-dark-error-container dark:hover:border-dark-error dark:hover:text-dark-on-error-container font-label text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors duration-state-change whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed'
      } ${className}`}
    >
      {icon && (
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          {icon}
        </span>
      )}
      <span>{armed ? armedLabel : label}</span>
    </button>
  );
}
