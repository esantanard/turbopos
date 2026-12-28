import { useEffect, useRef, useState } from 'react';
import {
  OPENING_FUND,
  WITHDRAWALS,
  formatCurrency,
} from '../../data/posCatalog.js';

const DIFFERENCE_REASONS = ['Cambio pendiente', 'Gasto menor', 'Error de conteo'];

/**
 * Guided single-screen cash reconciliation view (count by denomination or direct amount,
 * digital batch checks, live surplus/shortage banner, and 2-tap close confirmation).
 */
export default function CierreView({
  countMode,
  denoms,
  directCash,
  shiftTotals,
  cardVerified,
  transferVerified,
  selectedReason,
  shiftClosed,
  onChangeCountMode,
  onUpdateDenom,
  onToggleCardVerified,
  onToggleTransferVerified,
  onSelectReason,
  onExportCut,
  onCloseShift,
  onReopenDemo,
  onOpenNumpad,
}) {
  const [closeArmed, setCloseArmed] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const expectedCash = OPENING_FUND + shiftTotals.cashSales - WITHDRAWALS;
  const countedCash =
    countMode === 'direct'
      ? directCash
      : denoms.reduce((sum, d) => sum + d.value * d.count, 0);
  const diff = countedCash - expectedCash;
  const hasDiff = Math.abs(diff) > 0.009;

  const handleCloseClick = () => {
    if (shiftClosed) return;
    if (!closeArmed) {
      setCloseArmed(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCloseArmed(false), 3500);
      return;
    }
    if (timerRef.current) clearTimeout(timerRef.current);
    setCloseArmed(false);
    onCloseShift();
  };

  return (
    <div className="w-full h-full grid grid-cols-1 md:grid-cols-[minmax(0,1.18fr)_minmax(340px,1fr)] gap-3.5 px-4 py-3.5 min-h-0">
      {/* Left: Cash Count */}
      <div className="flex flex-col min-h-0 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
          <h2 className="font-headline text-[16px] font-extrabold text-light-on-surface dark:text-dark-on-surface">
            Conteo de efectivo en caja
          </h2>

          <div
            role="tablist"
            aria-label="Modo de conteo"
            className="inline-flex p-[3px] gap-[3px] rounded-md bg-light-surface-container dark:bg-dark-surface-container"
          >
            {[
              { id: 'denom', label: 'Por denominación' },
              { id: 'direct', label: 'Monto directo' },
            ].map((mode) => {
              const active = countMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onChangeCountMode(mode.id)}
                  className={
                    active
                      ? 'min-h-[44px] px-3 rounded-[9px] bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-primary dark:text-dark-primary text-[12.5px] font-semibold shadow-sm whitespace-nowrap cursor-pointer'
                      : 'min-h-[44px] px-3 rounded-[9px] text-light-on-surface-variant dark:text-dark-on-surface-variant text-[12.5px] font-semibold whitespace-nowrap cursor-pointer'
                  }
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 min-h-0 px-3.5 py-3 scroll-area">
          {countMode === 'denom' ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
              {denoms.map((denom) => {
                const isCoins = denom.id === 'm1';
                return (
                  <div
                    key={denom.id}
                    className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant ${
                      isCoins ? 'lg:col-span-2' : ''
                    }`}
                  >
                    <div className="flex flex-col min-w-[78px]">
                      <span className="font-headline text-[15px] font-extrabold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                        {denom.label}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {formatCurrency(denom.value * denom.count)}
                      </span>
                    </div>

                    <div className="inline-flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={denom.count === 0 || shiftClosed}
                        onClick={() => onUpdateDenom(denom.id, Math.max(0, denom.count - 1))}
                        aria-label={`Restar ${denom.label}`}
                        className="w-[44px] h-[44px] rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface inline-flex items-center justify-center hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          remove
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={shiftClosed}
                        onClick={() =>
                          onOpenNumpad({
                            type: 'denom',
                            id: denom.id,
                            title: `Cantidad: ${denom.label}`,
                            hint: 'Piezas contadas',
                            initialValue: denom.count,
                            isCurrency: false,
                          })
                        }
                        aria-label={`Editar cantidad de ${denom.label}`}
                        className="min-w-[38px] h-[44px] px-1 rounded-md font-mono text-[14px] font-bold text-light-primary dark:text-dark-primary hover:bg-light-secondary-container dark:hover:bg-dark-secondary-container inline-flex items-center justify-center tabular-nums cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        {denom.count}
                      </button>

                      <button
                        type="button"
                        disabled={shiftClosed}
                        onClick={() => onUpdateDenom(denom.id, denom.count + 1)}
                        aria-label={`Sumar ${denom.label}`}
                        className="w-[44px] h-[44px] rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface inline-flex items-center justify-center hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          add
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col gap-3 py-3">
              <p className="text-[13.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Toca el monto para ingresar el efectivo total contado en el cajón usando el teclado numérico:
              </p>
              <button
                type="button"
                disabled={shiftClosed}
                onClick={() =>
                  onOpenNumpad({
                    type: 'directCash',
                    title: 'Total efectivo en caja',
                    hint: `Esperado: ${formatCurrency(expectedCash)}`,
                    initialValue: directCash,
                    isCurrency: true,
                  })
                }
                className="w-full min-h-[68px] px-4 py-3 rounded-lg border-2 border-light-primary dark:border-dark-primary bg-light-primary-tint dark:bg-dark-primary-tint flex items-center justify-between gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Efectivo contado
                </span>
                <span className="font-headline text-[32px] font-extrabold text-light-primary dark:text-dark-primary tabular-nums">
                  {formatCurrency(directCash)}
                </span>
              </button>
            </div>
          )}
        </div>

        <div className="shrink-0 px-4 py-3 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-between gap-2">
          <span className="text-[14px] font-bold text-light-on-surface dark:text-dark-on-surface">
            Total contado en caja
          </span>
          <span className="font-headline text-[26px] font-extrabold text-light-primary dark:text-dark-primary tabular-nums">
            {formatCurrency(countedCash)}
          </span>
        </div>
      </div>

      {/* Right: Expected & Reconciliation */}
      <div className="flex flex-col min-h-0 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
        <div className="shrink-0 px-4 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
          <h2 className="font-headline text-[16px] font-extrabold text-light-on-surface dark:text-dark-on-surface">
            Cuadre y cierre de turno
          </h2>
        </div>

        <div className="flex-1 min-h-0 px-4 py-3.5 flex flex-col gap-3 scroll-area">
          {shiftClosed && (
            <div className="p-4 rounded-lg bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined filled text-[24px]" aria-hidden="true">
                  verified
                </span>
                <div>
                  <p className="font-bold text-[14px] leading-tight">
                    Turno cerrado y registrado
                  </p>
                  <p className="text-[12px]">Corte listo para revisión o exportación.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onReopenDemo}
                className="min-h-[44px] px-3 rounded-md border border-current bg-white/30 dark:bg-black/25 text-[12.5px] font-semibold whitespace-nowrap cursor-pointer shrink-0"
              >
                Reabrir demo
              </button>
            </div>
          )}

          <div className="flex flex-col gap-1.5 pb-2.5 border-b border-light-outline-variant dark:border-dark-outline-variant text-[13.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            <div className="flex items-center justify-between">
              <span>Fondo inicial</span>
              <span className="font-mono">{formatCurrency(OPENING_FUND)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>+ Ventas en efectivo</span>
              <span className="font-mono">{formatCurrency(shiftTotals.cashSales)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>− Retiros de caja</span>
              <span className="font-mono">{formatCurrency(WITHDRAWALS)}</span>
            </div>
            <div className="flex items-center justify-between pt-2 mt-0.5 border-t border-dashed border-light-outline-variant dark:border-dark-outline-variant font-headline text-[16px] font-extrabold text-light-on-surface dark:text-dark-on-surface">
              <span>Efectivo esperado</span>
              <span className="font-mono">{formatCurrency(expectedCash)}</span>
            </div>
          </div>

          {/* Digital Batch Validation */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container">
              <div>
                <p className="text-[13px] font-bold text-light-on-surface dark:text-dark-on-surface">
                  Tarjeta (terminal)
                </p>
                <p className="font-mono text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {formatCurrency(shiftTotals.cardSales)}
                </p>
              </div>
              <button
                type="button"
                disabled={shiftClosed}
                aria-pressed={cardVerified}
                onClick={onToggleCardVerified}
                className={
                  cardVerified
                    ? 'min-h-[44px] px-3 rounded-full border border-success bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container text-[12px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50'
                    : 'min-h-[44px] px-3 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface-variant dark:text-dark-on-surface-variant text-[12px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50'
                }
              >
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                  {cardVerified ? 'check_circle' : 'radio_button_unchecked'}
                </span>
                <span>{cardVerified ? 'Lote validado' : 'Validar lote'}</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container">
              <div>
                <p className="text-[13px] font-bold text-light-on-surface dark:text-dark-on-surface">
                  Transferencia
                </p>
                <p className="font-mono text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {formatCurrency(shiftTotals.transferSales)}
                </p>
              </div>
              <button
                type="button"
                disabled={shiftClosed}
                aria-pressed={transferVerified}
                onClick={onToggleTransferVerified}
                className={
                  transferVerified
                    ? 'min-h-[44px] px-3 rounded-full border border-success bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container text-[12px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50'
                    : 'min-h-[44px] px-3 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface-variant dark:text-dark-on-surface-variant text-[12px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50'
                }
              >
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                  {transferVerified ? 'check_circle' : 'radio_button_unchecked'}
                </span>
                <span>{transferVerified ? 'Lote validado' : 'Validar lote'}</span>
              </button>
            </div>
          </div>

          {/* Reconciliation Banner */}
          <div
            className={`px-3.5 py-3 rounded-lg flex flex-col gap-2 ${
              !hasDiff
                ? 'bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container'
                : diff > 0
                  ? 'bg-warning-container text-on-warning-container dark:bg-dark-warning-container dark:text-dark-on-warning-container'
                  : 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 font-headline text-[16px] font-extrabold">
                <span className="material-symbols-outlined filled text-[20px]" aria-hidden="true">
                  {!hasDiff ? 'check_circle' : diff > 0 ? 'trending_up' : 'warning'}
                </span>
                <span>
                  {!hasDiff
                    ? 'Caja cuadrada'
                    : diff > 0
                      ? 'Sobrante detectado'
                      : 'Faltante detectado'}
                </span>
              </span>
              <span className="font-headline text-[20px] font-extrabold tabular-nums">
                {!hasDiff
                  ? '$0.00'
                  : diff > 0
                    ? `+${formatCurrency(diff)}`
                    : `−${formatCurrency(Math.abs(diff))}`}
              </span>
            </div>

            {hasDiff ? (
              <div className="flex flex-wrap gap-1.5">
                {DIFFERENCE_REASONS.map((reason) => {
                  const active = selectedReason === reason;
                  return (
                    <button
                      key={reason}
                      type="button"
                      disabled={shiftClosed}
                      aria-pressed={active}
                      onClick={() => onSelectReason(active ? '' : reason)}
                      className={
                        active
                          ? 'min-h-[44px] px-3 rounded-full bg-light-on-surface text-light-surface dark:bg-dark-on-surface dark:text-dark-surface border border-transparent text-[12px] font-semibold cursor-pointer'
                          : 'min-h-[44px] px-3 rounded-full border border-current bg-white/35 dark:bg-black/25 text-[12px] font-semibold cursor-pointer'
                      }
                    >
                      {reason}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-[12.5px]">
                El efectivo contado coincide exactamente con el esperado.
              </p>
            )}
          </div>
        </div>

        <div className="shrink-0 grid grid-cols-[1fr_1.5fr] gap-2.5 px-4 py-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
          <button
            type="button"
            onClick={onExportCut}
            className="min-h-[48px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface text-[14px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
              download
            </span>
            <span>Exportar corte</span>
          </button>

          <button
            type="button"
            disabled={shiftClosed}
            onClick={handleCloseClick}
            className={
              closeArmed
                ? 'min-h-[48px] px-4 rounded-md bg-light-tertiary text-light-on-tertiary dark:bg-dark-tertiary dark:text-dark-on-tertiary text-[14px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer'
                : 'min-h-[48px] px-4 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-[14px] font-bold inline-flex items-center justify-center gap-1.5 hover:bg-light-primary-container dark:hover:bg-dark-on-primary-container cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed'
            }
          >
            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
              {shiftClosed ? 'lock' : 'task_alt'}
            </span>
            <span>
              {shiftClosed
                ? 'Turno cerrado'
                : closeArmed
                  ? '¿Confirmar cierre?'
                  : 'Confirmar cierre'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
