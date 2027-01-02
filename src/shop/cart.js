import { serving } from './servings.js';
import { L, route } from './customer-copy.js';
/* ============================================================================
 * shop/cart.js — the shopping bag: a tiny reactive store + the slide-out drawer.
 *
 * State is the single source of truth, persisted to localStorage (mirrors the
 * site's `duyichu_lang` pattern) so the bag survives reloads and page hops
 * (PLP ⇄ PDP). No backend: the cart is entirely client-side. Checkout is
 * "Phase A" — it presents the order and hands off to WeChat / in-store, since
 * real card handling must never touch the client (see docs/gifts-shop-brief.md).
 * ==========================================================================*/
import './cart-drawer.css';   // ship the drawer styles with the chunk so it's styled on EVERY page
import { productBySlug, t, yuan } from './catalog.js';
import { tr } from './shop-i18n.js';
import { fillMedia } from './media.js';
import { trapFocus, releaseTrap } from '../focus-trap.js';

const KEY = 'duyichu_cart';
const subs = new Set();
let inMemory = false;
let state = load();
let _open = null;   // set by mountCart(); lets the PDP slide the bag open via openCart()

function load() { try { return JSON.parse(localStorage.getItem(KEY)) || { items: [] }; } catch { return { items: [] }; } }
function syncBag() {
  if (inMemory) return;
  const latest = load();
  if (JSON.stringify(latest) === JSON.stringify(state)) return;
  state = latest;
  subs.forEach(fn => fn(state));
}
window.addEventListener('storage', e => {
  if (e.key === KEY || e.key === null) syncBag();
});
window.addEventListener('pageshow', syncBag);
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { inMemory = true; }
  subs.forEach((fn) => fn(state));
}
const idOf = (id, v) => id + '::' + (v || '');
function unitPrice(item) {
  const p = productBySlug(item.id); if (!p) return 0;
  const v = p.variants && p.variants.find((x) => x.id === item.variantId);
  return (v && v.price != null) ? v.price : p.price;
}

export const cart = {
  sync: syncBag,
  items() { return state.items; },
  count() { return state.items.reduce((n, i) => n + i.qty, 0); },
  subtotal() { return state.items.reduce((s, i) => s + unitPrice(i) * i.qty, 0); },
  add(id, variantId, qty = 1) {
    syncBag();
    const k = idOf(id, variantId);
    const hit = state.items.find((i) => idOf(i.id, i.variantId) === k);
    if (hit) hit.qty += qty; else state.items.push({ id, variantId, qty });
    persist();
  },
  setQty(id, variantId, qty) {
    syncBag();
    const it = state.items.find((i) => idOf(i.id, i.variantId) === idOf(id, variantId));
    if (!it) return;
    it.qty = Math.max(0, qty);
    if (it.qty === 0) cart.remove(id, variantId); else persist();
  },
  remove(id, variantId) {
    syncBag();
    state.items = state.items.filter((i) => idOf(i.id, i.variantId) !== idOf(id, variantId));
    persist();
  },
  subscribe(fn) { subs.add(fn); fn(state); return () => subs.delete(fn); },
};

/* ---- the drawer + the header badge ------------------------------------- */
export function mountCart() {
  if (document.getElementById('cart-drawer')) return;   // once per page

  const backdrop = el('div', 'cart-backdrop'); backdrop.hidden = true;
  const drawer = el('aside', 'cart-drawer'); drawer.id = 'cart-drawer';
  drawer.hidden = true; drawer.setAttribute('role', 'dialog');
  drawer.setAttribute('aria-modal', 'true'); drawer.setAttribute('aria-label', tr('cart.title'));
  document.body.append(backdrop, drawer);

  let needsRender = true;
  let hideTimer = 0;
  const open = () => {
    window.clearTimeout(hideTimer);
    if (needsRender) render();
    backdrop.hidden = false; drawer.hidden = false;
    trapFocus(drawer);                              // trap keyboard immediately, not after the reveal frame
    // Two frames guarantee the browser paints the closed translateX(100%) state
    // before retargeting it. One frame could collapse on a cold page load.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      backdrop.classList.add('on'); drawer.classList.add('on');
    }));
    document.documentElement.style.overflow = 'hidden';
    document.body.classList.add('cart-open'); };   // keeps the hero header revealed behind the drawer
  const close = () => { releaseTrap(); backdrop.classList.remove('on'); drawer.classList.remove('on');
    document.documentElement.style.overflow = ''; document.body.classList.remove('cart-open');
    hideTimer = window.setTimeout(() => { backdrop.hidden = true; drawer.hidden = true; }, 720); };
  _open = open;

  backdrop.addEventListener('click', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !drawer.hidden) close(); });

  // header cart button + live count badge
  const btn = document.getElementById('cart-btn');
  const badge = btn && (btn.querySelector('.cart-badge') || (() => {
    const b = el('span', 'cart-badge'); b.hidden = true; btn.appendChild(b); return b;
  })());
  if (btn) { btn.addEventListener('click', open); btn.setAttribute('aria-label', tr('cart.open')); }

  cart.subscribe((s) => {
    const n = s.items.reduce((a, i) => a + i.qty, 0);
    if (badge) { badge.textContent = String(n); badge.hidden = n === 0; }
    // keep the header bag badge (.hd-cart-badge, injected by site.js on non-shop pages) in sync
    document.querySelectorAll('.hd-cart-badge').forEach((bd) => { bd.textContent = String(n); bd.hidden = n === 0; });
    needsRender = true;
    if (!drawer.hidden) {
      const focused = drawer.contains(document.activeElement);
      const index = [...drawer.querySelectorAll('.cart-remove')].indexOf(document.activeElement);
      render();
      if (focused) {
        const buttons = drawer.querySelectorAll('.cart-remove');
        (buttons[Math.min(index, buttons.length-1)] || drawer.querySelector('.cart-x')).focus({preventScroll:true});
      }
    }
  });

  function render() {
    needsRender = false;
    const items = cart.items();
    drawer.textContent = '';
    // header: "YOUR SELECTION: (N)" + ✕  (miumiu mini-bag)
    drawer.append(head(items.length ? `${tr('cart.title')}: (${cart.count()})` : tr('cart.title'), close));

    const body = el('div', 'cart-body');
    body.setAttribute('data-lenis-prevent', '');
    if (!items.length) {
      const e = el('div', 'cart-empty');
      e.append(txt('p', 'cart-empty-msg', tr('cart.empty')));
      const go = el('a', 'link-hot'); go.href = route('/shop.html'); go.textContent = tr('cart.browse');
      e.append(go); body.append(e);
    } else {
      items.forEach((i) => body.append(lineItem(i)));
    }
    drawer.append(body);

    if (items.length) {
      const foot = el('footer', 'cart-foot');
      const sub = el('div', 'cart-subtotal');
      sub.append(txt('span', '', tr('cart.subtotal') + ':'), txt('span', 'cart-sub-val', yuan(cart.subtotal())));
      foot.append(sub);
      // Checkout → the full cart page; the shopping-bag link is the miumiu secondary action
      const co = el('a', 'cart-checkout'); co.href = route('/bag.html'); co.textContent = tr('cart.checkout');
      foot.append(co);
      const gob = el('a', 'cart-gotobag'); gob.href = route('/bag.html'); gob.textContent = tr('cart.gotobag');
      foot.append(gob);
      foot.append(fineprint());
      drawer.append(foot);
    }
  }

  function fineprint() {
    const p = el('p', 'cart-fine');
    p.append(document.createTextNode(tr('cart.fine1')));
    const tl = link('/terms.html', 'cart-fine-link', tr('cart.terms'));
    p.append(tl, document.createTextNode(tr('cart.fine2')));
    p.append(link('/privacy.html', 'cart-fine-link', tr('cart.privacy')), document.createTextNode('.'));
    return p;
  }

  function lineItem(i) {
    const p = productBySlug(i.id); if (!p) return el('div');
    const row = el('div', 'cart-line');
    const thumb = el('div', 'cart-thumb'); fillMedia(thumb, p.img, p.mark, t(p.name));
    const mid = el('div', 'cart-line-mid');
    mid.append(txt('div', 'cart-line-name', t(p.name)));
    const v = p.variants && p.variants.find((x) => x.id === i.variantId);
    if (v) mid.append(txt('div', 'cart-line-var', t(v.label)));
    if (serving(p)) mid.append(txt('div', 'cart-line-var', serving(p)));
    mid.append(txt('div', 'cart-line-qty', `${tr('cart.qty')}: ${i.qty}`));   // miumiu: qty as text, edit on the full bag
    mid.append(txt('div', 'cart-line-price', yuan(unitPrice(i) * i.qty)));
    const rm = el('button', 'cart-remove'); rm.type = 'button'; rm.textContent = tr('cart.remove');
    rm.addEventListener('click', () => cart.remove(i.id, i.variantId));
    mid.append(rm);
    row.append(thumb, mid);
    return row;
  }

  function head(title, onClose) {
    const h = el('header', 'cart-head');
    h.append(txt('h2', 'cart-title', title));
    const x = el('button', 'cart-x'); x.type = 'button'; x.setAttribute('aria-label', L('Close', '关闭')); x.textContent = '✕';
    x.addEventListener('click', onClose); h.append(x);
    return h;
  }

  // Build the drawer once while hidden. This starts product thumbnail fetch/decode
  // and resolves layout before the visitor's first cart click.
  render();
}

/* slide the bag open from anywhere (the PDP calls this after Add to bag) */
export function openCart() { if (_open) _open(); }

/* tiny DOM helpers — build elements without innerHTML (safe with catalogue text) */
function el(tag, cls) { const n = document.createElement(tag); if (cls) n.className = cls; return n; }
function txt(tag, cls, text) { const n = el(tag, cls); n.textContent = text; return n; }
function link(href, cls, text) { const a = el('a', cls); a.href = route(href); if (text != null) a.textContent = text; return a; }
