/* ============================================================
   sim/weather.js — ATMOSPHERE & MOISTURE, derived from season.
   PURE: input = the SEASON state (from season.js) → an immutable
   WEATHER state (fog density/colour, haze, wetness, snow, sky
   tint). Reads season; NEVER mutates it. No three.js, no side
   effects. Lighting + world read this; weather reads neither.
   ============================================================ */
import { cr24, gw, clamp01, crColor, hexToLinearKnots } from './curves.js';

/* atmosphere knots (indexed by s; s=0 ≡ 立春).
   REDUCED ~42% from the old milky band → the uniform fog no longer flattens the
   scene into a liminal haze; directional in-scatter (scene.js) now carries the
   atmosphere instead. Clear-air near the facade is preserved (density is low +
   distance-based), while the seasonal SHAPE (winter haziest, summer clearest) holds. */
const FOGD    = [0.0072,0.0087,0.0069,0.0055,0.0061,0.0069,0.0049,0.0046,0.0078,0.0052,0.0067,0.0081,0.0064,0.0061,0.0069,0.0058,0.0067,0.0072,0.0069,0.0081,0.0090,0.0087,0.0084,0.0078];
const FOG_HEX = ['#cfd6dc','#c4ccd6','#c9d2cf','#cdd9c8','#d4e0cd','#cfe0cf','#d2e6cf','#d4ead0','#cfe6cf','#d6eccf','#dfe9cb','#e4e6c4','#e2e3c2','#e0dcbb','#dcd6b8','#dcceac','#d9c39a','#d2b78a','#c7b699','#c8c6c4','#cdd4da','#d2dbe2','#cdd6df','#cbd2da'];
const SKY_HEX = ['#bcc7d4','#b6c2d2','#bcccc9','#c2d4c4','#cbe0cb','#c8e2c9','#cfeacd','#d2efce','#c9e4cd','#d4f0cd','#dcefc9','#e2eec6','#e0ebc6','#dee4c0','#d8dcbe','#d6d2ad','#d4c79c','#cdbd90','#c2bc9e','#c0c8cd','#c4d0db','#c8d6e4','#c2d2e0','#bfccd9'];
const FOG = hexToLinearKnots(FOG_HEX), SKY = hexToLinearKnots(SKY_HEX);

/* season → immutable WEATHER (atmosphere & moisture). `haze` is derived from the
   weather's OWN fog density — never read back off a mutated render object. */
export function computeWeather(season) {
  const s = season.s;
  const fogDensity = Math.min(0.010, Math.max(0.004, cr24(FOGD, s)));
  return {
    fogDensity,
    haze: clamp01((fogDensity - 0.004) / 0.006),                          // 0..1 across the (reduced) density band
    fogColor: crColor(FOG, s),                                            // linear {r,g,b}
    skyTint: crColor(SKY, s),                                             // linear {r,g,b} — hemisphere sky colour
    wetness: clamp01(0.42 + 0.45 * gw(s, 1 / 24, 0.025) + 0.40 * gw(s, 5 / 24, 0.030) + 0.42 * gw(s, 8 / 24, 0.030) + 0.30 * gw(s, 14 / 24, 0.030)), // 雨水/谷雨/芒种/白露
    snow: clamp01(0.92 * gw(s, 21 / 24, 0.060) + 0.30 * gw(s, 19 / 24, 0.05) + 0.25 * gw(s, 0 / 24, 0.05)),   // 冬至/小雪/立春残雪
  };
}
