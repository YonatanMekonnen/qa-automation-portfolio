/** Public demo credentials and catalogue facts used across suites. */
export const users = {
  shopper: { email: 'shopper@example.com', password: 'Passw0rd!' },
  second: { email: 'second@example.com', password: 'Passw0rd!' },
  locked: { email: 'locked@example.com', password: 'Passw0rd!' },
} as const;

export const products = {
  wildflower: { id: 'p-100', name: 'Wildflower Honey 500g', priceCents: 1250, stock: 20 },
  whiteHoney: { id: 'p-101', name: 'Highland White Honey 350g', priceCents: 1800, stock: 8 },
  honeycomb: { id: 'p-102', name: 'Raw Honeycomb 250g', priceCents: 2200, stock: 5 },
  giftBox: { id: 'p-105', name: 'Forest Honey Gift Box', priceCents: 4500, stock: 0 },
} as const;

export const SHIPPING_CENTS = 500;
export const FREE_SHIPPING_FROM_CENTS = 5000;
export const shipping = { fullName: 'Abebe Bekele', address: 'Bole Road 12', city: 'Addis Ababa' };
