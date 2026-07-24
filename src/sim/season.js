/* ============================================================
   sim/season.js — the 二十四节气 (24 Solar Terms) mapping.
   PURE: input s∈[0,1) (s=0 ≡ 立春) → an immutable SEASON state
   (PHENOLOGY only: what-time-of-year — canopy, bloom, leaf-fall,
   litter, and the current term identity). No three.js, no side
   effects. This is the single derivation of the seasonal driver;
   nothing here reads or mutates weather/lighting/UI.
   ============================================================ */
import { cr24, gw, clamp01 } from './curves.js';

export const SOLAR_TERMS = [
  { cn: '立春', py: 'Lìchūn' }, { cn: '雨水', py: 'Yǔshuǐ' }, { cn: '惊蛰', py: 'Jīngzhé' }, { cn: '春分', py: 'Chūnfēn' },
  { cn: '清明', py: 'Qīngmíng' }, { cn: '谷雨', py: 'Gǔyǔ' }, { cn: '立夏', py: 'Lìxià' }, { cn: '小满', py: 'Xiǎomǎn' },
  { cn: '芒种', py: 'Mángzhòng' }, { cn: '夏至', py: 'Xiàzhì' }, { cn: '小暑', py: 'Xiǎoshǔ' }, { cn: '大暑', py: 'Dàshǔ' },
  { cn: '立秋', py: 'Lìqiū' }, { cn: '处暑', py: 'Chǔshǔ' }, { cn: '白露', py: 'Báilù' }, { cn: '秋分', py: 'Qiūfēn' },
  { cn: '寒露', py: 'Hánlù' }, { cn: '霜降', py: 'Shuāngjiàng' }, { cn: '立冬', py: 'Lìdōng' }, { cn: '小雪', py: 'Xiǎoxuě' },
  { cn: '大雪', py: 'Dàxuě' }, { cn: '冬至', py: 'Dōngzhì' }, { cn: '小寒', py: 'Xiǎohán' }, { cn: '大寒', py: 'Dàhán' },
];
export const SOLAR_N = 24;

/* phenology knots (term-centred; s=0 ≡ 立春) */
const CANOPY = [0.08,0.14,0.24,0.40,0.55,0.72,0.86,0.94,0.98,1.00,0.97,0.93,0.86,0.78,0.66,0.54,0.38,0.22,0.10,0.05,0.03,0.02,0.02,0.03];
const LITTER = [0.10,0.06,0.03,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.04,0.10,0.20,0.34,0.55,0.80,0.70,0.45,0.20,0.10,0.08,0.10];

/* real-world current term → s (anchor s=0 at 立春 ~Feb4); segment-linear within each term */
export function realSolarS(date = new Date()) {
  const STARTS = [[2,4],[2,19],[3,6],[3,21],[4,5],[4,20],[5,6],[5,21],[6,6],[6,21],[7,7],[7,23],
                  [8,8],[8,23],[9,8],[9,23],[10,8],[10,24],[11,7],[11,22],[12,7],[12,22],[1,6],[1,20]];
  const y = date.getFullYear();
  const doy = (mo, da) => (Date.UTC(y, mo - 1, da) - Date.UTC(y, 0, 1)) / 864e5;
  const today = (Date.UTC(y, date.getMonth(), date.getDate()) - Date.UTC(y, 0, 1)) / 864e5;
  const starts = STARTS.map((d, idx) => { let n = doy(d[0], d[1]); if (idx >= 22) n += 365; return n; });
  const lichun = starts[0];
  let t = today; if (t < lichun) t += 365;
  for (let i = 0; i < SOLAR_N; i++) { const a = starts[i], b = (i < SOLAR_N - 1) ? starts[i + 1] : lichun + 365;
    if (t >= a && t < b) return ((i + (t - a) / (b - a)) / SOLAR_N) % 1; }
  return 0;
}

/* s → immutable SEASON (phenology). Downstream reads this; it never reads them. */
export function computeSeason(s) {
  s = ((s % 1) + 1) % 1;
  const pos = s * SOLAR_N, index = Math.floor(pos) % SOLAR_N, frac = pos - Math.floor(pos);
  return {
    s,                                                                     // carries the phase forward
    canopy: clamp01(cr24(CANOPY, s)),                                      // green mass (bloom→dense→decay→bare)
    litter: clamp01(cr24(LITTER, s)),                                      // fallen-leaf ground accumulation
    blossom: 0.62 * gw(s, 4 / 24, 0.022) + 0.30 * gw(s, 5 / 24, 0.030),    // 清明 + 谷雨
    leafFall: clamp01(0.85 * gw(s, 17 / 24, 0.045) + 0.30 * gw(s, 15 / 24, 0.05) + 0.18 * gw(s, 13 / 24, 0.04)), // 霜降/秋分/处暑
    term: { index, frac, cn: SOLAR_TERMS[index].cn, py: SOLAR_TERMS[index].py },
  };
}
