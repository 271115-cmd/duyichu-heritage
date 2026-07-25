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
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    if (!_orig.has(el)) _orig.set(el, el.innerHTML);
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
  ScrollTrigger.refresh();   // text length changed → re-measure trigger points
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
  const place = () => { const r = btn.getBoundingClientRect(); menu.style.top = `${Math.round(r.bottom + 8)}px`; menu.style.right = `${Math.round(window.innerWidth - r.right)}px`; };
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

/* ---- real photos, injected in DOM order (graceful fallback) ------------
 * The .photo blocks appear in a fixed order; drop matching files into
 * /public/images/ and they replace the labeled placeholders. A missing file
 * removes its <img> and the designed placeholder shows through — so the layout
 * is never broken while photography is still being shot. */
const PHOTO_FILES = [
  // 1–8 · the home mosaic (tiles 3 and 7 are VIDEO slots — see VIDEO_SLOTS)
  'mosaic-steamer.jpg', 'mosaic-room.jpg', 'mosaic-steam.mp4', 'mosaic-folding.jpg',
  'mosaic-closeup.jpg', 'mosaic-plaque.jpg', 'mosaic-hands.mp4', 'mosaic-storefront.jpg',
  // 9–11 · the three houses
  'house-qianmen.jpg', 'house-yongdingmen.jpg', 'house-fangzhuang.jpg',
  // 12–15 · the gifts
  'gift-box.jpg', 'gift-frozen.jpg', 'gift-plaque.jpg', 'gift-tea.jpg',
];

function setupPhotos() {
  // placeholders in DOM order: the 8 mosaic tiles, then houses, then gifts.
  const slots = document.querySelectorAll('.tile .ph, .ph-sm');
  slots.forEach((el, i) => {
    const file = PHOTO_FILES[i];
    if (!file) return;
    const isVideo = /\.(mp4|webm)$/i.test(file);
    const node = isVideo ? document.createElement('video') : new Image();
    if (isVideo) {
      node.muted = true; node.loop = true; node.autoplay = true;
      node.playsInline = true; node.setAttribute('playsinline', '');
      node.onerror = () => node.remove();
    } else {
      node.alt = el.getAttribute('data-shot') || '';
      node.loading = i > 1 ? 'lazy' : 'eager';
      node.decoding = 'async';
      node.onerror = () => node.remove();   // fall back to the labelled placeholder
    }
    node.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:2';
    node.src = '/images/' + file;
    el.parentNode.insertBefore(node, el.nextSibling);
  });
}

/* ---- taxi-card copy ---------------------------------------------------- */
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
  const hide = () => { loader.classList.add('loaded'); setTimeout(() => { loader.style.display = 'none'; }, 900); };
  const start = (performance && performance.now) ? performance.now() : Date.now();
  const finish = () => {
    const now = (performance && performance.now) ? performance.now() : Date.now();
    setTimeout(hide, Math.max(0, 650 - (now - start)));   // show at least ~0.65s
  };
  if (document.readyState === 'complete') finish();
  else window.addEventListener('load', finish, { once: true });
}

/* ---- custom cursor — a living gilt ember that follows the pointer ------ */
function setupCursor() {
  const cur = document.getElementById('cursor');
  if (!cur || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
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

/* ---- the full motion layer (motion-allowed only) ---------------------- */
function setupMotion() {
  // weighted smooth scroll, driven by the single gsap ticker
  const lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  const raf = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);
  // smooth-scroll to in-page anchors
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      const target = id.length > 1 && document.querySelector(id);
      if (target) { e.preventDefault(); lenis.scrollTo(target, { offset: -70 }); }
    });
  });

  // the wordmark resolves character by character over the mosaic
  const heroHan = document.querySelector('.mosaic-mark .han');
  if (heroHan) {
    const split = new SplitText(heroHan, { type: 'chars' });
    gsap.from(split.chars, { yPercent: 120, autoAlpha: 0, duration: 1.15, ease: 'expo.out', stagger: 0.14, delay: 0.15 });
  }
  gsap.from('.mosaic-mark .sub', { autoAlpha: 0, y: 14, duration: 1, delay: 0.75 });
  gsap.from('.mosaic-cta .btn', { autoAlpha: 0, y: 20, duration: .9, stagger: .1, delay: .9, ease: 'power3.out' });

  gsap.from('.tile', { autoAlpha: 0, scale: 1.05, duration: 1.1, stagger: 0.07, ease: 'power3.out' });
  gsap.to('.mosaic-mark', {
    yPercent: -18, autoAlpha: 0, ease: 'none',
    scrollTrigger: { trigger: '#home', start: 'top top', end: 'bottom top', scrub: true },
  });
  const stopStrip = startFilmstrip();

  // everything else settles into place on arrival, in staggered groups
  ScrollTrigger.batch('.reveal', {
    start: 'top 88%',
    onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, overwrite: true }),
  });
  // reveal anything already above the fold on load
  ScrollTrigger.refresh();

  return () => { stopStrip(); gsap.ticker.remove(raf); lenis.destroy(); };
}

/* ---- the home filmstrip — auto-cycling, one tile at a time ------------
 * Two tiles are on screen at once (5 + 7 columns = exactly the viewport).
 * Every ADVANCE_EVERY seconds the strip glides left by the width of the
 * leading tile, which is then moved to the end and the offset reset — an
 * endless loop with no jump. Because it advances ONE tile, the pairing keeps
 * flipping 5/7 → 7/5, so the rhythm never settles. Automatic only: no arrows,
 * no swipe, and it does not pause on hover.
 * ------------------------------------------------------------------------ */
function startFilmstrip() {
  const strip = document.getElementById('strip');
  if (!strip || strip.children.length < 2) return () => {};
  const ADVANCE_EVERY = 3000;   // ms between advances
  const GLIDE = 1.15;           // seconds of travel

  let gliding = false;
  const advance = () => {
    if (gliding || document.hidden) return;
    const lead = strip.firstElementChild;
    if (!lead) return;
    gliding = true;
    gsap.to(strip, {
      x: -lead.getBoundingClientRect().width,
      duration: GLIDE,
      ease: 'power2.inOut',
      onComplete: () => {
        strip.appendChild(lead);      // the leading tile rejoins at the end
        gsap.set(strip, { x: 0 });    // …and the offset resets — no visible jump
        gliding = false;
      },
    });
  };

  const id = setInterval(advance, ADVANCE_EVERY);
  return () => { clearInterval(id); gsap.killTweensOf(strip); gsap.set(strip, { x: 0 }); };
}

export function initSite() {
  document.documentElement.classList.add('js-ready');
  setupLoader();
  setupPhotos();
  setupLanguage();
  setupChrome();

  const mm = gsap.matchMedia();
  mm.add(
    { motion: '(prefers-reduced-motion: no-preference)', reduced: '(prefers-reduced-motion: reduce)' },
    (ctx) => {
      if (ctx.conditions.reduced) { gsap.set('.reveal', { autoAlpha: 1, y: 0 }); return; }
      setupLottie();
      setupCursor();
      return setupMotion();
    }
  );
}
