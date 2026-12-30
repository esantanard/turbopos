import { useState } from 'react';
import { useOutletContext } from 'react-router';
import BeverageArtwork from '../pos/BeverageArtwork.jsx';
import { ADMIN_CATEGORIES, getCategoryLabel } from '../../data/adminData.js';
import { formatCurrency } from '../../data/posCatalog.js';

/**
 * Catalog and inventory management view (/app/admin/productos) with search,
 * category/stock filters, and dense table opening the 2-tab ProductDrawer.
 */
export default function ProductsSection() {
  const { products, can, onOpenProduct } = useOutletContext();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('todos');
  const [stockFilter, setStockFilter] = useState('todos');

  const query = search.trim().toLowerCase();
  const filtered = products.filter((p) => {
    if (categoryFilter !== 'todos' && p.category !== categoryFilter) return false;
    if (stockFilter === 'low' && !(p.stock > 0 && p.stock <= p.minStock)) return false;
    if (stockFilter === 'out' && p.stock !== 0) return false;
    if (query && !`${p.title} ${p.name} ${p.sku} ${p.unit}`.toLowerCase().includes(query)) {
      return false;
    }
    return true;
  });

  const lowCount = products.filter((p) => p.stock > 0 && p.stock <= p.minStock).length;
  const outCount = products.filter((p) => p.stock === 0).length;

  return (
    <div className="max-w-[1440px] mx-auto flex flex-col gap-4 animate-fade-slide-in">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 flex-wrap flex-1 min-w-[260px]">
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
              placeholder="Buscar por nombre, presentación o SKU..."
              className="w-full min-h-[44px] pl-10 pr-3.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-body text-[13.5px] placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
            />
          </div>

          <div
            role="tablist"
            aria-label="Estado de stock"
            className="inline-flex items-center gap-1 p-1 rounded-md bg-light-surface-container dark:bg-dark-surface-container"
          >
            {[
              { id: 'todos', label: 'Todos' },
              { id: 'low', label: `Stock bajo (${lowCount})` },
              { id: 'out', label: `Agotados (${outCount})` },
            ].map((tab) => {
              const active = stockFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStockFilter(tab.id)}
                  className={`min-h-[40px] px-3 rounded-[9px] font-label text-[13px] font-semibold cursor-pointer whitespace-nowrap transition-colors duration-state-change ${
                    active
                      ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface shadow-[var(--shadow-segmented-active-light)] dark:shadow-[var(--shadow-segmented-active-dark)]'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {can('products.create') && (
          <button
            type="button"
            onClick={() => onOpenProduct('new')}
            className="min-h-[44px] px-4 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[13.5px] font-semibold inline-flex items-center gap-2 hover:bg-light-primary-container cursor-pointer transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
              add
            </span>
            <span>Nuevo producto</span>
          </button>
        )}
      </div>

      {/* Category Chips */}
      <div role="tablist" aria-label="Categorías" className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          role="tab"
          aria-selected={categoryFilter === 'todos'}
          onClick={() => setCategoryFilter('todos')}
          className={`min-h-[44px] px-3.5 rounded-full border font-label text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors duration-state-change ${
            categoryFilter === 'todos'
              ? 'bg-light-primary border-light-primary text-light-on-primary dark:bg-dark-primary dark:border-dark-primary dark:text-dark-on-primary'
              : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant dark:bg-dark-surface-container-low dark:border-dark-outline-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
          }`}
        >
          <span>Todos</span>
          <span className="font-mono text-[11.5px] opacity-85">{products.length}</span>
        </button>

        {ADMIN_CATEGORIES.map((c) => {
          const count = products.filter((p) => p.category === c.id).length;
          const active = categoryFilter === c.id;
          return (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategoryFilter(c.id)}
              className={`min-h-[44px] px-3.5 rounded-full border font-label text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors duration-state-change ${
                active
                  ? 'bg-light-primary border-light-primary text-light-on-primary dark:bg-dark-primary dark:border-dark-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant dark:bg-dark-surface-container-low dark:border-dark-outline-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
              }`}
            >
              <span>{c.label}</span>
              <span className="font-mono text-[11.5px] opacity-85">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Table */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-10 flex flex-col items-center text-center gap-2.5">
            <span className="material-symbols-outlined text-[36px] text-light-outline dark:text-dark-outline" aria-hidden="true">
              inventory_2
            </span>
            <h3 className="font-headline text-[16px] font-bold text-light-on-surface dark:text-dark-on-surface">
              Sin productos que coincidan
            </h3>
            <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-[360px]">
              Ajusta el término de búsqueda o limpia los filtros de categoría y stock.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategoryFilter('todos');
                setStockFilter('todos');
              }}
              className="min-h-[44px] px-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-[13.5px] font-semibold cursor-pointer hover:border-light-primary hover:text-light-primary dark:hover:border-dark-primary dark:hover:text-dark-primary"
            >
              Limpiar filtros
            </button>
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse min-w-[700px]">
              <thead>
                <tr className="bg-light-surface-container-low dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant text-left">
                  <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Producto</th>
                  <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">SKU</th>
                  <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Categoría</th>
                  <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Presentación</th>
                  <th className="px-4 py-2.5 text-right font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Precio</th>
                  <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Existencia</th>
                  <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Estado</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => onOpenProduct(p.id)}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onOpenProduct(p.id);
                      }
                    }}
                    className="border-b last:border-b-0 border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-primary-tint dark:hover:bg-dark-primary-tint cursor-pointer transition-colors duration-state-change"
                  >
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-[48px] h-[44px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center p-1 shrink-0">
                          <BeverageArtwork product={p} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-body text-[13.5px] font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                            {p.title}
                          </p>
                          <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                            {p.name}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[13px] text-light-on-surface dark:text-dark-on-surface">
                      {p.sku}
                    </td>
                    <td className="px-4 py-2.5 font-body text-[13.5px] text-light-on-surface dark:text-dark-on-surface">
                      {getCategoryLabel(p.category)}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-light-surface-container text-light-on-surface-variant dark:bg-dark-surface-container-high dark:text-dark-on-surface-variant font-label text-[12px] font-semibold">
                        {p.unit}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-[13.5px] font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {formatCurrency(p.price)}
                    </td>
                    <td className="px-4 py-2.5">
                      {p.stock === 0 ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container font-label text-[12px] font-semibold">
                          Agotado
                        </span>
                      ) : p.stock <= p.minStock ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container dark:bg-dark-warning-container dark:text-dark-on-warning-container font-label text-[12px] font-semibold tabular-nums">
                          Quedan {p.stock}
                        </span>
                      ) : (
                        <span className="font-mono text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                          {p.stock} disp.
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-label text-[12px] font-semibold ${
                          p.active
                            ? 'bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container'
                            : 'bg-light-surface-container text-light-on-surface-variant dark:bg-dark-surface-container-high dark:text-dark-on-surface-variant'
                        }`}
                      >
                        {p.active ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
