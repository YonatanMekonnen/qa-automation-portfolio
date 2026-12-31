'use strict';

const crypto = require('node:crypto');
const { seedProducts, seedUsers } = require('./data');

const SHIPPING_CENTS = 500;
const FREE_SHIPPING_FROM_CENTS = 5000;

/** In-memory store. Reset between test runs through POST /api/test/reset. */
class Store {
  constructor() {
    this.reset();
  }

  reset() {
    this.products = seedProducts();
    this.users = seedUsers();
    this.sessions = new Map(); // token -> userId
    this.carts = new Map(); // userId -> Map(productId -> quantity)
    this.orders = new Map(); // orderId -> order
  }

  findProduct(id) {
    return this.products.find((p) => p.id === id);
  }

  login(email, password) {
    const user = this.users.find((u) => u.email === String(email).toLowerCase());
    if (!user || user.password !== password) return { error: 'INVALID_CREDENTIALS' };
    if (user.locked) return { error: 'ACCOUNT_LOCKED' };
    const token = crypto.randomBytes(24).toString('hex');
    this.sessions.set(token, user.id);
    return { token, user: { id: user.id, email: user.email, name: user.name } };
  }

  logout(token) {
    this.sessions.delete(token);
  }

  userForToken(token) {
    const userId = this.sessions.get(token);
    return userId ? this.users.find((u) => u.id === userId) : undefined;
  }

  cartFor(userId) {
    if (!this.carts.has(userId)) this.carts.set(userId, new Map());
    return this.carts.get(userId);
  }

  cartView(userId) {
    const items = [...this.cartFor(userId).entries()].map(([productId, quantity]) => {
      const product = this.findProduct(productId);
      return {
        productId,
        name: product.name,
        unitPriceCents: product.priceCents,
        quantity,
        lineTotalCents: product.priceCents * quantity,
      };
    });
    const subtotalCents = items.reduce((sum, i) => sum + i.lineTotalCents, 0);
    const shippingCents = subtotalCents === 0 || subtotalCents >= FREE_SHIPPING_FROM_CENTS ? 0 : SHIPPING_CENTS;
    return { items, subtotalCents, shippingCents, totalCents: subtotalCents + shippingCents };
  }

  placeOrder(userId, shipping) {
    const cart = this.cartView(userId);
    if (cart.items.length === 0) return { error: 'CART_EMPTY' };
    for (const item of cart.items) {
      const product = this.findProduct(item.productId);
      if (item.quantity > product.stock) return { error: 'OUT_OF_STOCK', productId: item.productId };
    }
    for (const item of cart.items) this.findProduct(item.productId).stock -= item.quantity;
    const order = {
      id: `ord-${crypto.randomBytes(4).toString('hex')}`,
      userId,
      status: 'CONFIRMED',
      createdAt: new Date().toISOString(),
      shipping,
      ...cart,
    };
    this.orders.set(order.id, order);
    this.carts.set(userId, new Map());
    return { order };
  }
}

module.exports = { Store, SHIPPING_CENTS, FREE_SHIPPING_FROM_CENTS };
