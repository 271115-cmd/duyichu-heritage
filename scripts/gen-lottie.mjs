// Generates the self-authored Lottie animations used across the site
// (no third-party assets). Run: node scripts/gen-lottie.mjs
// Outputs: public/lottie/cursor.json  (steam.json comes from gen-steam-lottie.mjs)
import { writeFileSync, mkdirSync } from 'node:fs';

const GILT = [0.847, 0.722, 0.412, 1];   // --gilt as 0..1 rgba
const tr = () => ({ ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } });
const ellShape = (d, fill, stroke) => ({ ty: 'gr', nm: 'g', it: [
  { ty: 'el', nm: 'e', d: 1, s: { a: 0, k: [d, d] }, p: { a: 0, k: [0, 0] } },
  ...(fill ? [{ ty: 'fl', c: { a: 0, k: fill }, o: { a: 0, k: 100 }, r: 1 }] : []),
  ...(stroke ? [{ ty: 'st', c: { a: 0, k: stroke.c }, o: { a: 0, k: 100 }, w: { a: 0, k: stroke.w }, lc: 2, lj: 2 }] : []),
  tr(),
] });
const layer = (ind, nm, shape, ks, op) => ({ ddd: 0, ind, ty: 4, nm, sr: 1,
  ks: { o: ks.o || { a: 0, k: 100 }, r: { a: 0, k: 0 }, p: ks.p, a: { a: 0, k: [0, 0, 0] }, s: ks.s || { a: 0, k: [100, 100, 100] } },
  ao: 0, shapes: [shape], ip: 0, op, st: 0 });

// --- cursor: a living gilt ember — a pulsing core + an expanding ring -------
const cx = 30, cy = 30, cop = 48;
const core = layer(1, 'core', ellShape(14, GILT, null), {
  p: { a: 0, k: [cx, cy, 0] },
  o: { a: 1, k: [{ t: 0, s: [90] }, { t: 24, s: [64] }, { t: 48, s: [90] }] },
  s: { a: 1, k: [{ t: 0, s: [92, 92, 100] }, { t: 24, s: [116, 116, 100] }, { t: 48, s: [92, 92, 100] }] },
}, cop);
const ring = layer(2, 'ring', ellShape(14, null, { c: GILT, w: 2 }), {
  p: { a: 0, k: [cx, cy, 0] },
  o: { a: 1, k: [{ t: 0, s: [0] }, { t: 6, s: [52] }, { t: 48, s: [0] }] },
  s: { a: 1, k: [{ t: 0, s: [50, 50, 100] }, { t: 48, s: [200, 200, 100] }] },
}, cop);
const cursor = { v: '5.7.4', fr: 30, ip: 0, op: cop, w: 60, h: 60, nm: 'cursor', ddd: 0, assets: [], layers: [core, ring] };

mkdirSync('public/lottie', { recursive: true });
writeFileSync('public/lottie/cursor.json', JSON.stringify(cursor));
console.log('wrote public/lottie/cursor.json');
