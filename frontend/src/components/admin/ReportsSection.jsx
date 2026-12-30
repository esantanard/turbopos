import { useState } from 'react';
import { useOutletContext } from 'react-router';
import { ADMIN_REPORT_PERIODS } from '../../data/adminData.js';
import { formatCurrency } from '../../data/posCatalog.js';

/**
 * Commercial performance and cashier incident audit reports (/app/admin/reportes).
 */
export default function ReportsSection() {
  const { showToast } = useOutletContext();
  const [period, setPeriod] = useState('hoy');

  const data = ADMIN_REPORT_PERIODS[period] || ADMIN_REPORT_PERIODS.hoy;
  const payTotal = data.cash + data.card + data.transfer;
  const maxProductRevenue = Math.max(...data.topProducts.map((p) => p.revenue), 1);

  const handleExportCsv = () => {
    const rows = [
      ['Producto', 'Presentación', 'Unidades', 'Ingresos'],
      ...data.topProducts.map((p) => [p.title, p.unit, String(p.qty), p.revenue.toFixed(2)]),
    ];
    const csv = rows
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `turbopos-reporte-${period}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast(`CSV descargado (${data.label}).`);
  };

  return (
    <div className="max-w-[1440px] mx-auto flex flex-col gap-5 animate-fade-slide-in">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div
          role="tablist"
          aria-label="Período del reporte"
          className="inline-flex items-center gap-1 p-1 rounded-md bg-light-surface-container dark:bg-dark-surface-container"
        >
          {[
            { id: 'hoy', label: 'Hoy' },
            { id: '7d', label: '7 días' },
            { id: '30d', label: '30 días' },
          ].map((opt) => {
            const active = period === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPeriod(opt.id)}
                className={`min-h-[40px] px-4 rounded-[9px] font-label text-[13.5px] font-semibold cursor-pointer whitespace-nowrap transition-colors duration-state-change ${
                  active
                    ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface shadow-[var(--shadow-segmented-active-light)] dark:shadow-[var(--shadow-segmented-active-dark)]'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="min-h-[44px] px-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-[13.5px] font-semibold inline-flex items-center gap-2 hover:border-light-primary hover:text-light-primary dark:hover:border-dark-primary dark:hover:text-dark-primary cursor-pointer transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-[19px]" aria-hidden="true">download</span>
          <span>Exportar CSV</span>
        </button>
      </div>

      {/* KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-hidden">
        <div className="px-5 py-4 flex flex-col gap-1">
          <span className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Ventas netas ({data.label})
          </span>
          <span className="font-headline text-[26px] font-extrabold tracking-tight text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {formatCurrency(data.netSales)}
          </span>
          <span className="font-body text-[12px] font-semibold text-success">{data.compare}</span>
        </div>

        <div className="px-5 py-4 flex flex-col gap-1 border-t sm:border-t-0 sm:border-l border-light-outline-variant dark:border-dark-outline-variant">
          <span className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Tickets cobrados
          </span>
          <span className="font-headline text-[26px] font-extrabold tracking-tight text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {data.tickets}
          </span>
          <span className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {data.voided} anulados en el período
          </span>
        </div>

        <div className="px-5 py-4 flex flex-col gap-1 border-t xl:border-t-0 xl:border-l border-light-outline-variant dark:border-dark-outline-variant">
          <span className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Ticket promedio
          </span>
          <span className="font-headline text-[26px] font-extrabold tracking-tight text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {formatCurrency(data.avgTicket)}
          </span>
          <span className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Todas las cajas
          </span>
        </div>

        <div className="px-5 py-4 flex flex-col gap-1 border-t sm:border-l xl:border-t-0 border-light-outline-variant dark:border-dark-outline-variant">
          <span className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Descuentos aplicados
          </span>
          <span className="font-headline text-[26px] font-extrabold tracking-tight text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {formatCurrency(data.discounts)}
          </span>
          <span className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {((data.discounts / data.netSales) * 100).toFixed(1)}% de la venta neta
          </span>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-light-outline-variant dark:border-dark-outline-variant">
            <h2 className="font-headline text-[16px] font-bold text-light-on-surface dark:text-dark-on-surface">
              Ingresos por método de pago
            </h2>
            <p className="font-body text-[12.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Proporción real acumulada en {data.label.toLowerCase()}.
            </p>
          </div>
          <div className="px-5 py-4 flex flex-col gap-4">
            <div className="flex h-[14px] w-full rounded-full overflow-hidden bg-light-surface-container dark:bg-dark-surface-container gap-0.5">
              <div className="bg-success h-full" style={{ width: `${((data.cash / payTotal) * 100).toFixed(1)}%` }} />
              <div className="bg-light-primary dark:bg-dark-primary h-full" style={{ width: `${((data.card / payTotal) * 100).toFixed(1)}%` }} />
              <div className="bg-light-secondary dark:bg-dark-secondary h-full" style={{ width: `${((data.transfer / payTotal) * 100).toFixed(1)}%` }} />
            </div>

            <div className="flex flex-col gap-2.5 text-[13.5px]">
              {[
                { label: 'Efectivo', amount: data.cash, dot: 'bg-success' },
                { label: 'Tarjeta', amount: data.card, dot: 'bg-light-primary dark:bg-dark-primary' },
                { label: 'Transferencia', amount: data.transfer, dot: 'bg-light-secondary dark:bg-dark-secondary' },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span className={`w-2.5 h-2.5 rounded-full ${item.dot}`} aria-hidden="true" />
                    {item.label}
                  </span>
                  <span className="text-light-on-surface dark:text-dark-on-surface">
                    <strong className="font-mono tabular-nums">{formatCurrency(item.amount)}</strong>{' '}
                    <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      ({((item.amount / payTotal) * 100).toFixed(0)}%)
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="px-5 py-3.5 border-y border-light-outline-variant dark:border-dark-outline-variant">
            <h2 className="font-headline text-[16px] font-bold text-light-on-surface dark:text-dark-on-surface">
              Ventas por categoría
            </h2>
          </div>
          <div className="px-5 py-4 flex flex-col gap-3">
            {data.categories.map((c) => (
              <div key={c.label}>
                <div className="flex items-center justify-between mb-1 text-[13px]">
                  <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">{c.label}</span>
                  <span className="font-mono font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {formatCurrency(c.amount)} · {c.pct}%
                  </span>
                </div>
                <div className="h-[8px] w-full rounded-full bg-light-surface-container dark:bg-dark-surface-container overflow-hidden">
                  <div className="h-full rounded-full bg-light-primary dark:bg-dark-primary" style={{ width: `${c.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-light-outline-variant dark:border-dark-outline-variant">
            <h2 className="font-headline text-[16px] font-bold text-light-on-surface dark:text-dark-on-surface">
              Productos más vendidos
            </h2>
            <p className="font-body text-[12.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Ranking por ingresos generados.
            </p>
          </div>
          <div className="px-5 py-4 flex flex-col gap-3.5">
            {data.topProducts.map((p, idx) => (
              <div key={p.title}>
                <div className="flex items-baseline justify-between gap-2 mb-1">
                  <span className="font-body text-[13.5px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                    {idx + 1}. {p.title}{' '}
                    <span className="font-normal text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      ({p.qty} u.)
                    </span>
                  </span>
                  <span className="font-mono text-[13.5px] font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums shrink-0">
                    {formatCurrency(p.revenue)}
                  </span>
                </div>
                <div className="h-[8px] w-full rounded-full bg-light-surface-container dark:bg-dark-surface-container overflow-hidden">
                  <div
                    className="h-full rounded-full bg-success"
                    style={{ width: `${Math.round((p.revenue / maxProductRevenue) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Cashier control audit */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-light-outline-variant dark:border-dark-outline-variant">
          <h2 className="font-headline text-[16px] font-bold text-light-on-surface dark:text-dark-on-surface">
            Control operativo por cajero
          </h2>
          <p className="font-body text-[12.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Auditoría de anulaciones, descuentos manuales, cambios de precio y aperturas de gaveta sin venta.
          </p>
        </div>
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-light-surface-container-low dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant text-left">
                <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Colaborador</th>
                <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Rol</th>
                <th className="px-4 py-2.5 text-right font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Anulaciones</th>
                <th className="px-4 py-2.5 text-right font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Descuentos</th>
                <th className="px-4 py-2.5 text-right font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Cambios de precio</th>
                <th className="px-4 py-2.5 text-right font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Gaveta sin venta</th>
                <th className="px-4 py-2.5 text-right font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Impacto total</th>
              </tr>
            </thead>
            <tbody>
              {data.audit.map((a) => (
                <tr
                  key={a.name}
                  className="border-b last:border-b-0 border-light-outline-variant dark:border-dark-outline-variant"
                >
                  <td className="px-4 py-3 font-body text-[13.5px] font-bold text-light-on-surface dark:text-dark-on-surface">
                    {a.name}
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2.5 py-0.5 rounded-full bg-light-surface-container text-light-on-surface-variant dark:bg-dark-surface-container-high dark:text-dark-on-surface-variant font-label text-[12px] font-semibold">
                      {a.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[13.5px] tabular-nums text-light-on-surface dark:text-dark-on-surface">{a.voids}</td>
                  <td className="px-4 py-3 text-right font-mono text-[13.5px] tabular-nums text-light-on-surface dark:text-dark-on-surface">{a.discounts}</td>
                  <td className="px-4 py-3 text-right font-mono text-[13.5px] tabular-nums text-light-on-surface dark:text-dark-on-surface">{a.priceEdits}</td>
                  <td className="px-4 py-3 text-right font-mono text-[13.5px] tabular-nums text-light-on-surface dark:text-dark-on-surface">{a.drawerOpens}</td>
                  <td
                    className={`px-4 py-3 text-right font-mono text-[13.5px] font-bold tabular-nums ${
                      a.amount > 0
                        ? 'text-warning'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    {formatCurrency(a.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
