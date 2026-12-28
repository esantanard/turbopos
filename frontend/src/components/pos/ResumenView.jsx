import { useMemo, useState } from 'react';
import { formatCurrency, formatCurrencyShort } from '../../data/posCatalog.js';

const HISTORY_FILTERS = ['Todos', 'Efectivo', 'Tarjeta', 'Transferencia', 'Anulados'];

/**
 * Shift summary view with live KPI strip, filterable ticket history,
 * top-selling ranking, and recommended restock actions.
 */
export default function ResumenView({
  products,
  history,
  shiftTotals,
  onSelectTicket,
  onRestock,
}) {
  const [filter, setFilter] = useState('Todos');

  const lowStockItems = useMemo(
    () =>
      products
        .filter((p) => p.stock <= 10)
        .sort((a, b) => a.stock - b.stock),
    [products],
  );

  const filteredHistory = useMemo(
    () =>
      history.filter((ticket) => {
        if (filter === 'Todos') return true;
        if (filter === 'Anulados') return ticket.status === 'Anulado';
        return ticket.status === 'Cobrado' && ticket.method === filter;
      }),
    [history, filter],
  );

  const topSellers = useMemo(() => {
    const map = new Map();
    history
      .filter((t) => t.status === 'Cobrado')
      .forEach((ticket) => {
        ticket.items.forEach((item) => {
          const prev = map.get(item.id) || {
            id: item.id,
            title: item.title,
            qty: 0,
            revenue: 0,
          };
          prev.qty += item.qty;
          prev.revenue += item.qty * item.price;
          map.set(item.id, prev);
        });
      });
    return [...map.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 4);
  }, [history]);

  const cashPct = shiftTotals.totalSales
    ? (shiftTotals.cashSales / shiftTotals.totalSales) * 100
    : 0;
  const cardPct = shiftTotals.totalSales
    ? (shiftTotals.cardSales / shiftTotals.totalSales) * 100
    : 0;
  const transferPct = shiftTotals.totalSales
    ? (shiftTotals.transferSales / shiftTotals.totalSales) * 100
    : 0;

  return (
    <div className="w-full h-full flex flex-col gap-3.5 px-4 py-3.5 min-h-0">
      {/* 4-Segment KPI Strip (hairline dividers, no nested cards) */}
      <div className="shrink-0 grid grid-cols-2 md:grid-cols-4 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-hidden">
        <div className="px-4 py-3 flex flex-col gap-0.5 border-b md:border-b-0 border-r border-light-outline-variant dark:border-dark-outline-variant">
          <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Ventas del turno
          </span>
          <span className="font-headline text-[24px] font-extrabold text-light-primary dark:text-dark-primary tracking-tight leading-tight tabular-nums">
            {formatCurrency(shiftTotals.totalSales)}
          </span>
          <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {shiftTotals.count} tickets · {shiftTotals.pieces} pzas
          </span>
        </div>

        <div className="px-4 py-3 flex flex-col gap-0.5 border-b md:border-b-0 md:border-r border-light-outline-variant dark:border-dark-outline-variant">
          <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Ticket promedio
          </span>
          <span className="font-headline text-[24px] font-extrabold text-light-on-surface dark:text-dark-on-surface tracking-tight leading-tight tabular-nums">
            {formatCurrency(shiftTotals.avg)}
          </span>
          <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {shiftTotals.count
              ? (shiftTotals.pieces / shiftTotals.count).toFixed(1)
              : '0.0'}{' '}
            pzas/ticket
          </span>
        </div>

        <div className="px-4 py-3 flex flex-col gap-1 border-r border-light-outline-variant dark:border-dark-outline-variant">
          <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Cobros por método
          </span>
          <div
            className="flex h-2 rounded-full overflow-hidden bg-light-surface-container dark:bg-dark-surface-container mt-1"
            aria-hidden="true"
          >
            <div className="bg-light-primary dark:bg-dark-primary" style={{ width: `${cashPct}%` }} />
            <div className="bg-success" style={{ width: `${cardPct}%` }} />
            <div className="bg-warning" style={{ width: `${transferPct}%` }} />
          </div>
          <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <i className="w-[7px] h-[7px] rounded-full bg-light-primary dark:bg-dark-primary" />
              Efec. {formatCurrencyShort(shiftTotals.cashSales)}
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <i className="w-[7px] h-[7px] rounded-full bg-success" />
              Tarj. {formatCurrencyShort(shiftTotals.cardSales)}
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <i className="w-[7px] h-[7px] rounded-full bg-warning" />
              Transf. {formatCurrencyShort(shiftTotals.transferSales)}
            </span>
          </div>
        </div>

        <div className="px-4 py-3 flex flex-col gap-0.5">
          <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Alertas de stock
          </span>
          <span
            className={`font-headline text-[24px] font-extrabold tracking-tight leading-tight tabular-nums ${
              lowStockItems.length > 0
                ? 'text-warning'
                : 'text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            {lowStockItems.length}
          </span>
          <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {lowStockItems.length > 0
              ? 'Requieren reposición'
              : 'Cámara fría al día'}
          </span>
        </div>
      </div>

      {/* 2-Column Body */}
      <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[minmax(0,1.38fr)_minmax(300px,1fr)] gap-3.5">
        {/* Left: Ticket History Table */}
        <div className="flex flex-col min-h-0 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
            <h2 className="font-headline text-[16px] font-extrabold text-light-on-surface dark:text-dark-on-surface">
              Historial de tickets
            </h2>
            <div
              role="tablist"
              aria-label="Filtrar tickets"
              className="flex flex-wrap items-center gap-1.5"
            >
              {HISTORY_FILTERS.map((item) => {
                const active = filter === item;
                return (
                  <button
                    key={item}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(item)}
                    className={
                      active
                        ? 'min-h-[44px] px-3 rounded-full bg-light-primary border border-light-primary text-light-on-primary dark:bg-dark-primary dark:border-dark-primary dark:text-dark-on-primary text-[12px] font-semibold whitespace-nowrap cursor-pointer'
                        : 'min-h-[44px] px-3 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant dark:bg-dark-surface-container dark:border-dark-outline-variant dark:text-dark-on-surface-variant text-[12px] font-semibold whitespace-nowrap cursor-pointer hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
                    }
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 min-h-0 scroll-area">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant text-[11.5px] font-bold">
                  <th className="sticky top-0 z-10 bg-light-surface-container-low dark:bg-dark-surface-container text-left px-3.5 py-2.5 border-b border-light-outline-variant dark:border-dark-outline-variant">
                    Folio
                  </th>
                  <th className="sticky top-0 z-10 bg-light-surface-container-low dark:bg-dark-surface-container text-left px-3.5 py-2.5 border-b border-light-outline-variant dark:border-dark-outline-variant">
                    Hora
                  </th>
                  <th className="sticky top-0 z-10 bg-light-surface-container-low dark:bg-dark-surface-container text-right px-3.5 py-2.5 border-b border-light-outline-variant dark:border-dark-outline-variant">
                    Piezas
                  </th>
                  <th className="sticky top-0 z-10 bg-light-surface-container-low dark:bg-dark-surface-container text-left px-3.5 py-2.5 border-b border-light-outline-variant dark:border-dark-outline-variant">
                    Método
                  </th>
                  <th className="sticky top-0 z-10 bg-light-surface-container-low dark:bg-dark-surface-container text-right px-3.5 py-2.5 border-b border-light-outline-variant dark:border-dark-outline-variant">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.length > 0 ? (
                  filteredHistory.map((ticket) => {
                    const qty = ticket.items.reduce((s, i) => s + i.qty, 0);
                    const isVoided = ticket.status === 'Anulado';
                    const badgeClass = isVoided
                      ? 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container'
                      : ticket.method === 'Efectivo'
                        ? 'bg-light-secondary-container text-light-on-surface dark:bg-dark-secondary-container dark:text-dark-on-primary-container'
                        : ticket.method === 'Tarjeta'
                          ? 'bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container'
                          : 'bg-warning-container text-on-warning-container dark:bg-dark-warning-container dark:text-dark-on-warning-container';

                    return (
                      <tr
                        key={ticket.folio}
                        onClick={() => onSelectTicket(ticket.folio)}
                        className={`h-[50px] border-b border-light-outline-variant dark:border-dark-outline-variant cursor-pointer hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors duration-state-change ${
                          isVoided ? 'opacity-60' : ''
                        }`}
                      >
                        <td className="px-3.5 py-2 font-mono text-[13px] font-bold text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                          {ticket.folio}
                        </td>
                        <td className="px-3.5 py-2 text-[13px] text-light-on-surface dark:text-dark-on-surface tabular-nums whitespace-nowrap">
                          {ticket.time}
                        </td>
                        <td className="px-3.5 py-2 text-right text-[13px] text-light-on-surface dark:text-dark-on-surface tabular-nums whitespace-nowrap">
                          {qty}
                        </td>
                        <td className="px-3.5 py-2 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11.5px] font-semibold ${badgeClass}`}
                          >
                            {isVoided ? 'Anulado' : ticket.method}
                          </span>
                        </td>
                        <td
                          className={`px-3.5 py-2 text-right font-mono text-[13px] font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums whitespace-nowrap ${
                            isVoided ? 'line-through' : ''
                          }`}
                        >
                          {formatCurrency(ticket.total)}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan={5}
                      className="text-center py-7 text-[13.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    >
                      No hay tickets en esta categoría.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Top Sellers + Restock */}
        <div className="flex flex-col gap-3.5 min-h-0">
          <div className="flex-1 min-h-0 flex flex-col rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
            <div className="shrink-0 px-4 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <h2 className="font-headline text-[16px] font-extrabold text-light-on-surface dark:text-dark-on-surface">
                Más vendidos del turno
              </h2>
            </div>
            <div className="flex-1 min-h-0 px-3.5 py-2 flex flex-col gap-1.5 scroll-area">
              {topSellers.length > 0 ? (
                topSellers.map((item, idx) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container"
                  >
                    <span className="w-6 h-6 rounded-full bg-light-secondary-container text-light-on-surface dark:bg-dark-secondary-container dark:text-dark-on-primary-container font-mono text-[12px] font-bold inline-flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                        {item.title}
                      </p>
                      <p className="text-[11.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {item.qty} pzas vendidas
                      </p>
                    </div>
                    <span className="font-mono text-[13px] font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums shrink-0">
                      {formatCurrency(item.revenue)}
                    </span>
                  </div>
                ))
              ) : (
                <p className="p-3 text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Sin ventas registradas en este turno.
                </p>
              )}
            </div>
          </div>

          <div className="flex-[0.9] min-h-0 flex flex-col rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
            <div className="shrink-0 px-4 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <h2 className="font-headline text-[16px] font-extrabold text-light-on-surface dark:text-dark-on-surface">
                Reposición recomendada
              </h2>
            </div>
            <div className="flex-1 min-h-0 px-3.5 py-2 flex flex-col gap-1.5 scroll-area">
              {lowStockItems.length > 0 ? (
                lowStockItems.map((product) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                        {product.title}
                      </p>
                      <p className="text-[11.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {product.stock === 0
                          ? 'Sin existencias (0)'
                          : `Solo ${product.stock} disponibles`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRestock(product.id, 24)}
                      className="min-h-[44px] px-3 rounded-md border border-light-primary text-light-primary bg-light-surface-container-lowest hover:bg-light-primary hover:text-light-on-primary dark:border-dark-primary dark:text-dark-primary dark:bg-dark-surface-container-lowest dark:hover:bg-dark-primary dark:hover:text-dark-on-primary text-[12px] font-bold whitespace-nowrap cursor-pointer transition-colors duration-state-change shrink-0"
                    >
                      + Reponer 24
                    </button>
                  </div>
                ))
              ) : (
                <div className="flex items-center gap-2 p-3 text-success font-semibold text-[13px]">
                  <span className="material-symbols-outlined filled text-[20px]" aria-hidden="true">
                    verified
                  </span>
                  <span>Todo el catálogo tiene stock suficiente.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
