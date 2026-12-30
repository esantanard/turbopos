import { Link, useOutletContext } from 'react-router';
import BeverageArtwork from '../pos/BeverageArtwork.jsx';
import { formatSignedCurrency, getInitials } from '../../data/adminData.js';
import { formatCurrency } from '../../data/posCatalog.js';

/**
 * Operational dashboard (/app/admin) with hairline 4-KPI strip, active shifts,
 * immediate restock actions, and recent sensitive incidents.
 */
export default function OverviewSection() {
  const {
    products,
    sales,
    shifts,
    can,
    canAny,
    onQuickRestock,
    onOpenShift,
    onOpenTicket,
  } = useOutletContext();

  const lowItems = products.filter((p) => p.active && p.stock <= p.minStock);
  const diffShifts = shifts.filter((s) => s.status === 'Con diferencia');
  const voidedTickets = sales.filter((s) => s.status === 'Anulado');
  const discountedTickets = sales.filter((s) => s.discount > 0);
  const alertsTotal = lowItems.length + diffShifts.length;
  const canUpdateStock = can('products.update');
  const canViewSales = canAny(['pos.view_sales', 'reports.view']);

  return (
    <div className="max-w-[1440px] mx-auto flex flex-col gap-5 animate-fade-slide-in">
      {/* Hairline 4-KPI Strip */}
      <section
        aria-label="Indicadores clave del día"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-hidden"
      >
        <div className="px-5 py-4 flex flex-col gap-1">
          <span className="inline-flex items-center gap-1.5 font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">payments</span>
            Ventas netas hoy
          </span>
          <span className="font-headline text-[26px] font-extrabold leading-tight tracking-tight text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {formatCurrency(18640)}
          </span>
          <span className="font-body text-[12px] font-semibold text-success">+12.4% vs ayer</span>
        </div>

        <div className="px-5 py-4 flex flex-col gap-1 border-t sm:border-t-0 sm:border-l border-light-outline-variant dark:border-dark-outline-variant">
          <span className="inline-flex items-center gap-1.5 font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">receipt</span>
            Tickets emitidos
          </span>
          <span className="font-headline text-[26px] font-extrabold leading-tight tracking-tight text-light-on-surface dark:text-dark-on-surface tabular-nums">
            34
          </span>
          <span className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            cobrados · {voidedTickets.length} {voidedTickets.length === 1 ? 'anulado' : 'anulados'}
          </span>
        </div>

        <div className="px-5 py-4 flex flex-col gap-1 border-t xl:border-t-0 xl:border-l border-light-outline-variant dark:border-dark-outline-variant">
          <span className="inline-flex items-center gap-1.5 font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">calculate</span>
            Ticket promedio
          </span>
          <span className="font-headline text-[26px] font-extrabold leading-tight tracking-tight text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {formatCurrency(548.24)}
          </span>
          <span className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Caja 01 y Caja 02
          </span>
        </div>

        <div className="px-5 py-4 flex flex-col gap-1 border-t sm:border-l xl:border-t-0 border-light-outline-variant dark:border-dark-outline-variant">
          <span className="inline-flex items-center gap-1.5 font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">notifications_active</span>
            Alertas activas
          </span>
          <span className="font-headline text-[26px] font-extrabold leading-tight tracking-tight text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {alertsTotal}
          </span>
          <span
            className={`font-body text-[12px] font-semibold ${
              alertsTotal > 0 ? 'text-warning' : 'text-success'
            }`}
          >
            {lowItems.length} stock crítico · {diffShifts.length} con diferencia
          </span>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.18fr)_minmax(0,1fr)] gap-5 items-start">
        {/* Left: Shifts today */}
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h2 className="font-headline text-[16px] font-bold text-light-on-surface dark:text-dark-on-surface">
                Cajas y turnos hoy
              </h2>
              <p className="font-body text-[12.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Toca cualquier turno para auditar denominaciones y movimientos.
              </p>
            </div>
            {canViewSales && (
              <Link
                to="/app/admin/operacion"
                className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-[13px] font-semibold inline-flex items-center hover:border-light-primary hover:text-light-primary dark:hover:border-dark-primary dark:hover:text-dark-primary transition-colors duration-state-change"
              >
                Ver historial
              </Link>
            )}
          </div>

          <div>
            {shifts.slice(0, 2).map((s, idx) => {
              const total = s.cashSales + s.cardSales + s.transferSales;
              const cashPct = total ? (s.cashSales / total) * 100 : 0;
              const cardPct = total ? (s.cardSales / total) * 100 : 0;
              const transferPct = total ? (s.transferSales / total) * 100 : 0;
              const badgeCls =
                s.status === 'Abierta'
                  ? 'bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container'
                  : s.status === 'Con diferencia'
                    ? 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container'
                    : 'bg-light-surface-container text-light-on-surface-variant dark:bg-dark-surface-container-high dark:text-dark-on-surface-variant';

              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onOpenShift(s.id)}
                  className={`w-full text-left px-5 py-4 flex flex-col gap-3 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer transition-colors duration-state-change ${
                    idx > 0 ? 'border-t border-light-outline-variant dark:border-dark-outline-variant' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-[38px] h-[38px] rounded-full bg-light-secondary-container text-light-on-surface dark:bg-dark-secondary-container dark:text-dark-on-primary-container font-headline text-[12.5px] font-extrabold inline-flex items-center justify-center shrink-0">
                        {getInitials(s.cashier)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-body text-[14.5px] font-bold text-light-on-surface dark:text-dark-on-surface">
                            {s.register} · {s.cashier}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full font-label text-[12px] font-semibold ${badgeCls}`}>
                            {s.status}
                          </span>
                        </div>
                        <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Apertura {s.openedAt} · Fondo{' '}
                          <span className="font-mono tabular-nums">{formatCurrency(s.openingFund)}</span>
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="font-headline text-[18px] font-extrabold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                        {formatCurrency(total)}
                      </p>
                      <p
                        className={`font-body text-[12px] font-semibold ${
                          s.diff < 0
                            ? 'text-light-error dark:text-dark-error'
                            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                        }`}
                      >
                        {s.status === 'Abierta'
                          ? 'Acumulado en curso'
                          : `Diferencia: ${formatSignedCurrency(s.diff)}`}
                      </p>
                    </div>
                  </div>

                  <div>
                    <div
                      aria-label="Distribución por método de pago"
                      className="flex h-[10px] w-full rounded-full overflow-hidden bg-light-surface-container dark:bg-dark-surface-container gap-0.5"
                    >
                      <div className="bg-success h-full" style={{ width: `${cashPct.toFixed(1)}%` }} />
                      <div className="bg-light-primary dark:bg-dark-primary h-full" style={{ width: `${cardPct.toFixed(1)}%` }} />
                      <div className="bg-light-secondary dark:bg-dark-secondary h-full" style={{ width: `${transferPct.toFixed(1)}%` }} />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-body text-[12.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-success" aria-hidden="true" />
                        Efectivo <span className="font-mono tabular-nums">{formatCurrency(s.cashSales)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-light-primary dark:bg-dark-primary" aria-hidden="true" />
                        Tarjeta <span className="font-mono tabular-nums">{formatCurrency(s.cardSales)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-light-secondary dark:bg-dark-secondary" aria-hidden="true" />
                        Transferencia <span className="font-mono tabular-nums">{formatCurrency(s.transferSales)}</span>
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right: Urgent restock + recent incidents */}
        <div className="flex flex-col gap-5">
          <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h2 className="font-headline text-[16px] font-bold text-light-on-surface dark:text-dark-on-surface">
                  Reposición urgente
                </h2>
                <p className="font-body text-[12.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Productos agotados o por debajo del stock mínimo.
                </p>
              </div>
              {can('products.view') && (
                <Link
                  to="/app/admin/productos"
                  className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-[13px] font-semibold inline-flex items-center hover:border-light-primary hover:text-light-primary dark:hover:border-dark-primary dark:hover:text-dark-primary transition-colors duration-state-change"
                >
                  Ir a catálogo
                </Link>
              )}
            </div>

            {lowItems.length === 0 ? (
              <div className="px-5 py-7 flex flex-col items-center text-center gap-2">
                <span className="material-symbols-outlined text-[32px] text-success" aria-hidden="true">
                  check_circle
                </span>
                <h3 className="font-headline text-[15px] font-bold text-light-on-surface dark:text-dark-on-surface">
                  Inventario en nivel óptimo
                </h3>
                <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  No hay productos agotados ni por debajo del mínimo configurado.
                </p>
              </div>
            ) : (
              lowItems.map((p, idx) => {
                const isOut = p.stock === 0;
                return (
                  <div
                    key={p.id}
                    className={`px-5 py-3.5 flex items-center justify-between gap-3 ${
                      idx > 0 ? 'border-t border-light-outline-variant dark:border-dark-outline-variant' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-[48px] h-[44px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center p-1 shrink-0">
                        <BeverageArtwork product={p} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-body text-[13.5px] font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                          {p.title}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                          <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {p.sku}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full font-label text-[11.5px] font-semibold ${
                              isOut
                                ? 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container'
                                : 'bg-warning-container text-on-warning-container dark:bg-dark-warning-container dark:text-dark-on-warning-container'
                            }`}
                          >
                            {isOut ? 'Agotado' : `Quedan ${p.stock}`}
                          </span>
                        </div>
                      </div>
                    </div>

                    {canUpdateStock && (
                      <button
                        type="button"
                        onClick={() => onQuickRestock(p.id, 24)}
                        className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-[13px] font-semibold hover:border-light-primary hover:bg-light-primary-tint hover:text-light-primary dark:hover:border-dark-primary dark:hover:text-dark-primary cursor-pointer shrink-0 transition-colors duration-state-change"
                      >
                        +24 u.
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </section>

          {canViewSales && (
            <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-light-outline-variant dark:border-dark-outline-variant">
                <h2 className="font-headline text-[16px] font-bold text-light-on-surface dark:text-dark-on-surface">
                  Incidencias recientes
                </h2>
                <p className="font-body text-[12.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Anulaciones y descuentos manuales para revisión.
                </p>
              </div>
              {[...voidedTickets, ...discountedTickets].slice(0, 4).map((t, idx) => (
                <button
                  key={t.folio}
                  type="button"
                  onClick={() => onOpenTicket(t.folio)}
                  className={`w-full text-left px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer transition-colors duration-state-change ${
                    idx > 0 ? 'border-t border-light-outline-variant dark:border-dark-outline-variant' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[13.5px] font-bold text-light-on-surface dark:text-dark-on-surface">
                        {t.folio}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-label text-[11.5px] font-semibold ${
                          t.status === 'Anulado'
                            ? 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container'
                            : 'bg-warning-container text-on-warning-container dark:bg-dark-warning-container dark:text-dark-on-warning-container'
                        }`}
                      >
                        {t.status === 'Anulado'
                          ? 'Anulado'
                          : `Descuento ${formatCurrency(t.discount)}`}
                      </span>
                    </div>
                    <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                      {t.cashier} · {t.register} · {t.time}
                    </p>
                  </div>
                  <span className="font-mono text-[13.5px] font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums shrink-0">
                    {formatCurrency(t.total)}
                  </span>
                </button>
              ))}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
