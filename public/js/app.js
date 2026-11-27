// Shared helpers used by every page.

const App = {
  user: null,

  async api(url, options = {}) {
    const opts = { credentials: 'same-origin', ...options };
    if (opts.body && !(opts.body instanceof FormData)) {
      opts.headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
      opts.body = JSON.stringify(opts.body);
    }
    const res = await fetch(url, opts);
    let data = {};
    try { data = await res.json(); } catch (_) { /* empty body */ }
    if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
    return data;
  },

  async loadUser() {
    try { this.user = (await this.api('/api/me')).user; } catch (_) { this.user = null; }
    return this.user;
  },

  esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },

  price(n) {
    return Number(n).toLocaleString('en-US') + ' RWF';
  },

  timeAgo(sqlDate) {
    const d = new Date(sqlDate.replace(' ', 'T') + 'Z');
    const s = Math.max(0, (Date.now() - d.getTime()) / 1000);
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    if (s < 86400 * 30) return Math.floor(s / 86400) + ' days ago';
    return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  },

  initial(name) { return (name || '?').trim().charAt(0).toUpperCase(); },

  toast(msg) {
    let t = document.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  },

  icons: {
    search: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    plus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    pin: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    back: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M15 18l-6-6 6-6"/></svg>',
    whatsapp: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.2-.3-.3-.6-.4zM12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z"/></svg>',
  },

  async renderHeader() {
    await this.loadUser();
    const header = document.getElementById('site-header');
    if (!header) return;
    const u = this.user;
    const showSearch = header.dataset.search !== 'off';
    const q = new URLSearchParams(location.search).get('q') || '';

    header.className = 'site-header';
    header.innerHTML = `
      <div class="container header-inner">
        <a href="/" class="logo"><span class="logo-mark">♻</span><span>Okazi<span class="accent">yo</span></span></a>
        ${showSearch ? `
        <form class="header-search" action="/" method="get" role="search">
          ${this.icons.search}
          <input type="search" name="q" value="${this.esc(q)}" placeholder="Search phones, shoes, sofas…" aria-label="Search products">
        </form>` : ''}
        <div class="header-actions">
          <a href="/sell" class="btn btn-primary">${this.icons.plus}<span class="hide-mobile">Sell your item</span><span class="show-mobile">Sell</span></a>
          ${u ? `
            <div class="user-menu">
              <div class="avatar" id="avatar-btn" title="${this.esc(u.name)}" tabindex="0">${this.esc(this.initial(u.name))}</div>
              <div class="dropdown" id="user-dropdown">
                <div class="who"><strong>${this.esc(u.name)}</strong><small>+${this.esc(u.phone)}</small></div>
                <a href="/sell#my-listings">My listings</a>
                <a href="/sell">Post a product</a>
                <button id="logout-btn">Log out</button>
              </div>
            </div>` : `<a href="/login" class="btn btn-outline">Log in</a>`}
        </div>
      </div>`;

    if (u) {
      const btn = document.getElementById('avatar-btn');
      const dd = document.getElementById('user-dropdown');
      btn.addEventListener('click', (e) => { e.stopPropagation(); dd.classList.toggle('open'); });
      btn.addEventListener('keydown', (e) => { if (e.key === 'Enter') dd.classList.toggle('open'); });
      document.addEventListener('click', () => dd.classList.remove('open'));
      document.getElementById('logout-btn').addEventListener('click', async () => {
        await this.api('/api/logout', { method: 'POST' });
        location.href = '/';
      });
    }
  },

  renderFooter() {
    const f = document.getElementById('site-footer');
    if (!f) return;
    f.className = 'site-footer';
    f.innerHTML = `
      <div class="container footer-inner">
        <span>© ${new Date().getFullYear()} Okaziyo — buy & sell used items near you.</span>
        <span>Meet in a safe public place and check the item before you pay.</span>
      </div>`;
  },

  productCard(p) {
    return `
      <a class="card" href="/product?id=${p.id}">
        <div class="card-img">
          <img src="${this.esc(p.images[0])}" alt="${this.esc(p.name)}" loading="lazy">
          <span class="badge">${this.esc(p.condition)}</span>
        </div>
        <div class="card-body">
          <div class="card-title">${this.esc(p.name)}</div>
          <div class="card-price">${this.price(p.price)}</div>
          <div class="card-meta">${this.icons.pin}${this.esc(p.location)} · ${this.timeAgo(p.created_at)}</div>
        </div>
      </a>`;
  },
};

document.addEventListener('DOMContentLoaded', () => {
  App.renderFooter();
});
