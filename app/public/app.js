'use strict';

(() => {
  const view = document.getElementById('view');
  const toastEl = document.querySelector('[data-testid="toast"]');
  const loginLink = document.querySelector('[data-testid="nav-login"]');
  const logoutBtn = document.querySelector('[data-testid="nav-logout"]');
  const cartCount = document.querySelector('[data-testid="cart-count"]');

  const money = (cents) => `$${(cents / 100).toFixed(2)}`;
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const token = () => sessionStorage.getItem('token');

  async function api(path, { method = 'GET', body } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (token()) headers.Authorization = `Bearer ${token()}`;
    const res = await fetch(path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const data = res.status === 204 ? null : await res.json();
    if (!res.ok) {
      if (res.status === 401) sessionStorage.removeItem('token');
      const err = new Error((data && data.error && data.error.message) || 'Request failed');
      err.status = res.status;
      err.code = data && data.error && data.error.code;
      throw err;
    }
    return data;
  }

  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => toastEl.classList.remove('show'), 2500);
  }

  async function refreshHeader() {
    const signedIn = Boolean(token());
    loginLink.hidden = signedIn;
    logoutBtn.hidden = !signedIn;
    if (!signedIn) {
      cartCount.textContent = '0';
      return;
    }
    try {
      const cart = await api('/api/cart');
      cartCount.textContent = String(cart.items.reduce((n, i) => n + i.quantity, 0));
    } catch {
      cartCount.textContent = '0';
    }
  }

  function requireLogin(next) {
    if (!token()) {
      location.hash = `#/login?next=${encodeURIComponent(next)}`;
      return false;
    }
    return true;
  }

  // ---- Views ----------------------------------------------------------------
  async function catalogView(params) {
    const q = params.get('q') || '';
    view.innerHTML = `
      <h1>Shop honey and hive goods</h1>
      <form class="search" role="search" data-testid="search-form">
        <label class="visually-hidden" for="search">Search products</label>
        <input id="search" name="q" type="search" placeholder="Search products" value="${esc(q)}" data-testid="search-input" />
        <button type="submit" data-testid="search-submit">Search</button>
      </form>
      <p class="muted" data-testid="result-count"></p>
      <div class="grid" data-testid="product-grid"></div>`;
    view.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      const value = view.querySelector('#search').value.trim();
      location.hash = value ? `#/?q=${encodeURIComponent(value)}` : '#/';
    });
    const { products, count } = await api(`/api/products?q=${encodeURIComponent(q)}`);
    view.querySelector('[data-testid="result-count"]').textContent = `${count} product${count === 1 ? '' : 's'}`;
    const grid = view.querySelector('[data-testid="product-grid"]');
    if (!count) {
      grid.innerHTML = '<p data-testid="empty-state">No products match your search.</p>';
      return;
    }
    grid.innerHTML = products
      .map(
        (p) => `
        <article class="card" data-testid="product-card" data-product-id="${esc(p.id)}">
          <h2 data-testid="product-name">${esc(p.name)}</h2>
          <span class="price" data-testid="product-price">${money(p.priceCents)}</span>
          <span class="muted" data-testid="product-stock">${p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}</span>
          <button type="button" class="primary" data-testid="add-to-cart" ${p.stock > 0 ? '' : 'disabled'}
            aria-label="Add to cart: ${esc(p.name)}">Add to cart</button>
        </article>`,
      )
      .join('');
    grid.querySelectorAll('[data-testid="add-to-cart"]').forEach((btn) =>
      btn.addEventListener('click', async () => {
        if (!requireLogin(location.hash || '#/')) return;
        const id = btn.closest('[data-product-id]').dataset.productId;
        try {
          await api('/api/cart/items', { method: 'POST', body: { productId: id, quantity: 1 } });
          toast('Added to cart');
          refreshHeader();
        } catch (err) {
          toast(err.message);
        }
      }),
    );
  }

  function loginView(params) {
    const next = params.get('next') || '#/';
    view.innerHTML = `
      <h1>Sign in</h1>
      <form class="stack" data-testid="login-form" novalidate>
        <label>Email <input name="email" type="email" autocomplete="username" data-testid="login-email" /></label>
        <label>Password <input name="password" type="password" autocomplete="current-password" data-testid="login-password" /></label>
        <p class="error" role="alert" data-testid="login-error"></p>
        <button type="submit" class="primary" data-testid="login-submit">Sign in</button>
        <p class="muted">Demo account: shopper@example.com / Passw0rd!</p>
      </form>`;
    const form = view.querySelector('form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errorEl = view.querySelector('[data-testid="login-error"]');
      errorEl.textContent = '';
      try {
        const { token: t } = await api('/api/auth/login', {
          method: 'POST',
          body: { email: form.email.value.trim(), password: form.password.value },
        });
        sessionStorage.setItem('token', t);
        await refreshHeader();
        location.hash = next;
      } catch (err) {
        errorEl.textContent = err.message;
      }
    });
  }

  async function cartView() {
    if (!requireLogin('#/cart')) return;
    const cart = await api('/api/cart');
    if (!cart.items.length) {
      view.innerHTML = '<h1>Your cart</h1><p data-testid="cart-empty">Your cart is empty.</p><a href="#/">Continue shopping</a>';
      return;
    }
    view.innerHTML = `
      <h1>Your cart</h1>
      <table data-testid="cart-table">
        <thead><tr><th>Product</th><th>Price</th><th>Qty</th><th>Total</th><th><span class="visually-hidden">Actions</span></th></tr></thead>
        <tbody>${cart.items
          .map(
            (i) => `
          <tr data-testid="cart-row" data-product-id="${esc(i.productId)}">
            <td data-testid="cart-item-name">${esc(i.name)}</td>
            <td>${money(i.unitPriceCents)}</td>
            <td><input type="number" min="1" value="${i.quantity}" aria-label="Quantity for ${esc(i.name)}" data-testid="cart-qty" /></td>
            <td data-testid="cart-line-total">${money(i.lineTotalCents)}</td>
            <td><button type="button" data-testid="cart-remove" aria-label="Remove ${esc(i.name)}">Remove</button></td>
          </tr>`,
          )
          .join('')}</tbody>
      </table>
      <div class="totals">
        <div><span>Subtotal</span><span data-testid="cart-subtotal">${money(cart.subtotalCents)}</span></div>
        <div><span>Shipping</span><span data-testid="cart-shipping">${cart.shippingCents ? money(cart.shippingCents) : 'Free'}</span></div>
        <div><strong>Total</strong><strong data-testid="cart-total">${money(cart.totalCents)}</strong></div>
        <a href="#/checkout" class="btn primary" data-testid="checkout">Checkout</a>
      </div>`;
    view.querySelectorAll('[data-testid="cart-row"]').forEach((row) => {
      const id = row.dataset.productId;
      row.querySelector('[data-testid="cart-qty"]').addEventListener('change', async (e) => {
        try {
          await api(`/api/cart/items/${encodeURIComponent(id)}`, { method: 'PATCH', body: { quantity: Number(e.target.value) } });
        } catch (err) {
          toast(err.message);
        }
        await refreshHeader();
        cartView();
      });
      row.querySelector('[data-testid="cart-remove"]').addEventListener('click', async () => {
        await api(`/api/cart/items/${encodeURIComponent(id)}`, { method: 'DELETE' });
        await refreshHeader();
        cartView();
      });
    });
  }

  function checkoutView() {
    if (!requireLogin('#/checkout')) return;
    view.innerHTML = `
      <h1>Checkout</h1>
      <form class="stack" data-testid="checkout-form" novalidate>
        <label>Full name <input name="fullName" autocomplete="name" data-testid="ship-name" /></label>
        <label>Address <input name="address" autocomplete="street-address" data-testid="ship-address" /></label>
        <label>City <input name="city" autocomplete="address-level2" data-testid="ship-city" /></label>
        <p class="error" role="alert" data-testid="checkout-error"></p>
        <button type="submit" class="primary" data-testid="place-order">Place order</button>
      </form>`;
    const form = view.querySelector('form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errorEl = view.querySelector('[data-testid="checkout-error"]');
      errorEl.textContent = '';
      try {
        const order = await api('/api/orders', {
          method: 'POST',
          body: { shipping: { fullName: form.fullName.value, address: form.address.value, city: form.city.value } },
        });
        await refreshHeader();
        location.hash = `#/order/${order.id}`;
      } catch (err) {
        errorEl.textContent = err.message;
      }
    });
  }

  async function orderView(id) {
    if (!requireLogin(`#/order/${id}`)) return;
    const order = await api(`/api/orders/${encodeURIComponent(id)}`);
    view.innerHTML = `
      <h1 data-testid="order-confirmation">Thank you, your order is confirmed</h1>
      <p>Order number <strong data-testid="order-id">${esc(order.id)}</strong></p>
      <p>Total paid <strong data-testid="order-total">${money(order.totalCents)}</strong></p>
      <a href="#/">Continue shopping</a>`;
  }

  async function route() {
    const [path, query = ''] = (location.hash.slice(1) || '/').split('?');
    const params = new URLSearchParams(query);
    try {
      if (path === '/login') loginView(params);
      else if (path === '/cart') await cartView();
      else if (path === '/checkout') checkoutView();
      else if (path.startsWith('/order/')) await orderView(path.slice('/order/'.length));
      else await catalogView(params);
    } catch (err) {
      view.innerHTML = `<h1>Something went wrong</h1><p class="error" data-testid="page-error">${esc(err.message)}</p>`;
    }
  }

  logoutBtn.addEventListener('click', async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch {
      /* already signed out */
    }
    sessionStorage.removeItem('token');
    await refreshHeader();
    location.hash = '#/';
  });

  window.addEventListener('hashchange', route);
  refreshHeader();
  route();
})();
