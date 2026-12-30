import { useState } from 'react';
import AdminDrawer from './AdminDrawer.jsx';
import TwoTapButton from './TwoTapButton.jsx';
import BeverageArtwork from '../pos/BeverageArtwork.jsx';
import { ADMIN_CATEGORIES, ADMIN_UNITS } from '../../data/adminData.js';

/**
 * Two-tab slide-over drawer for creating/editing a product and registering stock adjustments.
 */
export default function ProductDrawer({
  product,
  canCreate,
  canUpdate,
  canDelete,
  onSave,
  onAdjustStock,
  onToggleActive,
  onClose,
}) {
  const isNew = !product;
  const current = product || {
    id: 'new',
    sku: '',
    title: '',
    name: '',
    category: 'refrescos',
    unit: 'Unidad',
    stock: 24,
    minStock: 10,
    price: 20,
    active: true,
    image: null,
    shape: 'bottle',
    liquid: '#BFE4F8',
    accent: '#0369A1',
    cap: '#00507D',
    movements: [],
  };

  const [tab, setTab] = useState('ficha');
  const [title, setTitle] = useState(current.title);
  const [sku, setSku] = useState(current.sku);
  const [name, setName] = useState(current.name);
  const [category, setCategory] = useState(current.category);
  const [unit, setUnit] = useState(current.unit);
  const [price, setPrice] = useState(String(current.price));
  const [minStock, setMinStock] = useState(String(current.minStock));
  const [initialStock, setInitialStock] = useState('24');
  const [formError, setFormError] = useState('');

  // Stock adjustment form state
  const [adjType, setAdjType] = useState('add');
  const [adjQty, setAdjQty] = useState('12');
  const [adjReason, setAdjReason] = useState('');
  const [adjError, setAdjError] = useState('');

  const canEdit = isNew ? canCreate : canUpdate;

  const handleSaveProduct = (event) => {
    event.preventDefault();
    if (!canEdit) return;
    const trimmedTitle = title.trim();
    const trimmedSku = sku.trim().toUpperCase();
    if (!trimmedTitle || !trimmedSku) {
      setFormError('Nombre corto y código SKU son obligatorios.');
      return;
    }
    setFormError('');
    onSave({
      id: isNew ? null : current.id,
      title: trimmedTitle,
      sku: trimmedSku,
      name: name.trim() || trimmedTitle,
      category,
      unit,
      price: Math.max(0, Number(price || 0)),
      minStock: Math.max(0, Number(minStock || 0)),
      stock: isNew ? Math.max(0, Number(initialStock || 0)) : current.stock,
    });
  };

  const handleStockSubmit = (event) => {
    event.preventDefault();
    if (!canUpdate || isNew) return;
    const qty = Math.max(0, Number(adjQty || 0));
    const reason = adjReason.trim();
    if (!reason) {
      setAdjError('Indica un motivo para registrar el movimiento.');
      return;
    }
    if (adjType !== 'set' && qty <= 0) {
      setAdjError('La cantidad debe ser mayor a cero.');
      return;
    }
    setAdjError('');
    onAdjustStock(current.id, { type: adjType, qty, reason });
    setAdjReason('');
  };

  const previewProduct = {
    ...current,
    shape: isNew
      ? unit === 'Caja x24'
        ? 'crate'
        : unit === 'Six-pack'
          ? 'sixpack'
          : 'bottle'
      : current.shape,
  };

  return (
    <AdminDrawer
      title={isNew ? 'Nuevo producto' : current.title}
      subtitle={
        isNew
          ? 'Agrega un artículo al catálogo del POS'
          : `${current.sku} · ${current.unit} · ${current.stock} en existencia`
      }
      leading={
        <div className="w-[52px] h-[48px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center p-1 shrink-0">
          <BeverageArtwork product={previewProduct} />
        </div>
      }
      tabs={
        !isNew && (
          <>
            <button
              type="button"
              onClick={() => setTab('ficha')}
              className={`min-h-[42px] px-0.5 border-b-2 font-label text-[13.5px] font-semibold cursor-pointer whitespace-nowrap transition-colors duration-state-change ${
                tab === 'ficha'
                  ? 'border-light-primary text-light-primary dark:border-dark-primary dark:text-dark-primary'
                  : 'border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              Ficha del producto
            </button>
            <button
              type="button"
              onClick={() => setTab('stock')}
              className={`min-h-[42px] px-0.5 border-b-2 font-label text-[13.5px] font-semibold cursor-pointer whitespace-nowrap transition-colors duration-state-change ${
                tab === 'stock'
                  ? 'border-light-primary text-light-primary dark:border-dark-primary dark:text-dark-primary'
                  : 'border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              Movimientos de stock ({current.movements.length})
            </button>
          </>
        )
      }
      onClose={onClose}
      footer={
        <>
          {!isNew && canDelete ? (
            <TwoTapButton
              label={current.active ? 'Desactivar' : 'Reactivar'}
              armedLabel={current.active ? 'Confirmar desactivar' : 'Confirmar reactivar'}
              onConfirm={() => onToggleActive(current.id)}
            />
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-[13.5px] font-semibold hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
            >
              Cerrar
            </button>
            {tab === 'ficha' && canEdit && (
              <button
                type="submit"
                form="admin-product-form"
                className="min-h-[44px] px-4 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[13.5px] font-semibold hover:bg-light-primary-container cursor-pointer"
              >
                {isNew ? 'Crear producto' : 'Guardar cambios'}
              </button>
            )}
          </div>
        </>
      }
    >
      {tab === 'ficha' ? (
        <form id="admin-product-form" onSubmit={handleSaveProduct} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5" noValidate>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="pf-title" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Nombre corto (mostrador)
            </label>
            <input
              id="pf-title"
              disabled={!canEdit}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Coca-Cola 600ml"
              className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] placeholder:text-light-outline disabled:bg-light-surface-container-low dark:disabled:bg-dark-surface-container disabled:cursor-not-allowed focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="pf-sku" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Código SKU
            </label>
            <input
              id="pf-sku"
              disabled={!canEdit}
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="BEB-009"
              className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-mono text-[13.5px] placeholder:text-light-outline disabled:bg-light-surface-container-low dark:disabled:bg-dark-surface-container disabled:cursor-not-allowed focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2 flex flex-col gap-1.5">
            <label htmlFor="pf-name" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Descripción completa
            </label>
            <input
              id="pf-name"
              disabled={!canEdit}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nombre completo para factura y reportes"
              className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] placeholder:text-light-outline disabled:bg-light-surface-container-low dark:disabled:bg-dark-surface-container disabled:cursor-not-allowed focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="pf-cat" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Categoría
            </label>
            <select
              id="pf-cat"
              disabled={!canEdit}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] disabled:bg-light-surface-container-low dark:disabled:bg-dark-surface-container disabled:cursor-not-allowed focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
            >
              {ADMIN_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="pf-unit" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Presentación
            </label>
            <select
              id="pf-unit"
              disabled={!canEdit}
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] disabled:bg-light-surface-container-low dark:disabled:bg-dark-surface-container disabled:cursor-not-allowed focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
            >
              {ADMIN_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="pf-price" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Precio de venta ($)
            </label>
            <input
              id="pf-price"
              type="number"
              step="0.01"
              min="0"
              disabled={!canEdit}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-mono text-[13.5px] disabled:bg-light-surface-container-low dark:disabled:bg-dark-surface-container disabled:cursor-not-allowed focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="pf-min" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Stock mínimo de alerta
            </label>
            <input
              id="pf-min"
              type="number"
              min="0"
              disabled={!canEdit}
              value={minStock}
              onChange={(e) => setMinStock(e.target.value)}
              className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-mono text-[13.5px] disabled:bg-light-surface-container-low dark:disabled:bg-dark-surface-container disabled:cursor-not-allowed focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
            />
          </div>

          {isNew && (
            <div className="sm:col-span-2 flex flex-col gap-1.5">
              <label htmlFor="pf-stock" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Stock inicial
              </label>
              <input
                id="pf-stock"
                type="number"
                min="0"
                value={initialStock}
                onChange={(e) => setInitialStock(e.target.value)}
                className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-mono text-[13.5px] focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
              />
            </div>
          )}

          {formError && (
            <div role="alert" className="sm:col-span-2 px-3.5 py-2.5 rounded-md bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container font-body text-[13px] font-semibold">
              {formError}
            </div>
          )}
        </form>
      ) : (
        <>
          <div className="px-3.5 py-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-primary-tint dark:bg-dark-primary-tint flex items-center gap-2.5 font-body text-[12.5px] text-light-on-surface dark:text-dark-on-surface">
            <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true">
              inventory
            </span>
            <span>
              Existencia actual:{' '}
              <strong className="font-mono tabular-nums">
                {current.stock} {current.unit.toLowerCase()}
              </strong>{' '}
              · Mínimo de alerta:{' '}
              <strong className="font-mono tabular-nums">{current.minStock}</strong>
            </span>
          </div>

          {canUpdate && (
            <form
              onSubmit={handleStockSubmit}
              className="p-3.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container grid grid-cols-1 sm:grid-cols-2 gap-3"
              noValidate
            >
              <div className="flex flex-col gap-1">
                <label htmlFor="sa-type" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Tipo de ajuste
                </label>
                <select
                  id="sa-type"
                  value={adjType}
                  onChange={(e) => setAdjType(e.target.value)}
                  className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                >
                  <option value="add">Entrada (+)</option>
                  <option value="sub">Merma / Salida (−)</option>
                  <option value="set">Conteo físico (=)</option>
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="sa-qty" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Cantidad
                </label>
                <input
                  id="sa-qty"
                  type="number"
                  min={adjType === 'set' ? '0' : '1'}
                  value={adjQty}
                  onChange={(e) => setAdjQty(e.target.value)}
                  className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-mono text-[13.5px] focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2 flex flex-col gap-1">
                <label htmlFor="sa-reason" className="font-label text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Motivo (obligatorio)
                </label>
                <input
                  id="sa-reason"
                  value={adjReason}
                  onChange={(e) => {
                    setAdjReason(e.target.value);
                    if (adjError) setAdjError('');
                  }}
                  placeholder="Ej. Entrega proveedor, merma o conteo"
                  className="min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] placeholder:text-light-outline focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                />
              </div>
              {adjError && (
                <div role="alert" className="sm:col-span-2 font-label text-[12px] text-light-error dark:text-dark-error">
                  {adjError}
                </div>
              )}
              <button
                type="submit"
                className="sm:col-span-2 min-h-[44px] px-4 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[13.5px] font-semibold hover:bg-light-primary-container cursor-pointer"
              >
                Aplicar ajuste de stock
              </button>
            </form>
          )}

          <div>
            <h3 className="font-headline text-[13.5px] font-bold text-light-on-surface dark:text-dark-on-surface mb-2">
              Historial de movimientos
            </h3>
            {current.movements.length === 0 ? (
              <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Sin movimientos registrados aún.
              </p>
            ) : (
              current.movements.map((mv, idx) => (
                <div
                  key={`${mv.date}-${idx}`}
                  className="py-2.5 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <p className="font-body text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {mv.type} · {mv.reason}
                    </p>
                    <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {mv.date} · {mv.user}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`font-mono text-[13px] font-bold tabular-nums ${
                        String(mv.delta).startsWith('+')
                          ? 'text-success'
                          : String(mv.delta).startsWith('-')
                            ? 'text-light-error dark:text-dark-error'
                            : 'text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      {mv.delta}
                    </p>
                    <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      Saldo {mv.balance}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </AdminDrawer>
  );
}
