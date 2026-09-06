/**
 * The Lantern experience — GSAP orchestration.
 * ---------------------------------------------------------------------------
 * This module is the "brain" that drives the dumb LanternRoom renderer. It owns
 * three things:
 *
 *   1.  A smooth-scroll layer (Lenis) so the wheel feels weighted — heavy things
 *       move slowly (design-direction.md §6). Lenis eases the *scroll position*.
 *
 *   2.  ONE master timeline bound to a scrubbed ScrollTrigger. "Scroll is a
 *       camera, not a scrollbar" (experience-direction.md §3): the scrollbar's
 *       0→1 progress drives a continuous timeline that tweens the room's light
 *       and cross-dissolves the chapters. `scrub` eases the timeline's *catch-up*
 *       to the scroll — so between Lenis and scrub the motion is doubly smoothed
 *       and nothing ever snaps.
 *
 *   3.  A single render tick (gsap.ticker) that paints the room every frame,
 *       reading the scene values the timeline is currently tweening.
 *
 * gsap.matchMedia() splits motion vs prefers-reduced-motion: the reduced branch
 * lights the room once and leaves the chapters in readable, stacked flow.
 */

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { LanternRoom } from './room.js';
import { T, LANGS } from '../i18n.js';

gsap.registerPlugin(ScrollTrigger);

/* Anniversary tokens ({YEARS}=age since founding, {NOW}=year) that the shared
   translation table T interpolates. Kept in sync with i18n.js's FOUNDED=1738. */
const FOUNDED = 1738;
const fillTokens = (s) => {
  if (typeof s !== 'string' || s.indexOf('{') === -1) return s;
  const y = new Date().getFullYear();
  return s.replace(/\{YEARS\}/g, y - FOUNDED).replace(/\{NOW\}/g, y);
};

export function initLantern() {
  const canvas = document.getElementById('lantern-world');
  if (!canvas) return;

  const room = new LanternRoom(canvas, {
    reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
  });

  // Keep the backing store matched to the viewport. ScrollTrigger.refresh re-reads
  // any scroll distances that depend on element size after a resize.
  window.addEventListener('resize', () => { room.resize(); ScrollTrigger.refresh(); }, { passive: true });

  // The lantern leans a hair toward the pointer (normalised cursor).
  window.addEventListener('pointermove', (e) => {
    room.setCursor(e.clientX / window.innerWidth, e.clientY / window.innerHeight);
  }, { passive: true });

  // gsap.matchMedia registers BOTH branches and swaps automatically if the user
  // flips their reduced-motion setting; the returned cleanup fn tears the branch
  // down. This is the current (3.11+) replacement for ScrollTrigger.matchMedia.
  const mm = gsap.matchMedia();

  mm.add(
    { motion: '(prefers-reduced-motion: no-preference)', reduced: '(prefers-reduced-motion: reduce)' },
    (ctx) => {
      if (ctx.conditions.reduced) return buildReduced(room);
      return buildLive(room);
    }
  );

  // Chrome that must work in BOTH motion and reduced/no-JS-fallback modes:
  // the language switch and the persistent nav / taxi-card interactions.
  setupLanguage();
  setupChrome();
}

/* ---------------------------------------------------------------------------
 * Persistent chrome — the standing nav's scrolled state + the taxi-card copy.
 * Independent of GSAP so the practical essentials work even with motion off.
 * ------------------------------------------------------------------------- */
function setupChrome() {
  const nav = document.querySelector('.site-nav');
  if (nav) {
    const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
  // Copy the (Chinese) address for a taxi driver — a real foreign-guest aid.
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

/* ---------------------------------------------------------------------------
 * REDUCED MOTION — light the room once, leave the words still and readable.
 * No Lenis, no timeline, no rAF loop. We nudge the scene to a gently-lit
 * "within" state so the single frame still feels warm and inhabited, then draw
 * exactly one frame. The chapters stay in normal document flow (base CSS).
 * ------------------------------------------------------------------------- */
function buildReduced(room) {
  Object.assign(room.scene, { warmth: 0.72, depth: 0.6, ly: 0.38, pool: 0.7, vignette: 0.44 });
  room.draw(0);
  // A resize should re-light the single frame.
  const redraw = () => room.draw(0);
  window.addEventListener('resize', redraw, { passive: true });
  return () => window.removeEventListener('resize', redraw);
}

/* ---------------------------------------------------------------------------
 * LIVE — the full cinematic. Returns a cleanup fn (matchMedia calls it if the
 * media query stops matching), so every listener/instance we create is undone.
 * ------------------------------------------------------------------------- */
function buildLive(room) {
  // Switch the DOM into cinematic mode: the stage becomes a fixed, full-screen
  // layer whose chapters overlap and cross-fade (see experience.css .lantern-live).
  const html = document.documentElement;
  html.classList.add('lantern-live');

  // --- smooth scroll -----------------------------------------------------
  // duration 1.35 + a gentle exponential ease = a heavy, unhurried glide. This
  // is the "weighted motion" the brief asks for, felt in the wheel itself.
  const lenis = new Lenis({
    duration: 1.35,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });
  lenis.on('scroll', ScrollTrigger.update);
  const rafLenis = (time) => lenis.raf(time * 1000);   // gsap ticker time is in seconds
  gsap.ticker.add(rafLenis);
  gsap.ticker.lagSmoothing(0);

  // --- the render tick ---------------------------------------------------
  // One paint per frame, reading whatever the timeline has set on room.scene.
  const draw = (time) => room.draw(time);
  gsap.ticker.add(draw);

  // --- the master timeline ----------------------------------------------
  // Authored in "seam units": one seam ≈ 1.0 of timeline time. The scrubbed
  // ScrollTrigger stretches this whole timeline across the driver's scroll
  // length, so adding chapters later just means a longer timeline + taller
  // driver — the mapping stays automatic.
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '.lantern-driver',
      start: 'top top',
      end: 'bottom bottom',
      scrub: 1.1,          // ~1.1s for the camera to catch the scroll — soft, never 1:1
    },
  });

  buildActOne(tl, room);        // the cinematic descent, on the scrubbed timeline
  buildActTwoReveals();         // the opened house — content settles in as you arrive

  // Dev-only handles for eyes-on-screen verification (stripped from prod builds
  // by Vite's import.meta.env.DEV constant → dead-code eliminated).
  if (import.meta.env && import.meta.env.DEV) {
    window.__lenis = lenis;
    window.__lantern = { room, tl, ScrollTrigger };
    // __seek(p): land an EXACT static frame at timeline progress p (0..1) for
    // screenshot inspection. Sets scroll, syncs the trigger, then pins the
    // timeline playhead so the scrub ease doesn't blur the captured moment.
    window.__seek = (p) => {
      const st = tl.scrollTrigger;
      const y = st.start + (st.end - st.start) * p;
      lenis.scrollTo(y, { immediate: true, force: true });
      ScrollTrigger.update();
      tl.progress(p);
      room.draw(gsap.ticker.time);
      return p;
    };
  }

  // Fonts and layout settle asynchronously; refresh so start/end are measured
  // against the final metrics.
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => ScrollTrigger.refresh());

  // --- cleanup -----------------------------------------------------------
  return () => {
    tl.scrollTrigger && tl.scrollTrigger.kill();
    tl.kill();
    gsap.ticker.remove(rafLenis);
    gsap.ticker.remove(draw);
    lenis.destroy();
    html.classList.remove('lantern-live');
  };
}

/* ---------------------------------------------------------------------------
 * SEAM 1 · Threshold → Within
 * ---------------------------------------------------------------------------
 * The one seam we perfect first. Everything is placed on the SAME timeline so
 * the light, the framing, and the words move as one continuous transform:
 *
 *   · the room WARMS and the camera pushes gently in (scene tween, whole seam)
 *   · the name (chapter 1) rises and dissolves out EARLY
 *   · a held beat of near-dark in the middle — the breath between two rooms
 *   · the "within" words rise and resolve in LATE
 *
 * The early-out / late-in gap is deliberate: you are briefly in neither room,
 * only in the warming dark. That is what makes the boundary impossible to name.
 * ------------------------------------------------------------------------- */
function buildActOne(tl, room) {
  const hint = document.querySelector('.scroll-hint');
  const chThreshold = document.getElementById('ch-threshold');
  const chWithin = document.getElementById('ch-within');

  // Timeline runs 0 → 1.4 in "beat units": threshold(0) → within(~0.5) → the
  // room widens back out (~1.05–1.35) so Act II arrives into an open, empty,
  // still-warm room — never a cut.

  // Beat 1 · the camera warms and pushes IN toward the lantern (0 → 1.0).
  tl.to(room.scene, {
    warmth: 1, depth: 1, ly: 0.36, zoom: 1.06, pool: 1, vignette: 0.40,
    duration: 1,
  }, 0);
  // Beat 3 · the room OPENS again — pull back, lantern settles, shadow lifts —
  // the "widening" that becomes the invitation into the house (1.0 → 1.4).
  tl.to(room.scene, { zoom: 0.98, ly: 0.40, vignette: 0.30, duration: 0.4 }, 1.0);

  // the scroll hint exhales away as soon as we move
  if (hint) tl.to(hint, { autoAlpha: 0, duration: 0.08 }, 0);

  // the name leaves early — up and out, dissolving into the warming dark
  if (chThreshold) tl.to(chThreshold, { autoAlpha: 0, y: -30, duration: 0.34, ease: 'power1.in' }, 0.08);

  // "within" resolves late into the now-warm room…
  if (chWithin) {
    tl.fromTo(chWithin,
      { autoAlpha: 0, y: 30 },
      { autoAlpha: 1, y: 0, duration: 0.32, ease: 'power1.out' },
      0.50
    );
    // …then clears as the room widens, leaving an open room for the house below
    tl.to(chWithin, { autoAlpha: 0, y: -30, duration: 0.30, ease: 'power1.in' }, 1.05);
  }
}

/* ---------------------------------------------------------------------------
 * ACT II — the opened house. Each .reveal element settles into place as it
 * arrives (weighted, never a pop). One ScrollTrigger per element; `once` so it
 * plays a single time. Reduced-motion visitors get them already-placed (CSS).
 * ------------------------------------------------------------------------- */
function buildActTwoReveals() {
  gsap.utils.toArray('.house-scroll .reveal').forEach((el) => {
    gsap.to(el, {
      autoAlpha: 1, y: 0, duration: 1.0, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  });
}

/* ---------------------------------------------------------------------------
 * The 8-language switch. Self-contained: it drives the SAME translation table
 * (T) the rest of the site uses, swapping every [data-i18n] line — including
 * the allergen note and per-dish tags — so the safety information reads in all
 * eight languages. English = the in-page markup, captured on first apply.
 * ------------------------------------------------------------------------- */
const _origHTML = new WeakMap();
function applyLang(lang) {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    if (!_origHTML.has(el)) _origHTML.set(el, el.innerHTML);   // remember the English
    const row = T[el.dataset.i18n];
    const val = lang === 'en' ? null : (row && row[lang] != null ? row[lang] : null);
    el.innerHTML = val != null ? fillTokens(val) : _origHTML.get(el);
  });
  // translated attributes (aria-label / img alt) — same fallback discipline
  const attr = (sel, dsKey, attrName) => document.querySelectorAll(sel).forEach((el) => {
    const row = T[el.dataset[dsKey]];
    const val = row && (lang === 'en' ? row.en : (row[lang] != null ? row[lang] : row.en));
    if (val) el.setAttribute(attrName, fillTokens(val));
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

  // a small, calm dropdown of the eight languages
  const menu = document.createElement('div');
  menu.className = 'lang-menu';
  menu.setAttribute('role', 'menu');
  menu.hidden = true;
  menu.innerHTML = LANGS.map((l) =>
    `<button type="button" role="menuitem" data-lang="${l.code}">${l.native}` +
    `<span class="lm-label">${l.label || l.native}</span></button>`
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
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lang]');
    if (!b) return;
    applyLang(b.dataset.lang);
    close();
  });
  document.addEventListener('click', (e) => {
    if (!menu.hidden && !menu.contains(e.target) && e.target !== btn && !btn.contains(e.target)) close();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  // apply a stored preference (or the browser's) on load
  let start = 'en';
  try { start = localStorage.getItem('duyichu_lang') || 'en'; } catch (e) { /* ignore */ }
  if (!LANGS.some((l) => l.code === start)) start = 'en';
  applyLang(start);
}
