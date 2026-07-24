/* ============================================================
   sim/solar.js — pure REAL-TIME Beijing solar-position sim.
   PURE: input a Date → an immutable SUN state (geometry, phase,
   colour/intensity envelope, sky tint, a faint moon). NO three.js,
   NO DOM. Sibling of season.js/weather.js; imports ONLY curves.js.
   Does NOT import season.js/weather.js — the 节气 string is passed
   IN by the UI, never imported (keeps the sim DAG a clean tree).

   Algorithm: NOAA/Spencer low-precision closed form (~0.01°). Beijing
   is fixed UTC+8 with NO DST, ever, so the wall-clock read is exact.
   Azimuth uses the atan2 form (continuous & exact through the
   meridian — the acos form errs ~13° at noon).

   BASIS (documented in ONE place — sunDirFromAltAz + the axis vectors):
   compass EAST→+X (so WEST→−X), NORTH→+Z, UP→+Y. The EXTERIOR facade
   faces −X (west), so an afternoon WEST sun ⇒ sunDir.x < 0 — the
   facade-hero constraint. The INTERIOR (L5) has the OPPOSITE X sign and
   remaps in its own file; do not bake a single hard-coded sunDir here.

   Golden values (guard sign regressions, ±~0.5° incl. EoT/refraction):
   Beijing 39.9483°N true-solar noon alt — 夏至≈73.4°, 分≈50.05°,
   冬至≈26.6°; afternoon azimuth > 180° (west flip).
   ============================================================ */
import { clamp01, lerp, smooth } from './curves.js';

export const BEIJING_LAT = 39.9483;      // °N
export const BEIJING_LON = 116.3975;     // °E
export const BEIJING_TZ_HOURS = 8;       // UTC+8, no DST (ever)

// canonical scene basis (the ONE documented mapping; each lane asserts its own sign in its own file)
export const SCENE_EAST_AXIS  = Object.freeze({ x: 1, y: 0, z: 0 });   // compass EAST → +X  ⇒ WEST → −X
export const SCENE_NORTH_AXIS = Object.freeze({ x: 0, y: 0, z: 1 });   // compass NORTH → +Z
export const SCENE_UP_AXIS    = Object.freeze({ x: 0, y: 1, z: 0 });   // UP → +Y

const RAD = Math.PI / 180, DEG = 180 / Math.PI, TAU = Math.PI * 2;
const _leap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const _CUM = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
const _doy = (y, m, d) => _CUM[m - 1] + d + (m > 2 && _leap(y) ? 1 : 0);
const _partsFrom = (year, month, day, hour, minute, second) => ({
  year, month, day, hour, minute, second,
  doy: _doy(year, month, day), hourFloat: hour + minute / 60 + second / 3600,
});

/* Beijing wall-clock parts. Intl if available; else a fixed +8h offset (exact — no DST). */
export function beijingParts(date = new Date()) {
  try {
    const p = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Shanghai', hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
    }).formatToParts(date).reduce((o, x) => (o[x.type] = x.value, o), {});
    return _partsFrom(+p.year, +p.month, +p.day, (+p.hour) % 24, +p.minute, +p.second);
  } catch (e) {
    const d = new Date(date.getTime() + BEIJING_TZ_HOURS * 3600e3);   // UTC+8 fixed
    return _partsFrom(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds());
  }
}

/* Spencer (1971) EoT + declination; NOAA hour-angle → geometric alt/az. az from NORTH, CW. */
export function solarPosition(doy, hourFloat) {
  const g = (TAU / 365) * (doy - 1 + (hourFloat - 12) / 24);
  const eot = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g)
    - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));                         // minutes
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g)
    - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g)
    - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);                           // rad
  // true solar time (min): fold EoT + the −14.4 min longitude offset so the peak = TRUE local noon
  const tst = hourFloat * 60 + eot + 4 * (BEIJING_LON - 15 * BEIJING_TZ_HOURS);
  const H = (tst / 4 - 180) * RAD;                                                       // hour angle: 0 at solar noon, + in the afternoon
  const phi = BEIJING_LAT * RAD;
  const alt = Math.asin(Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(H));
  // azimuth from NORTH clockwise — atan2 form (exact & continuous at the meridian; = 180° due-south at noon)
  const A = Math.atan2(-Math.cos(decl) * Math.sin(H), Math.sin(decl) * Math.cos(phi) - Math.cos(decl) * Math.sin(phi) * Math.cos(H));
  return { alt, az: A < 0 ? A + TAU : A, eot, decl, H };
}

/* alt/az (az from N, CW) → a unit direction in the canonical scene basis (WEST ⇒ x<0). */
export function sunDirFromAltAz(alt, az) {
  const ca = Math.cos(alt), east = Math.sin(az) * ca, north = Math.cos(az) * ca, up = Math.sin(alt);
  return {
    x: east * SCENE_EAST_AXIS.x + north * SCENE_NORTH_AXIS.x + up * SCENE_UP_AXIS.x,
    y: east * SCENE_EAST_AXIS.y + north * SCENE_NORTH_AXIS.y + up * SCENE_UP_AXIS.y,
    z: east * SCENE_EAST_AXIS.z + north * SCENE_NORTH_AXIS.z + up * SCENE_UP_AXIS.z,
  };
}

/* fractional Beijing day 0..1 (00:00→0, 24:00→1). */
export function todScalar(date = new Date()) { return beijingParts(date).hourFloat / 24; }

/* Low-precision moon (Meeus short form) → {alt,az,illum}. Good enough for a faint night key. */
function moonPosition(date, latDeg, lonDeg) {
  const d = date.getTime() / 86400000 + 2440587.5 - 2451545.0;   // days since J2000 (UT)
  const L = 218.316 + 13.176396 * d, M = 134.963 + 13.064993 * d, F = 93.272 + 13.229350 * d;
  const lam = (L + 6.289 * Math.sin(M * RAD)) * RAD;             // ecliptic longitude
  const bet = (5.128 * Math.sin(F * RAD)) * RAD;                 // ecliptic latitude
  const eps = 23.4397 * RAD;
  const ra = Math.atan2(Math.sin(lam) * Math.cos(eps) - Math.tan(bet) * Math.sin(eps), Math.cos(lam));
  const dec = Math.asin(Math.sin(bet) * Math.cos(eps) + Math.cos(bet) * Math.sin(eps) * Math.sin(lam));
  const gmst = (280.16 + 360.9856235 * d) * RAD;                 // Greenwich mean sidereal (approx)
  const H = gmst + lonDeg * RAD - ra;                            // local hour angle
  const phi = latDeg * RAD;
  const alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
  const A = Math.atan2(-Math.cos(dec) * Math.sin(H), Math.sin(dec) * Math.cos(phi) - Math.cos(dec) * Math.sin(phi) * Math.cos(H));
  // illuminated fraction from sun–moon elongation (mean sun)
  const sM = (357.529 + 0.98560028 * d) * RAD, sL = (280.459 + 0.98564736 * d) * RAD;
  const sLam = sL + (1.915 * Math.sin(sM) + 0.020 * Math.sin(2 * sM)) * RAD;
  const elong = Math.acos(clamp01_(-1, 1, Math.cos(bet) * Math.cos(lam - sLam)));
  return { alt, az: A < 0 ? A + TAU : A, illum: (1 - Math.cos(elong)) / 2 };
}
const clamp01_ = (lo, hi, v) => (v < lo ? lo : v > hi ? hi : v);

// TOD colour/sky keyframes (linear rgb approximations)
const _NIGHT = { r: 0.015, g: 0.022, b: 0.055 };   // deep indigo
const _AMBER = { r: 0.42, g: 0.24, b: 0.11 };      // dawn/dusk amber-orange
const _DAYSK = { r: 0.30, g: 0.44, b: 0.68 };      // day sky cyan-blue
const _mix3 = (a, b, t) => ({ r: lerp(a.r, b.r, t), g: lerp(a.g, b.g, t), b: lerp(a.b, b.b, t) });

/* THE driver. computeSun(date) → immutable sun state. */
export function computeSun(date = new Date()) {
  const p = beijingParts(date);
  const sp = solarPosition(p.doy, p.hourFloat);
  const altDeg = sp.alt * DEG;
  const aboveHorizon = altDeg > -0.833;                          // −0.833° folds in mean refraction + solar radius (geometric sunset)
  const dayFactor = smooth(-0.8, 6, altDeg);                     // 0 below horizon → 1 above +6°
  const goldenFactor = smooth(12, 2, altDeg) * dayFactor;        // peaks in the 2–12° low-sun band, 0 at noon/night

  // sun colour (K): dawn/dusk warm ~2450 → golden ~3400–3900 → daytime WHITE ~5800 (docs: DAY 5500–6500)
  const sunColorKelvin = altDeg < 8
    ? lerp(2450, 3700, smooth(-1, 8, altDeg))
    : lerp(3700, 5800, smooth(8, 42, altDeg));
  const sunIntensity01 = dayFactor * lerp(0.78, 1.0, smooth(6, 45, altDeg));  // low golden sun strong but < noon

  // phase label
  let phase;
  if (!aboveHorizon) phase = 'night';
  else if (altDeg < 4) phase = sp.H < 0 ? 'dawn' : 'dusk';       // low sun: morning=dawn, afternoon=dusk
  else if (altDeg < 12) phase = 'golden';
  else phase = 'day';

  // sky tint (linear): night indigo → dawn/dusk amber → day cyan (symmetric in altitude)
  let skyTintTOD = _mix3(_NIGHT, _AMBER, smooth(-6, 2, altDeg));
  skyTintTOD = _mix3(skyTintTOD, _DAYSK, smooth(4, 28, altDeg));

  const moon = moonPosition(date, BEIJING_LAT, BEIJING_LON);
  const moonAltDeg = moon.alt * DEG;
  const moonFloor = moon.illum * smooth(-2, 25, moonAltDeg) * 0.09;            // faint ambient from a bright, high moon
  const ambient01 = clamp01(lerp(0.04, 1.0, dayFactor) + (aboveHorizon ? 0 : moonFloor));

  return Object.freeze({
    tod: p.hourFloat / 24, hourBJ: p.hour, minBJ: p.minute,
    sunAltitude: sp.alt, sunAzimuth: sp.az, sunAlt: sp.alt, sunAz: sp.az,
    sunDir: sunDirFromAltAz(sp.alt, sp.az),
    phase, dayFactor, goldenFactor, sunColorKelvin, sunIntensity01, skyTintTOD, ambient01,
    moonAlt: moon.alt, moonAz: moon.az, moonDir: sunDirFromAltAz(moon.alt, moon.az), moonIllum: moon.illum,
    aboveHorizon,
  });
}

/* Beijing clock readout for the UI (season-free: the 节气 term is passed IN via opts.withTerm). */
export function formatBeijingClock(date = new Date(), opts = {}) {
  const p = beijingParts(date);
  const out = { time: `${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')}` };
  if (opts.withDate) out.date = `${p.year} · ${String(p.month).padStart(2, '0')} · ${String(p.day).padStart(2, '0')}`;
  if (opts.withTerm) out.term = opts.withTerm;   // caller passes the 节气 {cn,py}; solar.js never imports season.js
  return out;
}
