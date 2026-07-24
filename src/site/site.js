/**
 * 都一处 Duyichu — photo-forward site behavior.
 * -------------------------------------------------------------------------
 * Deliberately dependency-light (no GSAP / no smooth-scroll library): a
 * restaurant site must be fast and robust behind the Great Firewall. Three
 * jobs: the 8-language switch (driving the SAME shared `T` table so every line
 * — including the allergen note and tags — translates), gentle scroll reveals
 * via IntersectionObserver, and the practical chrome (taxi-card copy).
 */

import { T, LANGS } from '../i18n.js';

const FOUNDED = 1738;
const fillTokens = (s) => {
  if (typeof s !== 'string' || s.indexOf('{') === -1) return s;
  const y = new Date().getFullYear();
  return s.replace(/\{YEARS\}/g, y - FOUNDED).replace(/\{NOW\}/g, y);
};

/* ---- 8-language switch ------------------------------------------------- */
const _orig = new WeakMap();
function applyLang(lang) {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    if (!_orig.has(el)) _orig.set(el, el.innerHTML);              // remember English
    const row = T[el.dataset.i18n];
    const val = lang === 'en' ? null : (row && row[lang] != null ? row[lang] : null);
    el.innerHTML = val != null ? fillTokens(val) : _orig.get(el);
  });
  const attr = (sel, dsKey, name) => document.querySelectorAll(sel).forEach((el) => {
    const row = T[el.dataset[dsKey]];
    const val = row && (lang === 'en' ? row.en : (row[lang] != null ? row[lang] : row.en));
    if (val) el.setAttribute(name, fillTokens(val));
  });
  attr('[data-i18n-aria]', 'i18nAria', 'aria-label');
  attr('[data-i18n-alt]', 'i18nAlt', 'alt');
  document.documentElement.lang = lang;
  try { localStorage.setItem('duyichu_lang', lang); } catch (e) { /* private mode */ }
  const label = document.getElementById('lang-label');
  const meta = LANGS.find((l) => l.code === lang);
  if (label && meta) label.textContent = meta.native;
}

function setupLanguage() {
  const btn = document.getElementById('lang-btn');
  if (!btn) return;
  const menu = document.createElement('div');
  menu.className = 'lang-menu'; menu.setAttribute('role', 'menu'); menu.hidden = true;
  menu.innerHTML = LANGS.map((l) =>
    `<button type="button" role="menuitem" data-lang="${l.code}">${l.native}<span class="lm-label">${l.label || l.native}</span></button>`
  ).join('');
  document.body.appendChild(menu);

  const place = () => {
    const r = btn.getBoundingClientRect();
    menu.style.top = `${Math.round(r.bottom + 8)}px`;
    menu.style.right = `${Math.round(window.innerWidth - r.right)}px`;
  };
  const open = () => { place(); menu.hidden = false; btn.setAttribute('aria-expanded', 'true'); };
  const close = () => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  btn.addEventListener('click', () => (menu.hidden ? open() : close()));
  menu.addEventListener('click', (e) => { const b = e.target.closest('[data-lang]'); if (b) { applyLang(b.dataset.lang); close(); } });
  document.addEventListener('click', (e) => { if (!menu.hidden && !menu.contains(e.target) && !btn.contains(e.target)) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  let start = 'en';
  try { start = localStorage.getItem('duyichu_lang') || 'en'; } catch (e) { /* ignore */ }
  if (!LANGS.some((l) => l.code === start)) start = 'en';
  applyLang(start);
}

/* ---- gentle scroll reveals -------------------------------------------- */
function setupReveals() {
  document.documentElement.classList.add('js-ready');
  const els = document.querySelectorAll('.reveal');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) {
    els.forEach((e) => { e.style.opacity = '1'; e.style.transform = 'none'; });
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      // a small stagger by position within its group makes arrivals settle
      const sibs = el.parentElement ? [...el.parentElement.querySelectorAll(':scope > .reveal')] : [el];
      const delay = Math.min(sibs.indexOf(el), 6) * 70;
      el.style.transition = `opacity .8s ease ${delay}ms, transform .9s cubic-bezier(.2,.6,.2,1) ${delay}ms`;
      el.style.opacity = '1';
      el.style.transform = 'none';
      io.unobserve(el);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -7% 0px' });
  els.forEach((e) => io.observe(e));
}

/* ---- practical chrome — the taxi-card copy ---------------------------- */
function setupChrome() {
  const copyBtn = document.getElementById('taxi-copy');
  const addr = document.getElementById('taxi-addr');
  if (copyBtn && addr && navigator.clipboard) {
    const original = copyBtn.textContent;
    copyBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(addr.textContent.trim()).then(() => {
        copyBtn.textContent = 'Copied ✓';
        setTimeout(() => { copyBtn.textContent = original; }, 1800);
      }).catch(() => {});
    });
  }
}

export function initSite() {
  setupLanguage();
  setupReveals();
  setupChrome();
}
