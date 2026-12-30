import AdminDrawer from './AdminDrawer.jsx';
import TwoTapButton from './TwoTapButton.jsx';
import { formatSignedCurrency } from '../../data/adminData.js';
import { formatCurrency } from '../../data/posCatalog.js';

/**
 * Administrative ticket detail slide-over drawer with permission-aware voiding.
 */
export function AdminTicketDrawer({ ticket, canVoid, onVoid, onReprint, onClose }) {
  if (!ticket) return null;
  const isVoided = ticket.status === 'Anulado';

  return (
    <AdminDrawer
      title={ticket.folio}
      titleClassName="font-mono"
      subtitle={`${ticket.date} · ${ticket.time} · ${ticket.register} · ${ticket.cashier}`}
      onClose={onClose}
      footer={
        <>
          {!isVoided && canVoid ? (
            <TwoTapButton
              label="Anular venta"
              armedLabel="Confirmar anulación"
              onConfirm={() => onVoid(ticket.folio)}
            />
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={() => onReprint(ticket.folio)}
            className="min-h-[44px] px-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-[13.5px] font-semibold inline-flex items-center gap-2 hover:border-light-primary hover:text-light-primary dark:hover:border-dark-primary dark:hover:text-dark-primary cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              print
            </span>
            <span>Reimprimir</span>
          </button>
        </>
      }
    >
      <div className="flex items-center gap-2 flex-wrap">
        <span
          className={`px-2.5 py-0.5 rounded-full font-label text-[12px] font-semibold ${
            isVoided
              ? 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container'
              : 'bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container'
          }`}
        >
          {ticket.status}
        </span>
        <span className="px-2.5 py-0.5 rounded-full bg-light-surface-container text-light-on-surface-variant dark:bg-dark-surface-container-high dark:text-dark-on-surface-variant font-label text-[12px] font-semibold">
          {ticket.method}
        </span>
        {ticket.discount > 0 && (
          <span className="px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container dark:bg-dark-warning-container dark:text-dark-on-warning-container font-label text-[12px] font-semibold tabular-nums">
            Descuento {formatCurrency(ticket.discount)}
          </span>
        )}
      </div>

      {ticket.voidReason && (
        <div className="px-3.5 py-2.5 rounded-md bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container flex items-start gap-2 font-body text-[12.5px]">
          <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
            cancel
          </span>
          <span>Motivo de anulación: {ticket.voidReason}</span>
        </div>
      )}

      {ticket.note && (
        <div className="px-3.5 py-2.5 rounded-md bg-warning-container text-on-warning-container dark:bg-dark-warning-container dark:text-dark-on-warning-container flex items-start gap-2 font-body text-[12.5px]">
          <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
            sell
          </span>
          <span>{ticket.note}</span>
        </div>
      )}

      <div>
        <h3 className="font-headline text-[13.5px] font-bold text-light-on-surface dark:text-dark-on-surface mb-1.5">
          Partidas del ticket
        </h3>
        {ticket.items.map((item, idx) => (
          <div
            key={`${item.id || item.title}-${idx}`}
            className="py-2.5 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2.5"
          >
            <div className="min-w-0">
              <p className="font-body text-[13.5px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                {item.title}
              </p>
              <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {item.qty} × {formatCurrency(item.price)} · {item.unit}
              </p>
            </div>
            <span className="font-mono text-[13.5px] font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums shrink-0">
              {formatCurrency(item.qty * item.price)}
            </span>
          </div>
        ))}
      </div>

      <div className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2">
        {ticket.discount > 0 && (
          <div className="flex items-center justify-between text-[13px] text-warning font-semibold tabular-nums">
            <span>Descuento</span>
            <span className="font-mono">−{formatCurrency(ticket.discount)}</span>
          </div>
        )}
        <div className="flex items-baseline justify-between">
          <span className="font-body text-[15px] font-bold text-light-on-surface dark:text-dark-on-surface">
            Total
          </span>
          <span className="font-headline text-[22px] font-extrabold text-light-on-surface dark:text-dark-on-surface font-mono tabular-nums">
            {formatCurrency(ticket.total)}
          </span>
        </div>
        {ticket.method === 'Efectivo' && (
          <>
            <div className="flex items-center justify-between text-[12.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              <span>Efectivo recibido</span>
              <span className="font-mono">{formatCurrency(ticket.cashReceived)}</span>
            </div>
            <div className="flex items-center justify-between text-[12.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              <span>Cambio entregado</span>
              <span className="font-mono">{formatCurrency(ticket.change)}</span>
            </div>
          </>
        )}
      </div>
    </AdminDrawer>
  );
}

/**
 * Shift reconciliation audit slide-over drawer showing expected vs counted cash,
 * digital batch checks, denomination breakdown, and manual cash movements.
 */
export function ShiftAuditDrawer({ shift, onExport, onClose }) {
  if (!shift) return null;

  const bannerCls =
    shift.diff < 0
      ? 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container'
      : shift.status === 'Abierta'
        ? 'bg-light-primary-tint text-light-on-surface dark:bg-dark-primary-tint dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant'
        : 'bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container';

  const statusBadgeCls =
    shift.status === 'Abierta'
      ? 'bg-light-secondary-container text-light-on-surface dark:bg-dark-secondary-container dark:text-dark-on-primary-container'
      : shift.status === 'Con diferencia'
        ? 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container'
        : 'bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container';

  return (
    <AdminDrawer
      title={`${shift.register} · ${shift.cashier}`}
      subtitle={`${shift.openedAt} → ${shift.closedAt}`}
      onClose={onClose}
      footer={
        <>
          <span className={`px-2.5 py-0.5 rounded-full font-label text-[12px] font-semibold ${statusBadgeCls}`}>
            {shift.status}
          </span>
          <button
            type="button"
            onClick={() => onExport(shift.register)}
            className="min-h-[44px] px-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-[13.5px] font-semibold inline-flex items-center gap-2 hover:border-light-primary hover:text-light-primary dark:hover:border-dark-primary dark:hover:text-dark-primary cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              download
            </span>
            <span>Exportar corte</span>
          </button>
        </>
      }
    >
      <div className={`px-3.5 py-3 rounded-md flex items-center justify-between gap-3 ${bannerCls}`}>
        <div className="min-w-0">
          <p className="font-headline text-[14px] font-bold">{shift.status}</p>
          <p className="font-body text-[12px] mt-0.5">
            {shift.reason || 'Turno en curso sin cierre aún.'}
          </p>
        </div>
        <span className="font-mono text-[18px] font-extrabold tabular-nums shrink-0">
          {shift.countedCash === null ? '—' : formatSignedCurrency(shift.diff)}
        </span>
      </div>

      <div>
        <h3 className="font-headline text-[13.5px] font-bold text-light-on-surface dark:text-dark-on-surface mb-1.5">
          Resumen de efectivo
        </h3>
        {[
          { label: 'Fondo inicial', value: formatCurrency(shift.openingFund) },
          { label: 'Ventas en efectivo', value: formatCurrency(shift.cashSales) },
          { label: 'Retiros manuales', value: formatSignedCurrency(-shift.withdrawals) },
          { label: 'Esperado en gaveta', value: formatCurrency(shift.expectedCash), bold: true },
          {
            label: 'Contado físico',
            value: shift.countedCash === null ? '—' : formatCurrency(shift.countedCash),
            bold: true,
          },
        ].map((row) => (
          <div
            key={row.label}
            className={`py-2 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between text-[13.5px] ${
              row.bold ? 'font-bold text-light-on-surface dark:text-dark-on-surface' : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            <span>{row.label}</span>
            <span className="font-mono tabular-nums">{row.value}</span>
          </div>
        ))}
      </div>

      <div>
        <h3 className="font-headline text-[13.5px] font-bold text-light-on-surface dark:text-dark-on-surface mb-1.5">
          Lotes digitales
        </h3>
        {[
          { label: 'Tarjeta', amount: shift.cardSales, ok: shift.cardBatchOk },
          { label: 'Transferencia', amount: shift.transferSales, ok: shift.transferBatchOk },
        ].map((batch) => (
          <div
            key={batch.label}
            className="py-2 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2 text-[13.5px]"
          >
            <span className="text-light-on-surface dark:text-dark-on-surface">
              {batch.label}{' '}
              <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {formatCurrency(batch.amount)}
              </span>
            </span>
            <span
              className={`px-2 py-0.5 rounded-full font-label text-[12px] font-semibold ${
                batch.ok
                  ? 'bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container'
                  : 'bg-warning-container text-on-warning-container dark:bg-dark-warning-container dark:text-dark-on-warning-container'
              }`}
            >
              {batch.ok ? 'Conciliado' : 'Pendiente'}
            </span>
          </div>
        ))}
      </div>

      <div>
        <h3 className="font-headline text-[13.5px] font-bold text-light-on-surface dark:text-dark-on-surface mb-1.5">
          Desglose por denominación
        </h3>
        {shift.denoms.map((dn) => (
          <div
            key={dn.label}
            className="py-1.5 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between text-[13px]"
          >
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {dn.label} × <span className="font-mono tabular-nums">{dn.count}</span>
            </span>
            <span className="font-mono font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {formatCurrency(dn.value * dn.count)}
            </span>
          </div>
        ))}
      </div>

      <div>
        <h3 className="font-headline text-[13.5px] font-bold text-light-on-surface dark:text-dark-on-surface mb-1.5">
          Movimientos de caja
        </h3>
        {shift.movements.map((mv, idx) => (
          <div
            key={`${mv.time}-${idx}`}
            className="py-2 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2 text-[13px]"
          >
            <div className="min-w-0">
              <p className="font-semibold text-light-on-surface dark:text-dark-on-surface">{mv.type}</p>
              <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {mv.time} · {mv.note}
              </p>
            </div>
            <span
              className={`font-mono font-bold tabular-nums shrink-0 ${
                mv.amount < 0 ? 'text-light-error dark:text-dark-error' : 'text-success'
              }`}
            >
              {formatSignedCurrency(mv.amount)}
            </span>
          </div>
        ))}
      </div>
    </AdminDrawer>
  );
}
