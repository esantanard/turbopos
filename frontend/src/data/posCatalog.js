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
    title: 'Coca-Cola 600ml',
    name: 'Coca-Cola Original 600ml',
    category: 'refrescos',
    unit: 'Unidad',
    stock: 64,
    lowStock: false,
    price: 18,
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrDWVxZ7j7NZbKs6auT3slhlOVmEb76_KMAHAZgsCh5AJ-yAlHv2yOSDWHpJtoLL3XZ7mQfT0YJg2IG7hp_CrDyTxXnRU1Hr6yfqh21E1PiJg1BYUzhN9xFUTGidtiWbZWQW1USk3sia74P1mww8phohRYptmGNQ27m4BqiUoIE3GAlEE1b94R726tbmSQIPRBEyJxreUsU4quJFQ_zLaH0d8UgJi1ZKfCzWY90w0n_ykm8p',
  },
  {
    id: 'agua-1l',
    title: 'Agua Ciel 1L',
    name: 'Agua Purificada Ciel 1L',
    category: 'agua',
    unit: 'Unidad',
    stock: 92,
    lowStock: false,
    price: 14,
    image: '/products/agua-ciel-1l.png',
  },
  {
    id: 'gatorade-azul',
    title: 'Gatorade Azul 6pk',
    name: 'Gatorade Mora Azul 500ml',
    category: 'isotonicos',
    unit: 'Six-pack',
    stock: 28,
    lowStock: false,
    price: 138,
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrDMF4j-QYnOpuWeNyzkvea9dzDEYNNm4juIR-6W7CwNvl_Nm539kW1aNgkt5jUADdbajDjOXv27bqVxSgispP86wojAFLkWzh45qvZMGEmyDvZ8DqjgiRfDlXdoaQVCccatsDPaZIuYVW0Ir1pavQYktJxCCfOZpPj04XRSjy2jdWe7tLks1kpOV-bPX_sUxRlQoStkAmTTcci9UZ9W17hpRYBiWvoyM8ROxhMLB0H7FtkBV1wPw4WbYKBzbQ',
  },
  {
    id: 'gatorade-naranja',
    title: 'Gatorade Naranja',
    name: 'Gatorade Naranja 500ml',
    category: 'isotonicos',
    unit: 'Unidad',
    stock: 6,
    lowStock: true,
    price: 25,
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrDTPfJqr0YPmt86CGBUF4zDUD-8UJzx0wOpmVRbkDYd86V2gIl24ruEMZFaLATzBLVV0uittgxDawuGF60058LQLe-Jl8cvTcsX1kg7BzorESouK0DjQdWFpXc24Due7TUffqKdsflaib_lVDAH4KtjpnOXpT5Z3PAvLeFeJH-NvUwlFYC29Zsowcm8ciILmmVh8zSTsQ2VyjYeTwU4WymwxEeU3xoWVCfYV6iAzcgsSq6h63pnfsjh5owAODtcTw',
  },
  {
    id: 'lima-limon',
    title: 'Sprite Lima 600ml',
    name: 'Sprite Lima-Limón 600ml',
    category: 'refrescos',
    unit: 'Unidad',
    stock: 45,
    lowStock: false,
    price: 17,
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrDN4hE9Do82n4VtX3w2f4Q_r4oo_GRraQpD2eQ5YqbSKP5fTrWqhBuOs_eAEjFJkkeHk-MPz5R18BtCdLCKs9Ap_qzWKrc3ZLac8IKbB-ofVF1u5wjcnhDda-o0SvkLhyI2PFd9mm3wxQmfUzkAhW90Mdtvenhy5uGewVPZY5ALcDjDViN98L_E5MtBHlN2uwpHImbWTwGOv19KE9YBCvJZnEfjy2ELqe1qWiDLZwWl0R7VvdUpWQ-9',
  },
  {
    id: 'caja-agua-24',
    title: 'Caja Agua x24',
    name: 'Caja Agua Purificada x24',
    category: 'cajas',
    unit: 'Caja x24',
    stock: 18,
    lowStock: false,
    price: 264,
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrC9twTIikGdNwXPhtLZ4XXmturmD-lwB8jnbWPbrGU5s3X-ziNrHsmA6w4ocxuSHDpcpmVA3H7Bbv4NXuVTiHSnZLHmj3uuKvhcPnAETVgIiFWMYUB2Vf10ofDoZMz66E8mFSa1CN1tFK5Nrkr_Np3dlpDkRfclf-pyl60fRbiboMvt9ZIkGiwti5QoI33FyREZMrbkrbqMz9z2hhQkMPsrg-onD0l95W92PlHtS4Rf4CC-gocQI8vduT4m',
  },
];

export const INITIAL_CART_ITEMS = [
  { id: 'caja-agua-24', name: 'Caja Agua x24', unit: 'Caja x24', price: 264, qty: 1 },
  { id: 'gatorade-azul', name: 'Gatorade Azul 6pk', unit: 'Six-pack', price: 138, qty: 1 },
  { id: 'cola-600', name: 'Coca-Cola 600ml', unit: 'Unidad', price: 18, qty: 3 },
];

export const PAYMENT_METHODS = [
  { id: 'Efectivo', label: 'Efectivo' },
  { id: 'Tarjeta', label: 'Tarjeta' },
  { id: 'Transferencia', label: 'Transfer.' },
];

export function formatCurrency(amount) {
  return (
    '$' +
    amount.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}
