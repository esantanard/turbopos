import { create } from 'zustand';
import {
  INITIAL_CART_ITEMS,
  INITIAL_DENOMINATIONS,
  INITIAL_SHIFT_HISTORY,
  POS_PRODUCTS,
  computeBillOptions,
  formatFolio,
  nowTime,
} from '../data/posCatalog';

let toastTimer = null;

function calculateCartTotal(cart, products) {
  return cart.reduce((sum, item) => {
    const product = products.find((p) => p.id === item.id);
    return sum + (product ? product.price * item.qty : 0);
  }, 0);
}

function syncCashForTotal(nextTotal, currentCash) {
  if (nextTotal <= 0) return 0;
  if (currentCash >= nextTotal) return currentCash;
  const suggestions = computeBillOptions(nextTotal);
  return suggestions[0] || nextTotal;
}

export function computeShiftTotals(history) {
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
  return {
    count: valid.length,
    totalSales,
    cashSales,
    cardSales,
    transferSales,
    pieces,
    avg,
  };
}

export const usePosStore = create((set, get) => ({
  products: POS_PRODUCTS.map((p) => ({ ...p })),
  cart: INITIAL_CART_ITEMS.map((c) => ({ ...c })),
  nextFolioNum: 483,
  paymentMethod: 'Efectivo',
  cashReceived: 1200,
  lastSale: null,

  // Resumen
  history: INITIAL_SHIFT_HISTORY.map((t) => ({
    ...t,
    items: t.items.map((i) => ({ ...i })),
  })),
  selectedTicketFolio: null,

  // Cierre
  countMode: 'denom',
  denoms: INITIAL_DENOMINATIONS.map((d) => ({ ...d })),
  directCash: 2272,
  cardVerified: false,
  transferVerified: false,
  selectedReason: '',
  shiftClosed: false,

  // Overlays & feedback
  numpadContext: null,
  toastMessage: null,

  showToast: (message) => {
    set({ toastMessage: message });
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      set({ toastMessage: null });
    }, 2600);
  },

  addToCart: (productId) => {
    const state = get();
    if (state.shiftClosed) {
      state.showToast('El turno está cerrado. Reabre la demo en Cierre de caja.');
      return;
    }

    const product = state.products.find((p) => p.id === productId);
    if (!product || product.stock === 0) return;

    const existing = state.cart.find((c) => c.id === productId);
    const currentQty = existing ? existing.qty : 0;
    if (currentQty >= product.stock) {
      state.showToast(`No quedan más unidades de ${product.title}.`);
      return;
    }

    const nextCart = existing
      ? state.cart.map((c) => (c.id === productId ? { ...c, qty: c.qty + 1 } : c))
      : [...state.cart, { id: productId, qty: 1 }];

    const nextTotal = calculateCartTotal(nextCart, state.products);
    set({
      lastSale: null,
      cart: nextCart,
      cashReceived: syncCashForTotal(nextTotal, state.cashReceived),
    });
  },

  updateQty: (productId, delta) => {
    const state = get();
    const product = state.products.find((p) => p.id === productId);
    if (!product) return;

    const nextCart = state.cart
      .map((item) => {
        if (item.id !== productId) return item;
        return { ...item, qty: Math.min(product.stock, item.qty + delta) };
      })
      .filter((item) => item.qty > 0);

    const nextTotal = calculateCartTotal(nextCart, state.products);
    set({
      cart: nextCart,
      cashReceived: syncCashForTotal(nextTotal, state.cashReceived),
    });
  },

  clearCart: () => {
    set({ cart: [], cashReceived: 0 });
    get().showToast('Ticket vaciado.');
  },

  selectPaymentMethod: (method) => {
    const state = get();
    if (method === 'Efectivo') {
      const total = calculateCartTotal(state.cart, state.products);
      set({
        paymentMethod: method,
        cashReceived: syncCashForTotal(total, state.cashReceived),
      });
    } else {
      set({ paymentMethod: method });
    }
  },

  setCashReceived: (amount) => {
    set({ cashReceived: Math.max(0, Number(amount) || 0) });
  },

  checkout: () => {
    const state = get();
    const total = calculateCartTotal(state.cart, state.products);
    if (total === 0 || state.shiftClosed) return;
    if (state.paymentMethod === 'Efectivo' && state.cashReceived < total) return;

    const folio = formatFolio(state.nextFolioNum);
    const soldItems = state.cart
      .map((item) => {
        const product = state.products.find((p) => p.id === item.id);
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
    const change = state.paymentMethod === 'Efectivo' ? state.cashReceived - total : 0;

    const nextProducts = state.products.map((product) => {
      const line = state.cart.find((c) => c.id === product.id);
      return line
        ? { ...product, stock: Math.max(0, product.stock - line.qty) }
        : product;
    });

    const newTicket = {
      folio,
      time: nowTime(),
      method: state.paymentMethod,
      status: 'Cobrado',
      cashReceived: state.paymentMethod === 'Efectivo' ? state.cashReceived : 0,
      change,
      items: soldItems,
      total,
    };

    set({
      products: nextProducts,
      history: [newTicket, ...state.history],
      lastSale: { folio, total, pieces, method: state.paymentMethod, change },
      cart: [],
      cashReceived: 0,
      nextFolioNum: state.nextFolioNum + 1,
    });
  },

  dismissSale: () => set({ lastSale: null }),

  selectTicket: (folio) => set({ selectedTicketFolio: folio }),

  voidTicket: (folio) => {
    set((state) => ({
      history: state.history.map((ticket) =>
        ticket.folio === folio ? { ...ticket, status: 'Anulado' } : ticket,
      ),
    }));
    get().showToast(`Ticket ${folio} anulado.`);
  },

  restock: (productId, qty) => {
    const state = get();
    const target = state.products.find((p) => p.id === productId);
    set({
      products: state.products.map((product) =>
        product.id === productId ? { ...product, stock: product.stock + qty } : product,
      ),
    });
    if (target) {
      state.showToast(`+${qty} unidades añadidas a ${target.title}.`);
    }
  },

  setCountMode: (countMode) => set({ countMode }),

  updateDenom: (denomId, count) => {
    set((state) => ({
      denoms: state.denoms.map((d) =>
        d.id === denomId ? { ...d, count: Math.max(0, count) } : d,
      ),
    }));
  },

  setDirectCash: (amount) => set({ directCash: Math.max(0, Number(amount) || 0) }),

  toggleCardVerified: () => set((state) => ({ cardVerified: !state.cardVerified })),

  toggleTransferVerified: () =>
    set((state) => ({ transferVerified: !state.transferVerified })),

  setSelectedReason: (selectedReason) => set({ selectedReason }),

  closeShift: () => {
    set({ shiftClosed: true });
    get().showToast('Cierre de turno confirmado.');
  },

  reopenDemo: () => {
    set({ shiftClosed: false });
    get().showToast('Turno reabierto en modo demo.');
  },

  openNumpad: (numpadContext) => set({ numpadContext }),

  closeNumpad: () => set({ numpadContext: null }),

  applyNumpad: (num) => {
    const state = get();
    const ctx = state.numpadContext;
    if (!ctx) return;

    if (ctx.type === 'cartQty') {
      const product = state.products.find((p) => p.id === ctx.id);
      if (product) {
        const clamped = Math.min(num, product.stock);
        const nextCart =
          clamped === 0
            ? state.cart.filter((c) => c.id !== product.id)
            : state.cart.map((c) => (c.id === product.id ? { ...c, qty: clamped } : c));
        const nextTotal = calculateCartTotal(nextCart, state.products);
        set({
          cart: nextCart,
          cashReceived: syncCashForTotal(nextTotal, state.cashReceived),
          numpadContext: null,
        });
        if (num > product.stock) {
          state.showToast(`Máximo disponible: ${product.stock} unidades.`);
        }
        return;
      }
    } else if (ctx.type === 'cashReceived') {
      set({ cashReceived: num, numpadContext: null });
      return;
    } else if (ctx.type === 'denom') {
      state.updateDenom(ctx.id, num);
      set({ numpadContext: null });
      return;
    } else if (ctx.type === 'directCash') {
      set({ directCash: num, numpadContext: null });
      return;
    }

    set({ numpadContext: null });
  },
}));
