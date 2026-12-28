import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ThemeToggle from '../components/ThemeToggle.jsx';
import UserMenu from '../components/UserMenu.jsx';
import CierreView from '../components/pos/CierreView.jsx';
import CobroView from '../components/pos/CobroView.jsx';
import ResumenView from '../components/pos/ResumenView.jsx';
import TactileNumpad from '../components/pos/TactileNumpad.jsx';
import TicketDetailDrawer from '../components/pos/TicketDetailDrawer.jsx';
import { useAuth } from '../hooks/useAuth.js';
import {
  INITIAL_CART_ITEMS,
  INITIAL_DENOMINATIONS,
  INITIAL_SHIFT_HISTORY,
  POS_PRODUCTS,
  computeBillOptions,
} from '../data/posCatalog.js';

const NAV_TABS = [
  { id: 'cobro', label: 'Cobro', icon: 'point_of_sale' },
  { id: 'resumen', label: 'Resumen', icon: 'bar_chart' },
  { id: 'cierre', label: 'Cierre de caja', icon: 'lock_clock' },
];

function formatFolio(num) {
  return '#T-' + String(num).padStart(4, '0');
}

function nowTime() {
  const d = new Date();
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

function calculateCartTotal(cart, products) {
  return cart.reduce((sum, item) => {
    const product = products.find((p) => p.id === item.id);
    return sum + (product ? product.price * item.qty : 0);
  }, 0);
}

/**
 * TurboPOS fixed tablet workstation shell orchestrating Cobro, Resumen, and Cierre de caja.
 */
export default function PosPage() {
  const { user } = useAuth();

  const [activeView, setActiveView] = useState('cobro');
  const [products, setProducts] = useState(() => POS_PRODUCTS.map((p) => ({ ...p })));
  const [cart, setCart] = useState(() => INITIAL_CART_ITEMS.map((c) => ({ ...c })));
  const [nextFolioNum, setNextFolioNum] = useState(483);
  const [paymentMethod, setPaymentMethod] = useState('Efectivo');
  const [cashReceived, setCashReceived] = useState(1200);
  const [lastSale, setLastSale] = useState(null);

  // Resumen state
  const [history, setHistory] = useState(() =>
    INITIAL_SHIFT_HISTORY.map((t) => ({ ...t, items: t.items.map((i) => ({ ...i })) })),
  );
  const [selectedTicketFolio, setSelectedTicketFolio] = useState(null);

  // Cierre state
  const [countMode, setCountMode] = useState('denom');
  const [denoms, setDenoms] = useState(() => INITIAL_DENOMINATIONS.map((d) => ({ ...d })));
  const [directCash, setDirectCash] = useState(2272);
  const [cardVerified, setCardVerified] = useState(false);
  const [transferVerified, setTransferVerified] = useState(false);
  const [selectedReason, setSelectedReason] = useState('');
  const [shiftClosed, setShiftClosed] = useState(false);

  // Overlays & feedback
  const [numpadContext, setNumpadContext] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    document.title = 'TurboPOS — Punto de venta';
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message) => {
    setToastMessage(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 2600);
  }, []);

  const syncCashForTotal = useCallback((nextTotal, currentCash) => {
    if (nextTotal <= 0) return 0;
    if (currentCash >= nextTotal) return currentCash;
    const suggestions = computeBillOptions(nextTotal);
    return suggestions[0] || nextTotal;
  }, []);

  const shiftTotals = useMemo(() => {
    const valid = history.filter((t) => t.status === 'Cobrado');
    const totalSales = valid.reduce((sum, t) => sum + t.total, 0);
    const cashSales = valid
      .filter((t) => t.method === 'Efectivo')
      .reduce((sum, t) => sum + t.total, 0);
    const cardSales = valid
      .filter((t) => t.method === 'Tarjeta')
      .reduce((sum, t) => sum + t.total, 0);
    const transferSales = valid
      .filter((t) => t.method === 'Transferencia')
      .reduce((sum, t) => sum + t.total, 0);
    const pieces = valid.reduce(
      (sum, t) => sum + t.items.reduce((a, i) => a + i.qty, 0),
      0,
    );
    const avg = valid.length ? totalSales / valid.length : 0;
    return { count: valid.length, totalSales, cashSales, cardSales, transferSales, pieces, avg };
  }, [history]);

  const selectedTicket = useMemo(
    () => history.find((t) => t.folio === selectedTicketFolio) || null,
    [history, selectedTicketFolio],
  );

  // Cart actions
  const handleAddToCart = useCallback(
    (productId) => {
      if (shiftClosed) {
        showToast('El turno está cerrado. Reabre la demo en Cierre de caja.');
        return;
      }
      if (lastSale) {
        setLastSale(null);
      }

      const product = products.find((p) => p.id === productId);
      if (!product || product.stock === 0) return;

      const existing = cart.find((c) => c.id === productId);
      const currentQty = existing ? existing.qty : 0;
      if (currentQty >= product.stock) {
        showToast(`No quedan más unidades de ${product.title}.`);
        return;
      }

      const nextCart = existing
        ? cart.map((c) => (c.id === productId ? { ...c, qty: c.qty + 1 } : c))
        : [...cart, { id: productId, qty: 1 }];

      setCart(nextCart);
      const nextTotal = calculateCartTotal(nextCart, products);
      setCashReceived((prev) => syncCashForTotal(nextTotal, prev));
    },
    [shiftClosed, lastSale, products, cart, showToast, syncCashForTotal],
  );

  const handleUpdateQty = useCallback(
    (productId, delta) => {
      const product = products.find((p) => p.id === productId);
      if (!product) return;

      const nextCart = cart
        .map((item) => {
          if (item.id !== productId) return item;
          return { ...item, qty: Math.min(product.stock, item.qty + delta) };
        })
        .filter((item) => item.qty > 0);

      setCart(nextCart);
      const nextTotal = calculateCartTotal(nextCart, products);
      setCashReceived((prev) => syncCashForTotal(nextTotal, prev));
    },
    [products, cart, syncCashForTotal],
  );

  const handleClearCart = useCallback(() => {
    setCart([]);
    setCashReceived(0);
    showToast('Ticket vaciado.');
  }, [showToast]);

  const handleSelectPaymentMethod = useCallback(
    (method) => {
      setPaymentMethod(method);
      if (method === 'Efectivo') {
        const total = calculateCartTotal(cart, products);
        setCashReceived((prev) => syncCashForTotal(total, prev));
      }
    },
    [cart, products, syncCashForTotal],
  );

  const handleCheckout = useCallback(() => {
    const total = calculateCartTotal(cart, products);
    if (total === 0 || shiftClosed) return;
    if (paymentMethod === 'Efectivo' && cashReceived < total) return;

    const folio = formatFolio(nextFolioNum);
    const soldItems = cart
      .map((item) => {
        const product = products.find((p) => p.id === item.id);
        if (!product) return null;
        return {
          id: product.id,
          title: product.title,
          unit: product.unit,
          price: product.price,
          qty: item.qty,
        };
      })
      .filter(Boolean);

    const pieces = soldItems.reduce((sum, item) => sum + item.qty, 0);
    const change = paymentMethod === 'Efectivo' ? cashReceived - total : 0;

    setProducts((prev) =>
      prev.map((product) => {
        const line = cart.find((c) => c.id === product.id);
        return line
          ? { ...product, stock: Math.max(0, product.stock - line.qty) }
          : product;
      }),
    );

    setHistory((prev) => [
      {
        folio,
        time: nowTime(),
        method: paymentMethod,
        status: 'Cobrado',
        cashReceived: paymentMethod === 'Efectivo' ? cashReceived : 0,
        change,
        items: soldItems,
        total,
      },
      ...prev,
    ]);

    setLastSale({ folio, total, pieces, method: paymentMethod, change });
    setCart([]);
    setCashReceived(0);
    setNextFolioNum((prev) => prev + 1);
  }, [cart, products, shiftClosed, paymentMethod, cashReceived, nextFolioNum]);

  // Resumen actions
  const handleVoidTicket = useCallback(
    (folio) => {
      setHistory((prev) =>
        prev.map((ticket) =>
          ticket.folio === folio ? { ...ticket, status: 'Anulado' } : ticket,
        ),
      );
      showToast(`Ticket ${folio} anulado.`);
    },
    [showToast],
  );

  const handleRestock = useCallback(
    (productId, qty) => {
      const target = products.find((p) => p.id === productId);
      setProducts((prev) =>
        prev.map((product) =>
          product.id === productId
            ? { ...product, stock: product.stock + qty }
            : product,
        ),
      );
      if (target) {
        showToast(`+${qty} unidades añadidas a ${target.title}.`);
      }
    },
    [products, showToast],
  );

  // Cierre actions
  const handleUpdateDenom = useCallback((denomId, count) => {
    setDenoms((prev) =>
      prev.map((d) => (d.id === denomId ? { ...d, count } : d)),
    );
  }, []);

  const handleCloseShift = useCallback(() => {
    setShiftClosed(true);
    showToast('Cierre de turno confirmado.');
  }, [showToast]);

  const handleReopenDemo = useCallback(() => {
    setShiftClosed(false);
    showToast('Turno reabierto en modo demo.');
  }, [showToast]);

  // Numpad apply
  const handleApplyNumpad = useCallback(
    (num) => {
      if (!numpadContext) return;

      if (numpadContext.type === 'cartQty') {
        const product = products.find((p) => p.id === numpadContext.id);
        if (product) {
          const clamped = Math.min(num, product.stock);
          const nextCart =
            clamped === 0
              ? cart.filter((c) => c.id !== product.id)
              : cart.map((c) => (c.id === product.id ? { ...c, qty: clamped } : c));
          setCart(nextCart);
          const nextTotal = calculateCartTotal(nextCart, products);
          setCashReceived((prev) => syncCashForTotal(nextTotal, prev));
          if (num > product.stock) {
            showToast(`Máximo disponible: ${product.stock} unidades.`);
          }
        }
      } else if (numpadContext.type === 'cashReceived') {
        setCashReceived(num);
      } else if (numpadContext.type === 'denom') {
        handleUpdateDenom(numpadContext.id, num);
      } else if (numpadContext.type === 'directCash') {
        setDirectCash(num);
      }

      setNumpadContext(null);
    },
    [numpadContext, products, cart, syncCashForTotal, showToast, handleUpdateDenom],
  );

  const cashierName = user?.name || 'Cajero';

  return (
    <div className="min-h-dvh md:h-dvh flex flex-col md:overflow-hidden bg-light-surface dark:bg-dark-surface transition-colors duration-state-change ease-state-change">
      {/* Shared App Shell Header */}
      <header className="sticky top-0 z-30 shrink-0 min-h-[62px] bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant px-4 py-2 md:py-0 grid grid-cols-[1fr_auto] md:grid-cols-[1fr_auto_1fr] items-center gap-3">
        {/* Left: Brand & live shift status */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-[38px] h-[38px] rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              local_drink
            </span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-headline text-[16px] font-extrabold leading-tight tracking-tight text-light-on-surface dark:text-dark-on-surface">
              TurboPOS
            </span>
            <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              <span
                aria-hidden="true"
                className={`w-[7px] h-[7px] rounded-full shrink-0 ${
                  shiftClosed ? 'bg-warning' : 'bg-success'
                }`}
              />
              <span className="truncate">
                Caja 01 · {shiftClosed ? 'Turno cerrado' : 'Turno 08:00'} · {cashierName}
              </span>
            </span>
          </div>
        </div>

        {/* Center: Segmented Navigation */}
        <nav
          role="tablist"
          aria-label="Navegación principal"
          className="col-span-2 md:col-span-1 order-3 md:order-2 flex items-center justify-center gap-1 p-1 rounded-md bg-light-surface-container dark:bg-dark-surface-container"
        >
          {NAV_TABS.map((tab) => {
            const isActive = activeView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveView(tab.id)}
                className={
                  isActive
                    ? 'min-h-[44px] px-3.5 rounded-[9px] bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-[13.5px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors duration-state-change'
                    : 'min-h-[44px] px-3.5 rounded-[9px] text-light-on-surface-variant hover:bg-light-surface-container-high hover:text-light-on-surface dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container-high dark:hover:text-dark-on-surface text-[13.5px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors duration-state-change'
                }
              >
                <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                  {tab.icon}
                </span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Theme Toggle & User Menu (#user-btn) */}
        <div className="order-2 md:order-3 flex items-center justify-end gap-2">
          <ThemeToggle iconOnly />
          <UserMenu shiftClosed={shiftClosed} registerLabel="Caja 01" />
        </div>
      </header>

      {/* Main View Area */}
      <main className="flex-1 min-h-0 md:overflow-hidden">
        <div key={activeView} className="w-full h-full animate-fade-slide-in">
          {activeView === 'cobro' && (
            <CobroView
              products={products}
              cart={cart}
              folio={formatFolio(nextFolioNum)}
              paymentMethod={paymentMethod}
              cashReceived={cashReceived}
              lastSale={lastSale}
              shiftClosed={shiftClosed}
              onAddToCart={handleAddToCart}
              onUpdateQty={handleUpdateQty}
              onClearCart={handleClearCart}
              onSelectPaymentMethod={handleSelectPaymentMethod}
              onChangeCashReceived={setCashReceived}
              onCheckout={handleCheckout}
              onDismissSale={() => setLastSale(null)}
              onReprintSale={(folio) => showToast(`Reimprimiendo ticket ${folio}...`)}
              onOpenNumpad={setNumpadContext}
            />
          )}

          {activeView === 'resumen' && (
            <ResumenView
              products={products}
              history={history}
              shiftTotals={shiftTotals}
              onSelectTicket={setSelectedTicketFolio}
              onRestock={handleRestock}
            />
          )}

          {activeView === 'cierre' && (
            <CierreView
              countMode={countMode}
              denoms={denoms}
              directCash={directCash}
              shiftTotals={shiftTotals}
              cardVerified={cardVerified}
              transferVerified={transferVerified}
              selectedReason={selectedReason}
              shiftClosed={shiftClosed}
              onChangeCountMode={setCountMode}
              onUpdateDenom={handleUpdateDenom}
              onToggleCardVerified={() => setCardVerified((prev) => !prev)}
              onToggleTransferVerified={() => setTransferVerified((prev) => !prev)}
              onSelectReason={setSelectedReason}
              onExportCut={() => showToast('Corte de caja exportado (vista demo).')}
              onCloseShift={handleCloseShift}
              onReopenDemo={handleReopenDemo}
              onOpenNumpad={setNumpadContext}
            />
          )}
        </div>
      </main>

      {/* Tactile Numpad Popover */}
      {numpadContext && (
        <TactileNumpad
          context={numpadContext}
          onApply={handleApplyNumpad}
          onClose={() => setNumpadContext(null)}
        />
      )}

      {/* Slide-Over Ticket Detail Drawer */}
      {selectedTicket && (
        <TicketDetailDrawer
          ticket={selectedTicket}
          onReprint={(folio) => showToast(`Reimprimiendo ${folio}...`)}
          onVoid={handleVoidTicket}
          onClose={() => setSelectedTicketFolio(null)}
        />
      )}

      {/* Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-light-inverse-surface text-light-inverse-on-surface dark:bg-dark-inverse-surface dark:text-dark-inverse-on-surface text-[13.5px] font-semibold inline-flex items-center gap-2 shadow-[var(--shadow-toast-light)] dark:shadow-[var(--shadow-toast-dark)] animate-fade-slide-in"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            info
          </span>
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
