import aguaCielImage from '../assets/products/agua-ciel-1l.png';

export const POS_CATEGORIES = [
  { id: 'todos', label: 'Todos' },
  { id: 'refrescos', label: 'Refrescos' },
  { id: 'agua', label: 'Agua' },
  { id: 'isotonicos', label: 'Gatorade' },
  { id: 'cajas', label: 'Cajas x24' },
];

export const POS_PRODUCTS = [
  {
    id: 'cola-600',
    sku: 'BEB-001',
    title: 'Coca-Cola 600ml',
    name: 'Coca-Cola Original 600ml',
    category: 'refrescos',
    unit: 'Unidad',
    stock: 64,
    price: 18,
    image: null,
    shape: 'bottle',
    liquid: '#6B1F1B',
    accent: '#D11F2A',
    cap: '#C81E27',
  },
  {
    id: 'agua-1l',
    sku: 'AGU-002',
    title: 'Agua Ciel 1L',
    name: 'Agua Purificada Ciel 1L',
    category: 'agua',
    unit: 'Unidad',
    stock: 92,
    price: 14,
    image: aguaCielImage,
    shape: 'water',
    liquid: '#BFE4F8',
    accent: '#0284C7',
    cap: '#0369A1',
  },
  {
    id: 'gatorade-azul',
    sku: 'ISO-003',
    title: 'Gatorade Azul 6pk',
    name: 'Gatorade Mora Azul 500ml (Six-pack)',
    category: 'isotonicos',
    unit: 'Six-pack',
    stock: 28,
    price: 138,
    image: null,
    shape: 'sixpack',
    liquid: '#0EA5E9',
    accent: '#00507D',
    cap: '#EA580C',
  },
  {
    id: 'gatorade-naranja',
    sku: 'ISO-004',
    title: 'Gatorade Naranja',
    name: 'Gatorade Naranja 500ml',
    category: 'isotonicos',
    unit: 'Unidad',
    stock: 6,
    price: 25,
    image: null,
    shape: 'sport',
    liquid: '#F97316',
    accent: '#C2410C',
    cap: '#181C1E',
  },
  {
    id: 'lima-limon',
    sku: 'BEB-005',
    title: 'Sprite Lima 600ml',
    name: 'Sprite Lima-Limón 600ml',
    category: 'refrescos',
    unit: 'Unidad',
    stock: 45,
    price: 17,
    image: null,
    shape: 'bottle',
    liquid: '#C7F0D3',
    accent: '#0F6B4E',
    cap: '#15803D',
  },
  {
    id: 'caja-agua-24',
    sku: 'CAJ-006',
    title: 'Caja Agua x24',
    name: 'Caja Agua Purificada x24',
    category: 'cajas',
    unit: 'Caja x24',
    stock: 18,
    price: 264,
    image: null,
    shape: 'crate',
    liquid: '#93C5FD',
    accent: '#0369A1',
    cap: '#00507D',
  },
  {
    id: 'agua-mineral',
    sku: 'AGU-007',
    title: 'Agua Mineral 600ml',
    name: 'Agua Mineral 600ml',
    category: 'agua',
    unit: 'Unidad',
    stock: 34,
    price: 19,
    image: null,
    shape: 'water',
    liquid: '#A7F3D0',
    accent: '#047857',
    cap: '#065F46',
  },
  {
    id: 'powerade-uva',
    sku: 'ISO-008',
    title: 'Powerade Uva 500ml',
    name: 'Powerade Uva 500ml',
    category: 'isotonicos',
    unit: 'Unidad',
    stock: 0,
    price: 24,
    image: null,
    shape: 'sport',
    liquid: '#7C3AED',
    accent: '#5B21B6',
    cap: '#1F2937',
  },
];

// Totals exactly $1,073.00 (Subtotal $925.00 + IVA $148.00)
export const INITIAL_CART_ITEMS = [
  { id: 'agua-1l', qty: 2 },
  { id: 'cola-600', qty: 2 },
  { id: 'gatorade-azul', qty: 3 },
  { id: 'gatorade-naranja', qty: 2 },
  { id: 'lima-limon', qty: 1 },
  { id: 'caja-agua-24', qty: 2 },
];

export const PAYMENT_METHODS = [
  { id: 'Efectivo', label: 'Efectivo', icon: 'payments' },
  { id: 'Tarjeta', label: 'Tarjeta', icon: 'credit-card' },
  { id: 'Transferencia', label: 'Transferencia', icon: 'account-balance' },
];

export const OPENING_FUND = 1500;
export const WITHDRAWALS = 0;

export const INITIAL_SHIFT_HISTORY = [
  {
    folio: '#T-0482',
    time: '13:42',
    method: 'Efectivo',
    status: 'Cobrado',
    cashReceived: 600,
    change: 72,
    items: [
      { id: 'caja-agua-24', title: 'Caja Agua x24', unit: 'Caja x24', price: 264, qty: 2 },
    ],
    total: 528,
  },
  {
    folio: '#T-0481',
    time: '12:55',
    method: 'Tarjeta',
    status: 'Cobrado',
    cashReceived: 0,
    change: 0,
    items: [
      { id: 'gatorade-azul', title: 'Gatorade Azul 6pk', unit: 'Six-pack', price: 138, qty: 2 },
      { id: 'cola-600', title: 'Coca-Cola 600ml', unit: 'Unidad', price: 18, qty: 6 },
    ],
    total: 384,
  },
  {
    folio: '#T-0480',
    time: '11:38',
    method: 'Transferencia',
    status: 'Cobrado',
    cashReceived: 0,
    change: 0,
    items: [
      { id: 'caja-agua-24', title: 'Caja Agua x24', unit: 'Caja x24', price: 264, qty: 3 },
      { id: 'agua-mineral', title: 'Agua Mineral 600ml', unit: 'Unidad', price: 19, qty: 4 },
    ],
    total: 868,
  },
  {
    folio: '#T-0479',
    time: '10:19',
    method: 'Efectivo',
    status: 'Cobrado',
    cashReceived: 300,
    change: 56,
    items: [
      { id: 'cola-600', title: 'Coca-Cola 600ml', unit: 'Unidad', price: 18, qty: 5 },
      { id: 'gatorade-naranja', title: 'Gatorade Naranja', unit: 'Unidad', price: 25, qty: 3 },
      { id: 'lima-limon', title: 'Sprite Lima 600ml', unit: 'Unidad', price: 17, qty: 3 },
      { id: 'agua-1l', title: 'Agua Ciel 1L', unit: 'Unidad', price: 14, qty: 2 },
    ],
    total: 244,
  },
  {
    folio: '#T-0478',
    time: '09:07',
    method: 'Efectivo',
    status: 'Anulado',
    cashReceived: 100,
    change: 30,
    items: [
      { id: 'agua-1l', title: 'Agua Ciel 1L', unit: 'Unidad', price: 14, qty: 5 },
    ],
    total: 70,
  },
];

// Sum equals $2,272.00 = OPENING_FUND ($1,500) + valid Efectivo sales ($528 + $244)
export const INITIAL_DENOMINATIONS = [
  { id: 'b1000', label: '$1,000', value: 1000, count: 1 },
  { id: 'b500', label: '$500', value: 500, count: 1 },
  { id: 'b200', label: '$200', value: 200, count: 3 },
  { id: 'b100', label: '$100', value: 100, count: 1 },
  { id: 'b50', label: '$50', value: 50, count: 1 },
  { id: 'b20', label: '$20', value: 20, count: 1 },
  { id: 'm1', label: 'Monedas ($1 c/u)', value: 1, count: 2 },
];

export function formatCurrency(amount) {
  return (
    '$' +
    Number(amount || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

export function formatCurrencyShort(amount) {
  const n = Number(amount || 0);
  return (
    '$' +
    n.toLocaleString('en-US', {
      minimumFractionDigits: n % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    })
  );
}

export function computeBillOptions(total) {
  if (total <= 0) return [];
  const raw = [
    Math.ceil(total / 50) * 50,
    Math.ceil(total / 100) * 100,
    Math.ceil(total / 200) * 200,
    Math.ceil(total / 500) * 500,
    1000,
    1500,
    2000,
  ];
  const unique = [...new Set(raw.filter((v) => v > total))].sort((a, b) => a - b);
  const picks = unique.slice(0, 3);
  while (picks.length < 3) {
    const last = picks.length ? picks[picks.length - 1] : Math.ceil(total / 100) * 100;
    picks.push(last + 500);
  }
  return picks;
}

export function formatFolio(num) {
  return '#T-' + String(num).padStart(4, '0');
}

export function nowTime() {
  const d = new Date();
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}
