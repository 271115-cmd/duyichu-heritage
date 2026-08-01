/* ============================================================================
 * shop/cart.js — the shopping bag: a tiny reactive store + the slide-out drawer.
 *
 * State is the single source of truth, persisted to localStorage (mirrors the
 * site's `duyichu_lang` pattern) so the bag survives reloads and page hops
 * (PLP ⇄ PDP). No backend: the cart is entirely client-side. Checkout is
 * "Phase A" — it presents the order and hands off to WeChat / in-store, since
 * real card handling must never touch the client (see docs/gifts-shop-brief.md).
 * ==========================================================================*/
import { productBySlug, t, yuan } from './catalog.js';
import { tr } from './shop-i18n.js';
import { fillMedia } from './media.js';

const KEY = 'duyichu_cart';
const subs = new Set();
let state = load();
let _open = null;   // set by mountCart(); lets the PDP slide the bag open via openCart()

function load() { try { return JSON.parse(localStorage.getItem(KEY)) || { items: [] }; } catch { return { items: [] }; } }
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode */ }
  subs.forEach((fn) => fn(state));
}
const idOf = (id, v) => id + '::' + (v || '');
function unitPrice(item) {
  const p = productBySlug(item.id); if (!p) return 0;
  const v = p.variants && p.variants.find((x) => x.id === item.variantId);
  return (v && v.price != null) ? v.price : p.price;
}

export const cart = {
  items() { return state.items; },
  count() { return state.items.reduce((n, i) => n + i.qty, 0); },
  subtotal() { return state.items.reduce((s, i) => s + unitPrice(i) * i.qty, 0); },
  add(id, variantId, qty = 1) {
    const k = idOf(id, variantId);
    const hit = state.items.find((i) => idOf(i.id, i.variantId) === k);
    if (hit) hit.qty += qty; else state.items.push({ id, variantId, qty });
    persist();
  },
  setQty(id, variantId, qty) {
    const it = state.items.find((i) => idOf(i.id, i.variantId) === idOf(id, variantId));
    if (!it) return;
    it.qty = Math.max(0, qty);
    if (it.qty === 0) cart.remove(id, variantId); else persist();
  },
  remove(id, variantId) {
    state.items = state.items.filter((i) => idOf(i.id, i.variantId) !== idOf(id, variantId));
    persist();
  },
  subscribe(fn) { subs.add(fn); fn(state); return () => subs.delete(fn); },
  gift() { return (state.gift = state.gift || { on: false, to: '', from: '', msg: '' }); },
  saveGift() { persist(); },   // gift fields update state live; call this to persist + re-render
};

/* ---- the drawer + the header badge ------------------------------------- */
export function mountCart() {
  if (document.getElementById('cart-drawer')) return;   // once per page

  const backdrop = el('div', 'cart-backdrop'); backdrop.hidden = true;
  const drawer = el('aside', 'cart-drawer'); drawer.id = 'cart-drawer';
  drawer.hidden = true; drawer.setAttribute('role', 'dialog');
  drawer.setAttribute('aria-modal', 'true'); drawer.setAttribute('aria-label', tr('cart.title'));
  document.body.append(backdrop, drawer);

  let mode = 'bag';                                      // 'bag' | 'confirm'
  const open = () => { render(); backdrop.hidden = false; drawer.hidden = false;
    requestAnimationFrame(() => { backdrop.classList.add('on'); drawer.classList.add('on'); });
    document.documentElement.style.overflow = 'hidden'; };
  const close = () => { backdrop.classList.remove('on'); drawer.classList.remove('on');
    document.documentElement.style.overflow = '';
    setTimeout(() => { backdrop.hidden = true; drawer.hidden = true; mode = 'bag'; }, 380); };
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
    if (!drawer.hidden) render();
  });

  function render() {
    if (mode === 'confirm') return renderConfirm();
    const items = cart.items();
    drawer.textContent = '';
    drawer.append(head(tr('cart.title'), close));

    const body = el('div', 'cart-body');
    if (!items.length) {
      const e = el('div', 'cart-empty');
      e.append(txt('p', 'cart-empty-msg', tr('cart.empty')));
      const go = el('a', 'link-hot'); go.href = '/shop.html'; go.textContent = tr('cart.browse');
      e.append(go); body.append(e);
    } else {
      items.forEach((i) => body.append(lineItem(i)));
    }
    drawer.append(body);

    if (items.length) {
      const foot = el('footer', 'cart-foot');
      const sub = el('div', 'cart-subtotal');
      sub.append(txt('span', '', tr('cart.subtotal')), txt('span', 'cart-sub-val', yuan(cart.subtotal())));
      foot.append(sub, txt('p', 'cart-note', tr('cart.note')));
      foot.append(giftSection());
      const co = el('button', 'blockbtn-hot'); co.type = 'button'; co.textContent = tr('cart.checkout');
      co.addEventListener('click', () => { mode = 'confirm'; cart.saveGift(); });
      foot.append(co);
      drawer.append(foot);
    }
  }

  function lineItem(i) {
    const p = productBySlug(i.id); if (!p) return el('div');
    const row = el('div', 'cart-line');
    const thumb = el('div', 'cart-thumb'); fillMedia(thumb, p.img, p.mark);
    const mid = el('div', 'cart-line-mid');
    mid.append(txt('div', 'cart-line-name', t(p.name)));
    const v = p.variants && p.variants.find((x) => x.id === i.variantId);
    if (v) mid.append(txt('div', 'cart-line-var', t(v.label)));
    const stepper = el('div', 'qty');
    stepper.append(
      qtyBtn('−', () => cart.setQty(i.id, i.variantId, i.qty - 1)),
      txt('span', 'qty-n', String(i.qty)),
      qtyBtn('+', () => cart.setQty(i.id, i.variantId, i.qty + 1)),
    );
    mid.append(stepper);
    const right = el('div', 'cart-line-right');
    right.append(txt('div', 'cart-line-price', yuan(unitPrice(i) * i.qty)));
    const rm = el('button', 'cart-remove'); rm.type = 'button'; rm.textContent = tr('cart.remove');
    rm.addEventListener('click', () => cart.remove(i.id, i.variantId));
    right.append(rm);
    row.append(thumb, mid, right);
    return row;
  }

  function giftSection() {
    const g = cart.gift();
    const wrap = el('div', 'cart-gift');
    const tog = el('label', 'cart-gift-toggle');
    const cb = el('input'); cb.type = 'checkbox'; cb.checked = !!g.on;
    cb.addEventListener('change', () => { g.on = cb.checked; cart.saveGift(); });   // re-render to reveal/hide
    tog.append(cb, txt('span', 'cart-gift-tog-l', tr('gift.toggle')));
    wrap.append(tog);
    if (g.on) {
      const field = (labelKey, phKey, prop, tag) => {
        const f = el('div', 'cart-gift-field');
        f.append(txt('label', '', tr(labelKey)));
        const inp = el(tag || 'input');
        if ((tag || 'input') === 'input') inp.type = 'text';
        inp.placeholder = tr(phKey); inp.value = g[prop] || '';
        inp.addEventListener('input', () => { g[prop] = inp.value; });   // live to state; persisted on checkout
        f.append(inp); return f;
      };
      const row = el('div', 'cart-gift-row');
      row.append(field('gift.to', 'gift.toPh', 'to'), field('gift.from', 'gift.fromPh', 'from'));
      const fields = el('div', 'cart-gift-fields');
      fields.append(row, field('gift.msg', 'gift.msgPh', 'msg', 'textarea'));
      wrap.append(fields);
    }
    return wrap;
  }

  function renderConfirm() {
    drawer.textContent = '';
    drawer.append(head(tr('co.title'), close));
    const body = el('div', 'cart-body');
    cart.items().forEach((i) => {
      const p = productBySlug(i.id); if (!p) return;
      const v = p.variants && p.variants.find((x) => x.id === i.variantId);
      const r = el('div', 'confirm-line');
      r.append(txt('span', '', `${t(p.name)}${v ? ' · ' + t(v.label) : ''} × ${i.qty}`),
               txt('span', 'confirm-price', yuan(unitPrice(i) * i.qty)));
      body.append(r);
    });
    const sub = el('div', 'cart-subtotal cart-subtotal--confirm');
    sub.append(txt('span', '', tr('cart.subtotal')), txt('span', 'cart-sub-val', yuan(cart.subtotal())));
    body.append(sub, txt('p', 'cart-note', tr('co.note')));
    const g = cart.gift();
    if (g.on && (g.to || g.from || g.msg)) {
      const gb = el('div', 'confirm-gift');
      gb.append(txt('div', 'confirm-gift-h', tr('gift.label') + ' 🎁'));
      if (g.to)   gb.append(txt('div', 'confirm-gift-line', tr('gift.to') + ': ' + g.to));
      if (g.from) gb.append(txt('div', 'confirm-gift-line', tr('gift.from') + ': ' + g.from));
      if (g.msg)  gb.append(txt('div', 'confirm-gift-msg', '“' + g.msg + '”'));
      body.append(gb);
    }
    const wq = el('div', 'confirm-wechat');
    const qr = new Image(); qr.src = '/wechat-qr.svg'; qr.alt = ''; qr.className = 'confirm-qr'; qr.onerror = () => qr.remove();
    wq.append(qr, txt('div', 'confirm-wechat-id', tr('co.wechat')));
    body.append(wq);
    drawer.append(body);
    const foot = el('footer', 'cart-foot');
    const back = el('button', 'blockbtn-line'); back.type = 'button'; back.textContent = tr('co.close');
    back.addEventListener('click', () => { mode = 'bag'; render(); });
    foot.append(back);
    drawer.append(foot);
  }

  function head(title, onClose) {
    const h = el('header', 'cart-head');
    h.append(txt('h2', 'cart-title', title));
    const x = el('button', 'cart-x'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.textContent = '✕';
    x.addEventListener('click', onClose); h.append(x);
    return h;
  }
  function qtyBtn(sym, fn) { const b = el('button', 'qty-btn'); b.type = 'button'; b.textContent = sym; b.addEventListener('click', fn); return b; }
}

/* slide the bag open from anywhere (the PDP calls this after Add to bag) */
export function openCart() { if (_open) _open(); }

/* tiny DOM helpers — build elements without innerHTML (safe with catalogue text) */
function el(tag, cls) { const n = document.createElement(tag); if (cls) n.className = cls; return n; }
function txt(tag, cls, text) { const n = el(tag, cls); n.textContent = text; return n; }
