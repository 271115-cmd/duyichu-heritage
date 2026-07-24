// Generates a small, self-authored Lottie (bodymovin) steam animation —
// rising, fading wisps — so lottie-web renders real steam over the hero food
// (the Buttermax "living object" touch), with no third-party animation asset.
// Output: public/lottie/steam.json  ·  run: node scripts/gen-steam-lottie.mjs
import { writeFileSync, mkdirSync } from 'node:fs';

const W = 260, H = 340, fr = 30, op = 132;

// each wisp: horizontal position, phase start, peak opacity, x-drift, stroke width
const wisps = [
  { x: 74,  start: 0,  peak: 52, dx: -16, w: 13 },
  { x: 132, start: 22, peak: 60, dx: 12,  w: 17 },
  { x: 190, start: 44, peak: 46, dx: -12, w: 12 },
  { x: 104, start: 64, peak: 44, dx: 18,  w: 11 },
  { x: 164, start: 12, peak: 38, dx: -8,  w: 9  },
];

const layer = (wi, i) => ({
  ddd: 0, ind: i + 1, ty: 4, nm: 'wisp' + i, sr: 1,
  ks: {
    o: { a: 1, k: [
      { t: wi.start, s: [0] }, { t: wi.start + 18, s: [wi.peak] },
      { t: wi.start + 42, s: [wi.peak] }, { t: wi.start + 66, s: [0] },
    ] },
    r: { a: 0, k: 0 },
    p: { a: 1, k: [
      { t: wi.start, s: [wi.x, H - 18, 0] },
      { t: wi.start + 66, s: [wi.x + wi.dx, 56, 0] },
    ] },
    a: { a: 0, k: [0, 0, 0] },
    s: { a: 1, k: [
      { t: wi.start, s: [55, 55, 100] },
      { t: wi.start + 66, s: [128, 152, 100] },
    ] },
  },
  ao: 0,
  shapes: [{
    ty: 'gr', nm: 'g', it: [
      { ty: 'sh', nm: 'p', ks: { a: 0, k: {
        i: [[0, 0], [-5, 12], [5, 12]], o: [[0, 0], [5, -12], [-5, -12]],
        v: [[0, 0], [7, -42], [-5, -84]], c: false } } },
      { ty: 'st', c: { a: 0, k: [1, 1, 1, 1] }, o: { a: 0, k: 100 }, w: { a: 0, k: wi.w }, lc: 2, lj: 2, ml: 4 },
      { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
    ],
  }],
  ip: 0, op, st: 0,
});

const anim = { v: '5.7.4', fr, ip: 0, op, w: W, h: H, nm: 'steam', ddd: 0, assets: [], layers: wisps.map(layer) };
mkdirSync('public/lottie', { recursive: true });
writeFileSync('public/lottie/steam.json', JSON.stringify(anim));
console.log('wrote public/lottie/steam.json (' + wisps.length + ' wisps)');
