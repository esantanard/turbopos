import { useEffect, useState } from 'react';
import { formatCurrencyShort } from '../../data/posCatalog.js';

const NUMPAD_KEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3', 'C', '0', 'BS'];

/**
 * Tactile popover numeric keypad for keyboardless tablet entry
 * (cart quantities, cash received, denomination counts, and direct cash totals).
 */
export default function TactileNumpad({ context, onApply, onClose }) {
  const [buffer, setBuffer] = useState(() =>
    context?.initialValue !== undefined && context?.initialValue !== null
      ? String(context.initialValue)
      : '',
  );

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'Enter') {
        const value = Math.max(0, parseInt(buffer || '0', 10));
        onApply(value);
      } else if (/^\d$/.test(event.key)) {
        setBuffer((prev) => {
          if (prev === '0') return event.key;
          return prev.length < 7 ? prev + event.key : prev;
        });
      } else if (event.key === 'Backspace') {
        setBuffer((prev) => prev.slice(0, -1));
      }
    };

    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [buffer, onApply, onClose]);

  const handlePress = (key) => {
    if (key === 'C') {
      setBuffer('');
      return;
    }
    if (key === 'BS') {
      setBuffer((prev) => prev.slice(0, -1));
      return;
    }
    setBuffer((prev) => {
      if (prev === '0') return key;
      return prev.length < 7 ? prev + key : prev;
    });
  };

  const rawValue = buffer || '0';
  const displayValue = context?.isCurrency
    ? formatCurrencyShort(Number(rawValue))
    : rawValue;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="numpad-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#101820]/36 dark:bg-black/55"
    >
      <div className="w-full max-w-[320px] rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-[0_12px_32px_rgba(15,38,56,0.16)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.55)] p-4 flex flex-col gap-3 animate-pop-in">
        <div className="flex items-center justify-between gap-2">
          <h3
            id="numpad-title"
            className="font-headline text-[16px] font-extrabold text-light-on-surface dark:text-dark-on-surface truncate"
          >
            {context?.title || 'Ingresar cantidad'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar teclado numérico"
            className="w-[44px] h-[44px] rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface inline-flex items-center justify-center hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors duration-state-change cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="min-h-[58px] px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border-[1.5px] border-light-primary dark:border-dark-primary flex items-center justify-between gap-2">
          <span className="font-body text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {context?.hint || ''}
          </span>
          <span className="font-mono text-[28px] font-bold leading-none text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {displayValue}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {NUMPAD_KEYS.map((key) => {
            const isAction = key === 'C' || key === 'BS';
            return (
              <button
                key={key}
                type="button"
                onClick={() => handlePress(key)}
                aria-label={key === 'BS' ? 'Borrar dígito' : key === 'C' ? 'Limpiar' : key}
                className={
                  isAction
                    ? 'min-h-[52px] rounded-md bg-light-secondary-container text-light-on-surface dark:bg-dark-secondary-container dark:text-dark-on-primary-container font-body text-[14px] font-semibold inline-flex items-center justify-center active:scale-[0.96] transition-transform duration-state-change cursor-pointer'
                    : 'min-h-[52px] rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-headline text-[20px] font-bold inline-flex items-center justify-center hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high active:scale-[0.96] transition-colors duration-state-change cursor-pointer'
                }
              >
                {key === 'BS' ? (
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    backspace
                  </span>
                ) : key === 'C' ? (
                  'Limpiar'
                ) : (
                  key
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onApply(Math.max(0, parseInt(buffer || '0', 10)))}
          className="w-full min-h-[50px] rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-headline text-[15px] font-extrabold inline-flex items-center justify-center hover:bg-light-primary-container dark:hover:bg-dark-on-primary-container transition-colors duration-state-change cursor-pointer"
        >
          Aplicar
        </button>
      </div>
    </div>
  );
}
