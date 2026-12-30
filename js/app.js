/* ==========================================================================
   Katta Interiors — Shared Storefront Engine
   Header, Mega-Menu, Live Search, Cart/Wishlist Drawers, Quick-View,
   Blog Reader, Material List Quote, Shop Filtering & WhatsApp Checkout
   ========================================================================== */

(function () {
  'use strict';

  const D = window.KATTA_DATA;
  if (!D) return;

  const CART_KEY = 'katta-cart-v1';
  const WISH_KEY = 'katta-wish-v1';
  const RECENT_KEY = 'katta-recent-v1';
  const NOTE_KEY = 'katta-cart-note-v1';
  const THEME_KEY = 'katta-theme';

  /* ---------- Utilities ---------- */
  const esc = (s) => String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const formatINR = (n) => {
    const num = Number(n) || 0;
    const hasDec = Math.abs(num % 1) > 0.001;
    return '₹' + num.toLocaleString('en-IN', {
      minimumFractionDigits: hasDec ? 2 : 0,
      maximumFractionDigits: hasDec ? 2 : 0,
    });
  };

  const waUrl = (msg) =>
    `https://wa.me/${D.site.whatsappNumber}?text=${encodeURIComponent(msg)}`;

  const readStore = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  };
  const writeStore = (key, val) => {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  };

  const getPage = () => document.body.dataset.page || 'home';
  const findProduct = (id) => D.products.find((p) => p.id === id);

  /* ---------- State ---------- */
  let cart = readStore(CART_KEY, []);       // [{ id, qty }]
  let wishlist = readStore(WISH_KEY, []);   // [id, ...]
  let recent = readStore(RECENT_KEY, []);   // [id, ...]
  let cartNote = '';
  try { cartNote = localStorage.getItem(NOTE_KEY) || ''; } catch {}

  const saveCart = () => { writeStore(CART_KEY, cart); updateBadges(); };
  const saveWish = () => { writeStore(WISH_KEY, wishlist); updateBadges(); };
  const trackRecent = (id) => {
    recent = [id, ...recent.filter((x) => x !== id)].slice(0, 4);
    writeStore(RECENT_KEY, recent);
  };

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg) {
    let el = document.getElementById('katta-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'katta-toast';
      el.className = 'toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  /* ---------- Icons ---------- */
  const ICON = {
    brand: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V5a1 1 0 0 1 1-1h2l5 6 5-6h2a1 1 0 0 1 1 1v15"/><path d="M4 12l8-7 8 7"/><path d="M9 20v-5h6v5"/></svg>`,
    search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
    heart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`,
    bag: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`,
    moon: `<svg class="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z"/></svg>`,
    sun: `<svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`,
    chevron: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`,
    close: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
    home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
    grid: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>`,
    phone: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
    wa: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 0 0-8.44 15.1L2 22l5.05-1.56A9.9 9.9 0 1 0 12.04 2Zm5.78 14.08c-.24.68-1.42 1.3-1.95 1.38-.5.07-1.12.1-1.8-.11a16.4 16.4 0 0 1-1.64-.6c-2.89-1.25-4.78-4.17-4.92-4.36-.15-.2-1.18-1.56-1.18-2.98 0-1.42.74-2.12 1-2.4.27-.29.58-.36.77-.36h.56c.18 0 .42-.07.66.5.24.58.82 2 .9 2.14.07.15.12.32.02.51-.1.2-.15.32-.3.5-.14.17-.3.38-.43.5-.15.15-.3.3-.13.6.17.28.76 1.25 1.63 2.02 1.12 1 2.06 1.31 2.35 1.46.3.14.47.12.64-.08.17-.19.74-.86.94-1.16.2-.29.39-.24.66-.14.27.1 1.72.81 2.02.96.29.15.49.22.56.34.07.12.07.7-.17 1.38Z"/></svg>`,
    arrow: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>`,
    mapPin: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`,
    truck: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>`,
    shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>`,
    refresh: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>`,
  };

  /* ---------- Render Shared Shell ---------- */
  function renderShell() {
    const page = getPage();
    const headerMount = document.getElementById('site-header-mount');
    const footerMount = document.getElementById('site-footer-mount');

    const topCats = D.categories.slice(0, 4);
    const footerCats = D.categories.slice(0, 6);
    const megaCols = [
      D.categories.slice(0, 2),
      D.categories.slice(2, 3),
      D.categories.slice(3, 6),
      D.categories.slice(6),
    ];

    if (headerMount) {
      headerMount.innerHTML = `
        <div class="topbar">
          <div class="container topbar-inner">
            <p class="topbar-note"><strong>Free delivery</strong> on every order · No minimum · Jaipur</p>
            <div class="topbar-links">
              <a href="${D.site.phoneHref}">${ICON.phone}<span>${D.site.phoneDisplay}</span></a>
              <a href="${waUrl('Hi Katta Interiors, I have a question.')}" target="_blank" rel="noopener">
                ${ICON.wa.replace('<svg ', '<svg width="14" height="14" ')}<span>Ask on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
        <header class="site-header" id="site-header">
          <div class="container header-main">
            <a class="brand" href="index.html" aria-label="Katta Interiors Home">
              <span class="brand-mark">${ICON.brand}</span>
              <span class="brand-wordmark">
                <strong>KATTA</strong>
                <span>Interiors</span>
              </span>
            </a>

            <div class="header-search">
              <form class="search-box" id="header-search-form" role="search">
                ${ICON.search}
                <input id="header-search-input" type="search" autocomplete="off"
                  placeholder="Search hinge, kabja, walnut, 1 inch pipe…"
                  aria-label="Search products" />
                <button type="button" class="search-kbd" id="open-cmd-btn" aria-label="Open command search">⌘K</button>
              </form>
              <div class="search-results-dropdown" id="search-dropdown" role="listbox"></div>
            </div>

            <div class="header-actions">
              <button type="button" class="icon-btn theme-toggle" id="theme-toggle"
                aria-label="Toggle color theme" title="Switch light / dark theme">
                ${ICON.moon}${ICON.sun}
              </button>
              <button type="button" class="icon-btn" id="open-wish-btn" aria-label="Open wishlist">
                ${ICON.heart}
                <span class="label-desktop">Wishlist</span>
                <span class="count-badge" data-wish-badge data-count="0">0</span>
              </button>
              <button type="button" class="icon-btn" id="open-cart-btn" aria-label="Open cart">
                ${ICON.bag}
                <span class="label-desktop">Cart</span>
                <span class="count-badge" data-cart-badge data-count="0">0</span>
              </button>
            </div>
          </div>

          <div class="header-nav">
            <div class="container header-nav-inner">
              <nav class="nav-list" aria-label="Primary categories">
                <button type="button" class="nav-categories-btn" id="mega-toggle"
                  aria-expanded="false" aria-controls="mega-menu">
                  All categories ${ICON.chevron}
                </button>
                ${topCats.map((c) => `
                  <a href="shop.html?category=${encodeURIComponent(c.slug)}">${esc(c.name)}</a>
                `).join('')}
              </nav>
              <div class="nav-right-links">
                <a href="shop.html" class="${page === 'shop' ? 'active' : ''}">Shop</a>
                <a href="ideas.html" class="${page === 'ideas' ? 'active' : ''}">Ideas</a>
                <a href="blog.html" class="${page === 'blog' ? 'active' : ''}">Journal</a>
                <a href="about.html" class="${page === 'about' ? 'active' : ''}">About</a>
                <a href="contact.html" class="${page === 'contact' ? 'active' : ''}">Contact</a>
              </div>
            </div>
            <div class="mega-menu" id="mega-menu">
              <div class="container mega-grid">
                ${megaCols.map((col) => `
                  <div class="mega-col">
                    ${col.map((c) => `
                      <h4><a href="shop.html?category=${encodeURIComponent(c.slug)}">${esc(c.name)}</a></h4>
                      <ul>
                        ${c.subs.slice(0, 12).map((s) => `
                          <li><a href="shop.html?category=${encodeURIComponent(c.slug)}&q=${encodeURIComponent(s.split(' ')[0])}">${esc(s)}</a></li>
                        `).join('')}
                      </ul>
                    `).join('')}
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
          <div class="scroll-progress" id="scroll-progress" aria-hidden="true"></div>
        </header>
      `;
    }

    if (footerMount) {
      footerMount.innerHTML = `
        <footer class="site-footer">
          <div class="container">
            <div class="footer-grid">
              <div class="footer-brand">
                <a class="brand" href="index.html">
                  <span class="brand-mark" style="background:#F6F2EB;color:#141412;">${ICON.brand}</span>
                  <span class="brand-wordmark">
                    <strong style="color:#F6F2EB;">KATTA</strong>
                    <span style="color:rgba(246,242,235,0.65);">Interiors</span>
                  </span>
                </a>
                <p>Everything to finish a home, shop or site. Based in ${esc(D.site.location)}.</p>
                <div class="footer-contact-links">
                  <a href="${D.site.phoneHref}">${ICON.phone} ${esc(D.site.phoneDisplay)}</a>
                  <a href="${waUrl('Hi Katta Interiors, I would like to inquire about materials.')}" target="_blank" rel="noopener">
                    ${ICON.wa.replace('<svg ', '<svg width="16" height="16" style="color:#25D366" ')} Chat on WhatsApp
                  </a>
                </div>
              </div>
              <div class="footer-col">
                <h4>Shop</h4>
                <ul>
                  ${footerCats.map((c) => `<li><a href="shop.html?category=${encodeURIComponent(c.slug)}">${esc(c.name)}</a></li>`).join('')}
                  <li><a href="shop.html">All products</a></li>
                </ul>
              </div>
              <div class="footer-col">
                <h4>Help</h4>
                <ul>
                  <li><a href="contact.html#shipping">Shipping</a></li>
                  <li><a href="contact.html#returns">Returns and refunds</a></li>
                  <li><a href="contact.html#privacy">Privacy policy</a></li>
                  <li><a href="contact.html#terms">Terms of service</a></li>
                  <li><a href="contact.html">Contact</a></li>
                </ul>
              </div>
              <div class="footer-col">
                <h4>Katta</h4>
                <ul>
                  <li><a href="about.html">About</a></li>
                  <li><a href="ideas.html">Ideas</a></li>
                  <li><a href="blog.html">Journal &amp; Guides</a></li>
                  <li><a href="index.html#material-list">Send material list</a></li>
                </ul>
              </div>
            </div>
            <div class="footer-bottom">
              <span>${esc(D.site.copyright)}</span>
              <span>Jaipur, Rajasthan · Free delivery · UPI on Delivery</span>
            </div>
          </div>
        </footer>

        <a class="wa-float" href="${waUrl('Hi Katta Interiors, I have a question.')}"
           target="_blank" rel="noopener" aria-label="Chat on WhatsApp">
          ${ICON.wa}
        </a>

        <nav class="mobile-bottom-nav" aria-label="Mobile navigation">
          <a href="index.html" class="${page === 'home' ? 'active' : ''}">${ICON.home}<span>Home</span></a>
          <a href="shop.html" class="${page === 'shop' ? 'active' : ''}">${ICON.grid}<span>Shop</span></a>
          <button type="button" id="mb-wish-btn">${ICON.heart}<span>Wishlist</span><span class="mb-badge" data-wish-badge data-count="0">0</span></button>
          <button type="button" id="mb-cart-btn">${ICON.bag}<span>Cart</span><span class="mb-badge" data-cart-badge data-count="0">0</span></button>
          <a href="${waUrl('Hi Katta Interiors, I need help with an order.')}" target="_blank" rel="noopener">
            ${ICON.wa.replace('<svg ', '<svg width="20" height="20" ')}<span>WhatsApp</span>
          </a>
        </nav>

        <div class="backdrop" id="ui-backdrop"></div>

        <aside class="drawer" id="cart-drawer" aria-label="Shopping cart" aria-hidden="true">
          <div class="drawer-head">
            <h3>Your cart</h3>
            <button type="button" class="icon-btn" data-close-ui aria-label="Close cart">${ICON.close}</button>
          </div>
          <div class="drawer-body" id="cart-body"></div>
          <div class="drawer-foot" id="cart-foot"></div>
        </aside>

        <aside class="drawer" id="wish-drawer" aria-label="Wishlist" aria-hidden="true">
          <div class="drawer-head">
            <h3>Saved items</h3>
            <button type="button" class="icon-btn" data-close-ui aria-label="Close wishlist">${ICON.close}</button>
          </div>
          <div class="drawer-body" id="wish-body"></div>
        </aside>

        <div class="modal" id="quickview-modal" role="dialog" aria-modal="true" aria-hidden="true">
          <div class="modal-card">
            <button type="button" class="modal-close" data-close-ui aria-label="Close modal">${ICON.close}</button>
            <div id="quickview-content"></div>
          </div>
        </div>

        <div class="modal" id="article-modal" role="dialog" aria-modal="true" aria-hidden="true">
          <div class="modal-card">
            <button type="button" class="modal-close" data-close-ui aria-label="Close article">${ICON.close}</button>
            <div id="article-content"></div>
          </div>
        </div>

        <div class="cmd-backdrop" id="cmd-backdrop" role="dialog" aria-modal="true" aria-label="Quick search command palette" aria-hidden="true">
          <div class="cmd-dialog">
            <div class="cmd-head">
              ${ICON.search}
              <input id="cmd-input" type="search" autocomplete="off" placeholder="Search products, departments, guides, or actions…" aria-label="Command palette search" />
              <button type="button" class="search-kbd" id="close-cmd-btn">Esc</button>
            </div>
            <div class="cmd-list" id="cmd-list" role="listbox"></div>
            <div class="cmd-foot">
              <span>↑↓ Navigate · Enter to open</span>
              <span>Katta Interiors Quick Search</span>
            </div>
          </div>
        </div>
      `;
    }
  }

  /* ---------- Badge Sync ---------- */
  function updateBadges() {
    const cartCount = cart.reduce((s, item) => s + item.qty, 0);
    const wishCount = wishlist.length;
    document.querySelectorAll('[data-cart-badge]').forEach((el) => {
      el.textContent = cartCount;
      el.setAttribute('data-count', cartCount);
    });
    document.querySelectorAll('[data-wish-badge]').forEach((el) => {
      el.textContent = wishCount;
      el.setAttribute('data-count', wishCount);
    });
    document.querySelectorAll('[data-wish-btn]').forEach((btn) => {
      const id = btn.getAttribute('data-wish-btn');
      const active = wishlist.includes(id);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  /* ---------- Product Card Builder ---------- */
  const mediaCls = (p) => `media-${p.mediaStyle || 'studio'}`;
  const thumbCls = (p) => `is-${p.mediaStyle || 'studio'}`;

  function productCardHTML(p) {
    const wished = wishlist.includes(p.id);
    return `
      <article class="product-card reveal">
        <div class="product-media ${mediaCls(p)}" data-qv="${esc(p.id)}">
          <img src="${esc(p.image)}" alt="${esc(p.brand + ' ' + p.name)}" loading="lazy" width="400" height="400" />
          ${p.isNew ? '<span class="product-badge">New</span>' : ''}
          <button type="button" class="product-wish" data-wish-btn="${esc(p.id)}"
            aria-pressed="${wished ? 'true' : 'false'}"
            aria-label="Save ${esc(p.name)} to wishlist">
            ${ICON.heart}
          </button>
        </div>
        <div class="product-body">
          <span class="product-brand">${esc(p.brand)}</span>
          <h3 class="product-title" data-qv="${esc(p.id)}">${esc(p.name)}</h3>
          <div class="product-footer">
            <div class="product-price-row">
              <span class="product-price">${p.hasVariants ? 'From ' : ''}${formatINR(p.price)}</span>
              ${p.hasVariants ? '<span class="product-variant-tag">Multiple options</span>' : ''}
            </div>
            <button type="button" class="btn btn-outline btn-sm btn-block" data-add-cart="${esc(p.id)}">
              Add to cart
            </button>
          </div>
        </div>
      </article>
    `;
  }

  /* ---------- Cart & Wishlist Mutations ---------- */
  function popBadges(selector) {
    document.querySelectorAll(selector).forEach((el) => {
      el.classList.remove('pop');
      void el.offsetWidth;
      el.classList.add('pop');
    });
  }

  const REDUCED_MOTION = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE_POINTER = () => window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function flyToCart(sourceEl, imgSrc) {
    if (REDUCED_MOTION() || !sourceEl || !imgSrc) return;
    const cartBtn = document.getElementById('open-cart-btn')?.offsetParent
      ? document.getElementById('open-cart-btn')
      : document.getElementById('mb-cart-btn');
    if (!cartBtn) return;

    const card = sourceEl.closest('.product-card, .qv-grid') || sourceEl;
    const srcImg = card.querySelector('img') || sourceEl;
    const from = srcImg.getBoundingClientRect();
    const to = cartBtn.getBoundingClientRect();
    if (!from.width || !to.width) return;

    const ghost = document.createElement('img');
    ghost.src = imgSrc;
    ghost.className = 'fly-ghost';
    const size = Math.min(82, Math.max(48, from.width * 0.42));
    const startX = from.left + from.width / 2 - size / 2;
    const startY = from.top + from.height / 2 - size / 2;
    const endX = to.left + to.width / 2 - size / 2;
    const endY = to.top + to.height / 2 - size / 2;
    const dx = endX - startX;
    const dy = endY - startY;

    ghost.style.width = `${size}px`;
    ghost.style.height = `${size}px`;
    ghost.style.left = `${startX}px`;
    ghost.style.top = `${startY}px`;
    document.body.appendChild(ghost);

    const anim = ghost.animate([
      { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 0.96 },
      { transform: `translate3d(${dx * 0.55}px, ${Math.min(dy * 0.45, -70)}px, 0) scale(0.72) rotate(-6deg)`, opacity: 0.9, offset: 0.55 },
      { transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.18) rotate(8deg)`, opacity: 0.15 },
    ], {
      duration: 620,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    });
    anim.onfinish = () => {
      ghost.remove();
      popBadges('[data-cart-badge]');
    };
  }

  function addToCart(id, qty = 1, triggerBtn = null) {
    const p = findProduct(id);
    if (!p) return;
    const found = cart.find((i) => i.id === id);
    if (found) found.qty += qty;
    else cart.push({ id, qty });
    saveCart();
    renderCart();
    if (triggerBtn) flyToCart(triggerBtn, p.image);
    else popBadges('[data-cart-badge]');
    if (triggerBtn && triggerBtn.matches('button')) {
      const orig = triggerBtn.dataset.origText || triggerBtn.textContent.trim();
      triggerBtn.dataset.origText = orig;
      triggerBtn.textContent = 'Added ✓';
      triggerBtn.classList.add('btn-added');
      clearTimeout(triggerBtn._addedTimer);
      triggerBtn._addedTimer = setTimeout(() => {
        triggerBtn.textContent = orig;
        triggerBtn.classList.remove('btn-added');
      }, 1200);
    }
    toast(`Added ${p.name} to cart`);
  }

  function toggleWish(id, triggerBtn = null) {
    const p = findProduct(id);
    if (!p) return;
    if (wishlist.includes(id)) {
      wishlist = wishlist.filter((x) => x !== id);
      toast(`Removed from wishlist`);
    } else {
      wishlist.push(id);
      toast(`Saved ${p.name}`);
      if (triggerBtn) {
        triggerBtn.classList.remove('pop');
        void triggerBtn.offsetWidth;
        triggerBtn.classList.add('pop');
      }
    }
    saveWish();
    renderWish();
    popBadges('[data-wish-badge]');
  }

  let lastRenderedTotal = 0;

  function animateTotalValue(el, from, to) {
    if (!el) return;
    if (REDUCED_MOTION() || from === to) {
      el.textContent = formatINR(to);
      lastRenderedTotal = to;
      return;
    }
    const start = performance.now();
    const dur = 340;
    const step = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = formatINR(Math.round(from + (to - from) * eased));
      if (t < 1) requestAnimationFrame(step);
      else { el.textContent = formatINR(to); lastRenderedTotal = to; }
    };
    requestAnimationFrame(step);
  }

  function renderCart() {
    const body = document.getElementById('cart-body');
    const foot = document.getElementById('cart-foot');
    if (!body || !foot) return;

    if (!cart.length) {
      lastRenderedTotal = 0;
      body.innerHTML = `
        <div class="drawer-empty">
          <p>Your cart is empty. Browse materials or send us your carpenter’s list on WhatsApp.</p>
          <a href="shop.html" class="btn btn-primary btn-sm">Shop all products</a>
        </div>`;
      foot.innerHTML = '';
      return;
    }

    let total = 0;
    const lines = [];
    const deliveryBanner = `
      <div class="cart-delivery-bar">
        ${ICON.truck.replace('<svg ', '<svg width="18" height="18" ')}
        <span><strong>Free Jaipur delivery</strong> unlocked · Pay online or via UPI on Delivery</span>
      </div>`;
    body.innerHTML = deliveryBanner + cart.map((item) => {
      const p = findProduct(item.id);
      if (!p) return '';
      const sub = p.price * item.qty;
      total += sub;
      lines.push(`• ${item.qty} × ${p.brand} ${p.name} (${formatINR(sub)})`);
      return `
        <div class="drawer-item">
          <img class="${thumbCls(p)}" src="${esc(p.image)}" alt="${esc(p.name)}" />
          <div class="drawer-item-meta">
            <span class="drawer-item-brand">${esc(p.brand)}</span>
            <h4>${esc(p.name)}</h4>
            <div class="drawer-item-row">
              <div class="qty-stepper">
                <button type="button" data-qty-dec="${esc(p.id)}" aria-label="Decrease quantity">−</button>
                <span>${item.qty}</span>
                <button type="button" data-qty-inc="${esc(p.id)}" aria-label="Increase quantity">+</button>
              </div>
              <strong class="mono">${formatINR(sub)}</strong>
            </div>
            <button type="button" class="remove-link" data-cart-del="${esc(p.id)}" style="margin-top:6px;">Remove</button>
          </div>
        </div>
      `;
    }).join('');

    const buildCartWaUrl = () => {
      const note = (document.getElementById('cart-order-note')?.value || cartNote || '').trim();
      const extra = note ? `\n\nDelivery note / area:\n${note}` : '';
      return waUrl(`Hi Katta Interiors, I would like to order these items:\n\n${lines.join('\n')}\n\nEstimated total: ${formatINR(total)} (incl. GST)\nDelivery: Jaipur${extra}`);
    };
    foot.innerHTML = `
      <input type="text" id="cart-order-note" class="cart-note" value="${esc(cartNote)}"
        placeholder="Optional: area / site note (e.g. Vaishali Nagar)" aria-label="Delivery note or area" />
      <div class="drawer-total">
        <span>Subtotal <small class="muted">(incl. GST)</small></span>
        <strong id="cart-subtotal-val">${formatINR(lastRenderedTotal)}</strong>
      </div>
      <a class="btn btn-whatsapp btn-block" id="cart-wa-checkout" href="${buildCartWaUrl()}" target="_blank" rel="noopener">
        ${ICON.wa.replace('<svg ', '<svg width="16" height="16" ')} Checkout on WhatsApp
      </a>
      <button type="button" class="btn btn-outline btn-sm btn-block" id="clear-cart-btn">Clear cart</button>
    `;
    const noteEl = document.getElementById('cart-order-note');
    noteEl?.addEventListener('input', () => {
      cartNote = noteEl.value;
      try { localStorage.setItem(NOTE_KEY, cartNote); } catch {}
      const link = document.getElementById('cart-wa-checkout');
      if (link) link.href = buildCartWaUrl();
    });
    animateTotalValue(document.getElementById('cart-subtotal-val'), lastRenderedTotal, total);
  }

  function renderWish() {
    const body = document.getElementById('wish-body');
    if (!body) return;
    if (!wishlist.length) {
      body.innerHTML = `
        <div class="drawer-empty">
          <p>Nothing saved yet. Tap the heart icon on any product to compare later.</p>
          <a href="shop.html" class="btn btn-primary btn-sm">Explore catalog</a>
        </div>`;
      return;
    }
    body.innerHTML = wishlist.map((id) => {
      const p = findProduct(id);
      if (!p) return '';
      return `
        <div class="drawer-item">
          <img class="${thumbCls(p)}" src="${esc(p.image)}" alt="${esc(p.name)}" />
          <div class="drawer-item-meta">
            <span class="drawer-item-brand">${esc(p.brand)}</span>
            <h4>${esc(p.name)}</h4>
            <p class="mono" style="font-size:14px;margin-top:4px;">${formatINR(p.price)}</p>
            <div class="drawer-item-row">
              <button type="button" class="btn btn-primary btn-sm" data-move-cart="${esc(p.id)}">Move to cart</button>
              <button type="button" class="remove-link" data-wish-btn="${esc(p.id)}">Remove</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  /* ---------- UI Overlay Management ---------- */
  function closeAllUI() {
    document.getElementById('ui-backdrop')?.classList.remove('open');
    document.getElementById('cmd-backdrop')?.classList.remove('open');
    document.getElementById('cmd-backdrop')?.setAttribute('aria-hidden', 'true');
    document.querySelectorAll('.drawer, .modal').forEach((el) => {
      el.classList.remove('open');
      el.setAttribute('aria-hidden', 'true');
    });
    document.getElementById('filter-panel')?.classList.remove('open');
    document.getElementById('mega-menu')?.classList.remove('open');
    document.getElementById('mega-toggle')?.setAttribute('aria-expanded', 'false');
    document.getElementById('search-dropdown')?.classList.remove('open');
    document.body.style.overflow = '';
  }

  function openPanel(id) {
    closeAllUI();
    const el = document.getElementById(id);
    if (!el) return;
    document.getElementById('ui-backdrop')?.classList.add('open');
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function getPairRecommendations(p) {
    const map = {
      sunmica: ['jivanjor-adhesives', 'louvers-panels'],
      'louvers-panels': ['jivanjor-adhesives', 'lighting'],
      'digital-lock': ['door-locks', 'lighting'],
      'digital-push-pull-lock': ['door-locks', 'lighting'],
      'furniture-fitting': ['kitchen-hardware', 'jivanjor-adhesives'],
      'kitchen-hardware': ['furniture-fitting', 'lighting'],
      'switches-and-accessories': ['lighting', 'fans'],
      lighting: ['switches-and-accessories', 'fans'],
      fans: ['switches-and-accessories', 'lighting'],
      tiling: ['apollo-cpvc-fittings-pipes', 'jivanjor-adhesives'],
      'apollo-cpvc-fittings-pipes': ['tiling', 'jivanjor-adhesives'],
      'jivanjor-adhesives': ['sunmica', 'louvers-panels'],
      'door-locks': ['digital-lock', 'furniture-fitting'],
    };
    const cats = map[p.category] || ['jivanjor-adhesives', 'lighting'];
    const picks = [];
    for (const c of cats) {
      const hit = D.products.find((x) => x.category === c && x.id !== p.id);
      if (hit) picks.push(hit);
    }
    return picks.slice(0, 2);
  }

  function openQuickView(id) {
    const p = findProduct(id);
    if (!p) return;
    trackRecent(id);
    const host = document.getElementById('quickview-content');
    if (!host) return;
    const wished = wishlist.includes(p.id);
    const pairs = getPairRecommendations(p);
    host.innerHTML = `
      <div class="qv-grid">
        <div class="qv-media ${mediaCls(p)}">
          <img src="${esc(p.image)}" alt="${esc(p.name)}" />
        </div>
        <div class="qv-info">
          <span class="eyebrow">${esc(p.brand)}</span>
          <h2 class="display-md">${esc(p.name)}</h2>
          <p class="qv-price">${p.hasVariants ? 'From ' : ''}${formatINR(p.price)}</p>
          <p class="muted" style="font-size:13px;">Price includes GST · Free delivery in Jaipur · No minimum order.</p>
          <dl class="qv-specs">
            <div><dt>Brand</dt><dd>${esc(p.brand)}</dd></div>
            <div><dt>Category</dt><dd>${esc(p.categoryLabel)}</dd></div>
            ${p.subcategory ? `<div><dt>Type</dt><dd>${esc(p.subcategory)}</dd></div>` : ''}
            <div><dt>Availability</dt><dd>${p.hasVariants ? 'Multiple sizes / finishes' : 'Ready to dispatch'}</dd></div>
            <div><dt>Payment</dt><dd>Online or UPI on Delivery</dd></div>
          </dl>
          <div style="display:grid;gap:10px;margin-top:auto;">
            <button type="button" class="btn btn-primary btn-block" data-add-cart="${esc(p.id)}">Add to cart</button>
            <a class="btn btn-whatsapp btn-block" href="${waUrl(`Hi Katta Interiors, please share availability and best price for ${p.brand} ${p.name} (${formatINR(p.price)}).`)}" target="_blank" rel="noopener">
              ${ICON.wa.replace('<svg ', '<svg width="16" height="16" ')} Ask on WhatsApp
            </a>
            <button type="button" class="btn btn-outline btn-sm btn-block" data-wish-btn="${esc(p.id)}" aria-pressed="${wished ? 'true' : 'false'}">
              ${wished ? 'Saved in wishlist' : 'Save to wishlist'}
            </button>
          </div>
        </div>
      </div>
      ${pairs.length ? `
        <div class="qv-bundle">
          <h4>Complete the job · Often bought together</h4>
          <div class="qv-bundle-grid">
            ${pairs.map((bp) => `
              <div class="qv-bundle-item">
                <img class="${thumbCls(bp)}" src="${esc(bp.image)}" alt="${esc(bp.name)}" />
                <div>
                  <strong data-qv="${esc(bp.id)}" style="cursor:pointer;">${esc(bp.brand)} ${esc(bp.name)}</strong>
                  <span>${formatINR(bp.price)}</span>
                </div>
                <button type="button" class="btn btn-outline btn-sm" data-add-cart="${esc(bp.id)}">+ Add</button>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}
    `;
    openPanel('quickview-modal');
    window._kattaRefreshRecent?.();
  }

  function openArticle(id) {
    const post = D.blogPosts.find((b) => b.id === String(id));
    if (!post) return;
    const host = document.getElementById('article-content');
    if (!host) return;
    host.innerHTML = `
      <div class="article-modal-body">
        <span class="eyebrow">${esc(post.author)} · ${esc(post.date)}</span>
        <h2 class="display-lg">${esc(post.title)}</h2>
        <img src="${esc(post.image)}" alt="${esc(post.title)}" />
        ${post.sections.map((s) => `
          ${s.heading ? `<h4>${esc(s.heading)}</h4>` : ''}
          <p>${esc(s.text)}</p>
        `).join('')}
        <div style="margin-top:16px;padding-top:20px;border-top:1px solid var(--border);display:flex;flex-wrap:wrap;gap:12px;">
          <a href="shop.html" class="btn btn-primary">Explore catalog</a>
          <a href="${waUrl('Hi Katta Interiors, I read your guide "' + post.title + '" and have a question.')}" target="_blank" rel="noopener" class="btn btn-whatsapp">Ask our team</a>
        </div>
      </div>
    `;
    openPanel('article-modal');
  }

  /* ---------- Search Synonyms & Dropdown ---------- */
  function matchProducts(query) {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const synonyms = {
      kabja: 'hinge',
      sunmica: 'laminate',
      mica: 'laminate',
      pipe: 'cpvc',
      valve: 'cpvc',
      lock: 'lock',
      glue: 'adhesive',
      fevicol: 'jivanjor',
    };
    const tokens = q.split(/\s+/).map((t) => synonyms[t] || t);
    return D.products.filter((p) => {
      const hay = `${p.name} ${p.brand} ${p.categoryLabel} ${p.category} ${p.subcategory}`.toLowerCase();
      return tokens.every((tok) => hay.includes(tok));
    });
  }

  function wireHeaderEvents() {
    // Scroll shadow & scroll-progress indicator
    const header = document.getElementById('site-header');
    const bar = document.getElementById('scroll-progress');
    let scrollTick = false;
    const onScroll = () => {
      if (scrollTick) return;
      scrollTick = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        header?.classList.toggle('scrolled', y > 12);
        if (bar) {
          const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
          const pct = Math.min(1, Math.max(0, y / max));
          bar.style.transform = `scaleX(${pct.toFixed(4)})`;
        }
        scrollTick = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Theme toggle
    document.getElementById('theme-toggle')?.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem(THEME_KEY, next); } catch {}
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', next === 'dark' ? '#121210' : '#F6F2EB');
    });

    // Mega menu
    const megaToggle = document.getElementById('mega-toggle');
    const megaMenu = document.getElementById('mega-menu');
    megaToggle?.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = megaMenu.classList.toggle('open');
      megaToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    // Live search + IKEA-style popular searches on empty focus
    const input = document.getElementById('header-search-input');
    const dropdown = document.getElementById('search-dropdown');
    const form = document.getElementById('header-search-form');
    const popularTerms = ['Digital lock', 'Walnut laminate', 'Soft close kabja', 'LED panel', 'Exhaust fan', 'Tile adhesive', 'CPVC valve'];
    const showPopular = () => {
      if (!dropdown) return;
      dropdown.innerHTML = `
        <div class="search-popular">
          <span class="search-popular-label">Popular searches</span>
          <div class="search-popular-chips">
            ${popularTerms.map((term) => `<a class="popular-chip" href="shop.html?q=${encodeURIComponent(term)}">${esc(term)}</a>`).join('')}
          </div>
        </div>
      `;
      dropdown.classList.add('open');
    };
    if (input && dropdown) {
      input.addEventListener('focus', () => {
        if (input.value.trim().length < 2) showPopular();
      });
      input.addEventListener('input', () => {
        const q = input.value.trim();
        if (q.length < 2) { showPopular(); return; }
        const hits = matchProducts(q).slice(0, 7);
        if (!hits.length) {
          dropdown.innerHTML = `<div class="search-empty">No matches for “${esc(q)}”. <a href="${waUrl('Hi Katta Interiors, do you stock: ' + q)}" target="_blank" rel="noopener" style="text-decoration:underline;color:var(--accent);">Ask on WhatsApp</a></div>`;
        } else {
          dropdown.innerHTML = hits.map((p) => `
            <div class="search-result-item" data-qv="${esc(p.id)}" role="option">
              <img class="${thumbCls(p)}" src="${esc(p.image)}" alt="${esc(p.name)}" />
              <div class="search-result-meta">
                <strong>${esc(p.name)}</strong>
                <span>${esc(p.brand)} · ${esc(p.categoryLabel)}</span>
              </div>
              <span class="search-result-price">${formatINR(p.price)}</span>
            </div>
          `).join('') + `<a href="shop.html?q=${encodeURIComponent(q)}" style="display:block;text-align:center;padding:10px;font-size:13px;font-weight:500;color:var(--accent);border-top:1px solid var(--border);margin-top:4px;">View all results for “${esc(q)}” →</a>`;
        }
        dropdown.classList.add('open');
      });

      form?.addEventListener('submit', (e) => {
        e.preventDefault();
        const q = input.value.trim();
        if (q) window.location.href = `shop.html?q=${encodeURIComponent(q)}`;
      });
    }

    // Drawer openers
    document.getElementById('open-cart-btn')?.addEventListener('click', () => { renderCart(); openPanel('cart-drawer'); });
    document.getElementById('mb-cart-btn')?.addEventListener('click', () => { renderCart(); openPanel('cart-drawer'); });
    document.getElementById('open-wish-btn')?.addEventListener('click', () => { renderWish(); openPanel('wish-drawer'); });
    document.getElementById('mb-wish-btn')?.addEventListener('click', () => { renderWish(); openPanel('wish-drawer'); });

    // Delegated clicks
    document.addEventListener('click', (e) => {
      const t = e.target;
      if (t.closest('[data-close-ui]') || t.id === 'ui-backdrop') { closeAllUI(); return; }
      const addBtn = t.closest('[data-add-cart]');
      if (addBtn) { e.stopPropagation(); addToCart(addBtn.dataset.addCart, 1, addBtn); return; }
      const wishBtn = t.closest('[data-wish-btn]');
      if (wishBtn) { e.stopPropagation(); toggleWish(wishBtn.dataset.wishBtn, wishBtn); return; }
      const moveBtn = t.closest('[data-move-cart]');
      if (moveBtn) {
        const id = moveBtn.dataset.moveCart;
        addToCart(id);
        wishlist = wishlist.filter((x) => x !== id);
        saveWish();
        renderWish();
        return;
      }
      const inc = t.closest('[data-qty-inc]');
      if (inc) {
        const row = cart.find((i) => i.id === inc.dataset.qtyInc);
        if (row) { row.qty += 1; saveCart(); renderCart(); }
        return;
      }
      const dec = t.closest('[data-qty-dec]');
      if (dec) {
        const row = cart.find((i) => i.id === dec.dataset.qtyDec);
        if (row) {
          row.qty -= 1;
          if (row.qty <= 0) cart = cart.filter((i) => i.id !== dec.dataset.qtyDec);
          saveCart(); renderCart();
        }
        return;
      }
      const del = t.closest('[data-cart-del]');
      if (del) {
        cart = cart.filter((i) => i.id !== del.dataset.cartDel);
        saveCart(); renderCart(); return;
      }
      if (t.closest('#clear-cart-btn')) {
        cart = []; saveCart(); renderCart(); toast('Cart cleared'); return;
      }
      const qv = t.closest('[data-qv]');
      if (qv) { openQuickView(qv.dataset.qv); return; }
      const blog = t.closest('[data-open-article]');
      if (blog) { openArticle(blog.dataset.openArticle); return; }

      // Close dropdowns on outside click
      if (!t.closest('.header-search')) dropdown?.classList.remove('open');
      if (!t.closest('.mega-menu') && !t.closest('#mega-toggle')) {
        megaMenu?.classList.remove('open');
        megaToggle?.setAttribute('aria-expanded', 'false');
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllUI();
    });
  }

  /* ---------- Page Initializers ---------- */
  function initBrandsGrid(mountId) {
    const el = document.getElementById(mountId);
    if (!el) return;
    el.innerHTML = D.brands.map((b) => `
      <a class="brand-chip" href="shop.html?brand=${encodeURIComponent(b.slug)}" title="Browse ${esc(b.name)}">
        ${b.logo
          ? `<img src="${esc(b.logo)}" alt="${esc(b.name)}" loading="lazy" />`
          : `<span class="brand-chip-text">${esc(b.name)}</span>`}
      </a>
    `).join('');
  }

  function initHome() {
    // Hero 9-tile mosaic
    const mosaic = document.getElementById('hero-mosaic');
    if (mosaic) {
      mosaic.innerHTML = D.heroTiles.map((t) => `
        <a class="mosaic-tile" href="shop.html?category=${encodeURIComponent(t.category)}">
          <img src="${esc(t.image)}" alt="${esc(t.label)}" />
          <span>${esc(t.label)}</span>
        </a>
      `).join('');
    }

    initBrandsGrid('home-brands-grid');

    // Categories
    const catsEl = document.getElementById('home-categories-grid');
    if (catsEl) {
      catsEl.innerHTML = D.categories.map((c) => `
        <a class="cat-card reveal" href="shop.html?category=${encodeURIComponent(c.slug)}">
          <div class="cat-visual"><img src="${esc(c.image)}" alt="${esc(c.name)}" loading="lazy" /></div>
          <h3>${esc(c.name)}</h3>
          <p>${esc(c.desc)}</p>
        </a>
      `).join('') + `
        <a class="cat-card cat-card-all reveal" href="shop.html">
          <span class="cat-all-icon">${ICON.arrow}</span>
          <h3>All products</h3>
          <p>Browse ${D.products.length}+ materials across 14 brands</p>
        </a>
      `;
    }

    // Just arrived — curated diverse picks
    const arrEl = document.getElementById('home-arrivals-grid');
    if (arrEl) {
      const picks = [];
      const seenCat = new Set();
      for (const p of D.products) {
        if (picks.length >= 8) break;
        if (!seenCat.has(p.category)) { seenCat.add(p.category); picks.push(p); }
      }
      arrEl.innerHTML = picks.map(productCardHTML).join('');
    }

    // Interactive laminate lookbook with smooth crossfade
    const swPreviewWrap = document.querySelector('.lookbook-preview');
    const swPreviewImg = document.getElementById('swatch-preview-img');
    const swPreviewTitle = document.getElementById('swatch-preview-title');
    const swPreviewMeta = document.getElementById('swatch-preview-meta');
    const swGrid = document.getElementById('swatch-grid');
    if (swGrid && swPreviewImg) {
      let swTimer;
      const setSwatch = (idx) => {
        const s = D.laminateSwatches[idx];
        swGrid.querySelectorAll('.swatch-btn').forEach((btn, i) => {
          btn.classList.toggle('active', i === idx);
        });
        swPreviewWrap?.classList.add('switching');
        clearTimeout(swTimer);
        swTimer = setTimeout(() => {
          swPreviewImg.src = s.image;
          swPreviewImg.alt = `${s.name} — ${s.code}`;
          swPreviewTitle.textContent = s.name;
          swPreviewMeta.textContent = `${s.code} · ${s.finish}`;
          swPreviewWrap?.classList.remove('switching');
        }, 160);
      };
      swGrid.innerHTML = D.laminateSwatches.map((s, i) => `
        <button type="button" class="swatch-btn ${i === 0 ? 'active' : ''}" data-sw-idx="${i}">
          <img src="${esc(s.image)}" alt="${esc(s.name)}" loading="lazy" />
          <span>${esc(s.name)}</span>
        </button>
      `).join('');
      swGrid.addEventListener('click', (e) => {
        const b = e.target.closest('[data-sw-idx]');
        if (b) setSwatch(Number(b.dataset.swIdx));
      });
    }

    // Hero stat subtle count-up for brand count ("14")
    const firstStat = document.querySelector('.hero-stats dt');
    if (firstStat && /^\d+$/.test(firstStat.textContent.trim())) {
      const target = Number(firstStat.textContent.trim());
      const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!reduced && target > 1) {
        let cur = 0;
        const stepMs = 45;
        const tick = () => {
          cur += 1;
          firstStat.textContent = String(cur);
          if (cur < target) setTimeout(tick, stepMs);
        };
        setTimeout(tick, 280);
      }
    }

    // IKEA-inspired Interactive "Shop the Room" Hotspot Canvas
    const tabsEl = document.getElementById('room-tabs');
    const stageEl = document.getElementById('hotspot-stage');
    if (tabsEl && stageEl) {
      const rooms = [
        {
          id: 'door',
          label: 'Main Door',
          heading: 'Entryway Security & Lighting',
          note: 'Fingerprint locks, handles, and warm entry lighting curated for solid wood and flush doors.',
          image: 'images/ideas/dark-door.webp',
          pins: [
            { x: '48%', y: '56%', pid: '2ccddc79-1d00-4ef6-811d-6637a8401479' },
            { x: '31%', y: '52%', pid: 'e7e7452b-48db-44aa-8f0f-20221b3ba495' },
            { x: '74%', y: '24%', pid: 'f16bf4e1-f899-42fc-a920-b0318b2d39a3' },
          ],
        },
        {
          id: 'living',
          label: 'Living Room',
          heading: 'Texture, Airflow & Controls',
          note: 'Combine fluted louver panels, silent air circulation, and matching switchgear.',
          image: 'images/ideas/terracotta-louver.webp',
          pins: [
            { x: '34%', y: '44%', pid: '0404a6a5-cd85-442e-8b9d-5394dda2b579' },
            { x: '68%', y: '34%', pid: '045046fa-c4b1-43b0-921c-9ef6c9400956' },
            { x: '52%', y: '72%', pid: '21fb1313-9ae2-4787-8472-9704e1efe2d1' },
          ],
        },
        {
          id: 'kitchen',
          label: 'Kitchen',
          heading: 'Everyday Smooth Fittings',
          note: 'Soft-close hinges, full-extension tandem drawers, and smart corner storage built for daily use.',
          image: 'images/ideas/soft-close-drawer.webp',
          pins: [
            { x: '52%', y: '50%', pid: '323af1e0-f82a-4b6a-b854-ccf0f3fd61bd' },
            { x: '28%', y: '38%', pid: '42a4ca8c-526c-4007-8716-15eedb7031f8' },
            { x: '76%', y: '66%', pid: 'fb7d723c-1b62-47b0-b22c-e8b6105773b7' },
          ],
        },
      ];

      let activeRoomIdx = 0;
      let activePinIdx = 0;

      const renderRoom = () => {
        const room = rooms[activeRoomIdx];
        tabsEl.innerHTML = rooms.map((r, i) => `
          <button type="button" class="room-tab ${i === activeRoomIdx ? 'active' : ''}" data-room-idx="${i}" role="tab" aria-selected="${i === activeRoomIdx}">
            ${esc(r.label)}
          </button>
        `).join('');

        const resolvedPins = room.pins
          .map((pin) => ({ ...pin, product: findProduct(pin.pid) }))
          .filter((pin) => pin.product);

        stageEl.innerHTML = `
          <div class="hotspot-canvas">
            <img src="${esc(room.image)}" alt="${esc(room.label)} inspiration setup" />
            ${resolvedPins.map((pin, i) => `
              <button type="button" class="hotspot-pin ${i === activePinIdx ? 'active' : ''}"
                style="--x:${pin.x};--y:${pin.y};" data-pin-idx="${i}"
                aria-label="Inspect ${esc(pin.product.name)}"></button>
            `).join('')}
          </div>
          <div class="hotspot-sidebar">
            <div class="hotspot-sidebar-head">
              <span>${esc(room.label)} · ${resolvedPins.length} items</span>
              <h3>${esc(room.heading)}</h3>
              <p>${esc(room.note)}</p>
            </div>
            <div class="hotspot-items">
              ${resolvedPins.map((pin, i) => `
                <div class="hotspot-item ${i === activePinIdx ? 'active' : ''}" data-pin-idx="${i}">
                  <img class="${thumbCls(pin.product)}" src="${esc(pin.product.image)}" alt="${esc(pin.product.name)}" data-qv="${esc(pin.product.id)}" />
                  <div class="hotspot-item-meta" data-qv="${esc(pin.product.id)}">
                    <small>${esc(pin.product.brand)}</small>
                    <strong>${esc(pin.product.name)}</strong>
                    <span>${formatINR(pin.product.price)}</span>
                  </div>
                  <button type="button" class="btn btn-outline btn-sm" data-add-cart="${esc(pin.product.id)}">+ Add</button>
                </div>
              `).join('')}
            </div>
            <a class="btn btn-primary btn-sm btn-block" style="margin-top:auto;" href="ideas.html">Explore all room ideas →</a>
          </div>
        `;
      };

      renderRoom();
      tabsEl.addEventListener('click', (e) => {
        const t = e.target.closest('[data-room-idx]');
        if (!t) return;
        activeRoomIdx = Number(t.dataset.roomIdx);
        activePinIdx = 0;
        renderRoom();
      });
      stageEl.addEventListener('click', (e) => {
        if (e.target.closest('[data-add-cart]') || e.target.closest('[data-qv]')) return;
        const p = e.target.closest('[data-pin-idx]');
        if (!p) return;
        activePinIdx = Number(p.dataset.pinIdx);
        stageEl.querySelectorAll('.hotspot-pin, .hotspot-item').forEach((el) => {
          el.classList.toggle('active', Number(el.dataset.pinIdx) === activePinIdx);
        });
      });
    }

    // Material list WhatsApp quote form + Voice-to-List (progressive enhancement)
    const quoteForm = document.getElementById('material-quote-form');
    const quoteInput = document.getElementById('material-list-input');
    const voiceBtn = document.getElementById('voice-list-btn');
    document.querySelectorAll('[data-example-list]').forEach((chip) => {
      chip.addEventListener('click', () => {
        if (quoteInput) quoteInput.value = chip.dataset.exampleList;
        quoteInput?.focus();
      });
    });
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRec && voiceBtn && quoteInput) {
      voiceBtn.hidden = false;
      let rec = null;
      let active = false;
      voiceBtn.addEventListener('click', () => {
        if (active && rec) { rec.stop(); return; }
        try {
          rec = new SpeechRec();
          rec.lang = 'en-IN';
          rec.interimResults = false;
          rec.maxAlternatives = 1;
          active = true;
          voiceBtn.classList.add('listening');
          voiceBtn.querySelector('span').textContent = 'Listening…';
          rec.onresult = (ev) => {
            const said = ev.results?.[0]?.[0]?.transcript?.trim();
            if (said) {
              quoteInput.value = (quoteInput.value.trim() ? quoteInput.value.trim() + '\n' : '') + said;
              toast('Added spoken note to your list');
            }
          };
          rec.onerror = () => toast('Could not hear clearly — please try again');
          rec.onend = () => {
            active = false;
            voiceBtn.classList.remove('listening');
            voiceBtn.querySelector('span').textContent = 'Speak list';
          };
          rec.start();
        } catch {
          active = false;
          voiceBtn.classList.remove('listening');
          voiceBtn.querySelector('span').textContent = 'Speak list';
        }
      });
    }
    quoteForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const list = quoteInput?.value.trim();
      const msg = list
        ? `Hi Katta Interiors, I would like a quote for this material list:\n\n${list}`
        : `Hi Katta Interiors, I would like a quote for my interior material list.`;
      window.open(waUrl(msg), '_blank', 'noopener');
    });

    // Interactive Finish Moodboard Pairing Bar (Surface Studio)
    const mbSlots = document.getElementById('moodboard-slots');
    const mbWa = document.getElementById('moodboard-wa-btn');
    if (mbSlots && mbWa) {
      const louversPool = D.products.filter((p) => p.category === 'louvers-panels');
      const locksPool = D.products.filter((p) => p.category === 'digital-lock' || p.category === 'digital-push-pull-lock');
      let idxLam = 0; let idxLou = 0; let idxLck = 0;
      const renderMoodboard = () => {
        const lam = D.laminateSwatches[idxLam % D.laminateSwatches.length];
        const lou = louversPool[idxLou % louversPool.length];
        const lck = locksPool[idxLck % locksPool.length];
        if (!lam || !lou || !lck) return;
        mbSlots.innerHTML = `
          <button type="button" class="mood-slot" data-cycle="lam" title="Click to cycle laminate">
            <img src="${esc(lam.image)}" alt="${esc(lam.name)}" />
            <div><small>Laminate ↻</small><strong>${esc(lam.name)} (${esc(lam.code)})</strong></div>
          </button>
          <button type="button" class="mood-slot" data-cycle="lou" title="Click to cycle louver">
            <img class="${thumbCls(lou)}" src="${esc(lou.image)}" alt="${esc(lou.name)}" />
            <div><small>Louver ↻</small><strong>${esc(lou.name)}</strong></div>
          </button>
          <button type="button" class="mood-slot" data-cycle="lck" title="Click to cycle lock">
            <img class="${thumbCls(lck)}" src="${esc(lck.image)}" alt="${esc(lck.name)}" />
            <div><small>Hardware ↻</small><strong>${esc(lck.name)}</strong></div>
          </button>
        `;
        mbWa.href = waUrl(`Hi Katta Interiors, please quote this finish combo:\n• Laminate: ${lam.name} (${lam.code})\n• Louver: ${lou.brand} ${lou.name}\n• Hardware: ${lck.brand} ${lck.name}`);
      };
      renderMoodboard();
      mbSlots.addEventListener('click', (e) => {
        const b = e.target.closest('[data-cycle]');
        if (!b) return;
        if (b.dataset.cycle === 'lam') idxLam += 1;
        else if (b.dataset.cycle === 'lou') idxLou += 1;
        else idxLck += 1;
        renderMoodboard();
      });
    }

    // Live Wall & Material Calculator
    const calcWrap = document.getElementById('material-calculator');
    if (calcWrap) {
      const wInput = document.getElementById('calc-width');
      const hInput = document.getElementById('calc-height');
      const areaEl = document.getElementById('calc-area');
      const qtyEl = document.getElementById('calc-qty');
      const qtyLabelEl = document.getElementById('calc-qty-label');
      const adhEl = document.getElementById('calc-adhesive');
      const estEl = document.getElementById('calc-est-price');
      const waEl = document.getElementById('calc-wa-btn');
      let calcType = 'louvers';

      const recompute = () => {
        const w = Math.max(1, parseFloat(wInput.value) || 0);
        const h = Math.max(1, parseFloat(hInput.value) || 0);
        const area = w * h;
        const buffered = area * 1.1; // 10% wastage buffer
        const isLouver = calcType === 'louvers';
        const unitArea = isLouver ? 16 : 32; // 8×2 ft vs 8×4 ft
        const unitLabel = isLouver ? 'Louver panels' : 'Laminate sheets';
        const unitPrice = isLouver ? 990 : 3750;
        const qty = Math.max(1, Math.ceil(buffered / unitArea));
        const adhPacks = Math.max(1, Math.ceil(area / 65));
        const est = qty * unitPrice + adhPacks * 140;

        areaEl.textContent = Math.round(area).toLocaleString('en-IN');
        qtyEl.textContent = String(qty);
        qtyLabelEl.textContent = unitLabel;
        adhEl.textContent = String(adhPacks);
        estEl.textContent = formatINR(est);
        waEl.href = waUrl(`Hi Katta Interiors, I need a quote for this wall:\n• Material: ${isLouver ? 'Fluted Louver Panels (8×2 ft)' : 'Sunmica Laminate Sheets (8×4 ft)'}\n• Wall size: ${w} ft × ${h} ft (${Math.round(area)} sq ft)\n• Recommended qty (incl. 10% buffer): ${qty} ${unitLabel.toLowerCase()} + ${adhPacks} adhesive pack(s)\n• Approximate estimate: ${formatINR(est)}`);
      };
      calcWrap.querySelectorAll('[data-calc-type]').forEach((btn) => {
        btn.addEventListener('click', () => {
          calcType = btn.dataset.calcType;
          calcWrap.querySelectorAll('[data-calc-type]').forEach((x) => x.classList.toggle('active', x === btn));
          recompute();
        });
      });
      wInput?.addEventListener('input', recompute);
      hInput?.addEventListener('input', recompute);
      recompute();
    }

    // Trust icons
    document.querySelectorAll('[data-icon]').forEach((el) => {
      if (ICON[el.dataset.icon]) el.innerHTML = ICON[el.dataset.icon];
    });

    // Journal preview
    const blogEl = document.getElementById('home-blog-grid');
    if (blogEl) {
      blogEl.innerHTML = D.blogPosts.map((post) => `
        <button type="button" class="blog-card reveal" data-open-article="${esc(post.id)}">
          <div class="blog-media"><img src="${esc(post.image)}" alt="${esc(post.title)}" loading="lazy" /></div>
          <div class="blog-body">
            <span class="blog-meta">${esc(post.date)} · ${esc(post.readTime)}</span>
            <h3>${esc(post.title)}</h3>
            <p>${esc(post.excerpt)}</p>
          </div>
        </button>
      `).join('');
    }
  }

  function initShop() {
    const params = new URLSearchParams(window.location.search);
    let state = {
      category: params.get('category') || 'all',
      brands: params.get('brand') ? [params.get('brand')] : [],
      q: params.get('q') || '',
      sort: 'featured',
      onlyNew: false,
      maxPrice: null,
    };

    const grid = document.getElementById('shop-grid');
    const pillsEl = document.getElementById('quick-pills');
    const countEl = document.getElementById('shop-count');
    const chipsEl = document.getElementById('active-chips');
    const catList = document.getElementById('filter-cats');
    const brandList = document.getElementById('filter-brands');
    const sortSel = document.getElementById('shop-sort');
    const newCheck = document.getElementById('filter-new');
    const searchInput = document.getElementById('header-search-input');
    if (searchInput && state.q) searchInput.value = state.q;

    const renderPills = () => {
      if (!pillsEl) return;
      const pills = [
        { label: 'All', kind: 'all', active: state.category === 'all' && !state.onlyNew && !state.maxPrice },
        { label: 'Under ₹500', kind: 'price', val: 500, active: state.maxPrice === 500, accent: true },
        { label: 'New arrivals', kind: 'new', active: state.onlyNew, accent: true },
        ...D.categories.slice(0, 8).map((c) => ({
          label: c.name, kind: 'cat', val: c.slug, active: state.category === c.slug,
        })),
      ];
      pillsEl.innerHTML = pills.map((pl) => `
        <button type="button" class="quick-pill ${pl.active ? 'active' : ''} ${pl.accent ? 'quick-pill-accent' : ''}"
          data-pill-kind="${pl.kind}" data-pill-val="${esc(pl.val || '')}">${esc(pl.label)}</button>
      `).join('');
    };

    const renderRecent = () => {
      const strip = document.getElementById('recent-strip');
      const rGrid = document.getElementById('recent-grid');
      if (!strip || !rGrid) return;
      const items = recent.map(findProduct).filter(Boolean);
      if (!items.length) { strip.hidden = true; return; }
      strip.hidden = false;
      rGrid.innerHTML = items.map(productCardHTML).join('');
      window._kattaWireShimmer?.(rGrid);
    };
    window._kattaRefreshRecent = renderRecent;
    document.getElementById('clear-recent-btn')?.addEventListener('click', () => {
      recent = [];
      writeStore(RECENT_KEY, recent);
      renderRecent();
    });

    const countsByCat = {};
    D.products.forEach((p) => { countsByCat[p.category] = (countsByCat[p.category] || 0) + 1; });

    function renderFilters() {
      catList.innerHTML = `
        <button type="button" class="filter-cat-btn ${state.category === 'all' ? 'active' : ''}" data-cat="all">
          All products <span>${D.products.length}</span>
        </button>
        ${D.categories.map((c) => `
          <button type="button" class="filter-cat-btn ${state.category === c.slug ? 'active' : ''}" data-cat="${esc(c.slug)}">
            ${esc(c.name)} <span>${countsByCat[c.slug] || 0}</span>
          </button>
        `).join('')}
      `;

      const availableBrands = [...new Set(D.products.map((p) => p.brandSlug))];
      brandList.innerHTML = D.brands
        .filter((b) => availableBrands.includes(b.slug))
        .map((b) => `
          <label class="filter-check">
            <input type="checkbox" value="${esc(b.slug)}" ${state.brands.includes(b.slug) ? 'checked' : ''} />
            <span>${esc(b.name)}</span>
          </label>
        `).join('');
    }

    function applyAndRender() {
      let list = D.products.slice();
      if (state.category !== 'all') list = list.filter((p) => p.category === state.category);
      if (state.brands.length) list = list.filter((p) => state.brands.includes(p.brandSlug));
      if (state.onlyNew) list = list.filter((p) => p.isNew);
      if (state.maxPrice) list = list.filter((p) => p.price <= state.maxPrice);
      if (state.q) {
        const hits = new Set(matchProducts(state.q).map((x) => x.id));
        list = list.filter((p) => hits.has(p.id));
      }
      renderPills();

      if (state.sort === 'price-asc') list.sort((a, b) => a.price - b.price);
      else if (state.sort === 'price-desc') list.sort((a, b) => b.price - a.price);
      else if (state.sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));

      countEl.innerHTML = `Showing <strong>${list.length}</strong> product${list.length === 1 ? '' : 's'}`;

      const chips = [];
      if (state.category !== 'all') {
        const c = D.categories.find((x) => x.slug === state.category);
        chips.push(`<span class="active-chip">${esc(c?.name || state.category)} <button type="button" data-clear-cat aria-label="Remove category">×</button></span>`);
      }
      state.brands.forEach((bs) => {
        const b = D.brands.find((x) => x.slug === bs);
        chips.push(`<span class="active-chip">${esc(b?.name || bs)} <button type="button" data-clear-brand="${esc(bs)}" aria-label="Remove brand">×</button></span>`);
      });
      if (state.maxPrice) {
        chips.push(`<span class="active-chip">Under ${formatINR(state.maxPrice)} <button type="button" data-clear-price aria-label="Remove price filter">×</button></span>`);
      }
      if (state.q) {
        chips.push(`<span class="active-chip">“${esc(state.q)}” <button type="button" data-clear-q aria-label="Clear search">×</button></span>`);
      }
      chipsEl.innerHTML = chips.join('');

      if (!list.length) {
        grid.innerHTML = `
          <div style="grid-column:1/-1;text-align:center;padding:56px 20px;border:1px dashed var(--border-strong);border-radius:var(--radius-md);">
            <h3 class="display-md" style="margin-bottom:8px;">No matching products found</h3>
            <p class="muted" style="margin-bottom:18px;">Try clearing a filter, or ask us on WhatsApp — we stock hundreds more SKUs in Jaipur.</p>
            <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
              <button type="button" class="btn btn-primary btn-sm" id="reset-filters-empty">Reset filters</button>
              <a class="btn btn-whatsapp btn-sm" href="${waUrl('Hi Katta Interiors, I am looking for: ' + (state.q || state.category))}" target="_blank" rel="noopener">Ask on WhatsApp</a>
            </div>
          </div>`;
      } else {
        grid.innerHTML = list.map(productCardHTML).join('');
        window._kattaWireShimmer?.(grid);
        observeReveals();
      }
    }

    renderFilters();
    applyAndRender();
    renderRecent();

    pillsEl?.addEventListener('click', (e) => {
      const b = e.target.closest('[data-pill-kind]');
      if (!b) return;
      const kind = b.dataset.pillKind;
      const val = b.dataset.pillVal;
      if (kind === 'all') {
        state.category = 'all'; state.onlyNew = false; state.maxPrice = null;
        if (newCheck) newCheck.checked = false;
      } else if (kind === 'price') {
        state.maxPrice = state.maxPrice === Number(val) ? null : Number(val);
      } else if (kind === 'new') {
        state.onlyNew = !state.onlyNew;
        if (newCheck) newCheck.checked = state.onlyNew;
      } else if (kind === 'cat') {
        state.category = state.category === val ? 'all' : val;
      }
      renderFilters();
      applyAndRender();
    });

    catList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cat]');
      if (!btn) return;
      state.category = btn.dataset.cat;
      renderFilters();
      applyAndRender();
      document.getElementById('filter-panel')?.classList.remove('open');
      document.getElementById('ui-backdrop')?.classList.remove('open');
    document.getElementById('cmd-backdrop')?.classList.remove('open');
    document.getElementById('cmd-backdrop')?.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    });
    brandList.addEventListener('change', () => {
      state.brands = [...brandList.querySelectorAll('input:checked')].map((i) => i.value);
      applyAndRender();
    });
    sortSel?.addEventListener('change', () => { state.sort = sortSel.value; applyAndRender(); });
    newCheck?.addEventListener('change', () => { state.onlyNew = newCheck.checked; applyAndRender(); });
    document.getElementById('clear-all-filters')?.addEventListener('click', () => {
      state = { category: 'all', brands: [], q: '', sort: 'featured', onlyNew: false, maxPrice: null };
      if (newCheck) newCheck.checked = false;
      if (sortSel) sortSel.value = 'featured';
      if (searchInput) searchInput.value = '';
      renderFilters(); applyAndRender();
    });
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-clear-cat]')) { state.category = 'all'; renderFilters(); applyAndRender(); }
      const cb = e.target.closest('[data-clear-brand]');
      if (cb) { state.brands = state.brands.filter((x) => x !== cb.dataset.clearBrand); renderFilters(); applyAndRender(); }
      if (e.target.closest('[data-clear-price]')) { state.maxPrice = null; applyAndRender(); }
      if (e.target.closest('[data-clear-q]')) { state.q = ''; if (searchInput) searchInput.value = ''; applyAndRender(); }
      if (e.target.closest('#reset-filters-empty')) {
        state = { category: 'all', brands: [], q: '', sort: 'featured', onlyNew: false, maxPrice: null };
        if (newCheck) newCheck.checked = false;
        renderFilters(); applyAndRender();
      }
      if (e.target.closest('#mobile-filter-open')) {
        document.getElementById('filter-panel')?.classList.add('open');
        document.getElementById('ui-backdrop')?.classList.add('open');
        document.body.style.overflow = 'hidden';
      }
    });
  }

  function initIdeas() {
    const mount = document.getElementById('ideas-rooms-mount');
    if (!mount) return;
    const rooms = [...new Set(D.ideas.map((i) => i.room))];
    mount.innerHTML = rooms.map((roomName) => {
      const items = D.ideas.filter((i) => i.room === roomName);
      return `
        <section class="section ${rooms.indexOf(roomName) % 2 === 1 ? 'section-alt' : ''}">
          <div class="container">
            <div class="section-head">
              <div class="section-head-copy">
                <span class="eyebrow">Room Guide</span>
                <h2 class="display-lg">${esc(roomName)}</h2>
                <p>${esc(items[0].roomNote)}</p>
              </div>
              <a class="link-arrow" href="shop.html?category=${encodeURIComponent(items[0].category)}">Shop this range →</a>
            </div>
            <div class="ideas-grid">
              ${items.map((item) => `
                <a class="idea-card reveal" href="shop.html?category=${encodeURIComponent(item.category)}">
                  <div class="idea-media"><img src="${esc(item.image)}" alt="${esc(item.title)}" loading="lazy" /></div>
                  <div class="idea-body">
                    <span class="idea-room">${esc(item.room)}</span>
                    <h3>${esc(item.title)}</h3>
                    <div class="idea-product">
                      <span>${esc(item.product)}</span>
                      <strong>${esc(item.price)}</strong>
                    </div>
                  </div>
                </a>
              `).join('')}
            </div>
          </div>
        </section>
      `;
    }).join('');
  }

  function initBlog() {
    const mount = document.getElementById('blog-list-mount');
    if (!mount) return;
    mount.innerHTML = D.blogPosts.map((post) => `
      <button type="button" class="blog-card reveal" data-open-article="${esc(post.id)}">
        <div class="blog-media"><img src="${esc(post.image)}" alt="${esc(post.title)}" loading="lazy" /></div>
        <div class="blog-body">
          <span class="blog-meta">${esc(post.date)} · ${esc(post.author)}</span>
          <h3>${esc(post.title)}</h3>
          <p>${esc(post.excerpt)}</p>
          <span class="link-arrow" style="margin-top:8px;">Read guide →</span>
        </div>
      </button>
    `).join('');
  }

  function initAbout() {
    initBrandsGrid('about-brands-grid');
    document.querySelectorAll('[data-icon]').forEach((el) => {
      if (ICON[el.dataset.icon]) el.innerHTML = ICON[el.dataset.icon];
    });
  }

  function initContact() {
    document.querySelectorAll('[data-icon]').forEach((el) => {
      if (ICON[el.dataset.icon]) el.innerHTML = ICON[el.dataset.icon];
    });
    const form = document.getElementById('contact-wa-form');
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = form.name.value.trim();
      const phone = form.phone.value.trim();
      const email = form.email.value.trim();
      const need = form.need.value.trim();
      const parts = [
        'Hi Katta Interiors, I am reaching out from your website.',
        name ? `Name: ${name}` : '',
        phone ? `Mobile: ${phone}` : '',
        email ? `Email: ${email}` : '',
        need ? `\nRequirement:\n${need}` : '',
      ].filter(Boolean).join('\n');
      window.open(waUrl(parts), '_blank', 'noopener');
    });
  }

  /* ---------- Reveal Observer with Stagger & Safety Fallback ---------- */
  function observeReveals() {
    document.documentElement.classList.add('js-anim');
    const items = [...document.querySelectorAll('.reveal:not(.visible)')];
    if (!items.length) return;

    // Assign subtle per-grid stagger delays
    const parentCounts = new WeakMap();
    items.forEach((el) => {
      const parent = el.parentElement;
      if (parent) {
        const idx = parentCounts.get(parent) || 0;
        parentCounts.set(parent, idx + 1);
        el.style.setProperty('--stagger', `${Math.min(idx * 45, 270)}ms`);
      }
    });

    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('visible'));
      return;
    }

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.04, rootMargin: '0px 0px -12px 0px' });

    items.forEach((el) => io.observe(el));

    // Safety net: reveal anything already inside or above the viewport, then auto-detach
    const sweepVisible = () => {
      const vh = window.innerHeight || document.documentElement.clientHeight;
      let remaining = 0;
      items.forEach((el) => {
        if (el.classList.contains('visible')) return;
        const r = el.getBoundingClientRect();
        if (r.top < vh + 60) {
          el.classList.add('visible');
          io.unobserve(el);
        } else {
          remaining += 1;
        }
      });
      if (remaining === 0) window.removeEventListener('scroll', sweepVisible);
    };
    requestAnimationFrame(sweepVisible);
    setTimeout(sweepVisible, 600);
    window.addEventListener('scroll', sweepVisible, { passive: true });
  }

  /* ---------- Architectural Motion & Tactile Effects ---------- */
  function initHiTechEffects() {
    // 1. Add subtle film grain overlay to obsidian bands
    document.querySelectorAll('.hero, .quote-band, .page-hero').forEach((sec) => {
      if (!sec.querySelector('.obsidian-grain')) {
        const g = document.createElement('div');
        g.className = 'obsidian-grain';
        g.setAttribute('aria-hidden', 'true');
        sec.prepend(g);
      }
    });

    // 2. Shimmer skeleton until lazy images finish decoding
    const wireImgShimmer = (root = document) => {
      root.querySelectorAll('.product-media img, .idea-media img, .blog-media img').forEach((img) => {
        const box = img.parentElement;
        if (!box) return;
        if (img.complete && img.naturalWidth > 0) {
          box.classList.remove('img-loading');
          return;
        }
        box.classList.add('img-loading');
        const done = () => box.classList.remove('img-loading');
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
      });
    };
    wireImgShimmer();
    window._kattaWireShimmer = wireImgShimmer;

    if (REDUCED_MOTION() || !FINE_POINTER()) return;

    // 3. Cursor-tracking spotlight on obsidian bands & feature cards
    const attachSpotlight = (selector) => {
      document.querySelectorAll(selector).forEach((el) => {
        let raf = false;
        let lx = 0; let ly = 0;
        el.addEventListener('pointermove', (e) => {
          lx = e.clientX; ly = e.clientY;
          if (raf) return;
          raf = true;
          requestAnimationFrame(() => {
            const r = el.getBoundingClientRect();
            const px = ((lx - r.left) / Math.max(1, r.width)) * 100;
            const py = ((ly - r.top) / Math.max(1, r.height)) * 100;
            el.style.setProperty('--mx', `${px.toFixed(1)}%`);
            el.style.setProperty('--my', `${py.toFixed(1)}%`);
            raf = false;
          });
        }, { passive: true });
      });
    };
    attachSpotlight('.hero, .quote-band, .cat-card, .trust-card');

    // 4. 3D perspective tilt + specular sheen on laminate preview & hero mosaic tiles
    const attachTilt = (selector, maxDeg) => {
      document.querySelectorAll(selector).forEach((el) => {
        el.addEventListener('pointermove', (e) => {
          const r = el.getBoundingClientRect();
          const nx = (e.clientX - r.left) / Math.max(1, r.width);
          const ny = (e.clientY - r.top) / Math.max(1, r.height);
          const rx = (0.5 - ny) * maxDeg * 2;
          const ry = (nx - 0.5) * maxDeg * 2;
          el.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
          el.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
          el.style.setProperty('--sx', `${(nx * 100).toFixed(1)}%`);
          el.style.setProperty('--sy', `${(ny * 100).toFixed(1)}%`);
        }, { passive: true });
        el.addEventListener('pointerleave', () => {
          el.style.setProperty('--rx', '0deg');
          el.style.setProperty('--ry', '0deg');
        });
      });
    };
    attachTilt('.lookbook-preview', 4.5);
    attachTilt('.hero-mosaic .mosaic-tile', 6);

    // 5. Scroll-linked parallax drift on hero mosaic columns (GPU translate3d)
    const hero = document.querySelector('.hero');
    const tiles = [...document.querySelectorAll('.hero-mosaic .mosaic-tile')];
    if (hero && tiles.length === 9) {
      let pTick = false;
      const updateParallax = () => {
        pTick = false;
        if (window.innerWidth <= 900) {
          tiles.forEach((t) => t.style.setProperty('--py', '0px'));
          return;
        }
        const y = window.scrollY;
        const maxH = hero.offsetHeight + 200;
        if (y > maxH) return;
        const progress = Math.min(1, Math.max(0, y / Math.max(1, hero.offsetHeight)));
        tiles.forEach((t, i) => {
          const col = i % 3;
          const offset = col === 1 ? progress * -22 : progress * 12;
          t.style.setProperty('--py', `${offset.toFixed(1)}px`);
        });
      };
      window.addEventListener('scroll', () => {
        if (!pTick) { pTick = true; requestAnimationFrame(updateParallax); }
      }, { passive: true });
    }

    // 6. Magnetic spring pull on primary CTAs & floating WhatsApp FAB
    document.querySelectorAll('.hero-ctas .btn, .quote-form .btn, .wa-float').forEach((btn) => {
      btn.classList.add('btn-magnetic');
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        const ox = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 9;
        const oy = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 9;
        btn.style.transform = `translate3d(${ox.toFixed(1)}px, ${oy.toFixed(1)}px, 0)`;
      }, { passive: true });
      btn.addEventListener('pointerleave', () => {
        btn.style.transform = '';
      });
    });
  }

  /* ---------- ⌘K Command Palette ---------- */
  function initCommandPalette() {
    const backdrop = document.getElementById('cmd-backdrop');
    const input = document.getElementById('cmd-input');
    const listEl = document.getElementById('cmd-list');
    if (!backdrop || !input || !listEl) return;

    let activeIdx = 0;
    let currentItems = [];

    const quickActions = [
      { kind: 'action', title: 'Open Cart', meta: 'Review items & checkout on WhatsApp', icon: ICON.bag, run: () => { closeCmd(); renderCart(); openPanel('cart-drawer'); } },
      { kind: 'action', title: 'Open Wishlist', meta: 'Saved materials to compare', icon: ICON.heart, run: () => { closeCmd(); renderWish(); openPanel('wish-drawer'); } },
      { kind: 'action', title: 'Toggle Light / Dark Theme', meta: 'Switch showroom appearance', icon: ICON.sun, run: () => { closeCmd(); document.getElementById('theme-toggle')?.click(); } },
      { kind: 'action', title: 'Wall Material Calculator', meta: 'Estimate louver panels or laminate sheets', icon: ICON.grid, run: () => { closeCmd(); window.location.href = 'index.html#material-calculator'; } },
      { kind: 'action', title: 'Send Material List on WhatsApp', meta: 'Reply with one combined quote', icon: ICON.wa, run: () => { closeCmd(); window.open(waUrl('Hi Katta Interiors, I would like a quote for my material list.'), '_blank', 'noopener'); } },
    ];

    const buildResults = (q) => {
      const term = q.trim().toLowerCase();
      const groups = [];
      if (!term) {
        groups.push({ label: 'Quick actions', items: quickActions });
        groups.push({
          label: 'Popular departments',
          items: D.categories.slice(0, 6).map((c) => ({
            kind: 'cat', title: c.name, meta: c.desc, img: c.image, studio: true,
            run: () => { window.location.href = `shop.html?category=${encodeURIComponent(c.slug)}`; },
          })),
        });
      } else {
        const prodHits = matchProducts(term).slice(0, 6);
        if (prodHits.length) {
          groups.push({
            label: 'Products',
            items: prodHits.map((p) => ({
              kind: 'product', title: p.name, meta: `${p.brand} · ${p.categoryLabel}`,
              price: formatINR(p.price), img: p.image, studio: p.mediaStyle !== 'bleed' && p.mediaStyle !== 'swatch',
              run: () => { closeCmd(); openQuickView(p.id); },
            })),
          });
        }
        const catHits = D.categories.filter((c) => `${c.name} ${c.desc}`.toLowerCase().includes(term)).slice(0, 4);
        if (catHits.length) {
          groups.push({
            label: 'Departments',
            items: catHits.map((c) => ({
              kind: 'cat', title: c.name, meta: c.desc, img: c.image, studio: true,
              run: () => { window.location.href = `shop.html?category=${encodeURIComponent(c.slug)}`; },
            })),
          });
        }
        const actHits = quickActions.filter((a) => `${a.title} ${a.meta}`.toLowerCase().includes(term));
        if (actHits.length) groups.push({ label: 'Actions', items: actHits });
      }

      currentItems = [];
      if (!groups.length) {
        listEl.innerHTML = `<div class="search-empty">No quick matches for “${esc(q)}”. Press Enter to search on WhatsApp.</div>`;
        return;
      }
      listEl.innerHTML = groups.map((g) => {
        const rows = g.items.map((item) => {
          const idx = currentItems.push(item) - 1;
          return `
            <button type="button" class="cmd-item ${idx === 0 ? 'active' : ''}" data-cmd-idx="${idx}" role="option">
              <span class="cmd-item-thumb ${item.studio ? 'is-studio' : ''}">
                ${item.img ? `<img src="${esc(item.img)}" alt="" />` : item.icon}
              </span>
              <span class="cmd-item-meta">
                <strong>${esc(item.title)}</strong>
                <small>${esc(item.meta)}</small>
              </span>
              <span class="cmd-item-price">${item.price ? esc(item.price) : '↵'}</span>
            </button>
          `;
        }).join('');
        return `<div class="cmd-group-label">${esc(g.label)}</div>${rows}`;
      }).join('');
      activeIdx = 0;
    };

    const setActive = (idx) => {
      if (!currentItems.length) return;
      activeIdx = (idx + currentItems.length) % currentItems.length;
      listEl.querySelectorAll('.cmd-item').forEach((el, i) => {
        el.classList.toggle('active', i === activeIdx);
        if (i === activeIdx) el.scrollIntoView({ block: 'nearest' });
      });
    };

    const openCmd = () => {
      closeAllUI();
      backdrop.classList.add('open');
      backdrop.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      input.value = '';
      buildResults('');
      setTimeout(() => input.focus(), 40);
    };
    const closeCmd = () => {
      backdrop.classList.remove('open');
      backdrop.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    };

    document.getElementById('open-cmd-btn')?.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation(); openCmd();
    });
    document.getElementById('close-cmd-btn')?.addEventListener('click', closeCmd);
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeCmd(); });
    input.addEventListener('input', () => buildResults(input.value));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(activeIdx + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(activeIdx - 1); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        if (currentItems[activeIdx]) currentItems[activeIdx].run();
        else if (input.value.trim()) window.open(waUrl('Hi Katta Interiors, do you stock: ' + input.value.trim()), '_blank', 'noopener');
      } else if (e.key === 'Escape') { closeCmd(); }
    });
    listEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cmd-idx]');
      if (btn) currentItems[Number(btn.dataset.cmdIdx)]?.run();
    });
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (backdrop.classList.contains('open')) closeCmd();
        else openCmd();
      }
    });
  }

  /* ---------- Boot ---------- */
  renderShell();
  wireHeaderEvents();
  initCommandPalette();
  updateBadges();

  const page = getPage();
  if (page === 'home') initHome();
  else if (page === 'shop') initShop();
  else if (page === 'ideas') initIdeas();
  else if (page === 'blog') initBlog();
  else if (page === 'about') initAbout();
  else if (page === 'contact') initContact();

  observeReveals();
  initHiTechEffects();
})();
