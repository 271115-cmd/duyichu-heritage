/* ============================================================
   dossier.js — 都一处「案」motion system (no 3D)
   ------------------------------------------------------------
   Lenis smooth scroll + GSAP ScrollTrigger, on one clock:
     · per-section cinematic transition  → fade + blur + rise (staggered)
     · the 案卷 reel  → pinned, horizontal, scroll-scrubbed, snapped
     · parallax       → the giant era numerals drift slower than the page
     · declassify     → redaction bars wipe + the 都 seal stamps in on enter
     · exhibit index  → tracks the file you're reading
   Reduced-motion (or any load failure) → everything static, readable,
   and the reel becomes a native horizontal snap scroller.
   ============================================================ */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
const exhibits = [...document.querySelectorAll('.exhibit')];

// failsafe: show all content + neutralise motion (used for reduced-motion and on error)
function goStatic() {
  root.classList.add('no-motion');
  document.querySelector('.reel')?.classList.add('reel--static');
  exhibits.forEach((ex) => ex.classList.add('is-declassified'));
}

if (reduce) {
  goStatic();
} else {
  try {
    gsap.registerPlugin(ScrollTrigger);

    // ── Lenis smooth scroll, driven by GSAP's ticker (a single clock) ──
    const lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);

    // index anchors → eased glide, not a hard jump
    document.querySelectorAll('.index a').forEach((a) => {
      a.addEventListener('click', (e) => {
        const t = document.getElementById(a.getAttribute('href').slice(1));
        if (t) { e.preventDefault(); lenis.scrollTo(t, { offset: -64 }); }
      });
    });

    // ── per-section cinematic transition: fade + blur + rise, staggered ──
    gsap.utils.toArray('section').forEach((sec) => {
      if (sec.classList.contains('reel')) return;          // the reel moves horizontally instead
      const items = sec.querySelectorAll('.reveal');
      if (!items.length) return;
      gsap.fromTo(items,
        { autoAlpha: 0, y: 30, filter: 'blur(7px)' },
        { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.95, ease: 'power2.out', stagger: 0.09,
          scrollTrigger: { trigger: sec, start: 'top 80%' } });
    });

    // ── parallax: the giant era numerals drift slower than the page ──
    gsap.utils.toArray('.ex-no').forEach((el) => {
      gsap.fromTo(el, { yPercent: -16 }, { yPercent: 16, ease: 'none',
        scrollTrigger: { trigger: el.closest('.exhibit'), start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    // ── declassify each exhibit as it reaches centre (redaction wipe + seal stamp) ──
    exhibits.forEach((ex) => {
      ScrollTrigger.create({ trigger: ex, start: 'top 62%', onEnter: () => ex.classList.add('is-declassified') });
    });

    // ── the 案卷 reel — pin + horizontal scrub + snap (the "shorts-style" strip) ──
    const reel = document.querySelector('.reel');
    const track = document.querySelector('.reel-track');
    if (reel && track) {
      const n = track.children.length;
      const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
      gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: {
          trigger: reel, start: 'top top', end: () => '+=' + dist(),
          pin: true, scrub: 0.8, invalidateOnRefresh: true,
          snap: n > 1 ? { snapTo: 1 / (n - 1), duration: 0.25, ease: 'power1.inOut' } : false,
        },
      });
    }

    ScrollTrigger.refresh();
  } catch (err) {
    console.warn('[dossier] motion init failed, falling back to static:', err);
    goStatic();
  }
}

// ── exhibit index: highlight the file you're reading (runs in every mode) ──
const links = new Map([...document.querySelectorAll('.index a')].map((a) => [a.getAttribute('href').slice(1), a]));
const activeIO = new IntersectionObserver((entries) => {
  for (const e of entries) {
    const a = links.get(e.target.id);
    if (a && e.isIntersecting) { links.forEach((l) => l.classList.remove('active')); a.classList.add('active'); }
  }
}, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
exhibits.forEach((ex) => activeIO.observe(ex));

// ── cover gate — the sealed folder lifts on "Open file" or the first scroll ──
const cover = document.getElementById('cover');
if (cover) {
  document.body.classList.add('locked');
  let opened = false;
  const open = () => {
    if (opened) return; opened = true;
    cover.classList.add('is-open');
    document.body.classList.remove('locked');
    // the pin/track were measured while scroll was locked — re-measure now it's free
    if (!reduce) requestAnimationFrame(() => ScrollTrigger.refresh());
    setTimeout(() => cover.remove(), 1000);
  };
  document.getElementById('cover-open')?.addEventListener('click', open);
  addEventListener('wheel', open, { once: true, passive: true });
  addEventListener('touchmove', open, { once: true, passive: true });
  addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') open(); });
}
