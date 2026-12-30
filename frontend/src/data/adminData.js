import { INITIAL_SHIFT_HISTORY, POS_PRODUCTS } from './posCatalog.js';
import { normalizeTaxId } from '../utils/taxId.js';

export const ADMIN_MODULES = [
  { code: 'pos', name: 'Punto de venta' },
  { code: 'cash_register', name: 'Caja' },
  { code: 'products', name: 'Productos' },
  { code: 'users', name: 'Usuarios' },
  { code: 'reports', name: 'Reportes' },
];

export const ADMIN_PERMISSIONS = [
  { code: 'pos.invoice', name: 'Facturar venta', module: 'pos' },
  { code: 'pos.delete_item', name: 'Eliminar ítem del ticket', module: 'pos' },
  { code: 'pos.void_sale', name: 'Anular venta', module: 'pos' },
  { code: 'pos.refund', name: 'Realizar devolución', module: 'pos' },
  { code: 'pos.apply_discount', name: 'Aplicar descuento', module: 'pos' },
  { code: 'pos.change_price', name: 'Modificar precio en venta', module: 'pos' },
  { code: 'pos.reprint_receipt', name: 'Reimprimir comprobante', module: 'pos' },
  { code: 'pos.view_sales', name: 'Ver historial de ventas', module: 'pos' },
  { code: 'cash_register.open', name: 'Abrir caja', module: 'cash_register' },
  { code: 'cash_register.close', name: 'Cerrar caja', module: 'cash_register' },
  { code: 'cash_register.cash_movement', name: 'Registrar movimiento de efectivo', module: 'cash_register' },
  { code: 'cash_register.open_drawer', name: 'Abrir gaveta sin venta', module: 'cash_register' },
  { code: 'products.view', name: 'Ver productos', module: 'products' },
  { code: 'products.create', name: 'Crear productos', module: 'products' },
  { code: 'products.update', name: 'Editar productos', module: 'products' },
  { code: 'products.delete', name: 'Eliminar productos', module: 'products' },
  { code: 'users.view', name: 'Ver usuarios', module: 'users' },
  { code: 'users.manage', name: 'Gestionar usuarios y permisos', module: 'users' },
  { code: 'reports.view', name: 'Ver reportes', module: 'reports' },
];

export const ALL_PERMISSION_CODES = ADMIN_PERMISSIONS.map((p) => p.code);

export const ROLE_LABELS = {
  owner: 'Propietario',
  admin: 'Administrador',
  supervisor: 'Supervisor',
  cashier: 'Cajero',
  inventory: 'Inventario',
};

export const ADMIN_ACCESS_PERMISSIONS = [
  'products.view',
  'products.create',
  'products.update',
  'products.delete',
  'users.view',
  'users.manage',
  'reports.view',
  'pos.void_sale',
  'pos.refund',
  'cash_register.cash_movement',
];

export const ADMIN_CATEGORIES = [
  { id: 'refrescos', label: 'Refrescos' },
  { id: 'agua', label: 'Agua' },
  { id: 'isotonicos', label: 'Isotónicos' },
  { id: 'cajas', label: 'Cajas x24' },
];

export const ADMIN_UNITS = ['Unidad', 'Six-pack', 'Caja x24'];

export const INITIAL_ROLES = [
  {
    slug: 'owner',
    name: 'Propietario',
    description: 'Acceso total al negocio, usuarios, configuración y operaciones',
    isSystem: true,
    permissions: [...ALL_PERMISSION_CODES],
  },
  {
    slug: 'admin',
    name: 'Administrador',
    description: 'Gestión completa del POS, catálogo, reportes y usuarios del negocio',
    isSystem: true,
    permissions: [...ALL_PERMISSION_CODES],
  },
  {
    slug: 'supervisor',
    name: 'Supervisor',
    description: 'Supervisión de caja, anulaciones, devoluciones, descuentos y reportes',
    isSystem: true,
    permissions: [
      'pos.invoice',
      'pos.delete_item',
      'pos.void_sale',
      'pos.refund',
      'pos.apply_discount',
      'pos.change_price',
      'pos.reprint_receipt',
      'pos.view_sales',
      'cash_register.open',
      'cash_register.close',
      'cash_register.cash_movement',
      'cash_register.open_drawer',
      'products.view',
      'products.update',
      'users.view',
      'reports.view',
    ],
  },
  {
    slug: 'cashier',
    name: 'Cajero',
    description: 'Operación básica de punto de venta y caja',
    isSystem: true,
    permissions: [
      'pos.invoice',
      'pos.delete_item',
      'pos.reprint_receipt',
      'pos.view_sales',
      'cash_register.open',
      'cash_register.close',
      'products.view',
    ],
  },
  {
    slug: 'inventory',
    name: 'Inventario',
    description: 'Gestión del catálogo y precios de productos',
    isSystem: true,
    permissions: ['products.view', 'products.create', 'products.update', 'products.delete'],
  },
];

export const INITIAL_TENANTS = [
  {
    id: 'colmado-la-esquina',
    name: 'Colmado La Esquina',
    legalName: 'Colmado La Esquina SRL',
    slug: 'colmado-la-esquina',
    taxId: '131-12345-1',
    phone: '809-555-0101',
    address: 'Av. Winston Churchill 45, Santo Domingo',
    currency: 'DOP',
    timezone: 'America/Santo_Domingo',
    taxRate: '18.00',
    folioPrefix: '#T-',
    openingFund: '1500.00',
    plan: 'pro',
    status: 'active',
    type: 'business',
  },
  {
    id: 'cafeteria-aroma-del-valle',
    name: 'Cafetería Aroma del Valle',
    legalName: 'Cafetería Aroma del Valle SRL',
    slug: 'cafeteria-aroma-del-valle',
    taxId: '131-34567-3',
    phone: '829-555-0103',
    address: 'Av. Juan Pablo Duarte 88, Santiago',
    currency: 'DOP',
    timezone: 'America/Santo_Domingo',
    taxRate: '18.00',
    folioPrefix: '#A-',
    openingFund: '1200.00',
    plan: 'starter',
    status: 'trial',
    type: 'business',
  },
];

export const INITIAL_MEMBERS = [
  {
    id: 1,
    name: 'Juan Pérez',
    email: 'juan.perez@example.com',
    roleSlug: 'owner',
    status: 'active',
    overrides: {},
  },
  {
    id: 2,
    name: 'María García',
    email: 'maria.garcia@example.com',
    roleSlug: 'cashier',
    status: 'active',
    overrides: {
      'pos.delete_item': 'deny',
      'pos.apply_discount': 'allow',
    },
  },
  {
    id: 3,
    name: 'Carlos López',
    email: 'carlos.lopez@example.com',
    roleSlug: 'supervisor',
    status: 'active',
    overrides: {},
  },
  {
    id: 4,
    name: 'Ana Martínez',
    email: 'ana.martinez@example.com',
    roleSlug: 'admin',
    status: 'active',
    overrides: {},
  },
  {
    id: 5,
    name: 'Luis Rodríguez',
    email: 'luis.rodriguez@example.com',
    roleSlug: 'inventory',
    status: 'active',
    overrides: {},
  },
];

const SEED_MOVEMENTS = {
  'cola-600': [
    { date: '29 dic · 08:15', user: 'Luis Rodríguez', type: 'Entrada', delta: '+48', balance: 64, reason: 'Reposición distribuidora' },
    { date: '28 dic · 17:40', user: 'Sistema POS', type: 'Venta', delta: '-12', balance: 16, reason: 'Cierre Caja 01' },
  ],
  'agua-1l': [
    { date: '29 dic · 07:50', user: 'Luis Rodríguez', type: 'Entrada', delta: '+60', balance: 92, reason: 'Entrega matutina' },
  ],
  'gatorade-azul': [
    { date: '28 dic · 14:10', user: 'Luis Rodríguez', type: 'Entrada', delta: '+20', balance: 28, reason: 'Pedido semanal' },
  ],
  'gatorade-naranja': [
    { date: '29 dic · 10:19', user: 'María García', type: 'Venta', delta: '-3', balance: 6, reason: 'Ticket #T-0479' },
    { date: '27 dic · 09:20', user: 'Luis Rodríguez', type: 'Merma', delta: '-2', balance: 9, reason: 'Botella dañada en descarga' },
  ],
  'lima-limon': [
    { date: '28 dic · 11:00', user: 'Luis Rodríguez', type: 'Conteo físico', delta: '+2', balance: 45, reason: 'Ajuste de inventario mensual' },
  ],
  'caja-agua-24': [
    { date: '29 dic · 13:42', user: 'María García', type: 'Venta', delta: '-2', balance: 18, reason: 'Ticket #T-0482' },
  ],
  'agua-mineral': [
    { date: '29 dic · 11:38', user: 'María García', type: 'Venta', delta: '-4', balance: 34, reason: 'Ticket #T-0480' },
  ],
  'powerade-uva': [
    { date: '28 dic · 18:22', user: 'Carlos López', type: 'Venta', delta: '-6', balance: 0, reason: 'Últimas unidades vendidas' },
  ],
};

export const INITIAL_ADMIN_PRODUCTS = POS_PRODUCTS.map((p) => ({
  ...p,
  minStock: p.id === 'agua-1l' ? 15 : 10,
  active: true,
  movements: (SEED_MOVEMENTS[p.id] || []).map((m) => ({ ...m })),
}));

export const INITIAL_ADMIN_SALES = [
  ...INITIAL_SHIFT_HISTORY.map((ticket) => ({
    ...ticket,
    date: '29 dic',
    cashier: 'María García',
    register: 'Caja 01',
    discount: 0,
    ...(ticket.status === 'Anulado'
      ? { voidReason: 'Cliente solicitó cambiar presentación por six-pack' }
      : {}),
    items: ticket.items.map((item) => ({ ...item })),
  })),
  {
    folio: '#T-0475',
    date: '29 dic',
    time: '08:41',
    cashier: 'Carlos López',
    register: 'Caja 02',
    method: 'Tarjeta',
    status: 'Cobrado',
    cashReceived: 0,
    change: 0,
    discount: 120,
    total: 1200,
    note: 'Descuento manual autorizado (compra por volumen)',
    items: [{ id: 'caja-agua-24', title: 'Caja Agua x24', unit: 'Caja x24', price: 264, qty: 5 }],
  },
  {
    folio: '#T-0471',
    date: '28 dic',
    time: '19:14',
    cashier: 'Carlos López',
    register: 'Caja 02',
    method: 'Efectivo',
    status: 'Cobrado',
    cashReceived: 500,
    change: 86,
    discount: 0,
    total: 414,
    items: [{ id: 'gatorade-azul', title: 'Gatorade Azul 6pk', unit: 'Six-pack', price: 138, qty: 3 }],
  },
];

export const INITIAL_ADMIN_SHIFTS = [
  {
    id: 'shift-01',
    register: 'Caja 01',
    cashier: 'María García',
    status: 'Abierta',
    openedAt: '29 dic · 08:00',
    closedAt: 'En curso',
    openingFund: 1500,
    cashSales: 5840,
    cardSales: 3120,
    transferSales: 2280,
    withdrawals: 0,
    expectedCash: 7340,
    countedCash: null,
    diff: 0,
    cardBatchOk: false,
    transferBatchOk: false,
    reason: '',
    denoms: [
      { label: '$1,000', value: 1000, count: 4 },
      { label: '$500', value: 500, count: 4 },
      { label: '$200', value: 200, count: 5 },
      { label: '$100', value: 100, count: 2 },
      { label: '$50', value: 50, count: 2 },
      { label: '$20', value: 20, count: 2 },
    ],
    movements: [
      { time: '08:00', type: 'Fondo inicial', amount: 1500, note: 'Apertura de turno' },
    ],
  },
  {
    id: 'shift-02',
    register: 'Caja 02',
    cashier: 'Carlos López',
    status: 'Con diferencia',
    openedAt: '29 dic · 07:30',
    closedAt: '29 dic · 13:15',
    openingFund: 1500,
    cashSales: 4000,
    cardSales: 2140,
    transferSales: 1260,
    withdrawals: 500,
    expectedCash: 5000,
    countedCash: 4955,
    diff: -45,
    cardBatchOk: true,
    transferBatchOk: true,
    reason: 'Faltante menor en cambio de turno (pendiente revisión de recibos)',
    denoms: [
      { label: '$1,000', value: 1000, count: 3 },
      { label: '$500', value: 500, count: 2 },
      { label: '$200', value: 200, count: 3 },
      { label: '$100', value: 100, count: 2 },
      { label: '$50', value: 50, count: 2 },
      { label: '$20', value: 20, count: 2 },
      { label: 'Monedas ($1 c/u)', value: 1, count: 15 },
    ],
    movements: [
      { time: '07:30', type: 'Fondo inicial', amount: 1500, note: 'Apertura Caja 02' },
      { time: '11:20', type: 'Retiro manual', amount: -500, note: 'Pago a proveedor de hielo' },
    ],
  },
  {
    id: 'shift-03',
    register: 'Caja 01',
    cashier: 'María García',
    status: 'Cuadrada',
    openedAt: '28 dic · 08:00',
    closedAt: '28 dic · 20:05',
    openingFund: 1500,
    cashSales: 8420,
    cardSales: 4980,
    transferSales: 2740,
    withdrawals: 2000,
    expectedCash: 7920,
    countedCash: 7920,
    diff: 0,
    cardBatchOk: true,
    transferBatchOk: true,
    reason: 'Caja cuadrada sin novedades',
    denoms: [
      { label: '$1,000', value: 1000, count: 5 },
      { label: '$500', value: 500, count: 4 },
      { label: '$200', value: 200, count: 4 },
      { label: '$100', value: 100, count: 1 },
      { label: '$20', value: 20, count: 1 },
    ],
    movements: [
      { time: '08:00', type: 'Fondo inicial', amount: 1500, note: 'Apertura de turno' },
      { time: '15:30', type: 'Retiro parcial', amount: -2000, note: 'Depósito en caja fuerte' },
    ],
  },
];

export const ADMIN_REPORT_PERIODS = {
  hoy: {
    label: 'Hoy',
    netSales: 18640,
    compare: '+12.4% vs ayer',
    tickets: 34,
    voided: 2,
    avgTicket: 548.24,
    discounts: 410,
    cash: 9840,
    card: 5260,
    transfer: 3540,
    topProducts: [
      { title: 'Caja Agua x24', unit: 'Caja x24', qty: 24, revenue: 6336 },
      { title: 'Gatorade Azul 6pk', unit: 'Six-pack', qty: 29, revenue: 4002 },
      { title: 'Coca-Cola 600ml', unit: 'Unidad', qty: 148, revenue: 2664 },
      { title: 'Agua Ciel 1L', unit: 'Unidad', qty: 132, revenue: 1848 },
      { title: 'Sprite Lima 600ml', unit: 'Unidad', qty: 84, revenue: 1428 },
    ],
    categories: [
      { label: 'Cajas x24', amount: 6864, pct: 37 },
      { label: 'Isotónicos', amount: 5240, pct: 28 },
      { label: 'Refrescos', amount: 3910, pct: 21 },
      { label: 'Agua', amount: 2626, pct: 14 },
    ],
    audit: [
      { name: 'María García', role: 'Cajero', voids: 1, discounts: 2, priceEdits: 0, drawerOpens: 1, amount: 195 },
      { name: 'Carlos López', role: 'Supervisor', voids: 1, discounts: 3, priceEdits: 1, drawerOpens: 2, amount: 285 },
      { name: 'Ana Martínez', role: 'Administrador', voids: 0, discounts: 0, priceEdits: 0, drawerOpens: 0, amount: 0 },
    ],
  },
  '7d': {
    label: 'Últimos 7 días',
    netSales: 124380,
    compare: '+8.1% vs semana anterior',
    tickets: 218,
    voided: 6,
    avgTicket: 570.55,
    discounts: 2460,
    cash: 67165,
    card: 36070,
    transfer: 21145,
    topProducts: [
      { title: 'Caja Agua x24', unit: 'Caja x24', qty: 162, revenue: 42768 },
      { title: 'Gatorade Azul 6pk', unit: 'Six-pack', qty: 198, revenue: 27324 },
      { title: 'Coca-Cola 600ml', unit: 'Unidad', qty: 980, revenue: 17640 },
      { title: 'Agua Ciel 1L', unit: 'Unidad', qty: 894, revenue: 12516 },
      { title: 'Agua Mineral 600ml', unit: 'Unidad', qty: 512, revenue: 9728 },
    ],
    categories: [
      { label: 'Cajas x24', amount: 44776, pct: 36 },
      { label: 'Isotónicos', amount: 34826, pct: 28 },
      { label: 'Refrescos', amount: 26119, pct: 21 },
      { label: 'Agua', amount: 18659, pct: 15 },
    ],
    audit: [
      { name: 'María García', role: 'Cajero', voids: 2, discounts: 9, priceEdits: 0, drawerOpens: 3, amount: 890 },
      { name: 'Carlos López', role: 'Supervisor', voids: 4, discounts: 11, priceEdits: 2, drawerOpens: 6, amount: 1570 },
      { name: 'Ana Martínez', role: 'Administrador', voids: 0, discounts: 1, priceEdits: 0, drawerOpens: 1, amount: 0 },
    ],
  },
  '30d': {
    label: 'Últimos 30 días',
    netSales: 538920,
    compare: '+14.8% vs mes anterior',
    tickets: 942,
    voided: 19,
    avgTicket: 572.1,
    discounts: 9840,
    cash: 280238,
    card: 161676,
    transfer: 97006,
    topProducts: [
      { title: 'Caja Agua x24', unit: 'Caja x24', qty: 710, revenue: 187440 },
      { title: 'Gatorade Azul 6pk', unit: 'Six-pack', qty: 842, revenue: 116196 },
      { title: 'Coca-Cola 600ml', unit: 'Unidad', qty: 4180, revenue: 75240 },
      { title: 'Agua Ciel 1L', unit: 'Unidad', qty: 3740, revenue: 52360 },
      { title: 'Sprite Lima 600ml', unit: 'Unidad', qty: 2340, revenue: 39780 },
    ],
    categories: [
      { label: 'Cajas x24', amount: 199400, pct: 37 },
      { label: 'Isotónicos', amount: 145508, pct: 27 },
      { label: 'Refrescos', amount: 107784, pct: 20 },
      { label: 'Agua', amount: 86228, pct: 16 },
    ],
    audit: [
      { name: 'María García', role: 'Cajero', voids: 7, discounts: 34, priceEdits: 0, drawerOpens: 9, amount: 3420 },
      { name: 'Carlos López', role: 'Supervisor', voids: 10, discounts: 41, priceEdits: 6, drawerOpens: 18, amount: 5620 },
      { name: 'Ana Martínez', role: 'Administrador', voids: 2, discounts: 4, priceEdits: 1, drawerOpens: 2, amount: 800 },
    ],
  },
};

export function getRoleBySlug(roles, slug) {
  return (
    roles.find((r) => r.slug === slug) ||
    INITIAL_ROLES.find((r) => r.slug === slug) ||
    INITIAL_ROLES[3]
  );
}

export function formatRoleName(slug) {
  if (!slug) return 'Cajero';
  return ROLE_LABELS[slug] || slug;
}

export function getEffectivePermissions(member, roles = INITIAL_ROLES) {
  if (!member) return new Set();
  const role = getRoleBySlug(roles, member.roleSlug);
  const effective = new Set(role.permissions);
  const overrides = member.overrides || {};
  Object.entries(overrides).forEach(([code, effect]) => {
    if (effect === 'allow') effective.add(code);
    if (effect === 'deny') effective.delete(code);
  });
  return effective;
}

export function derivePermissionsFromRoles(roleSlugs = [], roles = INITIAL_ROLES) {
  const effective = new Set();
  roleSlugs.forEach((slug) => {
    const role = roles.find((r) => r.slug === slug);
    if (role) {
      role.permissions.forEach((code) => effective.add(code));
    }
  });
  return Array.from(effective);
}

export function countOverrides(member) {
  const overrides = member?.overrides || {};
  let allow = 0;
  let deny = 0;
  Object.values(overrides).forEach((effect) => {
    if (effect === 'allow') allow += 1;
    if (effect === 'deny') deny += 1;
  });
  return { allow, deny, total: allow + deny };
}

export function getCategoryLabel(categoryId) {
  const match = ADMIN_CATEGORIES.find((c) => c.id === categoryId);
  return match ? match.label : categoryId;
}

export function isValidTaxId(value) {
  const digits = normalizeTaxId(value);
  return digits.length === 9 || digits.length === 11;
}

export function slugifyTenant(name) {
  return (
    String(name || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'empresa'
  );
}

export function getInitials(name) {
  if (!name || typeof name !== 'string') return 'TP';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatSignedCurrency(amount) {
  const n = Number(amount || 0);
  const abs = Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return (n < 0 ? '-$' : '$') + abs;
}
