import { useEffect, useRef, useState } from 'react';
import { formatCurrency } from '../../data/posCatalog.js';

/**
 * Right-side slide-over drawer displaying a historical ticket's line items,
 * fiscal breakdown, reprint action, and 2-tap inline voiding.
 */
export default function TicketDetailDrawer({ ticket, onReprint, onVoid, onClose }) {
  const [voidArmed, setVoidArmed] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('keydown', handleEscape);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [onClose]);

  if (!ticket) return null;

  const isVoided = ticket.status === 'Anulado';
  const subtotal = ticket.total / 1.16;
  const tax = ticket.total - subtotal;

  const handleVoidClick = () => {
    if (isVoided) return;
    if (!voidArmed) {
      setVoidArmed(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setVoidArmed(false), 3500);
      return;
    }
    if (timerRef.current) clearTimeout(timerRef.current);
    setVoidArmed(false);
    onVoid(ticket.folio);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex justify-end bg-[#101820]/36 dark:bg-black/55"
    >
      <div className="w-full max-w-[390px] h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-l border-light-outline-variant dark:border-dark-outline-variant shadow-[0_12px_32px_rgba(15,38,56,0.16)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.55)] flex flex-col animate-slide-left">
        <div className="p-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2.5 shrink-0">
          <div className="min-w-0">
            <h3
              id="drawer-title"
              className="font-headline text-[16px] font-extrabold text-light-on-surface dark:text-dark-on-surface"
            >
              Ticket {ticket.folio}
            </h3>
            <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {ticket.time} · {ticket.method} · {ticket.status}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle de ticket"
            className="w-[44px] h-[44px] rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface inline-flex items-center justify-center hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="flex-1 min-h-0 p-4 flex flex-col gap-3 scroll-area">
          <div className="flex flex-col gap-1.5">
            {ticket.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-body text-[13.5px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                    {item.title}
                  </p>
                  <p className="font-body text-[11.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {item.qty} × {formatCurrency(item.price)}
                  </p>
                </div>
                <span className="font-mono text-[13px] font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums shrink-0">
                  {formatCurrency(item.qty * item.price)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-2 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1.5 text-[13.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            <div className="flex items-center justify-between">
              <span>Subtotal</span>
              <span className="font-mono">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>IVA (16%)</span>
              <span className="font-mono">{formatCurrency(tax)}</span>
            </div>
            <div className="flex items-center justify-between pt-2 mt-1 border-t border-dashed border-light-outline-variant dark:border-dark-outline-variant font-headline text-[16px] font-extrabold text-light-on-surface dark:text-dark-on-surface">
              <span>Total</span>
              <span className="font-mono">{formatCurrency(ticket.total)}</span>
            </div>
            {ticket.method === 'Efectivo' && (
              <>
                <div className="flex items-center justify-between pt-1">
                  <span>Recibido</span>
                  <span className="font-mono">{formatCurrency(ticket.cashReceived)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Cambio entregado</span>
                  <span className="font-mono">{formatCurrency(ticket.change)}</span>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="p-3.5 border-t border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-2 gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onReprint(ticket.folio)}
            className="min-h-[48px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
              print
            </span>
            <span>Reimprimir</span>
          </button>

          <button
            type="button"
            disabled={isVoided}
            onClick={handleVoidClick}
            className={
              voidArmed
                ? 'min-h-[48px] px-3 rounded-md border border-light-error bg-light-error-container text-light-on-error-container dark:border-dark-error dark:bg-dark-error-container dark:text-dark-on-error-container font-body text-[13px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer'
                : 'min-h-[48px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-tertiary dark:text-dark-tertiary font-body text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-light-error-container/50 dark:hover:bg-dark-error-container/40 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed'
            }
          >
            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
              cancel
            </span>
            <span>
              {isVoided ? 'Anulado' : voidArmed ? '¿Confirmar?' : 'Anular ticket'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
