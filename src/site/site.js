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

/* ---- mobile navigation — a hamburger + full-screen overlay ------------
 * The desktop nav-links hide below 960px; without this there was no way to
 * navigate on a phone. Built once from the current page's own nav (so the
 * links are correct per page) + Reserve + a language row. Runs on every page
 * (initSite), so the tabs are reachable at the top of each one. */
function setupMobileNav() {
  const header = document.querySelector('.header');
  const nav = header && header.querySelector('.nav-links');
  const end = header && header.querySelector('.col-3-end');
  if (!header || !nav || !end || document.querySelector('.nav-toggle')) return;

  const burger = document.createElement('button');
  burger.className = 'nav-toggle'; burger.type = 'button';
  burger.setAttribute('aria-label', 'Menu'); burger.setAttribute('aria-expanded', 'false');
  burger.innerHTML = '<span></span><span></span><span></span>';
  end.appendChild(burger);

  const overlay = document.createElement('div');
  overlay.className = 'nav-overlay'; overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true'); overlay.setAttribute('aria-label', 'Menu'); overlay.hidden = true;
  const inner = document.createElement('div'); inner.className = 'nav-overlay-inner';
  nav.querySelectorAll('a').forEach((a) => {
    const c = a.cloneNode(true); c.className = 'nav-ov-link'; inner.appendChild(c);
  });
  const reserve = end.querySelector('.btn-hot');
  if (reserve) { const c = reserve.cloneNode(true); c.className = 'nav-ov-link nav-ov-reserve'; inner.appendChild(c); }
  const langRow = document.createElement('div'); langRow.className = 'nav-ov-langs';
  LANGS.forEach((l) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = l.native;
    b.addEventListener('click', () => { applyLang(l.code); close(); });
    langRow.appendChild(b);
  });
  inner.appendChild(langRow);
  overlay.appendChild(inner);
  const x = document.createElement('button');
  x.className = 'nav-x'; x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.textContent = '✕';
  overlay.appendChild(x);
  document.body.appendChild(overlay);

  const open = () => { overlay.hidden = false; requestAnimationFrame(() => overlay.classList.add('on'));
    burger.setAttribute('aria-expanded', 'true'); document.documentElement.style.overflow = 'hidden'; };
  const close = () => { overlay.classList.remove('on'); burger.setAttribute('aria-expanded', 'false');
    document.documentElement.style.overflow = ''; setTimeout(() => { overlay.hidden = true; }, 420); };
  burger.addEventListener('click', open);
  x.addEventListener('click', close);
  overlay.addEventListener('click', (e) => { if (e.target.closest('.nav-ov-link')) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !overlay.hidden) close(); });
}

/* ---- real photos, injected in DOM order (graceful fallback) ------------
 * The .photo blocks appear in a fixed order; drop matching files into
 * /public/images/ and they replace the labeled placeholders. A missing file
 * removes its <img> and the designed placeholder shows through — so the layout
 * is never broken while photography is still being shot. */
const PHOTO_FILES = [
  // Base names only — the extension doesn't matter (see EXTS). Slots 3 and 7
  // are video. Anything missing simply keeps its labelled placeholder.
  // 1–8 · the home filmstrip
  'mosaic-steamer', 'mosaic-room', 'mosaic-steam.mp4', 'mosaic-folding',
  'mosaic-closeup', 'plaque', 'mosaic-hands.mp4', 'mosaic-craft',
  // 9–11 · the three houses
  'house-qianmen', 'house-yongdingmen', 'house-fangzhuang',
  // 12–15 · the gifts
  'gift-box', 'gift-frozen', 'gift-plaque', 'gift-tea',
];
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
      img.alt = '都一处 — the plaque named by the Qianlong Emperor';
      img.className = t.dataset.plaque;   // e.g. "plaque-img" / "plaque-hero"
      t.replaceChildren(img);
    });
    probe.onerror = () => tryNext(i + 1);
    probe.src = `/images/plaque.${exts[i]}`;
  };
  tryNext(0);
}

/* ---- the hero mark becomes a soft "window" under the cursor -----------
 * A feathered circle of the wordmark turns transparent and follows the pointer,
 * revealing the BRIGHT drifting wall behind. We mask the whole .mosaic-mark
 * (not just the plaque img), so the hole clears the plaque AND its dark scrim —
 * otherwise the reveal showed the scrim as a black blob. GSAP quick-follows the
 * position and eases the hole open/shut for a fluid, weighted (buttermax) feel.
 * Window-pointer driven (the mark is pointer-events:none); called only from the
 * motion path, and gated to fine pointers (touch/reduced-motion → solid mark). */
function setupHeroReveal() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const mark = document.querySelector('.mosaic-mark');
  if (!mark) return;
  const xTo = gsap.quickTo(mark, '--mx', { duration: 0.5, ease: 'power3' });
  const yTo = gsap.quickTo(mark, '--my', { duration: 0.5, ease: 'power3' });
  const plaque = () => mark.querySelector('.plaque-hero') || mark;
  let on = false, primed = false;
  window.addEventListener('pointermove', (e) => {
    const mr = mark.getBoundingClientRect();
    const p = plaque().getBoundingClientRect();
    if (!p.width) return;
    const pad = 32;   // open a little before the cursor reaches the plaque edge
    const inside = e.clientX >= p.left - pad && e.clientX <= p.right + pad
                && e.clientY >= p.top  - pad && e.clientY <= p.bottom + pad;
    if (inside) {
      const mx = e.clientX - mr.left, my = e.clientY - mr.top;
      if (!primed) { gsap.set(mark, { '--mx': mx, '--my': my }); primed = true; }  // open at the cursor, don't slide in from 0,0
      xTo(mx); yTo(my);
    }
    if (inside !== on) {
      on = inside;
      if (!inside) primed = false;
      gsap.to(mark, { '--pr': inside ? 1 : 0, duration: inside ? 0.55 : 0.4, ease: 'power2.out', overwrite: true });
    }
  }, { passive: true });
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
  // placeholders in DOM order: the 8 filmstrip tiles, then houses, then gifts.
  document.querySelectorAll('.tile .ph, .ph-sm').forEach((el, i) => {
    const name = PHOTO_FILES[i];
    if (!name) return;
    const fit = el.dataset.fit || 'cover';   // the plaque is a graphic → contain
    const place = (node) => {
      node.style.cssText =
        `position:absolute;inset:0;width:100%;height:100%;object-fit:${fit};z-index:2`;
      el.parentNode.insertBefore(node, el.nextSibling);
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
      probe.src = `/images/${name}.${EXTS[k]}`;
    })(0);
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

/* ---- the cursor-following dish image on the menu ----------------------
 * Hovering a menu row brings up that dish and tracks the pointer with an
 * eased lag. Image-led, so the menu is interactive without a word of copy. */
function setupHoverImage() {
  const box = document.getElementById('hover-img');
  const rows = [...document.querySelectorAll('.menu-row[data-img]')];
  if (!box || !rows.length || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  const xTo = gsap.quickTo(box, 'x', { duration: 0.5, ease: 'power3' });
  const yTo = gsap.quickTo(box, 'y', { duration: 0.5, ease: 'power3' });
  window.addEventListener('pointermove', (e) => {
    xTo(e.clientX + 26); yTo(e.clientY - 90);
  }, { passive: true });

  rows.forEach((row) => {
    row.addEventListener('pointerenter', () => {
      const name = row.dataset.img;
      box.replaceChildren();
      const mark = document.createElement('span');
      mark.className = 'mark';
      mark.textContent = row.dataset.mark || '';
      box.appendChild(mark);
      // use the photo if one exists for this dish; otherwise the mark stands in
      (function tryExt(k) {
        if (k >= EXTS.length) return;
        const probe = new Image();
        probe.onload = () => box.insertBefore(probe, box.firstChild);
        probe.onerror = () => tryExt(k + 1);
        probe.src = `/images/${name}.${EXTS[k]}`;
      })(0);
      gsap.to(box, { autoAlpha: 1, scale: 1, duration: 0.35, ease: 'power3.out', overwrite: 'auto' });
    });
    row.addEventListener('pointerleave', () => {
      gsap.to(box, { autoAlpha: 0, scale: 0.94, duration: 0.3, ease: 'power2.in', overwrite: 'auto' });
    });
  });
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

  // the wall fades up as one (a per-tile stagger would fight the drift)
  gsap.from('.strip', { autoAlpha: 0, duration: 1.4, ease: 'power2.out' });
  gsap.to('.mosaic-mark', {
    yPercent: -18, autoAlpha: 0, ease: 'none',
    scrollTrigger: { trigger: '#home', start: 'top top', end: 'bottom top', scrub: true },
  });
  const stopStrip = startFilmstrip();
  const stopBands = startBands();
  setupHoverImage();
  setupSequence();
  setupCounters();
  setupSteamAccents();
  setupHeroReveal();

  // everything else settles into place on arrival, in staggered groups
  ScrollTrigger.batch('.reveal', {
    start: 'top 88%',
    onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, overwrite: true }),
  });
  // reveal anything already above the fold on load
  ScrollTrigger.refresh();

  return () => { stopStrip(); stopBands(); gsap.ticker.remove(raf); lenis.destroy(); };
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
  const SPEED = 46;                       // px per second — slow and unhurried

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

export function initSite() {
  document.documentElement.classList.add('js-ready');
  setupLoader();
  setupPlaque();
  setupPhotos();
  setupSeqPhotos();
  setupLanguage();
  setupMobileNav();
  setupHouses();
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
