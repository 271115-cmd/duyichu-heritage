import { validContact } from '../contact.js';
import { chooseRegion, selectLanguage, regionLabel } from './region.js';
import { pleatsCopy } from '../shop/pleats-copy.js';
import { keepsakes } from '../shop/keepsakes.js';
import { PRODUCTS, productBySlug, t as catalogText } from '../shop/catalog.js';
/**
 * 都一处 Duyichu — photo-forward site + Buttermax motion layer.
 * -------------------------------------------------------------------------
 * The bright, food-first site, now with the living-motion register:
 *   · Lenis        — weighted smooth scroll
 *   · GSAP + ScrollTrigger — scroll reveals, the hero-photo parallax
 *   · SplitText    — the 都一处 wordmark resolves character by character
 *   · lottie-web   — real steam rises over the hero food (a self-authored
 *                    Lottie; the Buttermax "living object" touch)
 * All gated by gsap.matchMedia — a reduced-motion visitor gets the full, calm,
 * readable site with everything already in place and nothing moving.
 * The 8-language switch + the taxi-card copy run unconditionally.
 */

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import lottie from 'lottie-web';
import { T, LANGS } from '../i18n.js';
import { trapFocus, releaseTrap } from '../focus-trap.js';
import { saved } from '../shop/saved.js';
import { mountCart, openCart } from '../shop/cart.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

const FOUNDED = 1738;
const fillTokens = (s) => {
  if (typeof s !== 'string' || s.indexOf('{') === -1) return s;
  const y = new Date().getFullYear();
  return s.replace(/\{YEARS\}/g, y - FOUNDED).replace(/\{NOW\}/g, y);
};

/* ---- 8-language switch ------------------------------------------------- */
const _orig = new WeakMap();
function applyLang(lang) {
  lang = lang.split('-')[0];
  if (!LANGS.some(item => item.code === lang)) lang = 'en';
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    if (!_orig.has(el)) _orig.set(el, el.innerHTML);
    const row = T[el.dataset.i18n];
    const val = lang === 'en' && !el.dataset.i18n.startsWith('pleats.') ? el.dataset.sourceEn : row?.[lang];
    const next = fillTokens(val ?? _orig.get(el));
    if (next !== el.innerHTML) el.innerHTML = next;
  });
  const attr = (sel, dsKey, name) => document.querySelectorAll(sel).forEach((el) => {
    const row = T[el.dataset[dsKey]];
    const val = row && (lang === 'en' ? row.en : (row[lang] != null ? row[lang] : row.en));
    if (val != null) el.setAttribute(name, fillTokens(val));
  });
  attr('[data-i18n-aria]', 'i18nAria', 'aria-label');
  attr('[data-i18n-alt]', 'i18nAlt', 'alt');
  // per-nationality visibility: hide items not relevant to the active language
  // (e.g. the visa note is hidden for domestic zh). data-hide-lang="zh,ja" → hide for those.
  document.querySelectorAll('[data-hide-lang]').forEach((el) => {
    el.hidden = el.dataset.hideLang.split(',').map((s) => s.trim()).includes(lang);
  });
  document.querySelectorAll('.legal-body [data-section-id]').forEach(section => {
    if (section.closest('.legal-body').hidden) section.removeAttribute('id');
    else section.id = section.dataset.sectionId;
  });
  attr('[data-i18n-ph]', 'i18nPh', 'placeholder');
  const title = T[document.body.dataset.titleKey]?.[lang];
  if (title && !document.body.matches('[data-title-key="title.product"]')) document.title = fillTokens(title);
  document.documentElement.lang = lang;
  document.documentElement.dataset.activeLocale = lang;
  // Keep direct links in the selected language, including when returning from a localized URL.
  const locales = LANGS.map(l => l.code);
  const prefix = new RegExp('^/(' + locales.join('|') + ')(?=/)');
  document.querySelectorAll('a[href^="/"]').forEach(a => {
    const path = a.getAttribute('href').replace(prefix, '');
    if (!/^\/(?:[a-z-]+\.html)?(?:[?#].*)?$/.test(path)) return;
    const href = path === '/experience-v4.html' ? '/' : path;
    a.setAttribute('href', lang === 'en' ? href : '/' + lang + href);
  });
  try { localStorage.setItem('duyichu_lang', lang); } catch (e) { /* private mode */ }
  regionLabel(lang);
  const label = document.getElementById('lang-label');
  const meta = LANGS.find((l) => l.code === lang);
  if (label && meta) label.textContent = meta.native;
  document.querySelectorAll('.hd-search,.nav-bar-search').forEach(el=>el.setAttribute('aria-label',tstr('nav.search','Search')));
  document.querySelectorAll('.hd-cart').forEach(el=>el.setAttribute('aria-label',tstr('bag.name','Shopping bag')));
  ScrollTrigger.refresh();   // text length changed → re-measure trigger points
}

/* translate a single i18n key to the active language (falls back to English, then fb).
 * For dynamic labels (aria on toggled controls) that aren't static [data-i18n] nodes. */
function tstr(key, fb) {
  const row = T[key]; const lang = (document.documentElement.lang || 'en').split('-')[0];
  if (!row) return fb;
  return lang === 'en' ? (row.en != null ? row.en : fb) : (row[lang] != null ? row[lang] : (row.en != null ? row.en : fb));
}

function setupLanguage() {
  const btn = document.getElementById('lang-btn');
  // Bail if there's no trigger, or a menu already exists (double initSite → duplicate
  // menus + duplicate document listeners). Mirrors setupMobileNav's `.nav-toggle` guard.
  if (!btn) {
    let code = document.documentElement.dataset.prelang;
    if (!code || code === 'en') {
      try { code = localStorage.getItem('duyichu_lang') || code; } catch {}
    }
    applyLang(code || 'en'); return;
  }
  if (document.querySelector('.lang-menu')) return;
  const menu = document.createElement('div');
  menu.className = 'lang-menu'; menu.setAttribute('role', 'menu'); menu.hidden = true;
  menu.innerHTML = LANGS.map((l) =>
    `<button type="button" role="menuitem" data-lang="${l.code}">${l.native}<span class="lm-label">${l.label || l.native}</span></button>`
  ).join('');
  document.body.appendChild(menu);
  const place = (r) => { menu.style.top = `${Math.round(r.bottom + 8)}px`; menu.style.right = `${Math.round(window.innerWidth - r.right)}px`; };
  // Never open off a hidden trigger: a display:none button gives a 0×0 rect, and placing
  // against it would pin the menu to the viewport's top-left corner.
  const open = () => { const r = btn.getBoundingClientRect(); if (!r.width && !r.height) return; place(r); menu.hidden = false; btn.setAttribute('aria-expanded', 'true'); };
  const close = () => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  btn.addEventListener('click', () => (menu.hidden ? open() : close()));
  menu.addEventListener('click', (e) => { const b = e.target.closest('[data-lang]'); if (b) { selectLanguage(b.dataset.lang); close(); } });
  document.addEventListener('click', (e) => { if (!menu.hidden && !menu.contains(e.target) && !btn.contains(e.target)) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  let start = '';
  try { start = localStorage.getItem('duyichu_lang') || ''; } catch (e) { /* ignore */ }
  // No stored choice → follow the browser's language, so a Chinese (or Japanese,
  // French …) visitor lands in their own language instead of English.
  if (!start) {
    const navs = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''];
    for (const l of navs) { const code = String(l).toLowerCase().split('-')[0]; if (LANGS.some((x) => x.code === code)) { start = code; break; } }
  }
  // A prerendered localized page (/zh/, /ja/, …) declares its language on
  // <html data-prelang>; honour it so a visitor landing there sees that language.
  const pre = document.documentElement.dataset.prelang;
  if (pre && pre !== 'en' && LANGS.some((l) => l.code === pre)) start = pre;
  if (!LANGS.some((l) => l.code === start)) start = 'en';
  applyLang(start);
}

/* ---- the site's navigation model ------------------------------------
 * A two-level tree. Parents with `sub` are not pages themselves — they
 * reveal a second column of sub-pages to the right (after Miu Miu's menu).
 * Everything is a real, separate page. Labels carry their i18n key so the
 * panel translates with the rest of the site. */
// Only categories with real sub-pages carry `sub` (+ a picture) and expand into a
// child panel. The rest (Menu · Tour · Gifts) are plain links — clicking navigates.
// Parents (Heritage, Visit) carry `sub` (text sub-links) AND a `mosaic` — a small grid
// of picture tiles that reveals beside the sub-links, exactly like Miu Miu's "Bag Lines"
// panel (2-col, square tiles + a name under each). The rest (Menu · Tour · Gifts) are
// plain links — clicking navigates.
const NAV_TREE = [
  { key: 'menu', i18n: 'nav.menu', label: 'Menu', href: '/menu.html' },
  { key: 'heritage', i18n: 'nav.heritage', label: 'Heritage', href: '/heritage.html',
    mosaicTitle: 'Explore', mosaicKey: 'mm.explore', sub: [
      { i18n: 'nav.viewall',  label: 'View all',      href: '/heritage.html' },
      { i18n: 'nav.master',   label: 'Wu Huaxia',    href: '/master.html' },
      { i18n: 'nav.shaomai',  label: 'Shaomai',   href: '/shaomai.html' },
      { i18n: 'nav.process',  label: 'Making shaomai',   href: '/process.html' },
      { i18n: 'nav.archive',  label: 'Archive',       href: '/archives.html' },
    ],
    mosaic: [
      { capKey: 'nav.master',  cap: 'Wu Huaxia',  href: '/master.html',   img: '/images/master-wuhuaxia.webp' },
      { capKey: 'nav.shaomai', cap: 'Shaomai', href: '/shaomai.html',  img: '/images/dish-caixuan2.webp' },
      { capKey: 'nav.process', cap: 'Making shaomai', href: '/process.html',  img: '/images/proc-zoumu.webp' },
      { capKey: 'nav.archive', cap: 'Archive',     href: '/archives.html', img: '/images/plaque.webp' },
    ] },
  { key: 'tour', i18n: 'nav.tour', label: 'Tour', href: '/tour.html' },
  { key: 'visit', i18n: 'nav.contact', label: 'Locations', href: '/visit.html',
    mosaicTitle: 'Locations', mosaicKey: 'mm.houses', sub: [
      { i18n: 'nav.viewall', label: 'View all', href: '/visit.html' },
      { i18n: 'nav.reserve', label: 'Reserve', href: '/reserve.html' },
      { i18n: 'nav.faq',     label: 'FAQ',     href: '/faq.html' },
    ],
    mosaic: [
      { capKey: 'loc.1.name', cap: 'Qianmen',     href: '/visit.html?branch=qianmen', img: '/images/arrival.webp' },
      { capKey: 'loc.2.name', cap: 'Yongdingmen', href: '/visit.html?branch=yongdingmen', lettering: '永定门' },
      { capKey: 'loc.3.name', cap: 'Fangzhuang',  href: '/visit.html?branch=fangzhuang', lettering: '方庄' },
    ] },
  { key: 'gifts', i18n: 'nav.gifts', label: 'Gifts', href: '/shop.html' },
];

// The featured "slide dec" pinned at the foot of the primary column — a small carousel
// (Miu Miu's `.mosaic-carousel`): a 3:2 media card, 6px-rounded, that auto-advances
// through a muted looping video + a couple of stills, each with a caption underneath.
const NAV_DECK = [
  { video: '/video/menu-loop.mp4', poster: '/images/menu-loop-poster.jpg', capKey: 'mm.making',   cap: 'The making', href: '/process.html' },
  { img: '/heritage/pixel/band_imperial_night.png', pixel: true,           capKey: 'mm.heritage', cap: 'Since 1738', href: '/heritage.html' },
  { img: '/images/master-wuhuaxia.webp',                                    capKey: 'mm.keeper',   cap: 'The keeper', href: '/master.html' },
];

/* ---- mobile navigation — a hamburger + full-screen overlay ------------
 * The desktop nav-links hide below 960px; without this there was no way to
 * navigate on a phone. Built from NAV_TREE as a two-column mega-menu: a
 * primary column of categories, and — for parents (Heritage, Visit) — a
 * second column of sub-pages that reveals to the right on hover/click.
 * Runs on every page (initSite), so the whole site is reachable from each. */
function setupMobileNav() {
  const header = document.querySelector('.header');
  const nav = header && header.querySelector('.nav-links');
  const end = header && header.querySelector('.col-3-end');
  if (!header || !nav || !end || document.querySelector('.nav-toggle')) return;

  const burger = document.createElement('button');
  burger.className = 'nav-toggle'; burger.type = 'button';
  burger.setAttribute('aria-label', tstr('nav.menuToggle','Menu')); burger.setAttribute('aria-expanded', 'false');
  // the hamburger box + a "Menu" word beside it, exactly like Miu Miu's "☰ Menu" trigger
  burger.innerHTML = '<span class="nav-toggle__bars" aria-hidden="true"><span></span><span></span><span></span></span>' +
    '<span class="nav-toggle__label" data-i18n="nav.menuToggle">Explore</span>';

  // Miu Miu header geometry: the ☰ trigger sits in the LEFT slot, and the home/plaque
  // logo moves to the CENTRE slot (the grid's 1fr·auto·1fr keeps it centred, whatever the sides hold).
  const leftSlot = header.querySelector('.col-4');       // first column = left slot
  const midSlot  = header.querySelector('.col-2-mid');   // centre slot
  const logo     = leftSlot && leftSlot.querySelector('.logo');
  if (midSlot && logo) midSlot.appendChild(logo);
  (leftSlot || end).appendChild(burger);

  // ── header utilities on EVERY page: Search (left) · Contact us + Bag (right) ──
  if (leftSlot && !leftSlot.querySelector('.hd-search')) {
    const s = document.createElement('button');
    s.className = 'hd-search'; s.type = 'button'; s.setAttribute('aria-label', tstr('nav.search','Search'));
    s.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="M20 20l-4.7-4.7"/></svg><span data-i18n="nav.search">Search</span>';
    s.addEventListener('click', openSearch);
    leftSlot.appendChild(s);
  }
  // Contact us → a slide-out Customer Service drawer (Miu Miu), not a plain link.
  if (end && !end.querySelector('.hd-contact')) {
    const c = document.createElement('button');
    c.type = 'button'; c.className = 'hd-contact';
    c.setAttribute('data-i18n', 'nav.contactUs'); c.textContent = 'Contact us';
    c.addEventListener('click', openContact);
    end.insertBefore(c, end.firstChild);
  }
  // account + wishlist icons — complete the Miu Miu utility cluster (… · account · saved · bag).
  // Miu Miu logic: each utility icon LINKS to its own page — account → sign-in
  // (/account.html), saved (♡) → the wishlist page (/wishlist.html), bag → the
  // shopping-bag page (/bag.html). Badges seed from localStorage on load and stay
  // in sync via saved.js / cart.js on pages that load them.
  if (end && !end.querySelector('.hd-ico')) {
    const acct = document.createElement('a');
    acct.className = 'hd-ico'; acct.href = '/account.html';
    acct.setAttribute('aria-label', 'Account'); acct.setAttribute('data-i18n-aria', 'aria.account');
    acct.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><circle cx="12" cy="8" r="3.4"/><path d="M5.5 20c0-3.6 2.9-6.5 6.5-6.5s6.5 2.9 6.5 6.5"/></svg>';
    const save = document.createElement('a');
    save.className = 'hd-ico hd-saved'; save.href = '/wishlist.html';
    save.setAttribute('aria-label', 'Wishlist'); save.setAttribute('data-i18n-aria', 'aria.saved');
    save.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M12 20.5C7 16 4 13.3 4 9.9 4 7.6 5.8 5.8 8 5.8c1.4 0 2.8.7 3.6 1.9l.4.6.4-.6C13.2 6.5 14.6 5.8 16 5.8c2.2 0 4 1.8 4 4.1 0 3.4-3 6.1-8 10.6z"/></svg><span class="hd-saved-badge" hidden>0</span>';
    try {
      const sv = JSON.parse(localStorage.getItem('duyichu_saved') || '[]');
      const n = Array.isArray(sv) ? sv.length : 0;
      if (n > 0) { const bd = save.querySelector('.hd-saved-badge'); bd.textContent = n; bd.hidden = false; }
    } catch (e) { /* no saved list yet */ }
    end.append(acct, save);
  }
  if (end && !document.getElementById('cart-btn') && !end.querySelector('.hd-cart')) {
    // Miu Miu flow: the bag opens the slide-out drawer (mini-bag) on EVERY page;
    // checkout then hands off to the full /bag.html. cart.js is part of the shared
    // bundle so the first click never waits for JS/CSS to download.
    const bag = document.createElement('button');
    bag.type = 'button';
    bag.className = 'hd-cart'; bag.setAttribute('aria-label', tstr('bag.name','Shopping bag'));
    bag.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 8h12l-1 12H7L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg><span class="hd-cart-badge" hidden>0</span>';
    try {
      const stored = JSON.parse(localStorage.getItem('duyichu_cart') || '{}');
      const n = (stored.items || []).reduce((sum, i) => sum + (i.qty || 1), 0);
      if (n > 0) { const bd = bag.querySelector('.hd-cart-badge'); bd.textContent = n; bd.hidden = false; }
    } catch (e) { /* no cart yet */ }
    bag.addEventListener('click', openCart);
    end.appendChild(bag);
  }

  // Every page carries the Reserve CTA (shop/product ship a #cart-btn in that slot instead) …
  if (end && !end.querySelector('.btn-hot')) {
    const rsv = document.createElement('a');
    rsv.className = 'btn btn-hot'; rsv.href = '/reserve.html';
    rsv.setAttribute('data-i18n', 'nav.reserve'); rsv.textContent = 'Reserve';
    end.appendChild(rsv);
  }
  // … and the utility order is normalised on EVERY page so it matches the home header:
  // Contact us · Reserve · [lang, hidden] · account · saved · bag.  (Fixes the order drifting
  // on shop/product, whose static #cart-btn otherwise landed before the appended icons.)
  if (end) {
    const bagEl = end.querySelector('.hd-cart') || document.getElementById('cart-btn');
    [ end.querySelector('.hd-contact'),
      end.querySelector('.btn-hot'),
      end.querySelector('.lang-switch'),
      end.querySelector('.hd-ico:not(.hd-saved)'),
      end.querySelector('.hd-saved'),
      bagEl,
    ].forEach((el) => { if (el) end.appendChild(el); });
  }

  const overlay = document.createElement('div');
  overlay.setAttribute('data-lenis-prevent', '');
  overlay.className = 'nav-overlay'; overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true'); overlay.setAttribute('aria-label', tstr('nav.menuToggle','Menu')); overlay.hidden = true;

  // top bar — close (✕) + Search
  const bar = document.createElement('div'); bar.className = 'nav-bar';
  const x = document.createElement('button');
  x.className = 'nav-x'; x.type = 'button'; x.setAttribute('aria-label', tstr('aria.close','Close')); x.textContent = '✕';
  const searchBtn = document.createElement('button');
  searchBtn.className = 'nav-bar-search'; searchBtn.type = 'button'; searchBtn.setAttribute('aria-label', tstr('nav.search','Search'));
  searchBtn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="M20 20l-4.7-4.7"/></svg><span data-i18n="nav.search">Search</span>';
  searchBtn.addEventListener('click', () => { close(); openSearch(); });
  bar.append(x, searchBtn);

  // ── the mega-menu: a column of categories; clicking one opens a panel of
  //    sub-pages + a featured picture. Click, not hover; solid white. (Miu Miu) ──
  const mm = document.createElement('div'); mm.className = 'nav-mm';
  const primary = document.createElement('div'); primary.className = 'nav-mm-primary';
  const cats = document.createElement('div'); cats.className = 'nav-cats';
  const expand = document.createElement('div'); expand.className = 'nav-mm-expand';

  const narrowDrawer = matchMedia('(max-width: 760px)');
  const syncDrawer = () => {
    const expanded = overlay.classList.contains('mm-open');
    primary.inert = expanded && narrowDrawer.matches;
    expand.inert = !expanded;
  };
  narrowDrawer.addEventListener('change', syncDrawer);
  syncDrawer();
  const activate = (key) => {
    cats.querySelectorAll('.nav-cat').forEach((b) => b.setAttribute('aria-current', b.dataset.cat === key ? 'true' : 'false'));
    expand.querySelectorAll('.nav-mm-panel').forEach((p) => { p.hidden = p.dataset.cat !== key; });
    overlay.classList.add('mm-open');
    syncDrawer();
    const active = expand.querySelector('.nav-mm-panel:not([hidden])');
    active.scrollTop = 0;
    if (narrowDrawer.matches) active.querySelector('.nav-sub-back').focus({ preventScroll: true });
  };
  const collapse = () => {
    cats.querySelectorAll('.nav-cat').forEach((b) => b.setAttribute('aria-current', 'false'));
    overlay.classList.remove('mm-open');
    syncDrawer();
  };

  NAV_TREE.forEach((item) => {
    if (!item.sub) {
      // no sub-pages → a plain category link; clicking navigates (no child panel)
      const a = document.createElement('a'); a.className = 'nav-cat'; a.href = item.href;
      a.innerHTML = `<span data-i18n="${item.i18n}">${item.label}</span>`;
      cats.appendChild(a);
      return;
    }
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'nav-cat'; btn.dataset.cat = item.key;
    btn.setAttribute('aria-current', 'false');
    btn.innerHTML = `<span data-i18n="${item.i18n}">${item.label}</span>`;
    btn.addEventListener('click', () => activate(item.key));   // click, never hover
    cats.appendChild(btn);

    const panel = document.createElement('div'); panel.className = 'nav-mm-panel'; panel.dataset.cat = item.key; panel.hidden = true;
    const links = document.createElement('div'); links.className = 'nav-mm-links';
    const back = document.createElement('button'); back.type = 'button'; back.className = 'nav-sub-back';
    back.innerHTML = '‹&nbsp;<span data-i18n="nav.back">Back</span>';
    back.addEventListener('click', () => { collapse(); btn.focus({ preventScroll: true }); });
    links.appendChild(back);
    (item.sub || []).forEach((c) => {
      const a = document.createElement('a'); a.className = 'nav-sublink'; a.href = c.href;
      a.setAttribute('data-i18n', c.i18n); a.textContent = c.label;
      links.appendChild(a);
    });
    // the picture side — a Miu Miu "mosaic": a titled 2-column grid of square tiles,
    // each a picture with a name underneath (replaces the old single featured image).
    const mosaic = document.createElement('div'); mosaic.className = 'nav-mm-mosaic';
    if (item.mosaicTitle) {
      const h = document.createElement('h2'); h.className = 'nav-mosaic-title';
      h.setAttribute('data-i18n', item.mosaicKey); h.textContent = item.mosaicTitle;
      mosaic.appendChild(h);
    }
    const grid = document.createElement('div'); grid.className = 'nav-mosaic-grid';
    (item.mosaic || []).forEach((t) => {
      const a = document.createElement('a'); a.className = 'nav-mosaic-item'; a.href = t.href;
      const fig = document.createElement('span'); fig.className = 'nav-mosaic-media';
      if (t.lettering) {
        fig.classList.add('house-letter');
        fig.setAttribute('aria-hidden', 'true');
        fig.textContent = t.lettering;
      } else {
        const im = document.createElement('img'); im.src = t.img + '?v=1'; im.alt = ''; im.loading = 'lazy';
        if (t.pixel) im.classList.add('is-px');
        fig.appendChild(im);
      }
      const cap = document.createElement('span'); cap.className = 'nav-mosaic-cap';
      cap.setAttribute('data-i18n', t.capKey); cap.textContent = t.cap;
      a.append(fig, cap);
      grid.appendChild(a);
    });
    mosaic.appendChild(grid);
    panel.append(links, mosaic);
    expand.appendChild(panel);
  });
  primary.appendChild(cats);

  // featured "slide dec" — Miu Miu's mosaic-carousel: a 3:2, 6px-rounded media deck that
  // auto-advances through a muted looping video + stills, with a PLAY/PAUSE control
  // (bottom-left) and PREV/NEXT arrows (on the sides, revealed on hover, disabled at the
  // ends). ONE caption sits below, updated to the active slide. Pinned low (margin-top:auto).
  const deck = document.createElement('div'); deck.className = 'nav-deck';
  const deckVp = document.createElement('div'); deckVp.className = 'nav-deck-vp';
  const deckTrack = document.createElement('div'); deckTrack.className = 'nav-deck-track';
  NAV_DECK.forEach((s) => {
    const slide = document.createElement('a'); slide.className = 'nav-deck-slide'; slide.href = s.href;
    if (s.video) {
      const v = document.createElement('video');
      v.muted = true; v.loop = true; v.playsInline = true;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
      v.preload = 'none'; v.tabIndex = -1;
      if (s.poster) v.poster = s.poster;
      v.dataset.src = s.video;                 // lazy — fetched only when the menu first opens
      slide.appendChild(v);
    } else {
      const im = document.createElement('img'); im.src = s.img + '?v=1'; im.alt = ''; im.loading = 'lazy';
      if (s.pixel) im.classList.add('is-px');
      slide.appendChild(im);
    }
    deckTrack.appendChild(slide);
  });
  deckVp.appendChild(deckTrack);

  // controls over the media (Miu Miu): play/pause bottom-left, prev/next on the sides
  const DICON = {
    play:  '<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10-6.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><rect x="7.2" y="5.5" width="3.3" height="13" rx=".4"/><rect x="13.5" y="5.5" width="3.3" height="13" rx=".4"/></svg>',
    prev:  '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 6.5 9 12l5.5 5.5"/></svg>',
    next:  '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 6.5 15 12l-5.5 5.5"/></svg>',
  };
  const deckToggle = document.createElement('button'); deckToggle.type = 'button'; deckToggle.className = 'nav-deck-toggle';
  const deckPrev = document.createElement('button'); deckPrev.type = 'button'; deckPrev.className = 'nav-deck-arrow nav-deck-arrow--prev';
  deckPrev.setAttribute('aria-label', 'Previous slide'); deckPrev.setAttribute('data-i18n-aria', 'nav.deckPrev'); deckPrev.innerHTML = DICON.prev;
  const deckNext = document.createElement('button'); deckNext.type = 'button'; deckNext.className = 'nav-deck-arrow nav-deck-arrow--next';
  deckNext.setAttribute('aria-label', 'Next slide'); deckNext.setAttribute('data-i18n-aria', 'nav.deckNext'); deckNext.innerHTML = DICON.next;
  deckVp.append(deckToggle, deckPrev, deckNext);

  const deckCap = document.createElement('a'); deckCap.className = 'nav-deck-cap';
  deck.append(deckVp, deckCap);
  primary.appendChild(deck);

  // ── carousel control ──
  const DECK_N = NAV_DECK.length;
  const deckReduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DECK_DELAY = 4200;
  // translate a single i18n key to the active language (falls back to the English label)
  const tKey = (key, fb) => {
    const row = T[key]; const lang = (document.documentElement.lang || 'en').split('-')[0];
    if (!row) return fb;
    return lang === 'en' ? (row.en != null ? row.en : fb) : (row[lang] != null ? row[lang] : (row.en != null ? row.en : fb));
  };
  const deckVideos = () => [...deckTrack.querySelectorAll('video')];
  let deckIndex = 0, deckTimer = null, deckPlaying = true;
  const setToggleIcon = () => {
    deckToggle.innerHTML = deckPlaying ? DICON.pause : DICON.play;
    const lbl = deckPlaying ? tKey('nav.deckPause', 'Pause') : tKey('nav.deckPlay', 'Play');
    deckToggle.setAttribute('aria-label', lbl);
  };
  const refreshCap = () => { const s = NAV_DECK[deckIndex]; deckCap.href = s.href; deckCap.textContent = tKey(s.capKey, s.cap); };
  const updateArrows = () => { deckPrev.disabled = deckIndex === 0; deckNext.disabled = deckIndex === DECK_N - 1; };
  const deckPlayActive = () => {
    deckVideos().forEach((v) => {
      const active = deckTrack.children[deckIndex] && deckTrack.children[deckIndex].contains(v);
      if (active && deckPlaying) { if (!v.src && v.dataset.src) v.src = v.dataset.src; v.play().catch(() => {}); }
      else { v.pause(); }
    });
  };
  // wrap=true for auto-advance (loops past the ends); false for the arrows (bounded, like Miu Miu)
  const deckShow = (i, wrap = true) => {
    deckIndex = wrap ? ((i % DECK_N + DECK_N) % DECK_N) : Math.max(0, Math.min(DECK_N - 1, i));
    [...deckTrack.children].forEach((slide, n) => { slide.inert = n !== deckIndex; });
    deckTrack.style.transform = `translateX(${-deckIndex * 100}%)`;
    deckToggle.hidden = !NAV_DECK[deckIndex].video;   // play/pause belongs to the video slide only (Miu Miu)
    refreshCap(); updateArrows(); deckPlayActive();
  };
  const armTimer = () => {
    if (deckTimer) { clearInterval(deckTimer); deckTimer = null; }
    if (deckPlaying && !deckReduce) deckTimer = setInterval(() => deckShow(deckIndex + 1), DECK_DELAY);
  };
  const deckStart = () => { deckPlaying = !deckReduce; setToggleIcon(); deckShow(deckIndex); armTimer(); };
  const deckStop  = () => { if (deckTimer) { clearInterval(deckTimer); deckTimer = null; } deckVideos().forEach((v) => v.pause()); };
  // play/pause toggles the whole deck (auto-advance + the active video); arrows step one
  // slide and re-arm the timer so it doesn't jump straight after a manual move
  deckToggle.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); deckPlaying = !deckPlaying; setToggleIcon(); deckPlayActive(); armTimer(); });
  deckPrev.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); deckShow(deckIndex - 1, false); armTimer(); });
  deckNext.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); deckShow(deckIndex + 1, false); armTimer(); });
  setToggleIcon();

  // utilities: Reserve · Locations · Contact us · languages
  const utils = document.createElement('div'); utils.className = 'nav-utils';
  const RES = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3.5" y="5" width="17" height="16" rx="1.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/></svg>';
  const PIN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 21s-6.5-5.8-6.5-10.5a6.5 6.5 0 1 1 13 0C18.5 15.2 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.4"/></svg>';
  const CHAT = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>';
  const util = (href, key, label, svg) => { const a = document.createElement('a'); a.className = 'nav-util'; a.href = href; a.innerHTML = svg + `<span data-i18n="${key}">${label}</span>`; return a; };
  utils.append(
    util('/reserve.html', 'nav.reserve', 'Reserve', RES),
    util('/visit.html', 'nav.findus', 'Locations', PIN),
    util('/visit.html', 'nav.contactUs', 'Contact us', CHAT),
  );
  const mobileUtility = (path, key, icon) => {
    const svg = document.querySelector(icon)?.outerHTML || '';
    const link = util(path, key, tstr(key, ''), svg);
    link.classList.add('nav-mobile-utility');
    utils.append(link);
    return link;
  };
  const wishlist = mobileUtility('/wishlist.html', 'aria.saved', '.hd-saved svg');
  const count = document.createElement('span');
  count.className = 'nav-saved-count';
  count.hidden = !saved.count();
  count.textContent = String(saved.count());
  wishlist.append(count);
  mobileUtility('/account.html', 'aria.account', '.hd-ico:not(.hd-saved) svg');
  const langRow = document.createElement('div'); langRow.className = 'nav-ov-langs';
  LANGS.forEach((l) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = l.native;
    b.addEventListener('click', () => { selectLanguage(l.code); close(); });
    langRow.appendChild(b);
  });
  utils.appendChild(langRow);
  primary.appendChild(utils);

  mm.append(primary, expand);
  overlay.append(bar, mm);
  document.body.appendChild(overlay);

  let closeTimer = null, closing = false;
  const finishClose = () => {
    collapse();                                     // clears .mm-open + category current, panel now gone
    overlay.hidden = true; overlay.style.removeProperty('--nav-close-x');
    document.body.classList.remove('nav-menu-open'); // hides the header white bar again
    deckStop(); deckIndex = 0;                       // stop the carousel + reset to the video slide
    closing = false; closeTimer = null;
  };
  const open = () => {
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; closing = false; }   // re-open mid-close
    // pin the ✕ exactly over the header's ☰ (same box), so it reads as the same control
    const r = burger.getBoundingClientRect();
    overlay.style.setProperty('--navx-top', Math.round(r.top) + 'px');
    overlay.style.setProperty('--navx-left', Math.round(r.left) + 'px');
    overlay.style.removeProperty('--nav-close-x');  // open from the default translateX(-100%)
    document.body.classList.add('nav-menu-open');   // registers the header's white bar behind the scrim
    // .on flips visibility:hidden→visible; the overlay's children aren't focusable
    // until then, so trap AFTER the class lands (next frame), not synchronously.
    overlay.hidden = false; primary.scrollTop = 0;
    requestAnimationFrame(() => { overlay.classList.add('on'); trapFocus(overlay, burger); });
    deckStart();                                    // start the featured carousel + play its video
    burger.setAttribute('aria-expanded', 'true'); document.documentElement.style.overflow = 'hidden'; };
  // CLOSE (exactly Miu Miu): just REMOVE .on — the base CSS rules ARE the close
  // transition (content leaves first at delay 0; the bar then retracts .18s after a
  // .22s hold; the scrim fades .2s after a .2s hold). We measure the bar's right edge
  // first so an open sub-panel clears too, and DON'T collapse it early (it rides the
  // bar out as one block); collapse only once it's gone, in finishClose.
  const close = () => {
    if (closing || overlay.hidden) return; closing = true;
    releaseTrap();                                  // return focus to the ☰ trigger
    const menu = overlay.classList.contains('mm-open') ? expand : primary;
    overlay.style.setProperty('--nav-close-x', Math.ceil(menu.getBoundingClientRect().right + 8) + 'px');
    overlay.classList.remove('on');
    burger.setAttribute('aria-expanded', 'false'); document.documentElement.style.overflow = '';
    closeTimer = setTimeout(finishClose, 460);      // > content .2s and bar/scrim .4s
  };
  burger.addEventListener('click', open);
  x.addEventListener('click', close);
  overlay.addEventListener('click', (e) => {
    // a real link (sub-page, featured image, utility) navigates + closes …
    if (e.target.closest('a[href]')) { close(); return; }
    // … and clicking the dimmed space to the RIGHT of the white menu closes it too.
    // (Category buttons live inside .nav-mm, so they still just expand a sub-panel.)
    if (!e.target.closest('.nav-mm') && !e.target.closest('.nav-bar')) close();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !overlay.hidden) close(); });

  // the panel is fully wired — let CSS promote it to the primary nav at all widths
  document.documentElement.classList.add('js-nav');

  // the panel is built AFTER setupLanguage's initial pass, so its fresh [data-i18n]
  // labels are still English — translate them now to the active language
  applyLang((document.documentElement.lang || 'en').split('-')[0]);
}

/* ---- header Search — a scored, fuzzy, bilingual site search (built lazily) ----
 * Replaces the old substring filter. A tokenised query is scored per field
 * (exact word > word-prefix > substring > fuzzy subsequence) across bilingual
 * labels + a keyword/synonym/pinyin index, so "shaomai", "烧麦", "crab", "蟹黄",
 * "book a table", "hours", "开门" and typos like "reserv" all resolve. Results
 * are ranked, tagged by category, and match-highlighted, with ↑/↓/↵ keyboard
 * nav and recent/popular suggestions. Index carries en + zh (other langs fall
 * back to en, per the site convention); kw holds English + 汉字 + pinyin. */
const SEARCH_INDEX = [
  // ── pages ──
  { cat:'page', l:'Menu',            lz:'菜单',       s:'The eight fillings',        sz:'八种馅料',            h:'/menu.html',     kw:'menu dishes fillings caidan 菜单 菜品 点单 烧麦 shaomai' },
  { cat:'page', l:'Reserve a table', lz:'预订餐位',   s:'Book at Qianmen',           sz:'前门店预订',          h:'/reserve.html', kw:'reserve booking book table reservation yuding dingwei 预订 订位 订桌 订餐 预约 book' },
  { cat:'page', l:'Visit',           lz:'到访',       s:'Hours · directions · houses', sz:'时间 · 交通 · 门店', h:'/visit.html',   kw:'visit hours address location directions map daofang mendian 到访 门店 地址 位置' },
  { cat:'page', l:'Heritage',        lz:'传承',       s:'The story, since 1738',      sz:'始于 1738 的故事',    h:'/heritage.html', kw:'heritage history story 1738 qianlong chuancheng lishi 传承 历史 故事 老字号 御赐' },
  { cat:'page', l:'Making shaomai',     lz:'工序',       s:'手工 · how it is made',       sz:'手工制作的工序',      h:'/process.html', kw:'process craft handmade making shougong gongxu 工序 手工 制作 24 folds 二十四褶 走槌' },
  { cat:'page', l:'Shaomai',     lz:'烧麦',       s:'Turn one in 3D',             sz:'3D 立体查看',         h:'/shaomai.html', kw:'shaomai shao mai 3d model 烧麦 烧卖 石榴嘴 荷叶边' },
  { cat:'page', l:'Gifts',           lz:'礼物',       s:'Twenty Four Pleats',         sz:'二十四褶',            h:'/shop.html',    kw:'gifts shop store buy products liwu shangdian 礼物 礼品 商店 购买 礼盒 gift shaomai felt bag charm squishy twenty four pleats keepsake 二十四褶 毛毡 挂件 捏捏 节气卡' },
  { cat:'page', l:'Archive',         lz:'档案',       s:'档案 · the vault',            sz:'典藏档案',            h:'/archives.html', kw:'archive vault records dangan 档案 典藏 史料' },
  { cat:'page', l:'FAQ',             lz:'常见问题',   s:'Common questions',           sz:'常见问题解答',        h:'/faq.html',     kw:'faq questions help support wenti bangzhu 常见问题 帮助 疑问' },
  { cat:'page', l:'Tour',            lz:'导览',       s:'Step inside in 3D',          sz:'3D 场景导览',         h:'/tour.html',    kw:'tour 3d scene daolan 导览 参观 场景' },
  { cat:'help', l:'Contact us',      lz:'联系我们',   s:'Call · email · service',      sz:'电话 · 邮件 · 客服',  act:'contact',     kw:'contact customer service lianxi kefu 联系 客服 电话 邮件 phone email' },
  // ── the eight fillings (real menu, verified prices, all /屉) ──
  { cat:'dish', l:'Classic Pork & Scallion', lz:'传统猪肉大葱', s:'¥48 · 一屉', sz:'¥48 · 一屉', h:'/menu.html', kw:'pork scallion zhurou dacong 猪肉 大葱 classic 传统 48' },
  { cat:'dish', l:'Vegetable',               lz:'素馅',         s:'¥48 · 一屉', sz:'¥48 · 一屉', h:'/menu.html', kw:'vegetable vegetarian veg sucai su 素 素馅 素食 48' },
  { cat:'dish', l:'Lamb & Scallion',         lz:'羊肉大葱',     s:'¥52 · 一屉', sz:'¥52 · 一屉', h:'/menu.html', kw:'lamb mutton scallion yangrou 羊肉 大葱 52' },
  { cat:'dish', l:'Assorted',                lz:'什锦',         s:'¥55 · 一屉', sz:'¥55 · 一屉', h:'/menu.html', kw:'assorted mixed sampler shijin 什锦 拼盘 55' },
  { cat:'dish', l:'Three Delicacies',        lz:'传统三鲜',     s:'¥58 · 一屉', sz:'¥58 · 一屉', h:'/menu.html', kw:'three delicacies fresh sanxian 三鲜 传统 58' },
  { cat:'dish', l:'Leek & Shrimp',           lz:'韭菜鲜虾',     s:'¥58 · 一屉', sz:'¥58 · 一屉', h:'/menu.html', kw:'leek shrimp prawn jiucai xianxia 韭菜 鲜虾 虾 58' },
  { cat:'dish', l:'Colourful Seafood',       lz:'彩炫海鲜',     s:'¥88 · 一屉', sz:'¥88 · 一屉', h:'/menu.html', kw:'seafood colourful colorful caixuan haixian 海鲜 彩炫 88' },
  { cat:'dish', l:'Crab Roe',                lz:'蟹黄',         s:'¥128 · seasonal', sz:'¥128 · 时令', h:'/menu.html', kw:'crab roe xiehuang seasonal 蟹黄 蟹 时令 128 premium' },
  // ── houses ──
  { cat:'house', l:'Qianmen house',     lz:'前门店',   s:'The flagship · No. 38 Qianmen St', sz:'旗舰店 · 前门大街 38 号', h:'/visit.html?branch=qianmen', kw:'qianmen flagship qianmen street 38 前门 前门大街 旗舰 dongcheng 东城' },
  { cat:'house', l:'Yongdingmen house', lz:'永定门店', s:'Yongdingmen Inner East St',        sz:'永定门内东街',           h:'/visit.html?branch=yongdingmen', kw:'yongdingmen 永定门 永定门内' },
  { cat:'house', l:'Fangzhuang house',  lz:'方庄店',   s:'Fangzhuang · Pufang Rd',           sz:'方庄 · 蒲芳路',          h:'/visit.html?branch=fangzhuang', kw:'fangzhuang pufang 方庄 蒲芳路 fengtai 丰台' },
  // ── shop (real catalogue slugs) ──
  { cat:'gift', l:'Rainbow Seafood Shaomai', lz:'彩炫海鲜烧麦', s:'The shop · ¥88', sz:'商店 · ¥88', h:'/product.html?slug=shaomai-seafood',   kw:'seafood shaomai caixuan 彩炫 海鲜 烧麦 signature shop 88' },
  { cat:'gift', l:'Fried Triangle',          lz:'炸三角',       s:'The shop · ¥12', sz:'商店 · ¥12', h:'/product.html?slug=fried-triangle',    kw:'fried triangle zhasanjiao samosa 炸三角 小吃 snack shop 12' },
  { cat:'gift', l:'Qianlong Cabbage',        lz:'乾隆白菜',     s:'The shop · ¥32', sz:'商店 · ¥32', h:'/product.html?slug=qianlong-cabbage',  kw:'qianlong cabbage baicai 乾隆白菜 凉菜 dish shop 32' },
  // ── help / quick facts ──
  { cat:'help', l:'Opening hours',   lz:'营业时间',   s:'Daily 10:00 – 21:00', sz:'每日 10:00 – 21:00', h:'/visit.html', kw:'hours open opening time daily yingye shijian 营业时间 开门 几点 关门 time when' },
  { cat:'help', l:'Getting there',   lz:'交通路线',   s:'Subway · directions',  sz:'地铁 · 交通',        h:'/visit.html', kw:'directions getting there subway metro map jiaotong 交通 地铁 怎么去 路线 parking' },
  { cat:'help', l:'Payment',         lz:'支付方式',   s:'WeChat · Alipay · UnionPay', sz:'微信 · 支付宝 · 银联', h:'/visit.html', kw:'payment pay wechat alipay unionpay cash zhifu 支付 微信 支付宝 银联 现金' },
  { cat:'help', l:'Account',         lz:'账户',       s:'Sign in · reservations', sz:'登录 · 预订记录', h:'/account.html', kw:'account sign in login register zhanghu 账户 登录 注册 我的' },
];
const SEARCH_CATS = {page:T['search.page'],dish:T['nav.shaomai'],house:T['nav.contact'],gift:T['nav.gifts'],help:T['search.help']};
const SEARCH_POPULAR = ['/menu.html', '/reserve.html', '/visit.html', '/shop.html', '/heritage.html'];
const SEARCH_UI = Object.fromEntries(['ph','popular','recent','clear','empty'].map(k=>[k,T['search.'+k]]));
const _sLang = () => document.documentElement.lang.split('-')[0] || 'en';
const _sT = o => o?.[_sLang()] ?? o?.en ?? '';
const searchLabels = {
  'Menu':['nav.menu','search.six'], 'Reserve a table':['v.book.title','ct.tag'],
  'Visit':['nav.contact','cs.hours'], 'Heritage':['nav.heritage','home.disc.eyebrow'],
  'Making shaomai':['nav.process','pr.intro'], 'Shaomai':['nav.shaomai','sm.read.title'],
  'Gifts':['nav.gifts','ct.tag'], 'Archive':['nav.archive','nav.heritage'],
  'FAQ':['nav.faq','search.help'], 'Tour':['nav.tour','ct.tag'],
  'Contact us':['nav.contactUs','cs.title'], 'Opening hours':['v.hours.label','cs.hours'],
  'Getting there':['v.directions','loc.metro'], 'Payment':['search.payment',null],
  'Account':['aria.account','ft.emailPh'], 'Qianmen house':['loc.1.name','loc.metro'],
  'Yongdingmen house':['loc.2.name','loc.2.desc'], 'Fangzhuang house':['loc.3.name','loc.3.desc']
};
const dishSlugs = ['shaomai-pork','shaomai-vegetable','shaomai-lamb','shaomai-assorted','shaomai-sanxian','shaomai-shrimp','shaomai-seafood','shaomai-crab'];
SEARCH_INDEX.filter(d=>d.cat==='dish').forEach((d,i)=>{d.slug=dishSlugs[i]});
for (const d of SEARCH_INDEX.filter(d=>d.cat==='gift')) d.slug = d.h.split('slug=')[1];
const _sLabel = d => d.product ? catalogText(d.product.name) : d.slug ? catalogText(productBySlug(d.slug)?.name) : tstr(searchLabels[d.l]?.[0],d.l);
const _sSub = d => d.product?.preview ? catalogText(pleatsCopy['pleats.preview']) : d.slug ? '¥'+productBySlug(d.slug)?.price : tstr(searchLabels[d.l]?.[1], _sLang()==='zh'?d.sz:d.s);
// scoring: exact word 100 · word-prefix 78 · substring 52 · fuzzy subsequence 24
function _sFuzzy(hay, needle) { let i = 0; for (const c of hay) { if (c === needle[i]) i++; if (i === needle.length) return true; } return false; }
function _sTokenScore(text, tok, allowFuzzy) {
  if (!text) return 0;
  const words = text.split(/[\s·—,/&()]+/).filter(Boolean);
  if (words.includes(tok)) return 100;
  if (words.some((w) => w.startsWith(tok))) return 78;
  if (text.indexOf(tok) >= 0) return 52;
  if (allowFuzzy && tok.length >= 3 && _sFuzzy(text, tok)) return 24;   // fuzzy ONLY on the short label — a subsequence over the long kw blob over-matches
  return 0;
}
const _sCatPrio = { page: 6, dish: 5, house: 4, help: 3, gift: 3 };
function _sScore(d, tokens) {
  const label = _sLabel(d).toLowerCase();
  const sub = String(_sSub(d)).toLowerCase();
  const kw = (d.kw + ' ' + d.l + ' ' + (d.lz || '') + ' ' + d.s + ' ' + (d.sz || '')).toLowerCase();
  let total = 0;
  for (const tok of tokens) {
    const best = Math.max(_sTokenScore(label, tok, true) * 1.6, _sTokenScore(sub, tok, false) * 1.15, _sTokenScore(kw, tok, false));
    if (best === 0) return -1;                        // every token must hit somewhere (AND)
    total += best;
  }
  return total + (_sCatPrio[d.cat] || 0);            // small category tiebreak (pages > dishes > houses > help/gifts)
}
// Only retain suggestions for this document. Remove legacy persistent history.
try { localStorage.removeItem('duyichu_recent'); } catch {}
let recentQueries = [];
function _sRecentGet() { return recentQueries; }
function _sRecentAdd(q) {
  q = q.trim();
  if (q) recentQueries = [q, ...recentQueries.filter(x => x.toLowerCase() !== q.toLowerCase())].slice(0, 6);
}
function _sRecentClear() { recentQueries = []; }
window.addEventListener('pagehide', _sRecentClear);
// highlight the earliest-matching token inside a label (DOM-safe — query never touches innerHTML)
function _sMark(text, tokens) {
  const frag = document.createDocumentFragment(); const low = text.toLowerCase();
  let pos = -1, len = 0;
  for (const t of tokens) { const i = low.indexOf(t); if (i >= 0 && (pos < 0 || i < pos)) { pos = i; len = t.length; } }
  if (pos < 0) { frag.appendChild(document.createTextNode(text)); return frag; }
  if (pos > 0) frag.appendChild(document.createTextNode(text.slice(0, pos)));
  const m = document.createElement('mark'); m.textContent = text.slice(pos, pos + len); frag.appendChild(m);
  if (pos + len < text.length) frag.appendChild(document.createTextNode(text.slice(pos + len)));
  return frag;
}

/* ---- Pagefind full-text — loaded lazily from the built /pagefind bundle. In dev
 * (vite serves source, no bundle) the import 404s and search falls back to the
 * curated index above; in production it powers real full-text search over every
 * word on the site, with highlighted snippets + deep-links to the matching section. */
let _pf = null, _pfTried = false;
async function loadPagefind() {
  if (_pfTried) return _pf;
  _pfTried = true;
  try {
    const mod = await import(/* @vite-ignore */ (location.origin + '/pagefind/pagefind.js'));
    await mod.options({ excerptLength: 24 });
    _pf = mod;
  } catch (e) { _pf = null; }                          // dev / bundle absent → curated fallback
  return _pf;
}
// a result URL → a thumbnail the site already ships (glyph fallback on miss/error)
const _sThumbMap = {
  '/menu': '/images/dish-crab.png', '/shaomai': '/images/dish-three.png',
  '/heritage': '/images/mosaic-craft.webp', '/process': '/images/mosaic-folding.png',
  '/visit': '/images/arrival.webp', '/reserve': '/images/arrival.webp',
  '/shop': '/shop/pleats/felt.webp', '/archives': '/images/mosaic-steamer.webp',
  '/tour': '/heritage/pixel/band_dining_full.png',
};
function _sCleanUrl(u) { if (!u) return '/'; if (u[0] !== '/' && !/^https?:/.test(u)) u = '/' + u; return u; }
// keep results in the visitor's language: Pagefind stores the localized pages
// without their /<lang>/ prefix, so re-apply the current page's prefix (the
// prerendered /zh/… /ja/… pages exist) — else a zh visitor lands on the en page.
function _sUrlLang() { const m = location.pathname.match(/^\/(zh|ja|ko|fr|de|es|ru)(?=\/|$)/); return m ? m[1] : 'en'; }
function _sLocalizeUrl(u) {
  u = _sCleanUrl(u); if (/^https?:/.test(u)) return u;
  const lang = _sLang();
  u = u.replace(/^\/(zh|zh-cn|ja|ko|fr|de|es|ru)(?=\/)/, '');
  return (lang !== 'en') ? '/' + lang + u : u;
}
function _sPageKey(u) { return _sCleanUrl(u).replace(/^\/(zh-cn|zh|ja|ko|fr|de|es|ru)(?=\/)/, '').replace(/(index)?\.html.*$/, '').replace(/#.*$/, '').replace(/\/$/, '') || '/'; }
function _sCleanTitle(t) { return t ? (t.replace(/^\s*都一处\s*[·|–—-]\s*/, '').replace(/\s*[|–—-]\s*都一处.*$/, '').trim() || t) : ''; }
function _sThumb(url) {
  const box = document.createElement('span'); box.className = 'hd-sr__thumb';
  const src = _sThumbMap[_sPageKey(url)];
  if (src) { const img = document.createElement('img'); img.src = src; img.alt = '';   // eager: few, small, and the overlay is already on-demand
    img.addEventListener('error', () => { box.classList.add('is-glyph'); box.textContent = '都'; }); box.appendChild(img); }
  else { box.classList.add('is-glyph'); box.textContent = '都'; }
  return box;
}
// instant-answer cards for the four highest-intent queries (facts are the house's real ones)
const _sAnswers = [
  { kind: 'hours',   re: /\b(hours?|open(ing)?|clos(e|ing)|time|when)\b|营业|开门|关门|几点|时间|営業時間|開店|閉店|영업\s*시간|horaires?|ouverture|öffnungszeiten|oeffnungszeiten|horarios?|часы\s+работы|время\s+работы/i },
  { kind: 'phone',   re: /\b(phone|call|tel|telephone|number)\b|电话|致电|号码/i },
  { kind: 'address', re: /\b(address|where|location|map|directions?|subway|metro|getting there)\b|地址|在哪|位置|怎么去|地铁|交通|路线/i },
  { kind: 'reserve', re: /\b(book(ing)?|reserv(e|ation)?|table)\b|预订|订位|订桌|订餐|预约/i },
];
function _sAnswerKind(q) { for (const a of _sAnswers) if (a.re.test(q)) return a.kind; return null; }
function _sAnswerCard(kind, onNav) {
  const zh = _sLang() === 'zh';
  const F = {
    hours:   { k: zh ? '营业时间' : 'Opening hours',   v: zh ? '每日 10:00 – 21:00' : 'Daily · 10:00 – 21:00',                       cta: zh ? '查看门店 →' : 'Visit →',    href: '/visit.html' },
    phone:   { k: zh ? '致电订位' : 'Call us',         v: '+86 10 6702 1671',                                                       cta: zh ? '拨打 →' : 'Call →',        href: 'tel:+861067021671' },
    address: { k: zh ? '前门旗舰店' : 'Qianmen flagship', v: zh ? '北京市东城区前门大街 38 号' : 'No. 38 Qianmen Street, Dongcheng, Beijing', cta: zh ? '路线 →' : 'Directions →',  href: '/visit.html' },
    reserve: { k: zh ? '预订餐位' : 'Reserve a table', v: zh ? '前门店 · 建议提前预订' : 'Book at the Qianmen house',                cta: zh ? '预订 →' : 'Reserve →',     href: '/reserve.html' },
  }[kind];
  F.k = tstr(({hours:'v.hours.label',phone:'cs.call',address:'loc.1.name',reserve:'v.book.title'})[kind], F.k);
  if (kind==='hours') F.v=tstr('cs.hours', F.v);
  if (kind==='reserve') F.v=tstr('ct.tag', F.v);
  if (kind==='address' && !zh) F.v='前门大街 38 号 · '+tstr('loc.1.name','Qianmen');
  F.cta=tstr(({hours:'nav.contact',phone:'cs.call',address:'v.directions',reserve:'nav.reserve'})[kind],F.cta);
  const c = document.createElement('div'); c.className = 'hd-ans';
  const t = document.createElement('div'); t.className = 'hd-ans__t';
  const k = document.createElement('span'); k.className = 'hd-ans__k'; k.textContent = F.k;
  const v = document.createElement('span'); v.className = 'hd-ans__v'; v.textContent = F.v;
  t.append(k, v);
  const a = document.createElement('a'); a.className = 'hd-ans__cta'; a.href = F.href.startsWith('/') ? _sLocalizeUrl(F.href) : F.href; a.textContent = F.cta;
  a.addEventListener('click', onNav);
  c.append(t, a); return c;
}

let _searchOv = null;
function openSearch() { if (!_searchOv) _searchOv = buildSearch(); _searchOv.open(); }
function buildSearch() {
  const ov = document.createElement('div'); ov.className = 'hd-searchov'; ov.hidden = true;
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', tstr('nav.search','Search'));
  const bar = document.createElement('div'); bar.className = 'hd-searchov__bar';
  const ico = document.createElement('span'); ico.className = 'hd-searchov__ico'; ico.setAttribute('aria-hidden', 'true');
  ico.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="10.5" cy="10.5" r="7"/><path d="M20 20l-4.7-4.7"/></svg>';
  const input = document.createElement('input'); input.className = 'hd-searchov__input'; input.type = 'search';
  input.autocomplete = 'off'; input.setAttribute('aria-label', tstr('nav.search','Search')); input.setAttribute('role', 'combobox'); input.setAttribute('aria-expanded', 'true'); input.setAttribute('aria-controls', 'hd-searchov-list');
  const x = document.createElement('button'); x.className = 'hd-searchov__x'; x.type = 'button'; x.setAttribute('aria-label', tstr('aria.close','Close')); x.textContent = '✕';
  bar.append(ico, input, x);
  const list = document.createElement('div'); list.className = 'hd-searchov__list'; list.id = 'hd-searchov-list'; list.setAttribute('role', 'listbox');
  ov.append(bar, list); document.body.appendChild(ov);

  let rows = [], active = -1, query = '';
  const setActive = (i) => {
    if (rows[active]) { rows[active].classList.remove('is-active'); rows[active].setAttribute('aria-selected', 'false'); }
    active = i;
    if (rows[active]) { rows[active].classList.add('is-active'); rows[active].setAttribute('aria-selected', 'true'); rows[active].scrollIntoView({ block: 'nearest' }); }
  };
  const go = (d) => { _sRecentAdd(query); if (d.act === 'contact') { close(); openContact(); } else { location.href = _sLocalizeUrl(d.h); } };
  const rowEl = (d, tokens) => {
    const a = document.createElement(d.act ? 'button' : 'a'); a.className = 'hd-sr'; a.setAttribute('role', 'option'); a.setAttribute('aria-selected', 'false');
    if (d.act) { a.type = 'button'; } else { a.href = _sLocalizeUrl(d.h); }
    const l = document.createElement('span'); l.className = 'hd-sr__l'; l.appendChild(tokens && tokens.length ? _sMark(_sLabel(d), tokens) : document.createTextNode(_sLabel(d)));
    const s = document.createElement('span'); s.className = 'hd-sr__s'; s.textContent = _sSub(d);
    const c = document.createElement('span'); c.className = 'hd-sr__cat'; c.textContent = _sT(SEARCH_CATS[d.cat]);
    a.append(l, s, c);
    a.addEventListener('click', (e) => { if (d.act) e.preventDefault(); go(d); });
    rows.push(a); return a;
  };
  const head = (txt) => { const h = document.createElement('div'); h.className = 'hd-srx-head'; h.textContent = txt; return h; };

  const emptyMsg = () => { const e = document.createElement('p'); e.className = 'hd-sr-empty'; e.textContent = _sT(SEARCH_UI.empty); list.appendChild(e); };
  const saveRecent = () => _sRecentAdd(query);
  const renderSuggestions = () => {                     // empty query: recent chips + popular rows
    const recent = _sRecentGet();
    if (recent.length) {
      const hr = head(_sT(SEARCH_UI.recent));
      const clr = document.createElement('button'); clr.type = 'button'; clr.className = 'hd-srx-clear'; clr.textContent = _sT(SEARCH_UI.clear);
      clr.addEventListener('click', () => { _sRecentClear(); run(''); });
      hr.appendChild(clr); list.appendChild(hr);
      const chips = document.createElement('div'); chips.className = 'hd-srx-chips';
      recent.forEach((r) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'hd-srx-chip'; b.textContent = r; b.addEventListener('click', () => { input.value = r; run(r); input.focus(); }); chips.appendChild(b); });
      list.appendChild(chips);
    }
    list.appendChild(head(_sT(SEARCH_UI.popular)));
    SEARCH_POPULAR.map((h) => SEARCH_INDEX.find((d) => d.h === h)).filter(Boolean).forEach((d) => list.appendChild(rowEl(d, null)));
  };
  const renderCurated = (q) => {                        // fallback: dev / no Pagefind bundle
    const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = SEARCH_INDEX.map((d) => ({ d, sc: _sScore(d, tokens) })).filter((o) => o.sc > 0)
      .sort((a, b) => b.sc - a.sc || _sLabel(a.d).localeCompare(_sLabel(b.d)));
    if (!hits.length && !rows.length) { emptyMsg(); return; }
    hits.forEach(({d}) => {
      if (!d.slug || !rows.some(row => row.search === '?slug='+d.slug)) list.appendChild(rowEl(d, tokens));
    });
  };
  const renderResults = (q, data) => {                  // Pagefind full-text: thumb + title + snippet + deep-links
    const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!data.length && !rows.length) { emptyMsg(); return; }
    data.forEach((d) => {
      const g = document.createElement('div'); g.className = 'hd-srg';
      const a = document.createElement('a'); a.className = 'hd-sr hd-sr--ft'; a.href = _sLocalizeUrl(d.url);
      a.setAttribute('role', 'option'); a.setAttribute('aria-selected', 'false');
      a.appendChild(_sThumb(d.url));
      const main = document.createElement('div'); main.className = 'hd-sr__main';
      const l = document.createElement('span'); l.className = 'hd-sr__l'; l.appendChild(_sMark(_sCleanTitle((d.meta && d.meta.title) || ''), tokens));
      const ex = document.createElement('p'); ex.className = 'hd-sr__ex'; ex.innerHTML = d.excerpt || '';   // Pagefind excerpt = our own indexed content + its <mark>; never raw user input
      main.append(l, ex); a.appendChild(main);
      a.addEventListener('click', saveRecent);
      g.appendChild(a); rows.push(a);
      (d.sub_results || []).filter((sr) => sr.url && sr.url.indexOf('#') >= 0 && _sLocalizeUrl(sr.url) !== _sLocalizeUrl(d.url)).slice(0, 2).forEach((sr) => {
        const s = document.createElement('a'); s.className = 'hd-sr__sub'; s.href = _sLocalizeUrl(sr.url);
        s.setAttribute('role', 'option'); s.setAttribute('aria-selected', 'false');
        const ar = document.createElement('span'); ar.className = 'hd-sr__subarrow'; ar.setAttribute('aria-hidden', 'true'); ar.textContent = '↳';
        const st = document.createElement('span'); st.textContent = _sCleanTitle(sr.title || '');
        s.append(ar, st); s.addEventListener('click', saveRecent);
        g.appendChild(s); rows.push(s);
      });
      list.appendChild(g);
    });
  };
  let seq = 0;
  const run = async (q) => {
    const mine = ++seq; query = q; const qt = q.trim();
    list.textContent = ''; rows = []; active = -1;
    if (!qt) { renderSuggestions(); return; }
    // Catalog names are not individual pages in the full text index.
    const normalize = value => value.normalize('NFKC').toLocaleLowerCase(_sLang()).trim().replace(/\s+/g, ' ');
    const exact = [...PRODUCTS, ...keepsakes].find(item => normalize(catalogText(item.name)) === normalize(qt));
    if (exact) {
      const row = rowEl({cat:'gift', product:exact, slug:exact.slug, h:'/product?slug='+encodeURIComponent(exact.slug)}, null);
      list.appendChild(row);
      setActive(0);
    }
    const ans = _sAnswerKind(qt); if (ans) {
      const answer = _sAnswerCard(ans, saveRecent);
      list.appendChild(answer);
      rows.push(answer.querySelector('a'));
    }   // instant answer on top
    const pf = await loadPagefind(); if (mine !== seq) return;
    if (pf) {
      let s = null; try { s = await pf.debouncedSearch(qt); } catch (e) { s = null; }
      if (mine !== seq || s === null) return;           // s === null → superseded by a newer keystroke
      const data = await Promise.all(s.results.slice(0, 8).map((r) => r.data())); if (mine !== seq) return;
      renderResults(qt, data);
    } else { renderCurated(qt); }
    if (rows.length && active < 0) setActive(0);                       // pre-select the top hit for ↵
  };

  let hideTimer, revealFrame;
  const close = () => {
    cancelAnimationFrame(revealFrame);
    clearTimeout(hideTimer);
    releaseTrap();
    ov.classList.remove('on');
    document.documentElement.style.overflow = '';
    hideTimer = setTimeout(() => { ov.hidden = true; }, 300);
  };
  const open = () => { clearTimeout(hideTimer); input.value = ''; run(''); ov.hidden = false; revealFrame = requestAnimationFrame(() => { ov.classList.add('on'); trapFocus(ov); input.focus(); }); document.documentElement.style.overflow = 'hidden'; };
  input.placeholder = _sT(SEARCH_UI.ph);
  input.addEventListener('input', () => { input.placeholder = _sT(SEARCH_UI.ph); run(input.value); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (rows.length) setActive((active + 1) % rows.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (rows.length) setActive((active - 1 + rows.length) % rows.length); }
    else if (e.key === 'Enter') { const el = rows[active] || rows[0]; if (el) { e.preventDefault(); el.click(); } }
  });
  x.addEventListener('click', close);
  ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !ov.hidden) close(); });
  return { open, close };
}

/* ---- Contact us — a slide-out Customer Service drawer (built lazily) -------
 * Mirrors Miu Miu's "Contact us" drawer: a right-side white panel over a dim
 * scrim, a titled column of contact rows (label-left, icon-right), and the
 * house's service hours at the foot. Every channel is a real one. */
let _csOv = null;
function openContact() { if (!_csOv) _csOv = buildContact(); _csOv.open(); }
function buildContact() {
  const PHONE = '+86 10 6702 1671', TEL = '+861067021671', EMAIL = 'reservations@duyichu.com';
  const IC = {
    phone: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.2.2 2.4.6 3.6.1.4 0 .8-.3 1l-2.2 2.2z"/></svg>',
    mail: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="1.5"/><path d="M4 7l8 6 8-6"/></svg>',
    pin: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 21s-6.5-5.8-6.5-10.5a6.5 6.5 0 1 1 13 0C18.5 15.2 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.4"/></svg>',
    cal: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3.5" y="5" width="17" height="16" rx="1.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/></svg>',
  };
  const ov = document.createElement('div'); ov.className = 'cs-drawer'; ov.hidden = true;
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', tstr('cs.title','Customer Service'));
  const panel = document.createElement('aside'); panel.className = 'cs-panel';
  const x = document.createElement('button'); x.className = 'cs-x'; x.type = 'button'; x.setAttribute('aria-label', tstr('aria.close','Close')); x.textContent = '✕';
  const title = document.createElement('h2'); title.className = 'cs-title'; title.setAttribute('data-i18n', 'cs.title'); title.textContent = 'Customer Service';
  const rows = document.createElement('div'); rows.className = 'cs-rows';
  const row = (href, key, label, icon, sub) => {
    const a = document.createElement('a'); a.className = 'cs-row'; a.href = href;
    a.innerHTML = `<span class="cs-row__l"><span class="cs-row__k" data-i18n="${key}">${label}</span>` +
      (sub ? `<span class="cs-row__s">${sub}</span>` : '') + '</span>' +
      `<span class="cs-row__i">${icon}</span>`;
    return a;
  };
  // single-line rows (uniform 58px, exactly like Miu Miu); the tel:/mailto: still carry the number/address
  rows.append(
    row('tel:' + TEL, 'cs.call', 'Call us', IC.phone),
    row('mailto:' + EMAIL, 'cs.email', 'Send us an email', IC.mail),
    row('/visit.html', 'cs.store', 'Locations', IC.pin),
    row('/reserve.html', 'cs.reserve', 'Reserve a table', IC.cal),
  );
  const hours = document.createElement('p'); hours.className = 'cs-hours';
  hours.innerHTML = '<span data-i18n="cs.hoursL">Service hours</span><br><span data-i18n="cs.hours">Daily from 10 am to 9 pm, Beijing time.</span>';
  panel.append(x, title, rows, hours);
  ov.append(panel); document.body.appendChild(ov);
  let hideTimer, openFrame, opened = false, previousOverflow;
  const close = () => {
    if (!opened) return;
    opened = false;
    cancelAnimationFrame(openFrame);
    ov.classList.remove('on');
    document.documentElement.style.overflow = previousOverflow;
    document.body.classList.remove('cs-open');
    hideTimer = setTimeout(() => { ov.hidden = true; }, 360);
    releaseTrap();
  };
  const open = () => {
    if (opened) return;
    opened = true;
    clearTimeout(hideTimer);
    previousOverflow = document.documentElement.style.overflow;
    ov.hidden = false;
    openFrame = requestAnimationFrame(() => { ov.classList.add('on'); trapFocus(ov); });
    document.documentElement.style.overflow = 'hidden';
    document.body.classList.add('cs-open');   // keeps the hero header revealed behind the drawer
    // Keep the translation local. Setting html.lang rebuilds the product page.
    ov.querySelectorAll('[data-i18n]').forEach(el => {
      if (!_orig.has(el)) _orig.set(el, el.innerHTML);
      const original = _orig.get(el);
      el.innerHTML = _sLang() === 'en' ? original : tstr(el.dataset.i18n, original);
    });
    ov.setAttribute('aria-label', title.textContent);
    x.setAttribute('aria-label', tstr('aria.close', 'Close'));
    rows.querySelectorAll('a[href^="/"]').forEach(a => {
      a.setAttribute('href', _sLocalizeUrl(a.getAttribute('href')));
    });
  };
  x.addEventListener('click', close);
  ov.addEventListener('click', (e) => { if (e.target === ov) close(); });   // click the scrim to close
  rows.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });   // a channel navigates → close
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !ov.hidden) close(); });
  return { open, close };
}

/* ---- footer — a faithful copy of the miumiu.com footer (measured 2026-08-17),
 * built once and dropped into every page's <footer class="footer"> (one source
 * of truth). Layout mirrors Miu Miu exactly: a left INTRO block (newsletter +
 * Follow-us, ~400px) beside four equal link columns (accordions on a phone),
 * then a giant wordmark, then a copyright bar with a region/language selector.
 * Miu Miu's spacing / Work Sans typography / proportions on 都一处's dark-lacquer
 * + gold skin (Kevin: copy layout & sizing, keep our colour).
 * Special hrefs: '#contact' opens the Customer-Service drawer; '#cookies'
 * re-opens the cookie notice; social links are placeholders (owner adds the
 * real handles — see FOOTER_SOCIAL). */
const FOOTER_COLS = [
  { h: 'ft.contacts', en: 'Contacts', links: [
    { i: 'cs.call',       en: 'Call us',        href: 'tel:+861067021671' },
    { i: 'ft.email',      en: 'Email us',       href: 'mailto:reservations@duyichu.com' },
    { i: 'nav.contactUs', en: 'Contact us',     href: '#contact' },
    { i: 'cs.store',      en: 'Locations',   href: '/visit.html' },
  ] },
  { h: 'ft.support', en: 'Support', links: [
    { i: 'cs.reserve',  en: 'Reserve a table', href: '/reserve.html' },
    { i: 'nav.faq',     en: 'FAQ',             href: '/faq.html' },
    { i: 'nav.gifts',   en: 'Gifts',           href: '/shop.html' },
    { i: 'ft.sitemap',  en: 'Sitemap',         href: '/sitemap.html' },
  ] },
  { h: 'ft.company', en: 'Company', links: [
    { i: 'nav.heritage',       en: 'Heritage',       href: '/heritage.html' },
    { i: 'nav.master',         en: 'Wu Huaxia',     href: '/master.html' },
    { i: 'nav.process',        en: 'Making shaomai',    href: '/process.html' },
    { i: 'nav.archive',        en: 'Archive',        href: '/archives.html' },
    { i: 'ft.sustainability',  en: 'Sustainability', href: '/sustainability.html' },
    { i: 'ft.careers',         en: 'Careers',        href: '/careers.html' },
  ] },
  { h: 'ft.legal', en: 'Legal', links: [
    { i: 'ft.privacy',       en: 'Privacy Policy',  href: '/privacy.html' },
    { i: 'ft.cookies',       en: 'Cookie Policy',   href: '/cookies.html' },
    { i: 'ft.cookieSet',     en: 'Cookie settings', href: '#cookies' },
    { i: 'ft.terms',         en: 'Terms',           href: '/terms.html' },
    { i: 'ft.accessibility', en: 'Accessibility',   href: '/accessibility.html' },
    { i: 'ft.legalNotice',   en: 'Legal Notice',    href: '/legal-notice.html' },
    { i: 'ft.credits',       en: 'Image credits',   href: '/image-credits.txt' },
  ] },
];
const FOOTER_SOCIAL = [
  { k: 'Dianping', cn: '大众点评', href: 'https://m.dianping.com/shopinfo/G8zj4afGaZygBE16' },
];

function buildFooter() {
  if (document.body.classList.contains('focus-page')) return;   // focused flows (account/login) have no footer
  let foot = document.querySelector('footer.footer');
  if (!foot) { foot = document.createElement('footer'); foot.className = 'footer'; document.body.appendChild(foot); }
  if (foot.dataset.ftBuilt) return;                 // idempotent
  foot.dataset.ftBuilt = '1';
  foot.classList.add('ft'); foot.classList.remove('clearafter');

  const esc = (s) => s;   // labels are our own literals
  const colHTML = (col) => {
    const links = col.links.map((l) =>
      `<a class="ft-link" href="${l.href}"${l.href.startsWith('#') ? ' data-ft-act="' + l.href.slice(1) + '"' : ''} data-i18n="${l.i}">${esc(l.en)}</a>`
    ).join('');
    return `<div class="ft-col">
      <button class="ft-col__h" type="button" aria-expanded="false"><span data-i18n="${col.h}">${col.en}</span><span class="ft-col__chev" aria-hidden="true"></span></button>
      <div class="ft-col__links">${links}</div>
    </div>`;
  };
  const social = FOOTER_SOCIAL.map((s) =>
    `<a class="ft-social__a" href="${s.href}" aria-label="${s.k}" title="${s.k}"><span class="ft-social__cn">${s.cn}</span><span class="ft-social__en">${s.k}</span></a>`
  ).join('');
  const langs = LANGS.map((l) => `<button type="button" class="ft-lang__b" data-lang="${l.code}">${l.native}</button>`).join('');

  foot.innerHTML = `
    <div class="ft-top">
      <div class="ft-intro">
        <div class="ft-news"><p class="ft-news__h" data-i18n="news">Newsletter signups are currently closed.</p></div>
        <div class="ft-social">
          <span class="ft-social__h" data-i18n="ft.follow">Follow us</span>
          <div class="ft-social__row">${social}</div>
        </div>
      </div>
      <div class="ft-cols">${FOOTER_COLS.map(colHTML).join('')}</div>
    </div>
    <div class="ft-wordmark" role="img" aria-label="都一处 Duyichu">
      <div class="ft-wm-cell"><span class="ft-wm-char" aria-hidden="true">都</span><span class="ft-wm-py" aria-hidden="true">Du</span></div>
      <div class="ft-wm-cell"><span class="ft-wm-char" aria-hidden="true">一</span><span class="ft-wm-py" aria-hidden="true">Yi</span></div>
      <div class="ft-wm-cell"><span class="ft-wm-char" aria-hidden="true">处</span><span class="ft-wm-py" aria-hidden="true">Chu</span></div>
    </div>
    <div class="ft-bar">
      <span class="ft-copy" data-i18n="ft.rights">© 1738 – ${new Date().getFullYear()} 都一处 Duyichu · All rights reserved</span>
      <div class="ft-region">
        <button class="ft-region__btn" type="button" aria-expanded="false"><span class="ft-region__globe" aria-hidden="true">◍</span> <span class="ft-region__cur" data-i18n="ft.region">China · English</span></button>
        <div class="ft-lang" hidden>${langs}</div>
      </div>
    </div>`;

  // ── wiring ──
  // column accordions (mobile): toggle open; on desktop they're always open (CSS)
  const compactFooter = matchMedia('(max-width: 900px)');
  foot.querySelectorAll('.ft-col__h').forEach(h => {
    const col = h.closest('.ft-col');
    const links = col.querySelector('.ft-col__links');
    const sync = () => {
      const expanded = !compactFooter.matches || col.classList.contains('open');
      if (!expanded && links.contains(document.activeElement)) h.focus();
      h.setAttribute('aria-expanded', String(expanded));
      links.inert = !expanded;
    };
    h.addEventListener('click', () => {
      if (compactFooter.matches) col.classList.toggle('open');
      sync();
    });
    compactFooter.addEventListener('change', sync);
    sync();
  });
  // special action links (Contact us drawer / Cookie settings)
  foot.querySelectorAll('[data-ft-act]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    if (a.dataset.ftAct === 'contact') openContact();
    else if (a.dataset.ftAct === 'cookies') reopenCookies();
  }));
  // language selector
  const rbtn = foot.querySelector('.ft-region__btn'); const lmenu = foot.querySelector('.ft-lang');
  rbtn.addEventListener('click', () => chooseRegion(_sLang()));
  foot.querySelectorAll('.ft-lang__b').forEach((b) => b.addEventListener('click', () => { applyLang(b.dataset.lang); lmenu.hidden = true; rbtn.setAttribute('aria-expanded', 'false'); }));

  try { applyLang((document.documentElement.lang || 'en').split('-')[0]); } catch (e) { /* keep en */ }
}

/* re-open the cookie notice from a footer "Cookie settings" link (clears the
 * stored choice so setupCookies re-shows the card). */
function reopenCookies() {
  try { localStorage.removeItem('duyichu_cookies'); } catch (e) { /* private mode */ }
  document.querySelector('.cookie-notice')?.remove();
  setupCookies();
}

/* ---- real photos, injected in DOM order (graceful fallback) ------------
 * The .photo blocks appear in a fixed order; drop matching files into
 * /public/images/ and they replace the labeled placeholders. A missing file
 * removes its <img> and the designed placeholder shows through — so the layout
 * is never broken while photography is still being shot. */
const EXTS = ['webp', 'jpg', 'jpeg', 'png'];

/* The 匾额 — the gold plaque. Dropped in as /images/plaque.(png|jpg|webp) it
 * appears on the loading screen and in the heritage section. Any of the three
 * extensions works; the first that loads wins, and if none do, the text
 * fallbacks that are already in the markup simply stay. */
function setupPlaque() {
  const targets = [...document.querySelectorAll('[data-plaque]')];
  if (!targets.length) return;
  // webp FIRST — it's the one the page <head> preloads, so by the time this
  // runs the image is already fetched and decoding is near-instant (no pop-in).
  const exts = ['webp', 'png', 'jpg'];
  const tryNext = (i) => {
    if (i >= exts.length) return;
    const probe = new Image();
    probe.onload = () => targets.forEach((t) => {
      const img = new Image();
      img.fetchPriority = 'high';
      img.decoding = 'async';
      img.src = probe.src;                // already cached → swaps in immediately
      img.alt = tstr('photo.plaque','都一处 — the plaque named by the Qianlong Emperor');
      img.className = t.dataset.plaque;   // e.g. "plaque-img" / "plaque-hero"
      t.replaceChildren(img);
      if (t.dataset.plaque === 'plaque-hero') setupPlaqueHero(img);
    });
    probe.onerror = () => tryNext(i + 1);
    probe.src = `/images/plaque.${exts[i]}`;
  };
  tryNext(0);
}

/* The hero plaque tries the REAL 3D metal (three.js + HDRI reflection, lazy-
 * loaded so only the hero pays). ?env=brown|workshop|studio picks the room the
 * gold reflects (default: brown = molten gold). If three or WebGL can't run, it
 * falls back to the lightweight 2D ripple, then to the plain <img>. */
function setupPlaqueHero(img) {
  const which = new URLSearchParams(location.search).get('env');
  import('./plaque3d.js')
    .then(async (m) => {
      const cfg = m.ENVS[which] || m.ENVS.brown;
      const ok = await m.initPlaque3D(img, cfg);
      if (!ok) setupPlaqueRipple(img);
    })
    .catch(() => setupPlaqueRipple(img));
}

/* ---- the hero plaque: a slow LIQUID flow under the cursor -------------
 * At rest the mark is solid gold. On hover the whole plaque wakes into a slow,
 * domain-warped current (buttermax.net's dissolve, translated): a large pixel
 * grid with wide gaps, the inner 都一处 field a hammered silver melting into
 * light, the outer frame a bold RGB chromatic split — while the cursor cuts a
 * hotter channel through it, "a cut through water". Raw WebGL (the plaque image
 * is the texture; no three.js → no bundle cost). Fine-pointer + motion-allowed +
 * WebGL only; otherwise the plain <img> is left untouched. */
function setupPlaqueRipple(img) {
  const box = img.parentElement;
  if (!box) return;
  box.classList.add('plaque-fx');
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'pg-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: true });
  if (!gl) return;                                   // no WebGL → keep the plain plaque
  box.appendChild(canvas);

  const VS = 'attribute vec2 aPos; varying vec2 vUv;'
    + 'void main(){ vUv = aPos*0.5+0.5; gl_Position = vec4(aPos,0.0,1.0); }';
  // The plaque flows like liquid on hover: the WHOLE mark wakes (a slow domain-warped
  // current), and the cursor cuts a stronger channel through it — "a cut through water".
  // A large pixel grid with wide gaps; inner field = hammered silver melting into light
  // (sometimes resolving to a carbon-fibre weave), outer frame = bold RGB chromatic split.
  const FS = `precision highp float;
  uniform sampler2D uTex; uniform vec2 uMouse,uRes; uniform float uTime,uHover,uAspect;
  varying vec2 vUv;
  float hash(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x), mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x), f.y); }
  float fbm(vec2 p){ float s=0.0,a=0.55; for(int k=0;k<4;k++){ s+=a*vn(p); p=p*2.03+7.1; a*=0.5; } return s; }
  void main(){
    vec2 uv=vUv;
    vec4 solid=texture2D(uTex,uv);                                   // the plaque at rest

    // hover wakes the whole plaque (base); the cursor cuts a hotter channel (wake)
    vec2 dm=uv-uMouse; dm.x*=uAspect; float d=length(dm);
    float wake=smoothstep(0.5,0.0,d);                                // 1 at the cursor -> 0 by ~half the plaque
    float amt=uHover*(0.4+0.6*wake);                                 // calm shimmer everywhere, full liquid at the cut

    // slow, non-repeating current: domain-warped fbm + a horizontal band shear (the liquid "scan")
    float t=uTime*0.14;
    vec2 fp=uv*vec2(2.6*uAspect,2.6);
    vec2 q=vec2(fbm(fp+t), fbm(fp+vec2(5.2,1.3)-t*0.8));
    vec2 r=vec2(fbm(fp+3.0*q+t*0.5), fbm(fp+3.0*q-t*0.6+vec2(8.3,2.8)));
    float flow=fbm(fp+4.0*r);
    float sheen=fbm(fp*1.7+3.0*r+t*1.4);
    float band=fbm(vec2(uv.y*6.0-t*1.1, t*0.5+r.x));                 // rows glide sideways like a current
    vec2 disp=vec2((band-0.5)*0.11,0.0)+(q-0.5)*0.05+(r-0.5)*0.03; disp.x/=uAspect;
    disp+=(uv-uMouse)*wake*0.05*uHover;                             // the cursor pushes the current aside (calm eye at the tip)
    disp*=amt;

    // LARGE pixel grid — square blocks, wide gaps (block ~66% of the cell)
    float cols=26.0; float cellPx=uRes.x/cols; vec2 cUv=vec2(cellPx)/uRes;
    vec2 cId=floor(uv/cUv); vec2 cCen=(cId+0.5)*cUv; vec2 f=fract(uv/cUv);
    float e=0.05;
    float pix=smoothstep(0.17-e,0.17+e,f.x)*(1.0-smoothstep(0.83-e,0.83+e,f.x))
             *smoothstep(0.17-e,0.17+e,f.y)*(1.0-smoothstep(0.83-e,0.83+e,f.y));

    // inner field (the 都一处 characters) vs outer frame
    vec2 cc=(uv-0.5); cc.x*=uAspect;
    float inner=1.0-smoothstep(0.85,1.15, length(cc/vec2(0.46*uAspect,0.34)));

    vec2 sCen=cCen+disp;                                             // sample the plaque at the flowed cell centre
    vec4 pc=texture2D(uTex,sCen);
    float lum=dot(pc.rgb,vec3(0.299,0.587,0.114));

    // OUTER frame — bold RGB chromatic split, mostly horizontal ghosts, neon-lifted by the current
    vec2 cd=vec2(band-0.5+(q.x-0.5),0.0); cd.x/=uAspect;
    float cg=0.012+0.03*wake;
    vec3 chroma=vec3(texture2D(uTex,sCen-cd*cg*1.7).r,
                     texture2D(uTex,sCen).g,
                     texture2D(uTex,sCen+cd*cg*1.7).b);
    chroma*=(0.85+0.6*flow);

    // INNER field — hammered silver melting into light; sometimes resolving to a carbon-fibre weave
    float carbon=smoothstep(0.5,0.82,flow);
    float weave=step(mod(cId.x-cId.y,4.0),1.5);
    vec3 liquid=vec3(0.34+0.72*sheen+0.18*lum)*vec3(0.92,0.96,1.08);
    vec3 fibre=mix(vec3(0.05,0.055,0.075),vec3(0.32,0.34,0.40),weave)*(0.5+1.0*sheen);
    vec3 silver=mix(liquid,fibre,carbon);
    silver+=vec3(1.0,0.96,0.82)*smoothstep(0.72,1.0,sheen)*amt*0.55;  // bloom: blow out highlights to warm light

    vec3 pixRgb=mix(chroma,silver,inner);
    float gap=mix(1.0,pix,smoothstep(0.05,0.6,amt));                 // gaps only open where the cut runs hot
    float pixA=pc.a*gap;

    gl_FragColor=vec4(mix(solid.rgb,pixRgb,amt), mix(solid.a,pixA,amt));  // solid at rest -> flowing gapped pixels on hover
  }`;

  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { return null; } return s; };
  const vsO = sh(gl.VERTEX_SHADER, VS), fsO = sh(gl.FRAGMENT_SHADER, FS);
  if (!vsO || !fsO) { canvas.remove(); return; }
  const prog = gl.createProgram();
  gl.attachShader(prog, vsO); gl.attachShader(prog, fsO); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.remove(); return; }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  const uMouse = gl.getUniformLocation(prog, 'uMouse');
  const uTime = gl.getUniformLocation(prog, 'uTime');
  const uHover = gl.getUniformLocation(prog, 'uHover');
  const uAspect = gl.getUniformLocation(prog, 'uAspect');
  const uRes = gl.getUniformLocation(prog, 'uRes');

  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
  [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
   [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]
    .forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));

  let ready = false;
  const tImg = new Image();
  tImg.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tImg);
    ready = true;
    box.classList.add('fx-on');                      // canvas has the plaque now — hide the plain img
  };
  tImg.src = img.src;

  const resize = () => {
    const r = img.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(uAspect, r.width / r.height);
    gl.uniform2f(uRes, canvas.width, canvas.height);
  };
  resize();
  if (window.ResizeObserver) new ResizeObserver(resize).observe(img);
  else window.addEventListener('resize', resize, { passive: true });

  let mx = 0.5, my = 0.5, tmx = 0.5, tmy = 0.5, hov = 0, thov = 0;
  window.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    const u = (e.clientX - r.left) / r.width, v = 1 - (e.clientY - r.top) / r.height;
    const over = u > -0.06 && u < 1.06 && v > -0.06 && v < 1.06;
    if (over) { tmx = u; tmy = v; }
    thov = over ? 1 : 0;
  }, { passive: true });

  const t0 = performance.now();
  const draw = (now) => {
    mx += (tmx - mx) * 0.07; my += (tmy - my) * 0.07;   // slower, trailing pointer (calmer)
    const hr = thov > hov ? 0.06 : 0.025;                 // wake in deliberately, melt away slower
    hov += (thov - hov) * hr;
    if (ready) {
      gl.uniform2f(uMouse, mx, my);
      gl.uniform1f(uTime, (now - t0) / 1000);
      gl.uniform1f(uHover, hov);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}

/* the craft-sequence frames each name their own image via data-seq */
function setupSeqPhotos() {
  document.querySelectorAll('.seq-frame[data-seq]').forEach((frame) => {
    const name = frame.dataset.seq;
    (function tryExt(k) {
      if (k >= EXTS.length) return;      // none → the 汉字 mark stands in
      const probe = new Image();
      probe.onload = () => frame.insertBefore(probe, frame.firstChild);
      probe.onerror = () => tryExt(k + 1);
      probe.src = `/images/${name}.${EXTS[k]}`;
    })(0);
  });
}

function setupPhotos() {
  // Every photo slot names its asset explicitly. This avoids index drift and prevents
  // old demo stand-ins from silently returning when tiles are reordered.
  document.querySelectorAll('#strip .ph, .ph-sm').forEach((el, i) => {
    const name = el.dataset.photo;
    if (!name) return;
    const fit = el.dataset.fit || 'cover';   // the plaque is a graphic → contain
    const place = (node) => {
      node.style.cssText =
        `position:absolute;inset:0;width:100%;height:100%;object-fit:${fit};z-index:2`;
      el.appendChild(node);   // INSIDE the positioned placeholder → inset:0 fills the slot,
                              // not the whole section (.house has no position of its own)
    };

    if (/\.(mp4|webm)$/i.test(name)) {
      const v = document.createElement('video');
      v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true;
      v.setAttribute('playsinline', '');
      v.onerror = () => v.remove();
      v.src = '/images/' + name;
      place(v);
      return;
    }

    // probe the extensions in order; the first that decodes wins
    (function tryExt(k) {
      if (k >= EXTS.length) return;          // none found → keep the placeholder
      const probe = new Image();
      probe.onload = () => {
        probe.alt = el.getAttribute('data-shot') || '';
        probe.loading = i > 1 ? 'lazy' : 'eager';
        probe.decoding = 'async';
        place(probe);
      };
      probe.onerror = () => tryExt(k + 1);
      probe.src = k < 0 ? el.dataset.full : `/images/${name}.${EXTS[k]}`;
    })(el.dataset.full ? -1 : 0);
  });
}

/* ---- the house switcher — pick a house, see its panel ----------------- */
function setupHouses() {
  const btns = [...document.querySelectorAll('[data-house]')];
  const panels = [...document.querySelectorAll('[data-house-panel]')];
  if (!btns.length || !panels.length) return;
  btns.forEach((b) => b.addEventListener('click', () => {
    const i = b.dataset.house;
    btns.forEach((o) => o.classList.toggle('active', o === b));
    panels.forEach((p) => { p.hidden = p.dataset.housePanel !== i; });
  }));
}

/* ---- the houses gallery — a horizontal-scroll rail (arrows for mouse, drag for
 * pointer, native swipe for touch/trackpad). Replaces the old tab/panel switcher. */
function setupHousesRail() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-rail]').forEach((rail) => {
    const wrap = rail.closest('.houses');
    const prev = wrap && wrap.querySelector('[data-rail-prev]');
    const next = wrap && wrap.querySelector('[data-rail-next]');
    const cards = [...rail.querySelectorAll('.house-card')];
    if (!cards.length) return;
    const taxi = document.getElementById('taxi-addr');
    const branches = ['qianmen', 'yongdingmen', 'fangzhuang'];
    const destinations = cards.map((card, i) => ({
      name: '都一处 ' + card.querySelector('.house-card__name').firstChild.textContent.trim(),
      address: (i === 2 ? '北京市丰台区' : '北京市东城区') + card.querySelector('.house-card__addr').textContent.trim(),
    }));
    const maxScroll = () => Math.max(0, rail.scrollWidth - rail.clientWidth);
    const clamp = v => Math.max(0, Math.min(maxScroll(), v));
    // The end cards stop at the rail edges, not one full card width apart.
    const stop = i => clamp(cards[i].offsetLeft - cards[0].offsetLeft +
      parseFloat(getComputedStyle(rail).paddingLeft) + (cards[i].offsetWidth - rail.clientWidth) / 2);
    const nearest = () => cards.reduce((best, _, i) =>
      Math.abs(stop(i) - rail.scrollLeft) < Math.abs(stop(best) - rail.scrollLeft) ? i : best, 0);
    let selected = -1;
    function select(i) {
      if (i === selected) return;
      selected = i;
      if (!taxi) return;
      document.getElementById('taxi-name').textContent = destinations[i].name;
      taxi.textContent = destinations[i].address;
      cards.forEach((card, j) => card.setAttribute('aria-current', String(j === i)));
      const url = new URL(location.href);
      if (i || url.searchParams.has('branch')) {
        url.searchParams.set('branch', branches[i]);
        history.replaceState(history.state, '', url);
      }
    }
    const update = () => {
      if (prev) prev.disabled = rail.scrollLeft <= 2;
      if (next) next.disabled = rail.scrollLeft >= maxScroll() - 2;
      if (maxScroll() > 2) select(nearest());
    };
    // a layered depth pass — the card nearest the rail's centre sits forward at full
    // opacity; the others scale down and recede, so scrolling reads as moving LAYERS
    const depth = () => {
      if (reduce) return;
      const r = rail.getBoundingClientRect(); const mid = r.left + r.width / 2;
      cards.forEach((c) => {
        const cr = c.getBoundingClientRect(); const cMid = cr.left + cr.width / 2;
        const d = Math.min(1, Math.abs(cMid - mid) / (r.width * 0.62));
        gsap.set(c, { scale: 1 - d * 0.04, opacity: 1 - d * 0.16, transformOrigin: '50% 60%' });
      });
    };
    // gsap-eased scroll to an exact target (arrows + drag-snap use this)
    const tweenTo = (target) => {
      target = clamp(target);
      if (reduce) { rail.scrollLeft = target; update(); return; }
      gsap.to(rail, { scrollLeft: target, duration: 0.72, ease: 'power3.inOut',
        onUpdate: () => { update(); depth(); } });
    };
    const snap = () => tweenTo(stop(nearest()));
    const shift = delta => {
      gsap.killTweensOf(rail);
      tweenTo(stop(Math.max(0, Math.min(cards.length - 1, nearest() + delta))));
    };
    prev?.addEventListener('click', () => shift(-1));
    next?.addEventListener('click', () => shift(1));
    cards.forEach((card, i) => {
      const choose = () => { select(i); tweenTo(stop(i)); };
      card.addEventListener('click', () => { if (!moved) choose(); });
      card.addEventListener('focusin', choose);
    });
    rail.addEventListener('scroll', () => { update(); depth(); }, { passive: true });
    // click-and-drag (mouse/pen) with an eased snap-to-card on release
    let down = false, sx = 0, sl = 0, moved = false;
    rail.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      down = true; moved = false; sx = e.clientX; sl = rail.scrollLeft; rail.classList.add('is-drag'); gsap.killTweensOf(rail);
    });
    rail.addEventListener('pointermove', (e) => {
      if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) moved = true; rail.scrollLeft = sl - dx; depth();
    });
    const endDrag = () => { if (!down) return; down = false; rail.classList.remove('is-drag'); snap(); };
    rail.addEventListener('pointerup', endDrag);
    rail.addEventListener('pointercancel', endDrag);
    rail.addEventListener('pointerleave', endDrag);
    // suppress the click on a direction link if the pointer was actually dragging
    rail.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    const initial = taxi ? branches.indexOf(new URLSearchParams(location.search).get('branch')) : -1;
    select(initial < 0 ? 0 : initial);
    const align = () => {
      rail.scrollTo({left: stop(selected), behavior: 'instant'});
      update();
      depth();
    };
    align();
    window.addEventListener('resize', align, { passive: true });
  });
}

/* ---- cookie notice — shown once, then remembered in localStorage ------- */
function setupCookies() {
  let seen; try { seen = localStorage.getItem('duyichu_cookies'); } catch (e) { return; }
  if (seen) return;
  const bar = document.createElement('div');
  bar.className = 'cookie-notice'; bar.setAttribute('role', 'dialog'); bar.setAttribute('aria-label', tstr('ck.title','Cookie notice'));
  bar.innerHTML =
    '<p class="ck-title" data-i18n="ck.title">Cookies</p>' +
    '<p class="ck-text"><span data-i18n="ck.text">We keep a few essential cookies to remember your language and your gift bag. None are used for advertising, and nothing is shared with third parties for tracking.</span> <a class="ck-more" href="/cookies.html" data-i18n="ck.more">Cookie policy →</a></p>' +
    '<div class="ck-btns">' +
      '<button type="button" class="ck-btn ck-btn--ghost" data-ck="essential" data-i18n="ck.essential">Essential only</button>' +
      '<button type="button" class="ck-btn ck-btn--solid" data-ck="all" data-i18n="ck.accept">Accept all</button>' +
    '</div>';
  document.body.appendChild(bar);
  const dismiss = (choice) => {
    try { localStorage.setItem('duyichu_cookies', choice); } catch (e) { /* private mode */ }
    bar.classList.remove('on'); setTimeout(() => bar.remove(), 450);
  };
  bar.querySelectorAll('[data-ck]').forEach((b) => b.addEventListener('click', () => dismiss(b.dataset.ck)));
  if (typeof applyLang === 'function') { try { applyLang((document.documentElement.lang || 'en').split('-')[0]); } catch (e) { /* keep en */ } }
  setTimeout(() => bar.classList.add('on'), 700);
}

/* ---- taxi-card copy ---------------------------------------------------- */
function setupChrome() {
  const copyBtn = document.getElementById('taxi-copy');
  const addr = document.getElementById('taxi-addr');
  if (copyBtn && addr) {
    const original = copyBtn.textContent;
    copyBtn.addEventListener('click', () => {
      const text = document.getElementById('taxi-name').textContent + ', ' + addr.textContent.trim();
      const fallback = () => window.prompt(original, text);
      if (!navigator.clipboard) return fallback();
      navigator.clipboard.writeText(text).then(() => {
        const cl = document.documentElement.lang || 'en';
        copyBtn.textContent = (T['v.taxi.copied'] && (T['v.taxi.copied'][cl] || T['v.taxi.copied'].en)) || 'Copied ✓';
        setTimeout(() => { copyBtn.textContent = original; }, 1800);
      }).catch(fallback);
    });
  }
}

/* ---- reservation request → email/copy confirmation (no backend) -------- */
function setupReservation() {
  const form = document.getElementById('reservation-form');
  if (!form) return;                       // only present on the Visit page
  const EMAIL = 'reservations@duyichu.com';
  const confirmBox = document.getElementById('r-confirm');
  const details = document.getElementById('rc-details');
  const emailBtn = document.getElementById('rc-email');
  const copyBtn = document.getElementById('rc-copy');
  const tr = (k) => { const r = T[k] || {}; const l = document.documentElement.lang.split('-')[0] || 'en'; return r[l] != null ? r[l] : (r.en != null ? r.en : k); };
  // One-use handoff only on a language change, never in the URL or localStorage.
  const key = 'duyichu_reservation_handoff';
  const fields = ['name','phone','date','time','guests','room','notes'];
  let resumeReview = false;
  try {
    const raw = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
    const draft = JSON.parse(raw);
    if (draft?.path === location.pathname.replace(/\.html$/, '') && draft.until > Date.now()) {
      for (const name of fields) form.elements.namedItem(name).value = draft.values[name];
      resumeReview = draft.review;
    }
  } catch {}
  window.addEventListener('duyichu:language-change', event => {
    const values = Object.fromEntries(fields.map(name => [name, form.elements.namedItem(name).value]));
    const draft = { values, path:event.detail.replace(/\.html$/, ''), review:form.hidden, until:Date.now()+60000 };
    try { sessionStorage.setItem(key, JSON.stringify(draft)); } catch {}
  });
  let lastText = '';
  const dateField = form.elements.namedItem('date');
  const timeField = form.elements.namedItem('time');
  // Reservations use the restaurant's clock, even when a visitor is abroad.
  const beijing = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  function refreshLimits() {
    const parts = Object.fromEntries(beijing.formatToParts(new Date()).map(p => [p.type, p.value]));
    dateField.min = [parts.year, parts.month, parts.day].join('-');
    const now = parts.hour + ':' + parts.minute;
    if (now > timeField.max) {
      const tomorrow = new Date(dateField.min + 'T00:00:00Z');
      tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
      dateField.min = tomorrow.toISOString().slice(0, 10);
    }
    timeField.min = dateField.value === dateField.min && now > '10:00' && now <= timeField.max ? now : '10:00';
  }
  const contact = form.elements.namedItem('phone');
  const validate = () => {
    contact.setCustomValidity(validContact(contact.value) ? '' : tr('contactError'));
    const name = form.elements.namedItem('name');
    if (!name.value.trim()) name.value = '';
  };
  contact.addEventListener('input', () => contact.setCustomValidity(''));
  refreshLimits();
  dateField.addEventListener('input', refreshLimits);
  form.addEventListener('focusin', refreshLimits);
  document.getElementById('rc-edit').addEventListener('click', () => {
    confirmBox.hidden = true;
    emailBtn.removeAttribute('href');
    form.hidden = false;
    form.elements.namedItem('name').focus();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    refreshLimits();
    validate();
    if (!form.reportValidity()) return;
    const f = new FormData(form);
    const val = (k) => (f.get(k) || '').toString().trim();
    const name = val('name'), phone = val('phone'), date = val('date'), time = val('time'),
          guests = val('guests'), room = val('room'), notes = val('notes');
    // bilingual, so the house reads it whatever the guest's language
    lastText = [
      '都一处 — Reservation Request / 预订申请',
      `Name 姓名: ${name}`, `Phone/Email 联系方式: ${phone}`,
      `Date 日期: ${date}`, `Time 时间: ${time}`,
      `Guests 人数: ${guests}`, `Seating 座位: ${room}`,
      notes ? `Requests 备注: ${notes}` : null,
    ].filter(Boolean).join('\n');
    const subject = encodeURIComponent(`Reservation — ${name} · ${guests} · ${date} ${time}`);
    if (emailBtn) emailBtn.href = `mailto:${EMAIL}?subject=${subject}&body=${encodeURIComponent(lastText)}`;
    if (details) details.textContent = Array.from(form.querySelectorAll('label[for]')).map(label => {
      const field = label.control;
      const value = field.selectedOptions ? field.selectedOptions[0].textContent : field.value.trim();
      return value ? label.textContent + ', ' + value : '';
    }).filter(Boolean).join('\n');
    form.hidden = true;
    confirmBox.hidden = false;
    confirmBox.focus({ preventScroll: true });
    confirmBox.scrollIntoView({ block: 'nearest' });
  });

  if (resumeReview) form.requestSubmit();
  if (copyBtn) copyBtn.addEventListener('click', () => {
    const restore = copyBtn.textContent;
    const done = () => { copyBtn.textContent = tr('v.book.copied'); setTimeout(() => { copyBtn.textContent = restore; }, 1800); };
    if (navigator.clipboard && lastText) navigator.clipboard.writeText(lastText).then(done).catch(() => window.prompt(restore, lastText));
    else window.prompt(restore, lastText);
  });
}

/* ---- lottie steam over the hero food ---------------------------------- */
function setupLottie() {
  const el = document.getElementById('hero-steam');
  if (!el) return;
  try {
    lottie.loadAnimation({ container: el, renderer: 'svg', loop: true, autoplay: true, path: '/lottie/steam.json' });
  } catch (e) { /* steam is a garnish; never let it break the page */ }
}

/* ---- loading screen — steam rises while the house wakes --------------- */
function setupLoader() {
  const loader = document.getElementById('loader');
  if (!loader) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const steam = document.getElementById('loader-steam');
  if (steam && !reduce) {
    try { lottie.loadAnimation({ container: steam, renderer: 'svg', loop: true, autoplay: true, path: '/lottie/steam.json' }); } catch (e) { /* ignore */ }
  }
  const hide = () => { loader.classList.add('loaded'); setTimeout(() => { loader.style.display = 'none'; }, 520); };
  const start = (performance && performance.now) ? performance.now() : Date.now();
  const finish = () => {
    const now = (performance && performance.now) ? performance.now() : Date.now();
    setTimeout(hide, Math.max(0, 200 - (now - start)));   // brief brand beat, then reveal fast (~<0.5s)
  };
  if (document.readyState === 'complete') finish();
  else window.addEventListener('load', finish, { once: true });
}

/* ---- custom cursor — a living gilt ember that follows the pointer ------ */
function setupCursor() {
  const cur = document.getElementById('cursor');
  if (!cur || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (cur.dataset.cursorReady) return;   // gsap.matchMedia can re-invoke this; don't stack lotties/listeners
  cur.dataset.cursorReady = '1';
  try { lottie.loadAnimation({ container: cur, renderer: 'svg', loop: true, autoplay: true, path: '/lottie/cursor.json' }); } catch (e) { /* ignore */ }
  const xTo = gsap.quickTo(cur, 'x', { duration: 0.35, ease: 'power3' });
  const yTo = gsap.quickTo(cur, 'y', { duration: 0.35, ease: 'power3' });
  let shown = false;
  window.addEventListener('pointermove', (e) => {
    xTo(e.clientX); yTo(e.clientY);
    if (!shown) { shown = true; cur.classList.add('on'); }
  }, { passive: true });
  // the ember swells a little over anything interactive
  document.querySelectorAll('a, button, .dish, .gift, .house-card').forEach((el) => {
    el.addEventListener('pointerenter', () => gsap.to(cur, { scale: 1.7, duration: 0.3, overwrite: 'auto' }));
    el.addEventListener('pointerleave', () => gsap.to(cur, { scale: 1, duration: 0.3, overwrite: 'auto' }));
  });
}

/* ---- ambient shaomai scattered in the menu's negative space ------------
 * Desktop only (there's no margin on phones). A handful of the hand-drawn
 * shaomai drift softly in the wide side-margins, avoiding the centred panel —
 * ambient texture, never over the reading column. Respects reduced-motion (CSS). */
function setupMenuSprinkle() {
  const layer = document.getElementById('menu-sprinkle');
  if (!layer || layer.childElementCount || !matchMedia('(min-width: 960px)').matches) return;
  const FILLS = ['shrimp', 'crab', 'three', 'veg', 'lamb', 'pork'];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const N = 10;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = document.createElement('div'); stage.className = 'sprinkle-stage';
  layer.appendChild(stage);
  for (let i = 0; i < N; i++) {
    const left = i % 2 === 0;                               // alternate sides → balanced L/R
    const band = Math.floor(i / 2);                         // 5 vertical bands, spread down the page
    const size = Math.round(rnd(54, 100));
    const z = Math.round(rnd(-260, 90));                    // depth in the 3D stage
    const depth = (z + 260) / 350;                          // 0 far … 1 near
    const xvw = left ? rnd(2, 18) : rnd(80, 97) - (size / window.innerWidth) * 100;
    const item = document.createElement('div'); item.className = 'sprinkle-item';
    item.style.left = xvw.toFixed(2) + 'vw';
    item.style.top = (7 + band * 17 + rnd(-3, 8)).toFixed(2) + 'vh';
    item.style.setProperty('--z', z + 'px');
    const img = document.createElement('img');
    img.src = `/images/dish-${pick(FILLS)}.webp`; img.alt = ''; img.className = 'sprinkle-sm';
    img.style.width = size + 'px';
    img.style.opacity = (0.42 + depth * 0.5).toFixed(2);                        // far → fainter
    img.style.filter = `blur(${((1 - depth) * 1.7).toFixed(1)}px) drop-shadow(0 6px 14px rgba(0,0,0,.16))`;  // far → softer
    img.style.setProperty('--rot', rnd(-13, 13).toFixed(1) + 'deg');
    img.style.setProperty('--dur', rnd(6, 11).toFixed(1) + 's');
    img.style.setProperty('--spin', Math.round(rnd(20, 42)) + 'deg');
    img.style.animationDelay = rnd(-9, 0).toFixed(1) + 's';
    item.appendChild(img); stage.appendChild(item);
  }
  if (reduce) return;
  // cursor parallax — tilt the whole 3D stage; the depth-separated shaomai shift by their translateZ
  let raf = 0, nx = 0, ny = 0;
  const apply = () => { raf = 0; stage.style.transform = `rotateX(${(-ny * 9).toFixed(2)}deg) rotateY(${(nx * 12).toFixed(2)}deg)`; };
  window.addEventListener('pointermove', (e) => {
    nx = e.clientX / window.innerWidth - 0.5; ny = e.clientY / window.innerHeight - 0.5;
    if (!raf) raf = requestAnimationFrame(apply);
  }, { passive: true });
}

/* ---- wait for real layout before measuring ----------------------------
 * The strips build before the stylesheet's <link> has applied, so --col is
 * still unresolved; the vw-sized tiles measure 0, the width reduce() sums to
 * 0, the early return bails, and the duplicate set that seams the loop is
 * never created (the strip shows one set, the wrap-around jumps). This polls
 * across a few animation frames until `el` actually has width, then runs cb.
 * It gives up after `tries` frames and runs cb anyway — cb's own zero-width
 * guard then bails cleanly — so a genuinely empty element can't spin forever.
 * Returns a canceller for teardown / rebuilds. */
function whenMeasurable(el, cb, tries = 30) {
  let id = 0;
  const tick = (n) => {
    if (!el || el.getBoundingClientRect().width > 0 || n <= 0) { cb(); return; }
    id = requestAnimationFrame(() => tick(n - 1));
  };
  tick(tries);
  return () => cancelAnimationFrame(id);
}

/* ---- the counter-drift band — a second strip running the other way ----
 * Layered movement: the hero drifts left, this drifts right, so the page
 * never reads as one conveyor belt. */
function startBands() {
  const stops = [];
  document.querySelectorAll('.band .strip').forEach((strip) => {
    if (!strip.children.length) return;
    const originals = [...strip.children];
    // measure a real tile, not the flex strip (which spans the viewport regardless)
    const cancel = whenMeasurable(strip.firstElementChild, () => {
      const setWidth = originals.reduce((s, t) => s + t.getBoundingClientRect().width, 0);
      if (!setWidth) return;
      originals.forEach((t) => {
        const c = t.cloneNode(true);
        c.setAttribute('aria-hidden', 'true');
        strip.appendChild(c);
      });
      // start shifted left by one set, then travel right — the opposite direction
      gsap.set(strip, { x: -setWidth });
      const tw = gsap.to(strip, { x: 0, duration: setWidth / 34, ease: 'none', repeat: -1 });
      stops.push(() => tw.kill());
    });
    stops.push(cancel);   // cancels a still-pending poll if we tear down early
  });
  return () => stops.forEach((fn) => fn());
}

/* ---- the craft sequence — the making plays out as you scroll ----------
 * The frames cross-fade under a scrubbed ScrollTrigger, so the visitor's own
 * scrolling drives the process rather than watching a loop. */
function setupSequence() {
  const seq = document.querySelector('.seq');
  if (!seq) return;
  const frames = [...seq.querySelectorAll('.seq-frame')];
  const bar = seq.querySelector('.seq-progress');
  if (frames.length < 2) return;

  const tl = gsap.timeline({
    scrollTrigger: { trigger: seq, start: 'top 80%', end: 'bottom 30%', scrub: 0.8 },
  });
  frames.forEach((f, i) => {
    if (i === 0) return;
    tl.to(frames[i - 1], { autoAlpha: 0, duration: 1 }, i - 1)
      .to(f, { autoAlpha: 1, duration: 1 }, i - 1);
  });
  if (bar) {
    gsap.to(bar, {
      width: '100%', ease: 'none',
      scrollTrigger: { trigger: seq, start: 'top 80%', end: 'bottom 30%', scrub: 0.8 },
    });
  }
}

/* ---- the numbers count up as they arrive ------------------------------ */
function setupCounters() {
  document.querySelectorAll('[data-count]').forEach((el) => {
    const target = parseFloat(el.dataset.count);
    const obj = { v: 0 };
    gsap.to(obj, {
      v: target, duration: 1.8, ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      onUpdate: () => { el.textContent = Math.round(obj.v).toString(); },
    });
  });
}

/* ---- extra lottie steam drifting over the dark sections --------------- */
function setupSteamAccents() {
  document.querySelectorAll('.steam-accent').forEach((el, i) => {
    try {
      const anim = lottie.loadAnimation({
        container: el, renderer: 'svg', loop: true, autoplay: true, path: '/lottie/steam.json',
      });
      anim.setSpeed(0.55 + i * 0.12);   // each wisp on its own clock
    } catch (e) { /* a garnish — never break the page */ }
  });
}

/* ---- the full motion layer (motion-allowed only) ---------------------- */
function setupMotion() {
  // the homepage runs as a scroll-hijacked "film" (Miu Miu) — no smooth scroll there
  const isFilm = document.body.classList.contains('film-home');
  let lenis = null, raf = null;
  if (!isFilm) {
    // weighted smooth scroll, driven by the single gsap ticker
    lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    window.__lenis = lenis;   // exposed so page scripts (e.g. shaomai3d's clip-to-centre) can drive smooth scroll
    raf = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    // smooth-scroll to in-page anchors
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href');
        const target = id.length > 1 && document.querySelector(id);
        if (target) {
          e.preventDefault();
          const margin = parseFloat(getComputedStyle(target).getPropertyValue('--anchor-offset'));
          lenis.scrollTo(target, { offset: -(margin || 70) });
        }
      });
    });
  }

  // the wordmark resolves character by character over the mosaic
  const heroHan = document.querySelector('.mosaic-mark .han');
  if (heroHan) {
    const split = new SplitText(heroHan, { type: 'chars' });
    gsap.from(split.chars, { yPercent: 120, autoAlpha: 0, duration: 1.15, ease: 'expo.out', stagger: 0.14, delay: 0.15 });
  }
  gsap.from('.mosaic-mark .sub', { autoAlpha: 0, y: 14, duration: 1, delay: 0.75 });
  gsap.from('.mosaic-cta .btn', { autoAlpha: 0, y: 20, duration: .9, stagger: .1, delay: .9, ease: 'power3.out' });

  // the wall fades up as one (a per-tile stagger would fight the drift)
  gsap.from('.strip', { autoAlpha: 0, duration: 1.4, ease: 'power2.out' });
  if (!isFilm) gsap.to('.mosaic-mark', {
    yPercent: -18, autoAlpha: 0, ease: 'none',
    scrollTrigger: { trigger: '#home', start: 'top top', end: 'bottom top', scrub: true },
  });
  const stopStrip = startFilmstrip();
  const stopBands = startBands();
  if (!isFilm) setupSequence();
  setupCounters();
  setupSteamAccents();

  if (isFilm) {
    setupFilm();          // the homepage advances scene by scene, reveals on enter
  } else {
    // everything else settles into place on arrival, in staggered groups
    ScrollTrigger.batch('.reveal', {
      start: 'top 88%',
      onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power2.out', stagger: 0.08, overwrite: true }),
    });
    // reveal anything already above the fold on load
    ScrollTrigger.refresh();

    // Deep links (e.g. /visit.html#reserve) arrive via a native hash-jump that the
    // batch above doesn't register as a scroll-enter, leaving the target section
    // stuck at autoAlpha:0. Reveal any .reveal that's on screen, and again after the
    // hash target is scrolled into place.
    const revealInView = () => document.querySelectorAll('.reveal').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.98 && r.bottom > 0) gsap.set(el, { autoAlpha: 1, y: 0 });
    });
    const revealSection = (id) => {
      const t = id && document.getElementById(id);
      if (!t) return;
      if (t.classList.contains('reveal')) gsap.set(t, { autoAlpha: 1, y: 0 });
      t.querySelectorAll('.reveal').forEach((el) => gsap.set(el, { autoAlpha: 1, y: 0 }));
    };
    revealInView();
    if (location.hash.length > 1) {
      revealSection(location.hash.slice(1));
      const target = document.getElementById(location.hash.slice(1));
      if (target) requestAnimationFrame(() => { target.scrollIntoView(); revealInView(); });
    }
    window.addEventListener('hashchange', () => revealSection(location.hash.slice(1)));
  }

  return () => { stopStrip(); stopBands(); if (raf) gsap.ticker.remove(raf); if (lenis) lenis.destroy(); };
}

/* ---- the homepage as a FILM — a scroll-hijacked deck of full-viewport scenes.
 * Each gesture advances ONE scene: the next slides up and COVERS the current (a
 * stack, never a cross-fade — after Miu Miu). A counter reads n / N; the header
 * inverts white↔black to the scene behind it. (setupMotion calls this on .film-home) */
/* the immersive intro video (#intro) plays muted-autoplay so the browser allows it;
 * give the viewer real controls — play/pause + mute/unmute — and keep any sound to
 * that scene (muted + paused whenever you scroll away, restored when you return). */
function wireIntroControls(video, scene) {
  if (!video || !scene) return null;
  // the 13 MB hero clip is lazy: its <source> carries data-src, not src, so nothing
  // downloads until the film scene is first reached — and never for reduced-motion or
  // Save-Data users (they keep the poster). An explicit tap on Play always opts in.
  const conn = navigator.connection || {};
  const gateOff = !!conn.saveData || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let loaded = false;
  const ensureLoaded = (force) => {
    if (loaded || (gateOff && !force)) return loaded;
    const src = video.querySelector('source[data-src]');
    if (src && !src.getAttribute('src')) { src.setAttribute('src', src.dataset.src); video.load(); }
    loaded = true;
    return true;
  };
  let userPaused = gateOff, userMuted = true;   // gated users start on the poster (Play to opt in)
  const IC = {
    pause: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="3.6" height="14" rx=".5"/><rect x="13.9" y="5" width="3.6" height="14" rx=".5"/></svg>',
    play:  '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10-6.5z"/></svg>',
    muted: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none"/><path d="M17.5 9.5l4 5M21.5 9.5l-4 5"/></svg>',
    sound: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none"/><path d="M16.5 8.8a4.5 4.5 0 0 1 0 6.4M19 6.4a8 8 0 0 1 0 11.2"/></svg>',
  };
  const wrap = document.createElement('div'); wrap.className = 'film-intro__controls';
  const playBtn = document.createElement('button'); playBtn.type = 'button'; playBtn.className = 'fivc-btn';
  const muteBtn = document.createElement('button'); muteBtn.type = 'button'; muteBtn.className = 'fivc-btn';
  const syncPlay = () => { playBtn.innerHTML = userPaused ? IC.play : IC.pause; playBtn.setAttribute('aria-label', userPaused ? tstr('nav.videoPlay', 'Play') : tstr('nav.videoPause', 'Pause')); };
  const syncMute = () => { muteBtn.innerHTML = userMuted ? IC.muted : IC.sound; muteBtn.setAttribute('aria-label', userMuted ? tstr('nav.videoUnmute', 'Unmute') : tstr('nav.videoMute', 'Mute')); };
  playBtn.addEventListener('click', () => { userPaused = !userPaused; if (userPaused) video.pause(); else { ensureLoaded(true); video.play().catch(() => {}); } syncPlay(); });
  muteBtn.addEventListener('click', () => { userMuted = !userMuted; video.muted = userMuted; if (!userPaused) video.play().catch(() => {}); syncMute(); });
  wrap.append(playBtn, muteBtn);
  scene.appendChild(wrap);
  syncPlay(); syncMute();
  return {
    activate() { video.muted = userMuted; if (!userPaused) { ensureLoaded(); video.play().catch(() => {}); } },
    deactivate() { video.pause(); video.muted = true; },   // no audio bleeding onto other scenes
  };
}

function setupFilm() {
  const main = document.querySelector('main');
  if (!main) return;
  const footer = document.querySelector('footer.footer');
  if (footer) main.appendChild(footer);                          // bring the footer into the deck as the finale
  const scenes = [...main.children].filter((el) => el.tagName === 'SECTION' || el.tagName === 'FOOTER');
  if (scenes.length < 2) return;

  main.classList.add('film-deck');
  scenes.forEach((s, i) => {
    s.classList.add('film-scene');
    s.inert = i !== 0;
    s.style.zIndex = String(i + 1);
    gsap.set(s, { yPercent: i === 0 ? 0 : 100 });
  });
  document.body.classList.add('film-on');

  // immersive intro video (#intro) — its own play/pause + mute/unmute controls
  const introVideo = main.querySelector('.film-intro__video');
  const introCtl = introVideo ? wireIntroControls(introVideo, introVideo.closest('section')) : null;

  const counter = document.createElement('div');
  counter.className = 'film-counter';
  counter.innerHTML = `<span class="film-cur">1</span><span class="film-sep">/</span><span>${scenes.length}</span>`;
  document.body.appendChild(counter);
  const curEl = counter.querySelector('.film-cur');

  // a thin scrubber that fills with progress through the deck (a filmic touch)
  const progress = document.createElement('div'); progress.className = 'film-progress';
  const pFill = document.createElement('span'); progress.appendChild(pFill);
  document.body.appendChild(progress);

  const revealScene = (s) => s.querySelectorAll('.reveal').forEach((el, i) =>
    gsap.to(el, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power2.out', delay: 0.12 + i * 0.06, overwrite: true }));
  const applyDark = (s) => document.body.classList.toggle('scene-light', s.dataset.dark === 'false');
  const applyImmersive = (s) => document.body.classList.toggle('film-immersive', s.dataset.immersive === 'true');

  let idx = 0, animating = false;
  const setProgress = () => { pFill.style.transform = `scaleX(${scenes.length > 1 ? idx / (scenes.length - 1) : 1})`; };
  // play the intro video (with the viewer's mute/pause choice) only while its scene is showing
  const syncIntro = () => { if (introCtl) (scenes[idx] && scenes[idx].id === 'intro' ? introCtl.activate() : introCtl.deactivate()); };
  revealScene(scenes[0]); applyDark(scenes[0]); applyImmersive(scenes[0]); setProgress(); syncIntro();

  const go = (t) => {
    t = Math.max(0, Math.min(scenes.length - 1, t));
    if (t === idx || animating) return;
    animating = true;
    const forward = t > idx;
    const moving = forward ? scenes.slice(idx + 1, t + 1) : scenes.slice(t + 1, idx + 1);
    gsap.to(moving, {
      yPercent: forward ? 0 : 100, duration: 0.6, ease: 'power3.inOut',
      onComplete: () => { animating = false; },
    });
    scenes[idx].inert = true;
    idx = t;
    scenes[idx].inert = false;
    curEl.textContent = String(idx + 1); setProgress();
    revealScene(scenes[idx]); applyDark(scenes[idx]); applyImmersive(scenes[idx]); syncIntro();
    if (scenes[idx].id === 'craft') playCraftSeq();
  };

  // Finish scrolling the active panel before moving to another chapter.
  const blocked = () => document.querySelector('dialog[open], .hd-searchov:not([hidden])') ||
    document.body.matches('.nav-menu-open,.cs-open,.cart-open');
  const room = (s, dy, top = s.scrollTop) => s.id !== "home" && s.id !== "intro" && (
    dy < 0 ? top > 1 : top + s.clientHeight < s.scrollHeight - 1);
  let lastScroll = 0;
  window.addEventListener('wheel', (e) => {
    if (blocked() || e.defaultPrevented || e.ctrlKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
    e.preventDefault();
    if (animating) return;
    const scene = scenes[idx];
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? scene.clientHeight : 1);
    const now = performance.now();
    if (room(scene, dy)) {
      scene.scrollTop += dy;
      lastScroll = now;
    } else if (Math.abs(dy) >= 6 && now - lastScroll > 180) {
      go(idx + Math.sign(dy));
      lastScroll = now + 540;
    }
  }, { passive: false });
  window.addEventListener('keydown', (e) => {
    if (blocked() || e.defaultPrevented || e.target.closest?.('input,select,textarea,[contenteditable]')) return;
    const dir = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (!dir || animating) return;
    e.preventDefault();
    const scene = scenes[idx];
    if (room(scene, dir)) scene.scrollTop += dir * (e.key.startsWith('Page') ? scene.clientHeight * .7 : 52);
    else go(idx + dir);
  });
  let start;
  window.addEventListener('touchstart', (e) => {
    start = !blocked() && e.touches.length === 1 ?
      { x: e.touches[0].clientX, y: e.touches[0].clientY, top: scenes[idx].scrollTop, idx } : null;
  }, { passive: true });
  window.addEventListener('touchcancel', () => { start = null; });
  window.addEventListener('touchend', (e) => {
    const from = start;
    start = null;
    if (!from || from.idx !== idx || blocked()) return;
    const dy = from.y - e.changedTouches[0].clientY;
    if (Math.abs(dy) > Math.max(44, Math.abs(from.x - e.changedTouches[0].clientX)) &&
        !room(scenes[idx], dy, from.top)) go(idx + Math.sign(dy));
  }, { passive: true });
  // in-page links + the scroll cue jump to a scene by id
  main.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const si = scenes.findIndex((s) => s.id === a.getAttribute('href').slice(1));
    if (si >= 0) { e.preventDefault(); go(si); }
  }));
  // the header plaque logo lives OUTSIDE <main>, so the loop above never caught it.
  // On the homepage the logo must always return to the first scene (the landing),
  // from wherever you are in the film — wire it explicitly.
  const homeLogo = document.querySelector('.header .logo');
  if (homeLogo) homeLogo.addEventListener('click', (e) => { e.preventDefault(); go(0); });
}

/* the craft frames scrub on scroll normally; in the film there's no scroll, so play
 * them as a gentle looping cross-fade once the craft scene is reached. */
function playCraftSeq() {
  if (window.__craftTL) return;
  const frames = [...document.querySelectorAll('#craft .seq-frame')];
  if (!frames.length) return;
  gsap.set(frames, { autoAlpha: 0 }); gsap.set(frames[0], { autoAlpha: 1 });
  const tl = gsap.timeline({ repeat: -1 });
  frames.forEach((f, i) => {
    tl.to(f, { autoAlpha: 1, duration: 0.6 }, i * 1.5);
    if (i < frames.length - 1) tl.to(f, { autoAlpha: 0, duration: 0.6 }, i * 1.5 + 1.05);
    else tl.to(f, { autoAlpha: 0, duration: 0.6 }, i * 1.5 + 1.05);   // loop back to first
  });
  window.__craftTL = tl;
}

/* ---- the home filmstrip — one continuous, effortless drift ------------
 * Not a stepping carousel: the track never stops and never jumps. The tiles
 * are duplicated once, then the whole track glides left at a CONSTANT speed
 * (ease 'none'); when it has travelled exactly the width of the original set
 * the tween repeats, and because the duplicate set is sitting in precisely
 * that position the reset is invisible. Constant velocity is what makes it
 * read as effortless rather than mechanical.
 * ------------------------------------------------------------------------ */
function startFilmstrip() {
  const strip = document.getElementById('strip');
  if (!strip || !strip.children.length) return () => {};
  const SPEED = 64;                       // px per second — unhurried but alive (50–100 is the marquee sweet spot)

  let tween = null;
  let cancelPoll = null;
  const build = () => {
    if (cancelPoll) { cancelPoll(); cancelPoll = null; }
    if (tween) { tween.kill(); tween = null; }
    strip.querySelectorAll('[data-clone]').forEach((n) => n.remove());
    gsap.set(strip, { x: 0 });

    // build() can run before the <link> stylesheet resolves --col, leaving the
    // vw-sized tiles at width 0; wait for real layout, then measure and clone.
    cancelPoll = whenMeasurable(strip.firstElementChild, () => {
      cancelPoll = null;
      const originals = [...strip.children];
      const setWidth = originals.reduce((sum, t) => sum + t.getBoundingClientRect().width, 0);
      if (!setWidth) return;

      // one duplicate set, so the wrap-around lands on identical pixels
      originals.forEach((t) => {
        const c = t.cloneNode(true);
        c.setAttribute('data-clone', '');
        c.setAttribute('aria-hidden', 'true');
        strip.appendChild(c);
        const v = c.querySelector('video');
        if (v) { v.muted = true; const p = v.play(); if (p) p.catch(() => {}); }
        // setupPhotos injects tile <img>s asynchronously, so a clone made before they
        // land is empty — give it its own image from data-photo (tile art is all .webp).
        const cph = c.querySelector('.ph');
        if (cph && cph.dataset.photo && !cph.querySelector('img')) {
          const im = new Image();
          im.onload = () => { im.style.cssText = `position:absolute;inset:0;width:100%;height:100%;object-fit:${cph.dataset.fit || 'cover'};z-index:2`; cph.appendChild(im); };
          im.src = cph.dataset.full || `/images/${cph.dataset.photo}.webp`;
        }
      });

      tween = gsap.to(strip, {
        x: -setWidth,
        duration: setWidth / SPEED,
        ease: 'none',
        repeat: -1,
      });
    });
  };

  build();
  // the tile widths are vw-based, so re-measure after a resize settles
  let rt;
  const onResize = () => { clearTimeout(rt); rt = setTimeout(build, 250); };
  window.addEventListener('resize', onResize, { passive: true });

  return () => {
    window.removeEventListener('resize', onResize);
    clearTimeout(rt);
    if (cancelPoll) { cancelPoll(); cancelPoll = null; }
    if (tween) tween.kill();
    strip.querySelectorAll('[data-clone]').forEach((n) => n.remove());
    gsap.set(strip, { x: 0 });
  };
}

let _siteInited = false;
/* Making shaomai page — a scroll-driven horizontal conveyor: pin the section and
 * scrub the belt of 8 making-photos left across the viewport as you scroll down.
 * No-JS / reduced-motion falls back to a native horizontal swipe (CSS overflow). */
function setupProcessConveyor() {
  const sec = document.querySelector('.pr-conveyor');
  if (!sec) return;
  const belt = sec.querySelector('.pr-belt');
  const fill = sec.querySelector('.pr-track-fill');
  if (!belt) return;
  document.body.classList.add('js-conv');
  const dist = () => Math.max(0, belt.scrollWidth - window.innerWidth);
  try {
    gsap.to(belt, {
      x: () => -dist(),
      ease: 'none',
      scrollTrigger: {
        trigger: sec,
        start: 'top top',
        end: () => '+=' + dist(),
        scrub: 0.6,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => { if (fill) fill.style.width = (self.progress * 100).toFixed(2) + '%'; },
      },
    });
  } catch (e) {
    document.body.classList.remove('js-conv');   // fall back to a native horizontal swipe
  }
}

export function initSite() {
  if (_siteInited) return;   // idempotent: a page that imports + calls twice won't duplicate menus/listeners
  _siteInited = true;
  document.documentElement.classList.add('js-ready');
  // real scrollbar width → --sbw, so the 12-col float grid doesn't overflow its padded
  // container by the scrollbar width (which wraps Heritage/footer columns on Windows/Linux).
  const setSBW = () => document.documentElement.style.setProperty('--sbw',
    (window.innerWidth - document.documentElement.clientWidth) + 'px');
  setSBW();
  window.addEventListener('resize', setSBW, { passive: true });
  setupLoader();
  setupPlaque();
  setupPhotos();
  setupSeqPhotos();
  setupLanguage();
  setupMobileNav();
  buildFooter();          // rebuild every page's footer (Miu Miu) BEFORE setupFilm folds it into the deck
  setupHouses();
  setupHousesRail();
  setupCookies();
  setupChrome();
  const returns = document.querySelector('.legal-body:not([hidden]) [data-returns]');
  if (returns) {
    returns.id = 'returns';
    const showReturns = () => {
      if (location.hash !== '#returns') return;
      returns.open = true;
      requestAnimationFrame(() => returns.scrollIntoView({block: 'center'}));
    };
    showReturns();
    window.addEventListener('hashchange', showReturns);
  }
  document.querySelectorAll('[data-dish-caption]').forEach(caption => {
    const dish = productBySlug(caption.dataset.dishCaption);
    caption.textContent = catalogText(dish.name);
  });
  mountCart();           // prebuild + predecode the hidden mini-bag before its first open
  setupReservation();
  setupMenuSprinkle();

  const mm = gsap.matchMedia();
  mm.add(
    { motion: '(prefers-reduced-motion: no-preference)', reduced: '(prefers-reduced-motion: reduce)' },
    (ctx) => {
      if (ctx.conditions.reduced) { gsap.set('.reveal', { autoAlpha: 1, y: 0 }); return; }
      try { setupLottie(); setupCursor(); const cleanup = setupMotion(); setupProcessConveyor(); return cleanup; }
      catch (e) { gsap.set('.reveal', { autoAlpha: 1, y: 0 }); } // never leave content stuck hidden
    }
  );
}
