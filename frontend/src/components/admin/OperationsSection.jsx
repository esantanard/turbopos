import { useState } from 'react';
import { useOutletContext } from 'react-router';
import { formatSignedCurrency } from '../../data/adminData.js';
import { formatCurrency } from '../../data/posCatalog.js';

/**
 * Sales history and cash shift audits section (/app/admin/operacion).
 */
export default function OperationsSection() {
  const { sales, shifts, onOpenTicket, onOpenShift } = useOutletContext();
  const [tab, setTab] = useState('ventas');
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('todos');
  const [statusFilter, setStatusFilter] = useState('todos');

  const query = search.trim().toLowerCase();
  const filteredSales = sales.filter((t) => {
    if (methodFilter !== 'todos' && t.method !== methodFilter) return false;
    if (statusFilter !== 'todos' && t.status !== statusFilter) return false;
    if (
      query &&
      !`${t.folio} ${t.cashier} ${t.register} ${t.items.map((i) => i.title).join(' ')}`
        .toLowerCase()
        .includes(query)
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="max-w-[1440px] mx-auto flex flex-col gap-4 animate-fade-slide-in">
      <div
        role="tablist"
        aria-label="Vistas de operación"
        className="inline-flex items-center gap-1 p-1 rounded-md bg-light-surface-container dark:bg-dark-surface-container w-fit max-w-full overflow-x-auto"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'ventas'}
          onClick={() => setTab('ventas')}
          className={`min-h-[40px] px-3.5 rounded-[9px] font-label text-[13.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors duration-state-change ${
            tab === 'ventas'
              ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface shadow-[var(--shadow-segmented-active-light)] dark:shadow-[var(--shadow-segmented-active-dark)]'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">receipt_long</span>
          <span>Historial de ventas ({sales.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'turnos'}
          onClick={() => setTab('turnos')}
          className={`min-h-[40px] px-3.5 rounded-[9px] font-label text-[13.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors duration-state-change ${
            tab === 'turnos'
              ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface shadow-[var(--shadow-segmented-active-light)] dark:shadow-[var(--shadow-segmented-active-dark)]'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">lock_clock</span>
          <span>Turnos y arqueos ({shifts.length})</span>
        </button>
      </div>

      {tab === 'ventas' ? (
        <>
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="relative flex items-center flex-1 min-w-[220px] max-w-[340px]">
              <span
                className="material-symbols-outlined text-[20px] text-light-outline dark:text-dark-outline absolute left-3 pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                data-admin-search="true"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar folio (#T-0482), cajero o producto..."
                className="w-full min-h-[44px] pl-10 pr-3.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
              />
            </div>

            <select
              aria-label="Filtrar por método"
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-[13px] font-semibold focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
            >
              <option value="todos">Todos los métodos</option>
              <option value="Efectivo">Efectivo</option>
              <option value="Tarjeta">Tarjeta</option>
              <option value="Transferencia">Transferencia</option>
            </select>

            <select
              aria-label="Filtrar por estado"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-[13px] font-semibold focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
            >
              <option value="todos">Todos los estados</option>
              <option value="Cobrado">Cobrado</option>
              <option value="Anulado">Anulado</option>
            </select>
          </div>

          <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-hidden">
            {filteredSales.length === 0 ? (
              <div className="px-6 py-10 flex flex-col items-center text-center gap-2">
                <span className="material-symbols-outlined text-[36px] text-light-outline dark:text-dark-outline" aria-hidden="true">
                  receipt_long
                </span>
                <h3 className="font-headline text-[16px] font-bold text-light-on-surface dark:text-dark-on-surface">
                  No hay tickets con estos filtros
                </h3>
                <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Prueba otra combinación de método, estado o folio.
                </p>
              </div>
            ) : (
              <div className="w-full overflow-x-auto">
                <table className="w-full border-collapse min-w-[680px]">
                  <thead>
                    <tr className="bg-light-surface-container-low dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant text-left">
                      <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Folio</th>
                      <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Fecha y hora</th>
                      <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Cajero</th>
                      <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Caja</th>
                      <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Método</th>
                      <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Estado</th>
                      <th className="px-4 py-2.5 text-right font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSales.map((t) => {
                      const isVoided = t.status === 'Anulado';
                      return (
                        <tr
                          key={t.folio}
                          onClick={() => onOpenTicket(t.folio)}
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onOpenTicket(t.folio);
                            }
                          }}
                          className="border-b last:border-b-0 border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-primary-tint dark:hover:bg-dark-primary-tint cursor-pointer transition-colors duration-state-change"
                        >
                          <td className="px-4 py-3 font-mono text-[13.5px] font-bold text-light-on-surface dark:text-dark-on-surface">
                            {t.folio}
                          </td>
                          <td className="px-4 py-3 font-body text-[13.5px] text-light-on-surface dark:text-dark-on-surface">
                            {t.date} · {t.time}
                          </td>
                          <td className="px-4 py-3 font-body text-[13.5px] text-light-on-surface dark:text-dark-on-surface">
                            {t.cashier}
                          </td>
                          <td className="px-4 py-3 font-body text-[13.5px] text-light-on-surface dark:text-dark-on-surface">
                            {t.register}
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2.5 py-0.5 rounded-full bg-light-surface-container text-light-on-surface-variant dark:bg-dark-surface-container-high dark:text-dark-on-surface-variant font-label text-[12px] font-semibold">
                              {t.method}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2.5 py-0.5 rounded-full font-label text-[12px] font-semibold ${
                                isVoided
                                  ? 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container'
                                  : 'bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container'
                              }`}
                            >
                              {t.status}
                            </span>
                          </td>
                          <td
                            className={`px-4 py-3 text-right font-mono text-[13.5px] font-bold tabular-nums ${
                              isVoided
                                ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant'
                                : 'text-light-on-surface dark:text-dark-on-surface'
                            }`}
                          >
                            {formatCurrency(t.total)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : (
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-hidden">
          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse min-w-[700px]">
              <thead>
                <tr className="bg-light-surface-container-low dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant text-left">
                  <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Caja</th>
                  <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Cajero</th>
                  <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Apertura / Cierre</th>
                  <th className="px-4 py-2.5 text-right font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Efectivo esperado</th>
                  <th className="px-4 py-2.5 text-right font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Contado</th>
                  <th className="px-4 py-2.5 text-right font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Diferencia</th>
                  <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Estado</th>
                </tr>
              </thead>
              <tbody>
                {shifts.map((s) => {
                  const badgeCls =
                    s.status === 'Abierta'
                      ? 'bg-light-secondary-container text-light-on-surface dark:bg-dark-secondary-container dark:text-dark-on-primary-container'
                      : s.status === 'Con diferencia'
                        ? 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container'
                        : 'bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container';

                  return (
                    <tr
                      key={s.id}
                      onClick={() => onOpenShift(s.id)}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onOpenShift(s.id);
                        }
                      }}
                      className="border-b last:border-b-0 border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-primary-tint dark:hover:bg-dark-primary-tint cursor-pointer transition-colors duration-state-change"
                    >
                      <td className="px-4 py-3 font-body text-[13.5px] font-bold text-light-on-surface dark:text-dark-on-surface">
                        {s.register}
                      </td>
                      <td className="px-4 py-3 font-body text-[13.5px] text-light-on-surface dark:text-dark-on-surface">
                        {s.cashier}
                      </td>
                      <td className="px-4 py-3 font-body text-[13.5px] text-light-on-surface dark:text-dark-on-surface">
                        {s.openedAt} → {s.closedAt}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[13.5px] tabular-nums text-light-on-surface dark:text-dark-on-surface">
                        {formatCurrency(s.expectedCash)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[13.5px] tabular-nums text-light-on-surface dark:text-dark-on-surface">
                        {s.countedCash === null ? '—' : formatCurrency(s.countedCash)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono text-[13.5px] font-bold tabular-nums ${
                          s.diff < 0
                            ? 'text-light-error dark:text-dark-error'
                            : s.diff > 0
                              ? 'text-warning'
                              : 'text-light-on-surface dark:text-dark-on-surface'
                        }`}
                      >
                        {s.countedCash === null ? '—' : formatSignedCurrency(s.diff)}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-0.5 rounded-full font-label text-[12px] font-semibold ${badgeCls}`}>
                          {s.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
