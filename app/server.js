'use strict';

const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const { Store } = require('./store');

const store = new Store();
const app = express();

app.disable('x-powered-by');
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        imgSrc: ["'self'", 'data:'],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        // Off so the app also works over plain HTTP on a LAN or emulator address (e.g. 10.0.2.2 for Maestro runs).
        upgradeInsecureRequests: null,
      },
    },
    crossOriginEmbedderPolicy: false,
  }),
);
app.use(express.json({ limit: '10kb' }));
app.use((req, res, next) => {
  res.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (req.path.startsWith('/api/')) res.set('Cache-Control', 'no-store');
  next();
});

const fail = (res, status, code, message, extra = {}) =>
  res.status(status).json({ error: { code, message, ...extra } });

const isPositiveInt = (n) => Number.isInteger(n) && n > 0;

function requireAuth(req, res, next) {
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const user = token && store.userForToken(token);
  if (!user) return fail(res, 401, 'UNAUTHORIZED', 'A valid bearer token is required.');
  req.user = user;
  req.token = token;
  return next();
}

app.get('/health', (req, res) => res.json({ status: 'ok' }));

// ---- Auth -------------------------------------------------------------------
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    return fail(res, 400, 'VALIDATION_ERROR', 'Email and password are required.');
  }
  const result = store.login(email, password);
  if (result.error === 'ACCOUNT_LOCKED') return fail(res, 423, 'ACCOUNT_LOCKED', 'This account is locked.');
  if (result.error) return fail(res, 401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  return res.json(result);
});

app.post('/api/auth/logout', requireAuth, (req, res) => {
  store.logout(req.token);
  res.status(204).end();
});

// ---- Catalogue --------------------------------------------------------------
app.get('/api/products', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const category = String(req.query.category || '').trim().toLowerCase();
  const products = store.products.filter(
    (p) => (!q || p.name.toLowerCase().includes(q)) && (!category || p.category === category),
  );
  res.json({ count: products.length, products });
});

app.get('/api/products/:id', (req, res) => {
  const product = store.findProduct(req.params.id);
  if (!product) return fail(res, 404, 'NOT_FOUND', 'Product not found.');
  return res.json(product);
});

// ---- Cart -------------------------------------------------------------------
app.get('/api/cart', requireAuth, (req, res) => res.json(store.cartView(req.user.id)));

app.post('/api/cart/items', requireAuth, (req, res) => {
  const { productId, quantity = 1 } = req.body || {};
  const product = store.findProduct(productId);
  if (!product) return fail(res, 404, 'NOT_FOUND', 'Product not found.');
  if (!isPositiveInt(quantity)) return fail(res, 400, 'VALIDATION_ERROR', 'Quantity must be a positive whole number.');
  const cart = store.cartFor(req.user.id);
  const next = (cart.get(productId) || 0) + quantity;
  if (next > product.stock) {
    return fail(res, 409, 'INSUFFICIENT_STOCK', `Only ${product.stock} left in stock.`, { available: product.stock });
  }
  cart.set(productId, next);
  return res.status(201).json(store.cartView(req.user.id));
});

app.patch('/api/cart/items/:productId', requireAuth, (req, res) => {
  const { quantity } = req.body || {};
  const cart = store.cartFor(req.user.id);
  if (!cart.has(req.params.productId)) return fail(res, 404, 'NOT_FOUND', 'Item is not in the cart.');
  if (!isPositiveInt(quantity)) return fail(res, 400, 'VALIDATION_ERROR', 'Quantity must be a positive whole number.');
  // KNOWN DEFECT (seeded on purpose for the portfolio, see docs/bug-reports/BUG-001):
  // unlike POST /api/cart/items, this route does not check the requested quantity against stock.
  cart.set(req.params.productId, quantity);
  return res.json(store.cartView(req.user.id));
});

app.delete('/api/cart/items/:productId', requireAuth, (req, res) => {
  const cart = store.cartFor(req.user.id);
  if (!cart.delete(req.params.productId)) return fail(res, 404, 'NOT_FOUND', 'Item is not in the cart.');
  return res.json(store.cartView(req.user.id));
});

// ---- Orders -----------------------------------------------------------------
app.post('/api/orders', requireAuth, (req, res) => {
  const { fullName, address, city } = (req.body && req.body.shipping) || {};
  const missing = Object.entries({ fullName, address, city })
    .filter(([, v]) => typeof v !== 'string' || !v.trim())
    .map(([k]) => k);
  if (missing.length) {
    return fail(res, 400, 'VALIDATION_ERROR', 'Shipping details are incomplete.', { fields: missing });
  }
  const result = store.placeOrder(req.user.id, { fullName: fullName.trim(), address: address.trim(), city: city.trim() });
  if (result.error === 'CART_EMPTY') return fail(res, 409, 'CART_EMPTY', 'The cart is empty.');
  if (result.error === 'OUT_OF_STOCK') {
    return fail(res, 409, 'OUT_OF_STOCK', 'An item in the cart is no longer available in that quantity.', {
      productId: result.productId,
    });
  }
  return res.status(201).json(result.order);
});

app.get('/api/orders/:id', requireAuth, (req, res) => {
  const order = store.orders.get(req.params.id);
  // Return 404 (not 403) for other users' orders so order ids cannot be enumerated.
  if (!order || order.userId !== req.user.id) return fail(res, 404, 'NOT_FOUND', 'Order not found.');
  return res.json(order);
});

// ---- Test support -----------------------------------------------------------
if (process.env.NODE_ENV !== 'production') {
  app.post('/api/test/reset', (req, res) => {
    store.reset();
    res.status(204).end();
  });
}

app.use('/api', (req, res) => fail(res, 404, 'NOT_FOUND', 'Route not found.'));
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));
app.use((req, res) => res.status(404).type('text/plain').send('Not found'));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return fail(res, 400, 'BAD_JSON', 'Request body is not valid JSON.');
  if (err.type === 'entity.too.large') return fail(res, 413, 'PAYLOAD_TOO_LARGE', 'Request body is too large.');
  return fail(res, 500, 'INTERNAL_ERROR', 'Something went wrong.');
});

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => console.log(`Hive Shop running on http://localhost:${port}`));
}

module.exports = { app, store };
