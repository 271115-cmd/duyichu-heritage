/* ============================================================
   sim/curves.js — pure interpolation + math utilities.
   NO three.js, NO DOM, NO side effects. The shared numeric
   foundation the season + weather modules build on.
   ============================================================ */

export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (e0, e1, x) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };

/* periodic Catmull-Rom over N knots (wraps at the s=0 seam → C¹, never snaps) */
export function cr24(K, s) {
  const n = K.length, x = (((s % 1) + 1) % 1) * n, i = Math.floor(x), f = x - i;
  const p0 = K[(i - 1 + n) % n], p1 = K[i % n], p2 = K[(i + 1) % n], p3 = K[(i + 2) % n], f2 = f * f, f3 = f2 * f;
  return 0.5 * ((2 * p1) + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f2 + (-p0 + 3 * p1 - 3 * p2 + p3) * f3);
}

/* wrapped Gaussian phenology bump (物候 single peak; zero ringing) */
export function gw(s, sc, sigma) { const d = ((s - sc + 0.5 + 1) % 1) - 0.5; return Math.exp(-(d * d) / (2 * sigma * sigma)); }

/* sRGB hex → LINEAR rgb (matches three.js sRGB→working-space) so colour knots
   interpolate in linear space; the apply stage sets them with LinearSRGBColorSpace. */
function s2l(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
export function hexToLinearKnots(hexArr) {
  const n = hexArr.length, R = new Float32Array(n), G = new Float32Array(n), B = new Float32Array(n);
  for (let i = 0; i < n; i++) { const h = hexArr[i].replace('#', '');
    R[i] = s2l(parseInt(h.slice(0, 2), 16)); G[i] = s2l(parseInt(h.slice(2, 4), 16)); B[i] = s2l(parseInt(h.slice(4, 6), 16)); }
  return { R, G, B };
}
/* interpolate a linear-rgb colour from precomputed knots → plain {r,g,b} (no three.js) */
export function crColor(knots, s) { return { r: cr24(knots.R, s), g: cr24(knots.G, s), b: cr24(knots.B, s) }; }
