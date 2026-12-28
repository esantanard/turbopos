import { useEffect, useMemo, useRef, useState } from 'react';
import {
  PAYMENT_METHODS,
  POS_CATEGORIES,
  computeBillOptions,
  formatCurrency,
  formatCurrencyShort,
} from '../../data/posCatalog.js';
import BeverageArtwork from './BeverageArtwork.jsx';

/**
 * Primary split-screen POS checkout view (60% catalog / 40% active ticket).
 */
export default function CobroView({
  products,
  cart,
  folio,
  paymentMethod,
  cashReceived,
  lastSale,
  shiftClosed,
  onAddToCart,
  onUpdateQty,
  onClearCart,
  onSelectPaymentMethod,
  onChangeCashReceived,
  onCheckout,
  onDismissSale,
  onReprintSale,
  onOpenNumpad,
}) {
  const [activeCategory, setActiveCategory] = useState('todos');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [clearArmed, setClearArmed] = useState(false);
  const [tappedProductId, setTappedProductId] = useState(null);
  const searchInputRef = useRef(null);
  const categoriesRef = useRef(null);
  const clearTimerRef = useRef(null);
  const tapTimerRef = useRef(null);

  useEffect(() => {
    const el = categoriesRef.current;
    if (!el) return undefined;

    const handleWheel = (event) => {
      if (el.scrollWidth <= el.clientWidth) return;
      if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
        event.preventDefault();
        el.scrollLeft += event.deltaY;
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, []);

  useEffect(() => {
    return () => {
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  const cartQtyMap = useMemo(() => {
    const map = new Map();
    cart.forEach((item) => map.set(item.id, item.qty));
    return map;
  }, [cart]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      if (activeCategory !== 'todos' && product.category !== activeCategory) {
        return false;
      }
      if (!query) return true;
      return (
        product.title.toLowerCase().includes(query) ||
        product.name.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query) ||
        product.unit.toLowerCase().includes(query)
      );
    });
  }, [products, activeCategory, searchQuery]);

  const totals = useMemo(() => {
    let total = 0;
    let pieces = 0;
    cart.forEach((item) => {
      const product = products.find((p) => p.id === item.id);
      if (product) {
        total += product.price * item.qty;
        pieces += item.qty;
      }
    });
    const subtotal = total / 1.16;
    const tax = total - subtotal;
    return { total, pieces, lines: cart.length, subtotal, tax };
  }, [cart, products]);

  const isCash = paymentMethod === 'Efectivo';
  const billSuggestions = useMemo(
    () => computeBillOptions(totals.total),
    [totals.total],
  );
  const isCashValid = !isCash || (totals.total > 0 && cashReceived >= totals.total);
  const isCustomCash =
    totals.total > 0 &&
    cashReceived !== totals.total &&
    !billSuggestions.includes(cashReceived);

  const handleClearClick = () => {
    if (cart.length === 0) return;
    if (!clearArmed) {
      setClearArmed(true);
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
      clearTimerRef.current = setTimeout(() => setClearArmed(false), 3500);
      return;
    }
    if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    setClearArmed(false);
    onClearCart();
  };

  const quickAddProducts = useMemo(
    () =>
      ['caja-agua-24', 'gatorade-azul', 'cola-600']
        .map((id) => products.find((p) => p.id === id))
        .filter((p) => p && p.stock > 0),
    [products],
  );

  return (
    <div className="w-full h-full grid grid-cols-1 md:grid-cols-[minmax(0,1.54fr)_minmax(356px,1fr)] gap-3.5 px-4 py-3 min-h-0">
      {/* Left: Catalog Pane */}
      <section className="flex flex-col gap-3 min-h-0 min-w-0" aria-label="Catálogo de bebidas">
        <div className="flex items-start gap-2 shrink-0 min-w-0">
          <div
            ref={categoriesRef}
            role="tablist"
            aria-label="Categorías de bebidas"
            className="flex-1 min-w-0 flex items-center gap-[5px] pb-1.5 scroll-area-x"
          >
            {POS_CATEGORIES.map((category) => {
              const isActive = activeCategory === category.id;
              const count =
                category.id === 'todos'
                  ? products.length
                  : products.filter((p) => p.category === category.id).length;

              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={(event) => {
                    setActiveCategory(category.id);
                    event.currentTarget.scrollIntoView({
                      behavior: 'smooth',
                      block: 'nearest',
                      inline: 'nearest',
                    });
                  }}
                  className={
                    isActive
                      ? 'min-h-[44px] px-2.5 rounded-full bg-light-primary border border-light-primary text-light-on-primary dark:bg-dark-primary dark:border-dark-primary dark:text-dark-on-primary text-[12.5px] font-semibold inline-flex items-center gap-[5px] whitespace-nowrap shrink-0 transition-colors duration-state-change cursor-pointer'
                      : 'min-h-[44px] px-2.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface dark:bg-dark-surface-container-low dark:border-dark-outline-variant dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container-high text-[12.5px] font-semibold inline-flex items-center gap-[5px] whitespace-nowrap shrink-0 transition-colors duration-state-change cursor-pointer'
                  }
                >
                  <span>{category.label}</span>
                  <span
                    className={
                      isActive
                        ? 'font-mono text-[11px] font-semibold min-w-[18px] h-[18px] px-1 rounded-full bg-white/22 dark:bg-[#003352]/22 inline-flex items-center justify-center'
                        : 'font-mono text-[11px] font-semibold min-w-[18px] h-[18px] px-1 rounded-full bg-light-surface-container text-light-on-surface-variant dark:bg-dark-surface-container dark:text-dark-on-surface-variant inline-flex items-center justify-center'
                    }
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-expanded={searchOpen}
            aria-controls="pos-search-drawer"
            onClick={() => setSearchOpen((prev) => !prev)}
            className={
              searchOpen
                ? 'min-h-[44px] px-3 rounded-md border border-light-primary bg-light-secondary-container text-light-on-surface dark:border-dark-primary dark:bg-dark-secondary-container dark:text-dark-on-primary-container text-[12.5px] font-semibold inline-flex items-center gap-[5px] whitespace-nowrap shrink-0 transition-colors duration-state-change cursor-pointer'
                : 'min-h-[44px] px-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low dark:border-dark-outline-variant dark:bg-dark-surface-container-low dark:text-dark-on-surface dark:hover:bg-dark-surface-container-high text-[12.5px] font-semibold inline-flex items-center gap-[5px] whitespace-nowrap shrink-0 transition-colors duration-state-change cursor-pointer'
            }
          >
            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
              qr_code_scanner
            </span>
            <span>Buscar</span>
          </button>
        </div>

        {searchOpen && (
          <div
            id="pos-search-drawer"
            className="flex items-center gap-2 pl-3 pr-2 py-1 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-[1.5px] border-light-primary dark:border-dark-primary shrink-0 animate-fade-slide-in"
          >
            <span
              className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary"
              aria-hidden="true"
            >
              search
            </span>
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Buscar bebida o código SKU..."
              aria-label="Buscar bebida o código SKU"
              className="flex-1 min-w-0 h-9 bg-transparent border-none text-[14px] text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSearchOpen(false);
              }}
              aria-label="Limpiar y cerrar búsqueda"
              className="w-[44px] h-[44px] rounded-md text-light-on-surface-variant hover:bg-light-surface-container dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container inline-flex items-center justify-center cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        )}

        <div className="flex-1 min-h-0 pr-1 pb-2 scroll-area">
          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 content-start">
              {filteredProducts.map((product) => {
                const inCart = cartQtyMap.get(product.id) || 0;
                const remaining = Math.max(0, product.stock - inCart);
                const isOut = product.stock === 0;
                const isMaxed = !isOut && remaining === 0;
                const isSelected = inCart > 0;
                const isTapped = tappedProductId === product.id;

                return (
                  <button
                    key={product.id}
                    type="button"
                    disabled={isOut || isMaxed}
                    onClick={() => {
                      setTappedProductId(product.id);
                      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
                      tapTimerRef.current = setTimeout(() => {
                        setTappedProductId(null);
                      }, 220);
                      onAddToCart(product.id);
                    }}
                    className={[
                      'relative flex flex-col gap-2 min-h-[196px] p-[10px] border-2 rounded-lg text-left transition-all duration-state-change',
                      isTapped
                        ? 'border-light-primary dark:border-dark-primary'
                        : 'border-transparent',
                      isSelected
                        ? 'bg-light-primary-tint dark:bg-dark-primary-tint'
                        : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low',
                      isOut || isMaxed
                        ? 'opacity-60 cursor-not-allowed bg-light-surface-container-low dark:bg-dark-surface-container'
                        : 'cursor-pointer hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container active:border-light-primary dark:active:border-dark-primary active:scale-[0.98]',
                    ].join(' ')}
                  >
                    <div className="w-full flex items-center justify-between gap-1.5 min-h-[24px]">
                      <span className="px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-surface dark:bg-dark-secondary-container dark:text-dark-on-primary-container text-[11px] font-semibold whitespace-nowrap">
                        {product.unit}
                      </span>
                      {inCart > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-mono text-[12px] font-bold tabular-nums whitespace-nowrap">
                          ×{inCart}
                        </span>
                      )}
                    </div>

                    <div
                      className={`w-full h-[84px] rounded-md flex items-center justify-center overflow-hidden ${
                        isSelected
                          ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest'
                          : 'bg-light-surface-container-low dark:bg-dark-surface-container-lowest'
                      }`}
                    >
                      <BeverageArtwork product={product} />
                    </div>

                    <div className="flex flex-col gap-1 mt-auto w-full">
                      <span className="text-[14px] font-semibold leading-snug text-light-on-surface dark:text-dark-on-surface line-clamp-2">
                        {product.title}
                      </span>
                      <div className="flex items-baseline justify-between gap-1.5">
                        <span className="font-headline text-[19px] font-extrabold text-light-primary dark:text-dark-primary tracking-tight tabular-nums">
                          {formatCurrency(product.price)}
                        </span>
                        {isOut ? (
                          <span className="px-1.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container text-[11px] font-semibold whitespace-nowrap">
                            Agotado
                          </span>
                        ) : isMaxed ? (
                          <span className="px-1.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container text-[11px] font-semibold whitespace-nowrap">
                            Tope en ticket
                          </span>
                        ) : remaining <= 10 ? (
                          <span className="px-1.5 py-0.5 rounded-full bg-warning-container text-on-warning-container dark:bg-dark-warning-container dark:text-dark-on-warning-container text-[11px] font-semibold tabular-nums whitespace-nowrap">
                            Quedan {remaining}
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums whitespace-nowrap">
                            {remaining} disp.
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="p-10 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-dashed border-light-outline-variant dark:border-dark-outline-variant flex flex-col items-center gap-2.5 text-center text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
                search_off
              </span>
              <p className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                No hay bebidas que coincidan con “{searchQuery}”.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('todos');
                }}
                className="min-h-[44px] px-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface text-[13px] font-semibold cursor-pointer"
              >
                Mostrar todo el catálogo
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Right: Active Ticket Panel (3 Fixed Zones) */}
      <aside
        aria-label="Ticket activo"
        className="relative flex flex-col min-h-0 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-[var(--shadow-panel-light)] dark:shadow-[var(--shadow-panel-dark)] overflow-hidden"
      >
        {/* Zone 1: Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <h1 className="font-headline text-[17px] font-extrabold text-light-on-surface dark:text-dark-on-surface tracking-tight">
                Ticket actual
              </h1>
              <span className="font-mono text-[12.5px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {folio}
              </span>
            </div>
            <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {totals.lines === 0
                ? 'Sin productos'
                : `${totals.pieces} ${totals.pieces === 1 ? 'pza' : 'pzas'} · ${totals.lines} ${
                    totals.lines === 1 ? 'línea' : 'líneas'
                  }`}
            </p>
          </div>

          <button
            type="button"
            disabled={totals.lines === 0}
            onClick={handleClearClick}
            className={
              clearArmed
                ? 'min-h-[44px] px-3 rounded-md bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container text-[12.5px] font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors duration-state-change'
                : 'min-h-[44px] px-3 rounded-md text-light-tertiary hover:bg-light-error-container/60 dark:text-dark-tertiary dark:hover:bg-dark-error-container/50 text-[12.5px] font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors duration-state-change disabled:opacity-40 disabled:cursor-not-allowed'
            }
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              delete_sweep
            </span>
            <span>{clearArmed ? '¿Vaciar ticket?' : 'Vaciar'}</span>
          </button>
        </div>

        {/* Zone 2: Scrollable Line Items */}
        <div className="flex-1 min-h-0 px-3 py-2 flex flex-col gap-1.5 scroll-area">
          {cart.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-2.5 px-3 py-5 text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <div className="w-12 h-12 rounded-full bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  shopping_basket
                </span>
              </div>
              <p className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                Ticket vacío
              </p>
              <p className="text-[12.5px]">
                Toca un producto del catálogo o agrega un más vendido:
              </p>
              <div className="flex flex-wrap justify-center gap-1.5 mt-1">
                {quickAddProducts.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => onAddToCart(product.id)}
                    className="min-h-[44px] px-3 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface text-[12px] font-semibold inline-flex items-center gap-1 hover:border-light-primary hover:bg-light-secondary-container dark:hover:border-dark-primary dark:hover:bg-dark-secondary-container cursor-pointer transition-colors duration-state-change"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      add
                    </span>
                    <span>{product.title}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            cart.map((item) => {
              const product = products.find((p) => p.id === item.id);
              if (!product) return null;
              const isMaxed = item.qty >= product.stock;

              return (
                <div
                  key={item.id}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-[13.5px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                      {product.title}
                    </p>
                    <p className="text-[11.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {product.unit} · {formatCurrency(product.price)}
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(product.id, -1)}
                      aria-label={
                        item.qty === 1
                          ? `Quitar ${product.title}`
                          : `Disminuir ${product.title}`
                      }
                      className={`w-[44px] h-[44px] rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest inline-flex items-center justify-center hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high active:scale-95 transition-colors duration-state-change cursor-pointer ${
                        item.qty === 1
                          ? 'text-light-tertiary dark:text-dark-tertiary'
                          : 'text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        {item.qty === 1 ? 'delete' : 'remove'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onOpenNumpad({
                          type: 'cartQty',
                          id: product.id,
                          title: product.title,
                          hint: `Máx. ${product.stock} disp.`,
                          initialValue: item.qty,
                          isCurrency: false,
                        })
                      }
                      aria-label={`Editar cantidad de ${product.title}`}
                      className="min-w-[38px] h-[44px] px-1 rounded-md font-mono text-[14px] font-bold text-light-primary dark:text-dark-primary hover:bg-light-secondary-container dark:hover:bg-dark-secondary-container inline-flex items-center justify-center tabular-nums cursor-pointer transition-colors duration-state-change"
                    >
                      {item.qty}
                    </button>

                    <button
                      type="button"
                      disabled={isMaxed}
                      onClick={() => onUpdateQty(product.id, 1)}
                      aria-label={`Aumentar ${product.title}`}
                      className="w-[44px] h-[44px] rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface inline-flex items-center justify-center hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high active:scale-95 transition-colors duration-state-change cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        add
                      </span>
                    </button>
                  </div>

                  <span className="w-[68px] text-right font-mono text-[13px] font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums shrink-0">
                    {formatCurrency(product.price * item.qty)}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Zone 3: Anchored Checkout Footer */}
        <div className="shrink-0 px-3.5 pt-2.5 pb-3 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-2">
          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Método de pago">
            {PAYMENT_METHODS.map((method) => {
              const isSelected = paymentMethod === method.id;
              return (
                <button
                  key={method.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectPaymentMethod(method.id)}
                  className={
                    isSelected
                      ? 'min-h-[44px] px-1.5 rounded-md bg-light-secondary-container border-[1.5px] border-light-primary text-light-on-surface dark:bg-dark-secondary-container dark:border-dark-primary dark:text-dark-on-primary-container text-[11.5px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer transition-colors duration-state-change'
                      : 'min-h-[44px] px-1.5 rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-high dark:bg-dark-surface-container dark:border-dark-outline-variant dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container-high text-[11.5px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer transition-colors duration-state-change'
                  }
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {method.icon}
                  </span>
                  <span>{method.label}</span>
                </button>
              );
            })}
          </div>

          {isCash && (
            <div className="flex flex-col gap-1.5 pt-0.5">
              <div className="grid grid-cols-5 gap-[5px]">
                <button
                  type="button"
                  disabled={totals.total === 0}
                  aria-pressed={totals.total > 0 && cashReceived === totals.total}
                  onClick={() => onChangeCashReceived(totals.total)}
                  className={
                    totals.total > 0 && cashReceived === totals.total
                      ? 'min-h-[44px] px-1 rounded-md bg-light-primary border border-light-primary text-light-on-primary dark:bg-dark-primary dark:border-dark-primary dark:text-dark-on-primary text-[12px] font-semibold inline-flex items-center justify-center whitespace-nowrap cursor-pointer'
                      : 'min-h-[44px] px-1 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface dark:bg-dark-surface-container dark:border-dark-outline-variant dark:text-dark-on-surface text-[12px] font-semibold inline-flex items-center justify-center whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed'
                  }
                >
                  Exacto
                </button>
                {billSuggestions.map((value) => {
                  const active = totals.total > 0 && cashReceived === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      disabled={totals.total === 0}
                      aria-pressed={active}
                      onClick={() => onChangeCashReceived(value)}
                      className={
                        active
                          ? 'min-h-[44px] px-1 rounded-md bg-light-primary border border-light-primary text-light-on-primary dark:bg-dark-primary dark:border-dark-primary dark:text-dark-on-primary font-mono text-[11.5px] font-bold inline-flex items-center justify-center whitespace-nowrap cursor-pointer'
                          : 'min-h-[44px] px-1 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface dark:bg-dark-surface-container dark:border-dark-outline-variant dark:text-dark-on-surface font-mono text-[11.5px] font-bold inline-flex items-center justify-center whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed'
                      }
                    >
                      {formatCurrencyShort(value)}
                    </button>
                  );
                })}
                <button
                  type="button"
                  disabled={totals.total === 0}
                  aria-pressed={isCustomCash}
                  onClick={() =>
                    onOpenNumpad({
                      type: 'cashReceived',
                      title: 'Efectivo recibido',
                      hint: `Total: ${formatCurrency(totals.total)}`,
                      initialValue: cashReceived || '',
                      isCurrency: true,
                    })
                  }
                  className={
                    isCustomCash
                      ? 'min-h-[44px] px-1 rounded-md bg-light-primary border border-light-primary text-light-on-primary dark:bg-dark-primary dark:border-dark-primary dark:text-dark-on-primary text-[12px] font-semibold inline-flex items-center justify-center whitespace-nowrap cursor-pointer'
                      : 'min-h-[44px] px-1 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface dark:bg-dark-surface-container dark:border-dark-outline-variant dark:text-dark-on-surface text-[12px] font-semibold inline-flex items-center justify-center whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed'
                  }
                >
                  Otro
                </button>
              </div>

              <div
                className={
                  totals.total === 0
                    ? 'flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-light-surface-container text-light-on-surface-variant dark:bg-dark-surface-container dark:text-dark-on-surface-variant text-[13px] font-semibold'
                    : cashReceived < totals.total
                      ? 'flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container text-[13px] font-semibold'
                      : 'flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container text-[13px] font-semibold'
                }
              >
                <span className="truncate">
                  {totals.total === 0
                    ? 'Agrega productos para calcular cambio'
                    : cashReceived < totals.total
                      ? `Recibido ${formatCurrency(cashReceived)} · Faltan`
                      : `Recibido ${formatCurrency(cashReceived)} · Cambio a entregar`}
                </span>
                <span className="font-mono text-[15px] font-bold tabular-nums shrink-0">
                  {totals.total === 0
                    ? '$0.00'
                    : cashReceived < totals.total
                      ? formatCurrency(totals.total - cashReceived)
                      : formatCurrency(cashReceived - totals.total)}
                </span>
              </div>
            </div>
          )}

          <div className="flex items-baseline gap-1.5 text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums pt-0.5">
            <span>Subtotal {formatCurrency(totals.subtotal)}</span>
            <span>·</span>
            <span>IVA (16%) {formatCurrency(totals.tax)}</span>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <span className="font-headline text-[16px] font-bold text-light-on-surface dark:text-dark-on-surface">
              Total a pagar
            </span>
            <span className="font-headline text-[28px] font-extrabold leading-none tracking-tight text-light-primary dark:text-dark-primary tabular-nums">
              {formatCurrency(totals.total)}
            </span>
          </div>

          <button
            type="button"
            disabled={totals.total === 0 || !isCashValid || shiftClosed}
            onClick={onCheckout}
            className="w-full min-h-[54px] px-4 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-headline text-[16px] font-extrabold inline-flex items-center justify-center gap-2 hover:bg-light-primary-container dark:hover:bg-dark-on-primary-container active:scale-[0.99] transition-all duration-state-change cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-[21px]" aria-hidden="true">
              payments
            </span>
            <span>
              {shiftClosed ? 'Turno cerrado' : `Cobrar ${formatCurrency(totals.total)}`}
            </span>
          </button>
        </div>

        {/* Scoped Post-Checkout Confirmation Overlay */}
        {lastSale && (
          <div
            role="status"
            aria-live="polite"
            className="absolute inset-0 z-10 bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col items-center justify-center text-center px-5 py-6 gap-3.5 animate-fade-slide-in"
          >
            <div className="w-16 h-16 rounded-full bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container flex items-center justify-center">
              <span className="material-symbols-outlined filled text-[36px]" aria-hidden="true">
                check_circle
              </span>
            </div>
            <h2 className="font-headline text-[22px] font-extrabold text-light-on-surface dark:text-dark-on-surface">
              Ticket {lastSale.folio} cobrado
            </h2>
            <div className="w-full p-4 rounded-lg bg-success-container text-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container flex flex-col gap-0.5">
              <span className="text-[13px] font-semibold">
                {lastSale.method === 'Efectivo'
                  ? 'Cambio a entregar'
                  : `Cobrado con ${lastSale.method}`}
              </span>
              <span className="font-headline text-[38px] font-extrabold leading-tight tracking-tight tabular-nums">
                {lastSale.method === 'Efectivo'
                  ? formatCurrency(lastSale.change)
                  : formatCurrency(lastSale.total)}
              </span>
            </div>
            <div className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              <span>
                Total:{' '}
                <strong className="text-light-on-surface dark:text-dark-on-surface">
                  {formatCurrency(lastSale.total)}
                </strong>
              </span>
              <span>
                {lastSale.method} · {lastSale.pieces} pzas
              </span>
            </div>
            <div className="w-full grid grid-cols-[1fr_1.4fr] gap-2.5 mt-1">
              <button
                type="button"
                onClick={() => onReprintSale(lastSale.folio)}
                className="min-h-[48px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface text-[14px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
              >
                <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                  print
                </span>
                <span>Reimprimir</span>
              </button>
              <button
                type="button"
                onClick={onDismissSale}
                className="min-h-[48px] px-4 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-[14px] font-bold inline-flex items-center justify-center gap-1.5 hover:bg-light-primary-container dark:hover:bg-dark-on-primary-container cursor-pointer"
              >
                <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                  add_circle
                </span>
                <span>Nuevo ticket</span>
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
