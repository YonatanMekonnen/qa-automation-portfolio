'use strict';

/**
 * Seed data for the Hive Shop demo store.
 * Prices are stored in cents to avoid floating point rounding errors.
 */
const seedProducts = () => [
  { id: 'p-100', name: 'Wildflower Honey 500g', category: 'honey', priceCents: 1250, stock: 20 },
  { id: 'p-101', name: 'Highland White Honey 350g', category: 'honey', priceCents: 1800, stock: 8 },
  { id: 'p-102', name: 'Raw Honeycomb 250g', category: 'honey', priceCents: 2200, stock: 5 },
  { id: 'p-103', name: 'Beeswax Candle Set', category: 'home', priceCents: 1599, stock: 12 },
  { id: 'p-104', name: 'Honey Dipper (Olive Wood)', category: 'accessories', priceCents: 650, stock: 40 },
  { id: 'p-105', name: 'Forest Honey Gift Box', category: 'gifts', priceCents: 4500, stock: 0 },
];

/** Demo accounts. These are public test credentials, not real users. */
const seedUsers = () => [
  { id: 'u-1', email: 'shopper@example.com', password: 'Passw0rd!', name: 'Demo Shopper', locked: false },
  { id: 'u-3', email: 'second@example.com', password: 'Passw0rd!', name: 'Second Shopper', locked: false },
  { id: 'u-2', email: 'locked@example.com', password: 'Passw0rd!', name: 'Locked User', locked: true },
];

module.exports = { seedProducts, seedUsers };
