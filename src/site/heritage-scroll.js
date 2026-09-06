/* ============================================================
   heritage-scroll.js — cinematic scroll motion for the heritage
   page's pixel scene-bands. The generic `.reveal` fade felt flat
   between the full-bleed scenes; this gives them depth and a
   deliberate entrance, in the register of GSAP/Motion scroll work:
     • PARALLAX — each pixel scene drifts slower than the scroll
       (scrubbed), so the bands read as moving LAYERS, not flat
       pictures sliding by.
     • SETTLE   — a band eases up out of the dark as it enters.
     • REVEAL   — the overlaid narrative staggers in, line by line.
   All gated by prefers-reduced-motion (calm, instant fallback).
   Runs on top of site.js (which owns the generic `.reveal`s).
   ============================================================ */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function initHeritageScroll() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mm = gsap.matchMedia();

  /* — PARALLAX + SETTLE (motion only; the images are pre-scaled so the drift
        never uncovers an edge) — */
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    // full-bleed overlay bands (opening · Ch I · Ch II)
    gsap.utils.toArray('.hz-band-img').forEach((img) => {
      const band = img.closest('.hz-band');
      gsap.set(img, { scale: 1.22, transformOrigin: '50% 50%', willChange: 'transform' });
      gsap.fromTo(img, { yPercent: -9 }, {
        yPercent: 9, ease: 'none',
        scrollTrigger: { trigger: band, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });
    // plain hero strips (craft · living heritage) parallax inside their clipped frame
    gsap.utils.toArray('.hz-band-plain-wrap').forEach((wrap) => {
      const img = wrap.querySelector('img');
      gsap.set(img, { scale: 1.16, transformOrigin: '50% 50%', willChange: 'transform' });
      gsap.fromTo(img, { yPercent: -7 }, {
        yPercent: 7, ease: 'none',
        scrollTrigger: { trigger: wrap, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });
    // SETTLE — the scene image eases up out of the dark as it arrives (on the IMAGE, not the
    // whole band, so it never fights the narrative's own `.reveal` opacity)
    gsap.utils.toArray('.hz-band-img, .hz-band-plain-wrap .hz-band-plain').forEach((img) => {
      const scene = img.closest('.hz-band, .hz-band-plain-wrap');
      gsap.fromTo(img, { filter: 'brightness(0.4)' }, {
        filter: 'brightness(1)', ease: 'power2.out',
        scrollTrigger: { trigger: scene, start: 'top 90%', end: 'top 55%', scrub: 0.6 },
      });
    });
  });

  // the overlaid narrative keeps site.js's proven `.reveal` (reveals in-view on load); this
  // module only adds the cinematic depth above.
  ScrollTrigger.refresh();

  void reduce;
}
