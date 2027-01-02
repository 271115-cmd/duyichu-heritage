import { L, route } from './customer-copy.js';
/* ============================================================================
 * shop/saved.js — the wishlist ("Saved / 收藏"): a tiny reactive store + a
 * slide-out drawer, mirroring cart.js. No backend — saved slugs live in
 * localStorage (`duyichu_saved`) so the list survives reloads and page hops.
 * Wired to the header ♡; the ♡ hearts on the PLP tiles + PDP toggle membership.
 * ==========================================================================*/
import { productBySlug, t, yuan } from './catalog.js';
import { tr } from './shop-i18n.js';
import { fillMedia } from './media.js';
import { cart } from './cart.js';
import { trapFocus, releaseTrap } from '../focus-trap.js';

const KEY = 'duyichu_saved';
const subs = new Set();
let state = load();

function load() { try { const a = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(a) ? a : []; } catch { return []; } }
let localOnly = false;
function refresh() {
  if (localOnly) return;
  const latest = load();
  if (JSON.stringify(state) === JSON.stringify(latest)) return;
  state = latest;
  notify();
}
window.addEventListener('storage', e => {
  if (e.key === KEY || e.key === null) refresh();
});
window.addEventListener('pageshow', refresh);
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { localOnly = true; }
  notify();
}
function notify() {
  document.querySelectorAll('.save-heart[data-saved-slug]').forEach(paintHeart);
  syncBadges();
  subs.forEach((fn) => fn(state));
}

export const saved = {
  list() { return state.slice(); },
  has(slug) { return state.includes(slug); },
  count() { return state.length; },
  add(slug) { refresh(); if (!state.includes(slug)) { state.push(slug); persist(); } },
  remove(slug) { refresh(); const i = state.indexOf(slug); if (i >= 0) { state.splice(i, 1); persist(); } },
  toggle(slug) { refresh(); return this.has(slug) ? (this.remove(slug), false) : (this.add(slug), true); },
  subscribe(fn) { subs.add(fn); fn(state); return () => subs.delete(fn); },
};

/* keep every header ♡ badge in the DOM in sync (works on any page once loaded) */
function syncBadges() {
  const n = state.length;
  document.querySelectorAll('.hd-saved-badge, .nav-saved-count').forEach((b) => { b.textContent = String(n); b.hidden = n === 0; });
}

const HEART = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C7 16 4 13.3 4 9.9 4 7.6 5.8 5.8 8 5.8c1.4 0 2.8.7 3.6 1.9l.4.6.4-.6C13.2 6.5 14.6 5.8 16 5.8c2.2 0 4 1.8 4 4.1 0 3.4-3 6.1-8 10.6z"/></svg>';

/* a ♡ toggle button for a product tile / PDP gallery (built via DOM API so the
 * <button> stays legitimately inside a card <a>; the click never navigates). */
function paintHeart(b) {
  const on = saved.has(b.dataset.savedSlug);
  b.classList.toggle('is-on', on);
  b.setAttribute('aria-pressed', String(on));
  b.setAttribute('aria-label', tr(on ? 'saved.remove' : 'saved.save'));
}
export function heartFor(slug, extraCls) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'save-heart' + (extraCls ? ' ' + extraCls : '');
  b.innerHTML = HEART;
  b.dataset.savedSlug = slug;
  paintHeart(b);
  b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); saved.toggle(slug); });
  return b;
}

/* ---- the drawer + header badge ----------------------------------------- */
let _open = null;
export function mountSaved() {
  syncBadges();
  if (document.getElementById('saved-drawer')) return;

  const backdrop = el('div', 'cart-backdrop'); backdrop.hidden = true;
  const drawer = el('aside', 'cart-drawer saved-drawer'); drawer.id = 'saved-drawer';
  drawer.hidden = true; drawer.setAttribute('role', 'dialog'); drawer.setAttribute('aria-modal', 'true');
  drawer.setAttribute('aria-label', tr('saved.title'));
  document.body.append(backdrop, drawer);

  const open = () => { render(); backdrop.hidden = false; drawer.hidden = false;
    trapFocus(drawer);                              // trap keyboard immediately, not after the reveal frame
    requestAnimationFrame(() => { backdrop.classList.add('on'); drawer.classList.add('on'); });
    document.documentElement.style.overflow = 'hidden'; };
  const close = () => { releaseTrap(); backdrop.classList.remove('on'); drawer.classList.remove('on');
    document.documentElement.style.overflow = '';
    setTimeout(() => { backdrop.hidden = true; drawer.hidden = true; }, 380); };
  _open = open;
  backdrop.addEventListener('click', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !drawer.hidden) close(); });
  saved.subscribe(() => { if (!drawer.hidden) render(); });

  function render() {
    drawer.textContent = '';
    drawer.append(head(tr('saved.title'), close));
    const body = el('div', 'cart-body');
    const slugs = saved.list();
    if (!slugs.length) {
      const e = el('div', 'cart-empty');
      e.append(txt('p', 'cart-empty-msg', tr('saved.empty')));
      const go = el('a', 'link-hot'); go.href = route('/shop.html'); go.textContent = tr('cart.browse');
      e.append(go); body.append(e);
    } else {
      slugs.forEach((slug) => { const row = lineItem(slug); if (row) body.append(row); });
    }
    drawer.append(body);
  }

  function lineItem(slug) {
    const p = productBySlug(slug); if (!p) return null;
    const row = el('div', 'cart-line saved-line');
    const href = route(`/product.html?slug=${encodeURIComponent(slug)}`);
    const thumb = el('a', 'cart-thumb'); thumb.href = route(href); fillMedia(thumb, p.img, p.mark, t(p.name));
    const mid = el('div', 'cart-line-mid');
    const nm = el('a', 'cart-line-name saved-line-name'); nm.href = route(href); nm.textContent = t(p.name);
    mid.append(nm, txt('div', 'cart-line-price', yuan(p.price)));
    const add = el('button', 'saved-add'); add.type = 'button'; add.textContent = tr('saved.add2bag');
    add.addEventListener('click', () => {
      cart.add(p.id, p.variants && p.variants[0] && p.variants[0].id, 1);
      add.textContent = tr('pdp.added'); setTimeout(() => { add.textContent = tr('saved.add2bag'); }, 1300);
    });
    mid.append(add);
    const right = el('div', 'cart-line-right');
    const rm = el('button', 'cart-remove'); rm.type = 'button'; rm.textContent = tr('saved.remove');
    rm.addEventListener('click', () => saved.remove(slug));
    right.append(rm);
    row.append(thumb, mid, right);
    return row;
  }

  function head(title, onClose) {
    const h = el('header', 'cart-head'); h.append(txt('h2', 'cart-title', title));
    const x = el('button', 'cart-x'); x.type = 'button'; x.setAttribute('aria-label', L('Close', '关闭')); x.textContent = '✕';
    x.addEventListener('click', onClose); h.append(x); return h;
  }
}

export function openSaved() { if (_open) _open(); }

function el(tag, cls) { const n = document.createElement(tag); if (cls) n.className = cls; return n; }
function txt(tag, cls, text) { const n = el(tag, cls); n.textContent = text; return n; }

