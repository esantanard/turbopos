import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import ThemeToggle from '../components/ThemeToggle.jsx';
import UserMenu from '../components/UserMenu.jsx';
import { useAuth } from '../hooks/useAuth.js';
import {
  INITIAL_CART_ITEMS,
  PAYMENT_METHODS,
  POS_CATEGORIES,
  POS_PRODUCTS,
  formatCurrency,
} from '../data/posCatalog.js';

/**
 * Split POS checkout and cart view mounted at /admin.
 */
export default function PosPage() {
  const { user } = useAuth();
  const [cart, setCart] = useState(INITIAL_CART_ITEMS);
  const [activeCategory, setActiveCategory] = useState('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Efectivo');
  const [showToast, setShowToast] = useState(false);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    document.title = 'Cobro y carrito — HidraMax POS';
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return POS_PRODUCTS.filter((product) => {
      const matchesCategory =
        activeCategory === 'todos' || product.category === activeCategory;
      if (!matchesCategory) return false;

      if (!query) return true;
      return (
        product.name.toLowerCase().includes(query) ||
        product.title.toLowerCase().includes(query) ||
        product.unit.toLowerCase().includes(query) ||
        product.id.toLowerCase().includes(query)
      );
    });
  }, [activeCategory, searchQuery]);

  const total = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart],
  );
  const subtotal = total / 1.16;
  const tax = total - subtotal;

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, qty: item.qty + 1 } : item,
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.title,
          unit: product.unit,
          price: product.price,
          qty: 1,
        },
      ];
    });
  };

  const updateQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === id ? { ...item, qty: item.qty + delta } : item,
        )
        .filter((item) => item.qty > 0),
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;

    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }

    setShowToast(true);
    toastTimerRef.current = setTimeout(() => {
      setShowToast(false);
    }, 2600);
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface transition-colors duration-state-change ease-state-change">
      {/* Shared App Shell Header */}
      <header className="sticky top-0 z-20 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant px-page-margin py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-md transition-colors duration-state-change ease-state-change">
        <div className="flex items-center gap-gutter-sm">
          <div className="w-10 h-10 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0 transition-colors duration-state-change ease-state-change">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              local_drink
            </span>
          </div>
          <div className="flex flex-col">
            <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              HidraMax POS
            </span>
            <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Caja 01 · {user?.name || 'Sin sesión'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <nav
            aria-label="Navegación principal"
            className="flex items-center gap-gutter-xs bg-light-surface-container dark:bg-dark-surface-container p-gutter-xs rounded-md"
          >
            <Link
              to="/admin"
              aria-current="page"
              className="inline-flex items-center gap-gutter-xs min-h-[40px] px-gutter-md py-gutter-xs rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                point_of_sale
              </span>
              <span>Cobro</span>
            </Link>
            <button
              type="button"
              className="inline-flex items-center gap-gutter-xs min-h-[40px] px-gutter-md py-gutter-xs rounded-md text-light-on-surface-variant hover:bg-light-surface-container-high dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container-high font-label text-label-lg transition-colors duration-state-change ease-state-change cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                bar_chart
              </span>
              <span>Resumen</span>
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-gutter-xs min-h-[40px] px-gutter-md py-gutter-xs rounded-md text-light-on-surface-variant hover:bg-light-surface-container-high dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container-high font-label text-label-lg transition-colors duration-state-change ease-state-change cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                lock_clock
              </span>
              <span>Cierre de caja</span>
            </button>
          </nav>

          <ThemeToggle iconOnly />
          <UserMenu />
        </div>
      </header>

      {/* Main Split POS Workspace */}
      <main className="flex-1 grid grid-cols-12 gap-gutter-md p-page-margin items-start">
        {/* Left: Search, Categories & Product Grid */}
        <section className="col-span-12 md:col-span-7 flex flex-col gap-gutter-md">
          {/* Searchbar */}
          <label htmlFor="pos-search" className="flex flex-col gap-gutter-xs w-full">
            <span className="sr-only font-label text-label-lg">
              Buscar producto o código
            </span>
            <div className="relative flex items-center">
              <span
                className="material-symbols-outlined text-[20px] text-light-outline dark:text-dark-outline absolute left-3 pointer-events-none"
                aria-hidden="true"
              >
                qr_code_scanner
              </span>
              <input
                id="pos-search"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Buscar refresco, agua, Gatorade o escanear SKU..."
                className="w-full min-h-[44px] pl-10 pr-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none dark:bg-dark-surface-container-lowest dark:border-dark-outline-variant dark:text-dark-on-surface dark:placeholder:text-dark-outline dark:focus:border-dark-primary dark:focus:ring-dark-primary/20"
              />
            </div>
          </label>

          {/* Category Filter Chips */}
          <div
            className="flex flex-wrap items-center gap-gutter-sm"
            role="tablist"
            aria-label="Categorías de bebidas"
          >
            {POS_CATEGORIES.map((category) => {
              const isActive = activeCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(category.id)}
                  className={
                    isActive
                      ? 'min-h-10 px-gutter-md py-gutter-xs rounded-full bg-light-primary text-light-on-primary border border-transparent dark:bg-dark-primary dark:text-dark-on-primary font-label text-label-sm transition-colors duration-state-change ease-state-change cursor-pointer'
                      : 'min-h-10 px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low dark:bg-dark-surface-container-low dark:border-dark-outline-variant dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container-high font-label text-label-sm transition-colors duration-state-change ease-state-change cursor-pointer'
                  }
                >
                  <span>{category.label}</span>
                </button>
              );
            })}
          </div>

          {/* Product Grid */}
          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-gutter-md items-stretch">
              {filteredProducts.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => addToCart(product)}
                  className="text-left h-full p-gutter-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant dark:bg-dark-surface-container-low dark:border-dark-outline-variant flex flex-col gap-gutter-sm cursor-pointer transition-colors duration-state-change ease-state-change hover:border-light-primary hover:bg-light-surface-container-low dark:hover:border-dark-primary dark:hover:bg-dark-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary active:scale-[0.99]"
                >
                  <header className="w-full flex items-center justify-between gap-gutter-xs">
                    <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm">
                      {product.unit}
                    </span>
                    <span
                      className={
                        product.lowStock
                          ? 'font-label text-label-sm text-warning dark:text-warning-container tabular-nums'
                          : 'font-label text-label-sm text-success dark:text-success-container tabular-nums'
                      }
                    >
                      {product.stock} disp.
                    </span>
                  </header>

                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-full h-28 object-cover rounded-md bg-light-surface-container dark:bg-dark-surface-container"
                  />

                  <div className="flex flex-col gap-gutter-xs mt-auto w-full">
                    <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {product.title}
                    </h3>
                    <p className="font-headline text-headline-md text-light-primary dark:text-dark-primary tabular-nums">
                      {formatCurrency(product.price)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant dark:bg-dark-surface-container-low dark:border-dark-outline-variant text-center">
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No se encontraron productos para esta búsqueda.
              </p>
            </div>
          )}
        </section>

        {/* Right: Active Ticket & Checkout */}
        <aside className="col-span-12 md:col-span-5 sticky top-20 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant dark:bg-dark-surface-container-low dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-md transition-colors duration-state-change ease-state-change">
          <div className="flex items-center justify-between pb-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex items-center gap-gutter-sm">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Ticket actual
              </h2>
              <span className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                #T-0483
              </span>
            </div>
            <button
              type="button"
              onClick={clearCart}
              disabled={cart.length === 0}
              className="px-gutter-sm py-gutter-xs rounded-md text-light-tertiary hover:bg-light-error-container/50 dark:text-dark-tertiary dark:hover:bg-dark-error-container/40 font-label text-label-sm transition-colors duration-state-change ease-state-change disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            >
              Vaciar
            </button>
          </div>

          {/* Cart Line Items */}
          <div className="flex flex-col gap-gutter-sm">
            {cart.length === 0 ? (
              <p className="py-gutter-lg text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Toca un producto para agregarlo al ticket.
              </p>
            ) : (
              cart.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded-md bg-light-surface-container-low dark:bg-dark-surface-container"
                >
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                      {item.name}
                    </span>
                    <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {item.unit} · {formatCurrency(item.price)}
                    </span>
                  </div>

                  <div className="flex items-center gap-gutter-xs shrink-0">
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, -1)}
                      aria-label={`Disminuir ${item.name}`}
                      className="w-8 h-8 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface flex items-center justify-center hover:bg-light-surface-container-high dark:bg-dark-surface-container-lowest dark:border-dark-outline-variant dark:text-dark-on-surface dark:hover:bg-dark-surface-container-high transition-colors duration-state-change cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        remove
                      </span>
                    </button>
                    <span className="w-6 text-center font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, 1)}
                      aria-label={`Aumentar ${item.name}`}
                      className="w-8 h-8 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface flex items-center justify-center hover:bg-light-surface-container-high dark:bg-dark-surface-container-lowest dark:border-dark-outline-variant dark:text-dark-on-surface dark:hover:bg-dark-surface-container-high transition-colors duration-state-change cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        add
                      </span>
                    </button>
                  </div>

                  <span className="w-20 text-right font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums shrink-0">
                    {formatCurrency(item.price * item.qty)}
                  </span>
                </div>
              ))
            )}
          </div>

          {/* Payment Method Selector */}
          <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Método de pago
            </span>
            <div className="grid grid-cols-3 gap-gutter-xs">
              {PAYMENT_METHODS.map((method) => {
                const isSelected = paymentMethod === method.id;
                return (
                  <button
                    key={method.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setPaymentMethod(method.id)}
                    className={
                      isSelected
                        ? 'min-h-[40px] px-gutter-sm py-gutter-xs rounded-md bg-light-secondary-container text-light-on-secondary-container border border-light-primary dark:bg-dark-secondary-container dark:text-dark-on-secondary-container dark:border-dark-primary font-label text-label-sm transition-colors duration-state-change cursor-pointer'
                        : 'min-h-[40px] px-gutter-sm py-gutter-xs rounded-md bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-high dark:bg-dark-surface-container dark:text-dark-on-surface-variant dark:border-dark-outline-variant dark:hover:bg-dark-surface-container-high font-label text-label-sm transition-colors duration-state-change cursor-pointer'
                    }
                  >
                    <span>{method.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Totals */}
          <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex items-center justify-between">
              <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Subtotal
              </span>
              <span className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {formatCurrency(subtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                IVA (16%)
              </span>
              <span className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {formatCurrency(tax)}
              </span>
            </div>
            <div className="flex items-center justify-between pt-gutter-xs">
              <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Total a pagar
              </span>
              <span className="font-headline text-headline-lg text-light-primary dark:text-dark-primary tabular-nums">
                {formatCurrency(total)}
              </span>
            </div>
          </div>

          {/* Checkout Action */}
          <button
            type="button"
            onClick={handleCheckout}
            disabled={cart.length === 0}
            className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 dark:bg-dark-primary dark:text-dark-on-primary dark:hover:bg-dark-on-primary-container dark:focus-visible:ring-dark-primary dark:focus-visible:ring-offset-dark-surface-container-low active:scale-[0.99] disabled:opacity-45 disabled:pointer-events-none cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              payments
            </span>
            <span>Cobrar {formatCurrency(total)}</span>
          </button>

          {showToast && (
            <div
              role="status"
              className="p-gutter-sm rounded-md bg-success-container text-on-success-container dark:bg-on-success-container dark:text-success-container flex items-center gap-gutter-sm"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                check_circle
              </span>
              <span className="font-label text-label-sm">
                Cobro registrado correctamente.
              </span>
            </div>
          )}
        </aside>
      </main>
    </div>
  );
}
