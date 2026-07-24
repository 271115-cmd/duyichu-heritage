/* ============================================================
   interior/world.js — the REAL-FLOORPLAN 都一处 interior (brief v2 shell).
   Rebuilt from the researched shell + on-site photos. Coordinate convention
   (do not change): X = DEPTH (+X = street glass, −X = deep back), Z = WIDTH,
   Y = up. Camera enters at the +X glass facing −X down the 17.5 m spine.

   Dimensional policy (BINDING): the SHELL uses the researched spec (1F
   17.5×7.5, heights FH=[3.4,2.9,2.9], FLOOR_Y=[0,3.4,6.3]); the floorplan GLB
   was topology-only. 2F is genuinely wider (~14 m) via a secondary hall on the
   +z (reception) side (HZ2). Anchors-not-stretch: rooms/walls use transformed
   EXTENTS; furniture/column/counters keep photo-plausible intrinsic dims placed
   at transformed CENTERS.

   Materials come from the makeMaterials() FACTORY; the lighting rig (key/hemi/
   env/mood/fog + the deep-core practical) lives in interior/lighting.js.
   ============================================================ */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';   // craft: chamfered edges (kills the razor-sharp "SketchUp box" read)
import { makeMaterials, applyMaterialContract } from './materials.js';

// ── shell constants (brief §2) ──
export const HX = 8.75;                    // depth half-extent: street wall +8.75, back wall −8.75
export const HZ = 3.75;                    // 1F width half-extent
export const HZ2 = [-3.75, 10.25];         // 2F width extents — secondary hall extends +z only
export const FH = [3.4, 2.9, 2.9];         // per-floor clear heights — ARRAY (see walk/main.js §8)
export const FLOOR_Y = [0, 3.4, 6.3];      // literal floor bases (not derived from a scalar)
// GLB-derived core is on the +Z (LEFT, facing −X) side per the floorplan: stairs at the very back, elevator
// beside them. (z0 = hall-facing MIN edge · z1 = shell/party-wall MAX edge — the roles flip vs the old −Z build.)
const SHAFT = { x0: -8.75, x1: -3.57, z0: 0.55, z1: 3.75 };     // stair shaft — +Z/LEFT, against the −X back wall
const ELEV = { x0: -3.57, x1: -1.58, z0: 2.57, z1: 3.74 };      // elevator cab — +Z/LEFT, beside the stairs
const EAVE_X = 4.80;                        // 2F interior 仿古 eave-gallery colonnade line (photo-inference §11)

// Seasonal decor gate (ADDENDUM §C): 春联 couplets, entry 福-knot, saffron chair ribbons appear
// ONLY during the Chinese New Year window (real Beijing date). Lookup of CNY day-1 by year + a
// ±12-day festive window; outside it these are OMITTED. (No lunar lib; table covers 2024–2031.)
const CNY_DAY1 = { 2024: '02-10', 2025: '01-29', 2026: '02-17', 2027: '02-06', 2028: '01-26', 2029: '02-13', 2030: '02-03', 2031: '01-23' };
function isChineseNewYear(now = new Date()) {
  const y = now.getFullYear(); const d1 = CNY_DAY1[y]; if (!d1) return false;
  const start = new Date(`${y}-${d1}T00:00:00`); const t = now.getTime();
  return t >= start.getTime() - 6 * 864e5 && t <= start.getTime() + 12 * 864e5;   // 前 6 天 → 后 12 天
}

// elevator floor-indicator digit textures — a white glyph on black, used as an emissiveMap so the
// digit GLOWS. Cached at module scope (created once, shared across mounts → no per-mount leak).
let _dig1 = null, _dig2 = null, _dig3 = null;
function _digitTex(d) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 64, 64);
  x.fillStyle = '#fff'; x.font = 'bold 46px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(d, 32, 36);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// elevator BUTTON labels — a dark engraved numeral on a TRANSPARENT ground (printed on the metal button
// face). Cached at module scope; the per-mount MeshBasicMaterial that maps it is tracked in _indMats.
const _btnDig = {};
function _btnDigitTex(d) {
  if (_btnDig[d]) return _btnDig[d];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'); x.clearRect(0, 0, 64, 64);
  x.fillStyle = '#17130d'; x.font = 'bold 44px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(d, 32, 35);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (_btnDig[d] = t);
}

// A6 vestibule guide-arrow decal colour — chartreuse anti-slip paint #c9d14a (bible 179). One-off decal colour
// not in the factory; module-cached (created once, reused, never disposed → no per-mount leak). A look-lane
// decal material can supersede it later.
let _arrowMat = null;
function arrowMat() { return _arrowMat || (_arrowMat = new THREE.MeshStandardMaterial({ color: '#c9d14a', roughness: 0.8, metalness: 0.0 })); }

// C1 floor-coursing grout colour — thin warm-grey joints (~#a49b8c, bible 22); a touch darker so the ~60 cm
// tile modules read without breaking the "near-invisible tight joints" note. Module-cached (no per-mount leak).
let _groutMat = null;
function groutMat() { return _groutMat || (_groutMat = new THREE.MeshStandardMaterial({ color: '#9a9488', roughness: 0.6, metalness: 0.0 })); }

export function buildWorld(scene, M = makeMaterials()) {
  const group = new THREE.Group();
  scene.add(group);
  const colliders = [];
  const floors = [];
  const lanterns = [];
  // instanced-prop transform collectors (drawn once each at the end)
  const chair1Xf = [], chair2Xf = [], stoolXf = [], sqTableXf = [], roundXf = [];
  const bowlXf = [], teapotXf = [], steamerXf = [], boxlightXf = [], spoonXf = [];
  const caddyXf = [], tentXf = [];   // D1 canteen life — per-table napkin/chopstick caddy + menu tent-card
  let elevator = null;   // { leaves, landings, setDoors(open01), setCabY, buttons } — driven by the film I4 doors STATE TRACK
  const lanFrameXf = [], lanCrownXf = [], lanDrumXf = [], lanTasselXf = [];

  const box = (w, h, d, x, y, z, mat, o = {}) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = !!o.shadow;                 // opt-IN shadow (perf: ≤~60 casters, §9)
    m.receiveShadow = o.receive !== false;
    m.rotation.y = o.ry || 0;
    group.add(m);
    if (o.collider) colliders.push(m);
    if (o.floor) floors.push(m);
    return m;
  };
  const plane = (w, h, x, y, z, mat, ry = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; group.add(m); return m;
  };
  const cyl = (rt, rb, h, x, y, z, mat, o = {}) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, o.seg || 16), mat);
    m.position.set(x, y, z); m.castShadow = !!o.shadow; m.receiveShadow = true; group.add(m);
    if (o.collider) colliders.push(m); return m;
  };
  // ── 花窗 lattice panel: a merged grid of proud step-fret bars over a near-black recessed backing —
  //    the signature "courtyard-in-a-room" wall texture (photos). ry: 0 faces +z, π faces −z, ±π/2 faces ±x.
  const _bgL = (bw, bh, bd, bx, by, bz) => { const g = new THREE.BoxGeometry(bw, bh, bd); g.translate(bx, by, bz); return g; };
  function latticePanel(cx, cy, cz, w, h, ry, mat, o = {}) {
    const cell = o.cell || 0.26, bar = 0.035, dep = 0.05;
    const P = [_bgL(w, 0.07, dep + 0.03, 0, h / 2, 0), _bgL(w, 0.07, dep + 0.03, 0, -h / 2, 0), _bgL(0.07, h, dep + 0.03, -w / 2, 0, 0), _bgL(0.07, h, dep + 0.03, w / 2, 0, 0)];
    const nx = Math.max(2, Math.round(w / cell)), ny = Math.max(2, Math.round(h / cell));
    for (let i = 1; i < nx; i++) P.push(_bgL(bar, h, dep, -w / 2 + i * w / nx, 0, 0));
    for (let j = 1; j < ny; j++) P.push(_bgL(w, bar, dep, 0, -h / 2 + j * h / ny, 0));
    for (let i = 1; i < nx; i += 2) for (let j = 1; j < ny; j += 2) P.push(_bgL(bar * 2.2, bar * 2.2, dep - 0.01, -w / 2 + i * w / nx, -h / 2 + j * h / ny, 0.01)); // step-fret nodes
    const m = new THREE.Mesh(mergeGeometries(P), mat); m.position.set(cx, cy, cz); m.rotation.y = ry || 0; m.receiveShadow = true; group.add(m);
    const nX = Math.sin(ry || 0), nZ = Math.cos(ry || 0);
    if (o.back !== false) plane(w, h, cx - nX * 0.05, cy, cz - nZ * 0.05, o.back || M.lacBlack, ry || 0);   // near-black recessed backing
    return m;
  }

  // ── CRAFT: beveled scene box (chamfered edges, for architectural trim) ──
  const bbx = (w, h, d, x, y, z, mat) => {
    const r = Math.min(0.012, Math.min(w, h, d) * 0.4);
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 1, r), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m); return m;
  };
  // ── CRAFT: a GRADUATED profiled cornice (thin steps that corbel out + up to the ceiling, so it catches
  //    light in bands instead of one heavy slab) + a base+cap skirting. Run along a room's three solid walls
  //    (back −HX + the two z-sides). Decorative only — no colliders, so counts hold 64/46/13. ──
  function roomTrim(baseY, fh, hzLo, hzHi, cMat, sMat, o = {}) {
    const yC = baseY + fh, yF = baseY, W = hzHi - hzLo, cz = (hzLo + hzHi) / 2;
    const bx = -HX + 0.10, xF = HX - (o.frontInset || 0.02), Lx = xF - bx, cxMid = (bx + xF) / 2;
    const CORNICE = [[0.020, 0.034], [0.038, 0.028], [0.055, 0.022], [0.066, 0.014]];   // slimmed: [projection from wall, height], stacked UP; top step meets the ceiling
    const SKIRTING = [[0.014, 0.075], [0.026, 0.016]];                                   // slimmed base + proud cap
    const cornH = CORNICE.reduce((a, [, h]) => a + h, 0);
    // stack a molding profile along ONE wall. runAxis 'z' → box depth = len (back wall); 'x' → box width = len (side wall).
    const mold = (profile, mat, runAxis, wallPos, ctr, len, dir, yBase) => {
      let y = yBase;
      for (const [proj, ht] of profile) {
        y += ht / 2;
        const off = wallPos + dir * proj / 2;
        if (runAxis === 'z') bbx(proj, ht, len, off, y, ctr, mat);
        else bbx(len, ht, proj, ctr, y, off, mat);
        y += ht / 2;
      }
    };
    mold(CORNICE, cMat, 'z', bx, cz, W, +1, yC - cornH);            // back wall (runs in Z, projects +x)
    mold(SKIRTING, sMat, 'z', bx, cz, W, +1, yF);
    for (const [zW, dir] of [[hzHi - 0.10, -1], [hzLo + 0.10, +1]]) {   // the two z-side walls (run in X)
      mold(CORNICE, cMat, 'x', zW, cxMid, Lx, dir, yC - cornH);
      mold(SKIRTING, sMat, 'x', zW, cxMid, Lx, dir, yF);
    }
  }

  // ── floor plate spanning depth [-HX,HX] × width [hzLo,hzHi], minus the shaft when `hole`,
  //    and minus the elevator cab footprint when `elev` (so the camera can ride up through it) ──
  function slab(y, hole, hzLo, hzHi, mat, o = {}) {
    const t = 0.2, yy = y - 0.1, W = hzHi - hzLo, cz = (hzLo + hzHi) / 2;
    if (!hole) { box(HX * 2, t, W, 0, yy, cz, mat, { floor: true }); return; }
    const sideW = hzHi - SHAFT.z1;                                                          // +z of the shaft
    if (sideW > 0.05) box(SHAFT.x1 - SHAFT.x0, t, sideW, (SHAFT.x0 + SHAFT.x1) / 2, yy, (SHAFT.z1 + hzHi) / 2, mat, { floor: true });
    if (hzLo < SHAFT.z0 - 0.05) box(SHAFT.x1 - SHAFT.x0, t, SHAFT.z0 - hzLo, (SHAFT.x0 + SHAFT.x1) / 2, yy, (hzLo + SHAFT.z0) / 2, mat, { floor: true });
    // street-ward of the shaft — full width, unless we must also carve the elevator hole out of it
    if (!o.elev) { box(HX - SHAFT.x1, t, W, (SHAFT.x1 + HX) / 2, yy, cz, mat, { floor: true }); return; }
    // elevator hole = x[SHAFT.x1, ELEV.x1] × z[ELEV.z0, ELEV.z1] (mid-depth, +Z) — fill around it with 3 pieces
    box(HX - SHAFT.x1, t, ELEV.z0 - hzLo, (SHAFT.x1 + HX) / 2, yy, (hzLo + ELEV.z0) / 2, mat, { floor: true });   // −z of the cab
    box(HX - SHAFT.x1, t, hzHi - ELEV.z1, (SHAFT.x1 + HX) / 2, yy, (ELEV.z1 + hzHi) / 2, mat, { floor: true });   // +z of the cab
    box(HX - ELEV.x1, t, ELEV.z1 - ELEV.z0, (ELEV.x1 + HX) / 2, yy, (ELEV.z0 + ELEV.z1) / 2, mat, { floor: true }); // street side of the cab
  }

  // ── enclosure: back wall (−HX) + two z-side walls + optional solid front + ceiling.
  //    1F/2F build their glazed +X fronts separately; `fh`/`hzLo`/`hzHi` are per-floor (§12-A). ──
  function shell(y, top, fh, hzLo, hzHi, o = {}) {
    const W = hzHi - hzLo, cz = (hzLo + hzHi) / 2, midY = y + fh / 2;
    box(0.2, fh, W, -HX, midY, cz, M.wall, { collider: true });                            // back wall
    box(HX * 2, fh, 0.2, 0, midY, hzLo, M.wall, { collider: true });                       // −z / far side
    box(HX * 2, fh, 0.2, 0, midY, hzHi, M.wall, { collider: true });                       // +z side
    if (o.solidFront) box(0.2, fh, W, HX, midY, cz, M.wall, { collider: true });           // 3F
    if (top) box(HX * 2, 0.16, W, 0, y + fh - 0.08, cz, M.ceiling);
  }

  // ── switchback stair inside the shaft, sized to thread the camera well (brief §7) ──
  //    two flight lanes z≈−1.2 (entry/exit) and z≈−2.9 (elevator side), back cross-landing,
  //    open well ≥0.8 m between (z −1.7…−2.4) where W5–W7 / W13–W15 pass. Treads floor-flagged.
  function stairSet(baseY, fh) {
    const N = 9, half = fh / 2, rise = half / N;
    const xA0 = SHAFT.x1 - 0.6, xA1 = SHAFT.x0 + 0.7;        // flight A runs −X as it climbs, z≈+1.2 lane
    for (let i = 0; i < N; i++) { const f = i / (N - 1); box(1.15, 0.16, 0.55, xA0 + (xA1 - xA0) * f, baseY + rise * (i + 0.5), 1.2, M.step, { floor: true }); }
    box(1.3, 0.18, 1.9, SHAFT.x0 + 0.75, baseY + half, 2.05, M.step, { floor: true });   // back cross-landing (+Z)
    for (let i = 0; i < N; i++) { const f = i / (N - 1); box(1.15, 0.16, 0.55, xA1 + (xA0 - xA1) * f, baseY + half + rise * (i + 0.5), 2.9, M.step, { floor: true }); }
    // ── STAIRWELL ENCLOSURE — staff/emergency (camera rides the elevator): the shaft is FULLY WALLED with
    //    a single staff DOORWAY; you never see through it. The shaft sits +Z/LEFT against the back wall. ──
    const on2F = baseY > FLOOR_Y[0] + 0.1;
    // x=−3.57 hall-facing face: a SOLID wall. The staff/stair DOORWAY (opening + closed leaf + header) and its
    //   glow box are REMOVED per user direction — the eave-wall reads as a solid courtyard-facade wall under the
    //   A7 tiled eave (look textures it grey-brick/cream per bible 27/31/54-57). The eave itself stays on top.
    //   Kept as 3 colliders (sliver + doorway-fill + deep) so the collider count holds at 64.
    const dLo = 0.7, dHi = 1.5;
    const facade = on2F ? M.woodDk : M.courtyardFacade;   // A7: 1F reads as the 青砖-dado/cream courtyard facade under the tiled eave (LOOK courtyardFacade); 2F stays dark wood
    box(0.18, fh, dLo - SHAFT.z0, -3.57, baseY + fh / 2, (SHAFT.z0 + dLo) / 2, facade, { collider: true });      // hall-corner sliver (+0.55→+0.7)
    box(0.18, fh, dHi - dLo, -3.57, baseY + fh / 2, (dLo + dHi) / 2, facade, { collider: true });                // SOLID fill where the doorway was (+0.7→+1.5)
    box(0.18, fh, SHAFT.z1 - dHi, -3.57, baseY + fh / 2, (dHi + SHAFT.z1) / 2, facade, { collider: true });      // deep segment (+1.5→+3.75)
    // z=+0.55 hall-facing face (SHAFT.z0 now): close it (1F full; on 2F the exhibit lattice covers x[−8.75,−4.60])
    const zwX0 = on2F ? -4.60 : SHAFT.x0;
    box(SHAFT.x1 - zwX0, fh, 0.16, (zwX0 + SHAFT.x1) / 2, baseY + fh / 2, SHAFT.z0, on2F ? M.woodDk : M.brick, { collider: true });
    // z=+3.75 face (SHAFT.z1): on 1F the +Z party/portrait wall covers it; on 2F it borders the open secondary
    // hall, so wall it here too — else the staff stairs are visible from the secondary hall.
    if (on2F) box(SHAFT.x1 - SHAFT.x0, fh, 0.16, (SHAFT.x0 + SHAFT.x1) / 2, baseY + fh / 2, SHAFT.z1, M.woodDk, { collider: true });
  }

  // ═══════════════════════════════════════════════════════════════════════
  //  1F — bright cream canteen (floor 0, ceiling 3.4)
  // ═══════════════════════════════════════════════════════════════════════
  const y0 = FLOOR_Y[0], fh0 = FH[0];
  slab(y0, false, -HZ, HZ, M.floor1);   // GROUND floor is SOLID (the stairwell + elevator rise from it — no hole)
  shell(y0, true, fh0, -HZ, HZ);
  stairSet(y0, fh0);
  roomTrim(y0, fh0, -HZ, HZ, M.woodDk, M.woodDk);   // craft: slim dark-wood cornice + skirting → reads clearly against the cream, not blended
  // C1 — floor COURSING: thin warm-grey grout joints subdividing the main dining floor into ~60 cm porcelain
  //   modules (bible 22). Merged into one mesh, near-invisible per the bible. (A perimeter border + the worn-
  //   aisle patina are bible-silent / albedo — left for confirmation + a look floor-texture seam.)
  (function floorCoursing1F() {
    const y = 0.004, m = 0.6, t = 0.014, x0 = -3.6, x1 = 8.55, z0 = -3.55, z1 = 3.55;   // dining-hall extent (skip back-of-house)
    const G = [];
    for (let x = Math.ceil(x0 / m) * m; x < x1; x += m) { const g = new THREE.BoxGeometry(t, 0.004, z1 - z0); g.translate(x, y, (z0 + z1) / 2); G.push(g); }
    for (let z = Math.ceil(z0 / m) * m; z < z1; z += m) { const g = new THREE.BoxGeometry(x1 - x0, 0.004, t); g.translate((x0 + x1) / 2, y, z); G.push(g); }
    const grout = new THREE.Mesh(mergeGeometries(G), groutMat()); grout.receiveShadow = true; group.add(grout);
  })();
  // A2 — cap the existing grey-brick dado with a rail + stiles → the flat band reads as panelled WAINSCOTING.
  (function dado1F() {
    const yTop = 0.975;   // grey-brick dado top
    for (const { wz, dir, cx, w, gap } of [
      { wz: HZ - 0.13, dir: -1, cx: 0.5, w: HX * 2 - 0.6, gap: true },   // left (+z) wall dado — GAPPED at the elevator (else the rail/stiles clip into the cab / show in the empty shaft)
      { wz: -HZ + 0.13, dir: +1, cx: 3.4, w: 9.6 },                      // right (−z) wall dado (matches rightWall1F extent)
    ]) {
      const x0 = cx - w / 2, x1 = cx + w / 2;
      const segs = gap ? [[x0, ELEV.x0], [ELEV.x1, x1]] : [[x0, x1]];    // split the rail/cap around the elevator opening
      for (const [sa, sb] of segs) {
        const sw = sb - sa, scx = (sa + sb) / 2;
        bbx(sw, 0.045, 0.045, scx, yTop + 0.02, wz + dir * 0.03, M.woodDk);    // dado rail
        bbx(sw, 0.028, 0.065, scx, yTop + 0.058, wz + dir * 0.045, M.woodDk);  // rail cap (projects further)
      }
      const n = Math.max(2, Math.round(w / 1.1));
      for (let i = 0; i <= n; i++) { const sx = x0 + i * (w / n); if (gap && sx > ELEV.x0 - 0.05 && sx < ELEV.x1 + 0.05) continue; bbx(0.055, 0.80, 0.03, sx, 0.55, wz + dir * 0.02, M.woodDk); }  // panel stiles (skip the elevator span)
    }
  })();

  // A8 — SHADOW-GAP REVEALS: a slim recessed dark channel at the BASE of the grey-brick wainscot on every
  //   dressed 1F wall (the floor junction), so the dado reads as a crisp floating band instead of a
  //   flush-crude panel painted onto the wall. Reads against the light floor on every wall; distinct from
  //   the tile-field (C2) / portrait-frame (C3) work. (floor1-craft A8 — consistent reveals.) Additive,
  //   decorative → counts hold 64/46/13.
  (function wainscotReveal1F() {
    const rev = (w, y, x, wz, dir) => box(w, 0.02, 0.02, x, y, wz - dir * 0.016, M.lacBlack, { receive: false });   // slim dark channel recessed behind the dressing face → a shadow-gap line
    // BASE reveal (floor junction) — reads against the light floor on every wall → a floating wainscot
    rev(9.6, 0.02, 3.4, -HZ + 0.13, +1);        // −Z main dado
    rev(2.1, 0.02, -2.45, -HZ + 0.13, +1);      // −Z reception-stretch continuation
    rev(ELEV.x0 - (-7.95), 0.02, (-7.95 + ELEV.x0) / 2, HZ - 0.13, -1);   // +Z dado, left of the elevator
    rev(8.45 - ELEV.x1, 0.02, (ELEV.x1 + 8.45) / 2, HZ - 0.13, -1);       // +Z dado, right of the elevator
    // TOP reveal (wainscot cap → cream wall) — added only where the upper wall is LIGHT (+Z picture wall), so
    // the dark line reads; the −Z upper wall is gloss-black tile (dark-on-dark wouldn't read → left to C2).
    rev(ELEV.x0 - (-7.95), 1.055, (-7.95 + ELEV.x0) / 2, HZ - 0.13, -1);
    rev(8.45 - ELEV.x1, 1.055, (ELEV.x1 + 8.45) / 2, HZ - 0.13, -1);
  })();

  // storefront glass (+X, x=+8.75): glazing z −2.59→+2.59, central door gap z −0.60→+0.60,
  // sill 0.15 / head 2.60, black header band 2.60→3.40; dark mullions; sheer curtains flank the door
  const DOOR_Z = -1.75;   // 1F entrance moved to the -Z / signboard-side / diner's-RIGHT end per the finished floorplan (was centered z=0)
  (function storefront1F() {
    const gx = HX, sill = 0.15, head = 2.60;
    // door gap [-2.40,-1.10] (center DOOR_Z) at the -Z end; glaze the full front elsewhere as FOUR panes so the
    //   glass-collider count is unchanged (was 2 main + 2 flank = 4). The WINDOW reads toward the +Z (scroll) end.
    const panes = [[-HZ, -2.40], [-1.10, 0.75], [0.75, 2.59], [2.59, HZ]];
    for (const [z0, z1] of panes) {
      box(0.06, head - sill, z1 - z0, gx, (sill + head) / 2, (z0 + z1) / 2, M.glass, { collider: true, receive: false });   // CLEAR storefront glass — the daylight sidewalk reads through (bible 39); sheer curtain removed so the main windows read as WINDOWS (matching the exterior), not milky blank walls. Frosted VESTIBULE flanks (A6) stay frosted.
    }
    box(0.12, fh0 - head, HZ * 2, gx, (head + fh0) / 2, 0, M.lacBlack);                                 // black header band 2.60→3.40
    for (const mz of [-2.40, -1.10, 0.75, 2.59]) box(0.14, head - sill, 0.08, gx, (sill + head) / 2, mz, M.woodDk);  // pane-edge mullions + door jambs (-2.40 / -1.10)
    // window MUNTINS + sill — split each big main pane into a framed 2-pane sash (matching the exterior 2-pane
    //   windows) so the glazing reads as WINDOWS, not blank sheets: a central vertical mullion + a transom + a sill.
    for (const [z0, z1] of panes) {
      const mz = (z0 + z1) / 2, w = z1 - z0;
      box(0.14, head - sill, 0.06, gx - 0.02, (sill + head) / 2, mz, M.woodDk);                          // central vertical mullion (2-pane split)
      box(0.14, 0.05, w, gx - 0.02, sill + (head - sill) * 0.66, mz, M.woodDk);                          // upper transom bar
      box(0.2, sill + 0.03, w, gx, (sill + 0.03) / 2, mz, M.woodDk);                                     // low sill rail
    }
    // (front flanks are now the outer panes of the 4-pane glazing above — the door moved to the -Z end, so the
    //   corners are glazed within `panes` and the separate flank loop is gone; glass-collider count holds at 4.)
    box(0.14, head - sill, 0.08, gx, (sill + head) / 2, -3.30, M.woodDk);                               // -Z corner-pane mullion (kept for the window read)
    box(0.14, head - sill, 0.08, gx, (sill + head) / 2, 3.30, M.woodDk);                                // +Z corner-pane mullion
    box(0.5, 1.0, 0.7, gx - 0.4, 0.5, 2.88, M.marbleBrown, { collider: true, shadow: true });          // emperador corner pier (+Z window corner, 1F-GEO-09)
    box(0.1, 1.2, 0.9, gx - 0.12, 1.7, 3.15, M.lamp);                                                   // backlit menu lightbox (+Z window corner)
  })();

  // A6 — ENTRY VESTIBULE (bible 40/179/188): cooler-grey entry tile carrying a chartreuse anti-slip guide
  //   ARROW, a raised metal threshold strip at the door line, and frosted milky side panels (soft-glow, NO
  //   mirror) forming a short airlock just inside the door, each bearing a pale stencil tree motif.
  (function vestibule1F() {
    const dx = HX;                                       // door plane x=8.75; the door gap is z −0.60..+0.60
    const dcz = DOOR_Z;   // door-center z (moved to the -Z end)
    box(1.15, 0.016, 2.1, dx - 0.6, 0.011, dcz, M.stone);                                                 // cooler-grey vestibule tile — a thin skin over the dining floor (bible: greyer/cooler than dining)
    box(0.12, 0.05, 1.24, dx - 0.06, 0.026, dcz, M.metal);                                                // raised metal threshold strip at the door line
    // frosted milky side panels (foreground flanks) + a pale stencil tree silhouette on each inner face
    for (const pz of [dcz - 0.72, dcz + 0.72]) {
      box(0.9, 2.1, 0.05, dx - 0.47, 1.15, pz, M.screen, { receive: false });                          // translucent milky panel — soft glow, no mirror
      const iz = pz - Math.sign(pz - dcz) * 0.035;                                                      // inner face, toward the door centre
      box(0.04, 1.0, 0.03, dx - 0.5, 0.78, iz, M.cloth, { receive: false });                           // stencil trunk
      for (const [tx, ty, tr] of [[dx - 0.5, 1.45, 0.22], [dx - 0.66, 1.28, 0.15], [dx - 0.34, 1.28, 0.15]]) {
        const d = new THREE.Mesh(new THREE.CylinderGeometry(tr, tr, 0.03, 16), M.cloth); d.rotation.x = Math.PI / 2; d.position.set(tx, ty, iz); group.add(d);   // stencil canopy discs (face ±z)
      }
    }
    // chartreuse anti-slip guide ARROW decal on the entry tile, pointing −X (into the hall)
    const a = new THREE.Shape();
    a.moveTo(0.28, -0.07); a.lineTo(0.28, 0.07); a.lineTo(-0.05, 0.07); a.lineTo(-0.05, 0.18); a.lineTo(-0.34, 0); a.lineTo(-0.05, -0.18); a.lineTo(-0.05, -0.07); a.closePath();
    const arrow = new THREE.Mesh(new THREE.ShapeGeometry(a), arrowMat()); arrow.rotation.x = -Math.PI / 2; arrow.position.set(dx - 0.6, 0.021, dcz); group.add(arrow);
  })();

  // LEFT wall (z=+3.75, facing −z into the hall): warm TAN portrait band (Qing period-figure row) over a
  // cool grey-brick dado + backlit menu lightboxes (detail-bible: portrait row on the reception/left wall)
  (function leftWall1F() {
    const wz = HZ - 0.13;   // sit ~3cm PROUD of the wall's inner face (was -0.03 = buried inside the 0.2m wall)
    // cool grey-brick dado — SPLIT around the elevator opening (x ELEV.x0..ELEV.x1) so the +Z wall finish
    // stops at the shaft edges instead of clipping through the cab / showing inside the empty shaft (the
    // elevator supplies its own dark walls there). Original extent was x −7.95..8.45 (centre 0.5).
    const dL = -7.95, dR = 8.45;
    box(ELEV.x0 - dL, 0.95, 0.05, (dL + ELEV.x0) / 2, 0.5, wz, M.brick);                                 // dado left of the elevator (also closes the stair-shaft +z face)
    box(dR - ELEV.x1, 0.95, 0.05, (ELEV.x1 + dR) / 2, 0.5, wz, M.brick);                                 // dado right of the elevator (main hall run)
    // ── LEFT WALL (coordinator R3 §2, revised per review → bible-faithful). The pale "menu / light-well" wall
    //    (bible 43/45) carries its DOMINANT motif — a ROW of individually FRAMED period-figure PORTRAITS (bible
    //    298/409, two reception photos) — over the grey-brick dado, a lower backlit MENU band, and a DENSE
    //    awards/certs cluster at the +X window end. (Replaces the earlier continuous-scroll take; the 花鸟 gallery
    //    stays torn out — those belong to the 2F scroll wall.) z-convention here: proud = SMALLER z (toward hall). ──
    const artZ = wz - 0.06;                                                                                 // art plane, proud of the cream wall
    // A2 — DOMINANT MOTIF: ONE continuous horizontal narrative craft-SCROLL (长卷) of shaomai-trade figures.
    //   Ground truth (5 real photos + the finished floorplan, refs/ground-truth-1F-photos.md): the real left
    //   wall is a SINGLE continuous handscroll, NOT a row of separate portraits. LOOK authored M.scrollPainting
    //   (a WIDE full-bleed 长卷) for exactly this. Place it as one wide framed plane over the tan band. (The old
    //   7-portrait row + M.portraitBand are retired — M.portraitBand is earmarked for the 2F scroll wall.)
    {
      const sw = 5.6, sh = 0.92, sx = 1.75, sy = 1.98;                                                       // one wide 长卷 (~6:1) across the mid-hall run, clear of the elevator (−1.58) + the cert cluster (5.5+)
      box(sw + 0.08, sh + 0.10, 0.03, sx, sy, artZ, M.frame, { shadow: true });                              // slim dark frame around the whole scroll
      plane(sw, sh, sx, sy, artZ - 0.02, M.scrollPainting, Math.PI);                                          // the continuous figural handscroll (full-bleed; do NOT tile)
    }
    // A3 — dense AWARDS/CERTS mosaic at the +X window end (bible 43/102/143). Thin dark frame + a per-item z-stagger
    //   so the tight, overlapping salon hang LAYERS cleanly (no coplanar z-fight); density decays right→left so the
    //   eye keys to the bright window corner (bible 143: glass fronts catch the storefront day).
    let _certN = 0;
    const cert = (fw, fh, fx, fy, tmat) => { const z = artZ - _certN++ * 0.006; box(fw + 0.05, fh + 0.05, 0.03, fx, fy, z, M.frame, { shadow: true }); plane(fw, fh, fx, fy, z - 0.02, tmat, Math.PI); };  // slim dark frame; art plane proud of it
    cert(0.50, 0.66, 8.12, 1.55, M.laoZihaoCert);                                                           // window-corner stack (tightest)
    cert(0.42, 0.56, 8.15, 2.02, M.laoZihaoCert);
    cert(0.62, 0.44, 7.42, 1.32, M.histPhotoShop);
    cert(0.62, 0.44, 7.42, 1.80, M.histPhotoGroup);
    cert(0.42, 0.56, 6.78, 1.34, M.laoZihaoCert);
    cert(0.50, 0.36, 6.72, 1.86, M.histPhotoShop);
    cert(0.46, 0.60, 6.14, 1.42, M.laoZihaoCert);
    cert(0.52, 0.37, 6.12, 1.92, M.histPhotoGroup);                                                         // thinning toward mid-hall
    cert(0.40, 0.53, 5.62, 1.62, M.laoZihaoCert);
    cert(0.44, 0.60, 7.78, 1.98, M.certFeiyi);                                                              // 非遗 gold-framed plaque (LOOK r4, was unused)
    cert(0.44, 0.60, 6.42, 1.98, M.certMingdian);                                                           // 中国名店 (LOOK r4, was unused)
    cert(0.62, 0.39, 7.05, 1.02, M.honorPlaque);                                                            // carved-stone 始建于1738年 plaque, lower band (LOOK r4, was unused)
    // A5 — backlit MENU lightboxes (bible 43/49): a lower menu band below the scroll + above the dado, at reading
    //   height where diners queue. LOOK's M.menuBoard = printed menu (map+emissiveMap @0.5) — a real lit board, never blown.
    for (const lx of [1.2, 3.4]) box(0.85, 0.48, 0.06, lx, 1.28, wz - 0.10, M.menuBoard, { receive: false });  // proud of the dado (LOOK menuBoard, was M.lamp)
  })();

  // RIGHT wall (z=−3.75, facing +z): GLOSS BLACK TILE near-mirror feature wall carrying the HERO 都一处
  // signboard (proud box-frame, gilt chars + 郭沫若 sig + seal, red-on-red fret) + gilt lattice pilasters +
  // ~4 gold-charactered crest discs, over a cool grey-brick dado + warm gift vitrine (detail-bible deep-dive)
  (function rightWall1F() {
    const wz = -HZ + 0.13, x0 = -1.4, x1 = 8.2, cx = (x0 + x1) / 2, w = x1 - x0;   // proud of the inner face (was +0.03 = buried)
    box(w, 0.95, 0.05, cx, 0.5, wz, M.brick);                                                            // cool grey-brick dado
    // C2 — gloss black-tile feature wall: look's M.blackTile now BAKES the ~35 cm grid (recessed joints + per-tile
    //   reflection break), so the wall is a SINGLE flat box — the texture IS the grid. (My round-2 proud-tile
    //   geometry grid × the texture grid was a grid-within-a-grid + stretched; removed per TASK. bible 4/140.)
    box(w, fh0 - 1.0, 0.05, cx, (0.98 + fh0) / 2, wz, M.blackTile);                                       // main hero wall (x −1.4..8.2, 9.6 m — the texture is baked for this span)
    box(3.6, 1.8, 0.03, 2.2, 2.0, wz + 0.03, M.bronzeMirror, { receive: false });                        // entry bronze-tinted MIRROR zone behind the red hero board — warm-bronze reflection where the amber entry light hits (bible 135/195)
    box(2.66, 1.1, 0.06, 2.2, 2.0, wz + 0.08, M.lacBlack);                                               // proud box-frame backing (standoff → float shadow)
    box(2.5, 0.94, 0.12, 2.2, 2.0, wz + 0.18, M.plaque, { shadow: true });                              // HERO 都一处 signboard
    // raised 3D RED-on-red KEY-FRET (回纹/hui-wen) surround on the hero board — MODELLED as fret molding, not
    //   painted flat. ★ bible CORRECTIONS-OVERRIDE line 5 (supersedes deep-dive 140) + TASK.md §5 "red-on-red
    //   stays": the fret border is RED-on-red raised lacquer, NO gold — only the 4 chars + 郭沫若 sig + seal are
    //   gilt (those live baked in M.plaque). A 4-bar vermilion ring frames the plaque OUTSIDE its footprint (never
    //   covers the signboard); a DEEPER-red (M.oxblood) fret sits proud → the raised relief reads red-on-red.
    (function heroKeyFret() {
      const bx = 2.2, by = 2.0, halfW = 1.35, halfH = 0.57;
      box(2 * halfW + 0.14, 0.14, 0.04, bx, by + halfH, wz + 0.19, M.red, { receive: false });                        // red surround — top bar
      box(2 * halfW + 0.14, 0.14, 0.04, bx, by - halfH, wz + 0.19, M.red, { receive: false });                        // bottom bar
      box(0.14, 2 * halfH - 0.14, 0.04, bx - halfW, by, wz + 0.19, M.red, { receive: false });                        // left bar
      box(0.14, 2 * halfH - 0.14, 0.04, bx + halfW, by, wz + 0.19, M.red, { receive: false });                        // right bar
      const FG = [], unit = 0.16, gd = 0.04, gb = 0.022;                                                              // 16 cm 回 repeat, 4 cm proud, 2.2 cm bar
      const spiral = (ux, uy) => {                                                                                    // one 回 square-spiral glyph from 5 short lacquer bars (local coords)
        FG.push(_bgL(unit * 0.9, gb, gd, ux, uy - unit * 0.36, 0));
        FG.push(_bgL(gb, unit * 0.72, gd, ux - unit * 0.34, uy, 0));
        FG.push(_bgL(unit * 0.55, gb, gd, ux - unit * 0.06, uy + unit * 0.30, 0));
        FG.push(_bgL(gb, unit * 0.34, gd, ux + unit * 0.20, uy + unit * 0.06, 0));
        FG.push(_bgL(unit * 0.26, gb, gd, ux + unit * 0.06, uy - unit * 0.10, 0));
      };
      const nH = Math.round((halfW * 2) / unit), nV = Math.round((halfH * 2) / unit);
      for (let i = 0; i < nH; i++) { const ux = -halfW + (i + 0.5) * (halfW * 2 / nH); spiral(ux, -halfH); spiral(ux, halfH); }   // bottom + top runs
      for (let j = 0; j < nV; j++) { const uy = -halfH + (j + 0.5) * (halfH * 2 / nV); spiral(-halfW, uy); spiral(halfW, uy); }   // left + right runs
      const fret = new THREE.Mesh(mergeGeometries(FG), M.oxblood);                                                    // DEEPER-red raised lacquer fret (NO gold — override line 5)
      fret.position.set(bx, by, wz + 0.24); fret.castShadow = true; fret.receiveShadow = true; group.add(fret);       // proud of the vermilion ring → red-on-red raised relief; decorative (counts hold)
    })();
    // gold ICE-RAY quatrefoil-fret pilasters flanking the board (bright gold fret on black — photo signature)
    for (const px of [0.35, 4.05]) latticePanel(px, 1.95, wz + 0.06, 0.5, 1.7, 0, M.goldLattice, { cell: 0.16, back: M.lacBlack });
    // ROUND dark-wood crest plaques — asymmetric cluster of varied discs hung high-right of the hero board
    //   (bible 142: ~3–5 discs 40–60 cm dia, carved gilt chars). cyl axis is Y → rotation.x=π/2 lays the round
    //   face toward the hall (+z). Front ~wz+0.06 (old-square standoff). SEAM: M.medallion reads a single '都'.
    const crest = (dx, dy, r, cast) => { const d = cyl(r, r, 0.05, dx, dy, wz + 0.085, M.medallion, { seg: 40, shadow: cast }); d.rotation.x = Math.PI / 2; };
    crest(5.15, 2.42, 0.30, true);    // 60 cm — cluster anchor (float-shadow on the 2 biggest only; caster budget)
    crest(5.95, 2.55, 0.22, false);   // 44 cm — tucked high, up-right
    crest(6.55, 2.10, 0.26, true);    // 52 cm — steps down to the right
    crest(6.05, 1.78, 0.20, false);   // 40 cm — fills the low asymmetric gap
    crest(6.95, 2.62, 0.19, false);   // 38 cm — highest & furthest right, scatters the cluster
    // warm LED string-lights washing the top edge of the black-tile wall (reflects as bright points — photo)
    box(w - 0.4, 0.06, 0.05, cx, fh0 - 0.18, wz + 0.04, M.lampEdge, { receive: false });                // warm LED string — soft edge-glow tier (CORE-MAT-03)
    // B5/seam — gift VITRINES: a ROW of dark-framed glass display cabinets (M.vitrineGlass fronts + M.vitrineGlow
    //   jewel-box interior glow) along the black-tile wall — the retail "wow" (bible 144 + RENDER PRIORITY 147).
    const vitrine = (vx, w) => {
      const vz = wz + 0.30, hw = w / 2;
      box(w + 0.06, 0.46, 0.5, vx, 0.23, vz - 0.03, M.woodDk, { shadow: true });                          // solid BASE cabinet
      box(w + 0.12, 0.05, 0.56, vx, 0.49, vz - 0.03, M.woodDk);                                           // plinth cap
      box(w - 0.04, 0.9, 0.42, vx, 1.02, vz, M.vitrineGlass, { receive: false });                         // glass display box
      box(w - 0.18, 0.78, 0.34, vx, 1.02, vz - 0.03, M.vitrineGlow, { receive: false });                  // internal jewel-box glow + product
      for (const px of [vx - hw, vx + hw]) box(0.05, 1.02, 0.48, px, 1.03, vz, M.woodDk);                 // corner posts
      box(w + 0.1, 0.06, 0.5, vx, 1.5, vz, M.woodDk);                                                      // cornice / top rail
      box(w + 0.1, 0.05, 0.5, vx, 0.56, vz, M.woodDk);                                                     // bottom rail
      box(0.03, 0.9, 0.02, vx, 1.02, vz + 0.21, M.woodDk);                                                 // central vertical MULLION
      box(w - 0.06, 0.03, 0.02, vx, 1.02, vz + 0.21, M.woodDk);                                            // horizontal shelf MULLION
    };
    for (const [vx, w] of [[7.4, 0.85], [6.15, 0.85], [4.9, 0.85]]) vitrine(vx, w);                        // a row of three cabinets
    // extend the dado + gloss-tile band into the reception stretch so the wall behind the counter reads dressed (1F-GEO-06)
    box(2.1, 0.95, 0.05, -2.45, 0.5, wz, M.brick);                                                       // grey-brick dado continuation
    // reception-stretch black-tile band (x −3.5..−1.4, 2.1 m) — a plane with U scaled to the 9.6 m hero span so the
    //   baked 27-col tile module matches (else the grid compresses to fine tiles here; SEAM-r2-materials note)
    { const g = new THREE.PlaneGeometry(2.1, fh0 - 1.0); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (2.1 / 9.6)); uv.needsUpdate = true;
      const m = new THREE.Mesh(g, M.blackTile); m.position.set(-2.45, (0.98 + fh0) / 2, wz + 0.001); m.receiveShadow = true; group.add(m); }
  })();

  // A2 — DADO ASSEMBLY (craft de-box, floor1-craft.md): lift the flat brick-box dado into a proper layered wall
  //   base — a dark bluestone PLINTH course grounding it, the existing 青砖 field, an A8 shadow-gap reveal, and a
  //   proud 3-step TAN-MARBLE CAP RAIL (the marble band the photos show above the 青砖; ground-truth-1F-photos.md
  //   §C) at a shared 0.95 m datum (E2). Photo-faithful: Duyichu's dado is 青砖 + a marble band, NOT wood wainscot,
  //   so NO fake framing. Decorative only — no colliders, so counts hold 64/46/13. MAT SEAM (LOOK): swap the
  //   placeholder M.marbleBrown cap / M.stone plinth for dedicated tan-marble + bluestone dado mats if authored.
  (function dado1F() {
    const CAP = [[0.055, 0.030], [0.090, 0.048], [0.058, 0.024]];   // cap-rail molding: [projection toward hall, height], stacked UP (fillet → proud bullnose → fillet)
    const run = (x0, x1, wz) => {
      const L = x1 - x0, cx = (x0 + x1) / 2, hs = wz > 0 ? -1 : 1;   // hs = sign toward the hall (proud detail faces the room)
      bbx(L, 0.12, 0.075, cx, 0.06, wz + hs * 0.038, M.stone);        // dark-stone PLINTH course, proud ~3.8 cm — grounds the dado
      bbx(L, 0.014, 0.02, cx, 0.892, wz + hs * 0.012, M.woodDk);      // A8 shadow-gap reveal groove just under the cap
      let y = 0.905;
      for (const [proj, ht] of CAP) { y += ht / 2; bbx(L, ht, proj, cx, y, wz + hs * proj / 2, M.marbleBrown); y += ht / 2; }   // proud tan-marble cap rail
    };
    const wzL = HZ - 0.13, wzR = -HZ + 0.13;
    run(-7.95, ELEV.x0, wzL);      // +Z / LEFT (scroll) wall — run left of the elevator
    run(ELEV.x1, 8.45, wzL);       // +Z / LEFT (scroll) wall — main hall run, right of the elevator
    run(-3.50, 8.20, wzR);         // −Z / RIGHT (signboard) wall — full run
  })();

  // A7 — stair-shaft "courtyard shopfront" facade: a grey clay barrel/pan-tile PENT EAVE (檐) crowning the
  //   dark-wood staff-door wall, replacing the old chaotic red-band / gold-frame / blown-lightbox dressing.
  //   Grey clay barrel tiles (筒瓦) over a sloping pan-tile field (板瓦), a row of round drip-tile ends (瓦当)
  //   along the leading edge, on a warm-timber fascia/rafter band carrying the horizontal motto plaque.
  //   (detail-bible §FAUX PENT-ROOF EAVE, line 31.)
  (function tiledEave1F() {
    const fx = SHAFT.x1;                       // the shaft face plane at x=−3.57 (faces the hall, +X)
    const ez0 = 0.62, ez1 = 2.50;             // eave Z span — the visible stair facade, clear of the elevator corner (z 2.57)
    const eL = ez1 - ez0, ecz = (ez0 + ez1) / 2;
    const proj = 0.40;                         // eave projection into the hall (bible: 30–45 cm)
    const tilt = -15 * Math.PI / 180;          // gentle down-slope toward the drip edge
    const topY = 2.64;                         // high point where the roof meets the wall (crowns the 2.1 m door header)
    const slabLen = proj / Math.cos(tilt);     // slope length along the pitch
    const edgeY = topY - slabLen * Math.sin(-tilt);   // drip-edge height (~2.53)

    // ── grey clay TILE roof (merged, M.tileRoof): sloping pan-tile field (板瓦) + convex barrel ribs (筒瓦)
    //    + round drip-tile ends (瓦当). Pivot at the wall/top line; the group tilts down toward the drip. ──
    const roof = new THREE.Group();
    roof.position.set(fx, topY, ecz); roof.rotation.z = tilt; roof.receiveShadow = true; group.add(roof);
    const TG = [];
    { const g = new THREE.BoxGeometry(slabLen + 0.05, 0.035, eL + 0.04); g.translate(slabLen / 2, -0.02, 0); TG.push(g); }   // pan-tile field, embedded into the wall at the top
    const ribR = 0.026, pitch = 0.075, n = Math.max(2, Math.round(eL / pitch));                            // barrel ribs ~7.5 cm o.c. (bible: ridges 6–8 cm apart)
    for (let i = 0; i <= n; i++) {
      const z = -eL / 2 + (i * eL) / n;
      const r = new THREE.CylinderGeometry(ribR, ribR, slabLen, 10); r.rotateZ(Math.PI / 2); r.translate(slabLen / 2, 0.006, z); TG.push(r);   // convex barrel tile
      const d = new THREE.CylinderGeometry(0.032, 0.032, 0.024, 14); d.rotateZ(Math.PI / 2); d.translate(slabLen + 0.006, 0.006, z); TG.push(d); // 瓦当 round drip-end (~6 cm, faces +X)
    }
    const tiles = new THREE.Mesh(mergeGeometries(TG), M.tileRoof); tiles.receiveShadow = true; tiles.castShadow = true; roof.add(tiles);
    // continuous grey drip-tile course (滴水) just under the 瓦当 — reads the whole eave edge as tile, not studs
    box(0.06, 0.05, eL + 0.02, fx + proj + 0.004, edgeY - 0.03, ecz, M.tileRoof, { receive: false });

    // ── warm-timber FASCIA + rafter tails (封檐板 + 椽头), horizontal — the eave's warm underside band ──
    const WG = [];
    { const g = new THREE.BoxGeometry(0.05, 0.13, eL + 0.02); g.translate(fx + proj + 0.006, edgeY - 0.115, ecz); WG.push(g); }   // slim fascia board, hangs just below the drip course
    const rn = Math.max(2, Math.round(eL / 0.32));
    for (let i = 0; i <= rn; i++) { const z = ez0 + 0.05 + (i * (eL - 0.10)) / rn; const g = new THREE.BoxGeometry(proj + 0.02, 0.04, 0.05); g.translate(fx + proj / 2 - 0.01, edgeY - 0.075, z); WG.push(g); }   // rafter tails poking to the drip
    const timber = new THREE.Mesh(mergeGeometries(WG), M.eaveFascia); timber.castShadow = true; group.add(timber);   // LOOK eaveFascia (was M.beamWood) — warm 封檐板 fascia/rafter band

    // ── horizontal motto plaque (匾), on the wall over the staff doorway, hung under the eave (bible line 31).
    //    A dark-lacquer field in a warm-timber frame (the substrate for a gilt motto), mounted PROUD of the
    //    wall's hall-side face (x=−3.48). Gilt-character texture is LOOK's domain (cross-lane seam). ──
    box(0.05, 0.28, 1.06, fx + 0.105, 2.24, 1.1, M.beamWood, { receive: false });   // timber frame
    plane(0.94, 0.235, fx + 0.14, 2.24, 1.1, M.mottoPlaque, Math.PI / 2);           // SEAM: gilt 天道酬勤 匾 (look's M.mottoPlaque, 4:1) — replaces the M.lacBlack placeholder field
  })();

  // COUNTER SOFFIT (coordinator R3 §5) — bible 27: a dropped rectangular cream BULKHEAD over the reception/
  //   service counter, clean square reveal (no crown), carrying a DENSE downlight row, from whose underside the
  //   A7 tiled eave springs. One cream band runs along the x=−3.57 service wall from the reception end (z −3.74)
  //   to z 2.55 (short of the elevator opening at 2.57) — so it crowns the eave (z 0.62..2.50) AND sits over the
  //   reception counter. M.wall (#e9e2d2) ≈ bible's cream #e8e3da. All decorative → counts hold 64/46/13.
  (function counterSoffit1F() {
    const soffH = 0.42, soffCtrY = fh0 - 0.001 - soffH / 2, drop = 0.55, dlY = fh0 - soffH - 0.04;   // bottom ~2.98 (clears the 2.64 eave top; clean square reveal)
    box(drop, soffH, 6.29, SHAFT.x1 + drop / 2, soffCtrY, -0.595, M.wall);                            // cream bulkhead band, x −3.57..−3.02, z −3.74..2.55
    for (const dz of [-3.3, -2.6, -1.9, -1.2, -0.5, 0.9, 1.6, 2.2])                                   // DENSE warm downlight row on the underside (bible 27) — ~0.7 m o.c., closer than the main field
      box(0.14, 0.02, 0.14, SHAFT.x1 + drop / 2, dlY, dz, M.lamp, { receive: false });
  })();

  // ELEVATOR — a MOVING stainless CAB (a believable little room) that rises with the camera during the
  // ride, so the camera — sitting inside FACING the doors — watches them close, rides the closed cab up,
  // and watches them open onto the 2F altar. The fixed shaft walls stay as structure/colliders; the cab
  // group (its own floor·ceiling·light·mirror·handrails·button-panel·floor-indicator·doors) translates in Y.
  //   setCabY(y) — lift the cab · setDoors(open01) — slide the leaves · setFloor(1..2) — tick the indicator.
  (function buildElevator() {
    const { x0, x1, z0, z1 } = ELEV, cx = (x0 + x1) / 2, scz = (z0 + z1) / 2, W = x1 - x0, sD = z1 - z0;
    const topY = FLOOR_Y[1] + FH[1];
    // ── HOISTWAY WELL: dark enclosure walls (colliders) + a top cap + vertical GUIDE RAILS so the shaft reads as a
    //    real well, not a flat dark box. Then a metal CAGE frame rides on the cab. ──
    box(0.1, topY, sD, x0, topY / 2, scz, M.lacBlack, { collider: true });                              // −x well wall
    box(0.1, topY, sD, x1, topY / 2, scz, M.lacBlack, { collider: true });                              // +x well wall
    box(W, topY, 0.03, cx, topY / 2, z1 - 0.13, M.lacBlack, { collider: true });                        // +z well BACK (thin dark panel in front of the cream shell — no z-fight)
    box(W, 0.08, sD, cx, topY - 0.04, scz, M.lacBlack, { receive: false });                             // well TOP CAP (seals the hoistway crown; decorative → counts hold)
    for (const gx of [x0 + 0.07, x1 - 0.07]) box(0.05, topY, 0.14, gx, topY / 2, scz, M.metal, { receive: false });  // vertical GUIDE RAILS the cab tracks along

    // ── the moving CAB (inset 0.12 from the shaft) ──
    const cab = new THREE.Group(); group.add(cab);
    const ins = 0.12, lx0 = x0 + ins, lx1 = x1 - ins, bz = z1 - ins - 0.05;   // cab back pulled 5 cm off the shaft back → clears the dark shaft panel behind it (no z-fight)
    const IW = lx1 - lx0, ID = bz - z0, dz = (z0 + bz) / 2, CH = 2.42;
    const cbox = (w, h, d, x, y, z, mat, shadow) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z); m.castShadow = !!shadow; m.receiveShadow = true; cab.add(m); return m;
    };
    // shell — floor · SEALED ceiling · recessed light · back MIRROR · side walls · handrails (all brushed cabSteel)
    cbox(IW, 0.04, ID, cx, -0.015, dz, M.cabFloor);                                                      // dark matte floor — dropped ~flush with the slab (top +5mm, no exact-coincidence flicker; CORE-GEO-02)
    cbox(IW + 0.2, 0.1, ID + 0.08, cx, CH + 0.03, dz + 0.04, M.cabSteel);                                // ceiling — OVERSIZED into the x + back shaft gaps (but FLUSH at the door z0, not past it) + raised, so the 2F slab underside / hole edge can't peek into the ride as the cab passes y≈3.4 (SEAL)
    cbox(IW - 0.9, 0.03, ID - 0.75, cx, CH - 0.05, dz, M.cabSteel, false);                               // recessed ceiling fixture — dropped clear of the ceiling underside, no overlap band (CORE-GEO-03)
    const cabLight = new THREE.PointLight('#ffe6bc', 0.32, 3.2, 2);                                       // gentle cab light (rides with it; steady — kept low so the enclosed cab doesn't blow)
    cabLight.position.set(cx, CH - 0.3, dz); cab.add(cabLight);
    cabLight.userData.core = true;   // [int-look] elevator light — exempt from the per-floor point-light cull (CORE-LGT-01)
    cbox(IW - 0.06, CH - 0.18, 0.03, cx, CH / 2, bz, M.mirror);                                           // subtle back-wall mirror
    cbox(0.03, CH, ID, lx0, CH / 2, dz, M.cabSteel);                                                      // left wall
    cbox(0.03, CH, ID, lx1, CH / 2, dz, M.cabSteel);                                                      // right wall
    cbox(IW - 0.08, 0.04, 0.04, cx, 0.9, bz - 0.03, M.metal);                                             // handrail — back
    cbox(0.04, 0.04, ID - 0.1, lx0 + 0.03, 0.9, dz, M.metal);                                             // handrail — left
    cbox(0.04, 0.04, ID - 0.1, lx1 - 0.03, 0.9, dz, M.metal);                                             // handrail — right
    // ── CAGE FRAME on the cab exterior (the lift-cage look): 4 corner posts + top/mid/bottom rails ──
    for (const [px, pz] of [[lx0, z0], [lx1, z0], [lx0, bz], [lx1, bz]]) cbox(0.05, CH, 0.05, px, CH / 2, pz, M.metal);   // corner posts
    for (const ry of [0.06, CH / 2, CH - 0.06]) {                                                         // top / mid / bottom rails on all four sides
      cbox(IW, 0.035, 0.035, cx, ry, z0, M.metal); cbox(IW, 0.035, 0.035, cx, ry, bz, M.metal);
      cbox(0.035, 0.035, ID, lx0, ry, dz, M.metal); cbox(0.035, 0.035, ID, lx1, ry, dz, M.metal);
    }

    // ── the −z DOOR WALL (z=z0). Return panels + transom seal it; the two THICKER cab leaves (0.09) slide open;
    //    a matching FIXED LANDING door pair sits at each floor on the hall side, so cab + landing open in sync. ──
    const doorH = 2.16, openW = 1.02, oL = cx - openW / 2, oR = cx + openW / 2;
    cbox(oL - lx0, CH, 0.04, (lx0 + oL) / 2, CH / 2, z0, M.cabSteel);                                     // LEFT return panel
    const rpW = lx1 - oR, rpX = (oR + lx1) / 2;
    cbox(rpW, CH, 0.04, rpX, CH / 2, z0, M.cabSteel);                                                     // RIGHT return panel (holds the buttons)
    cbox(openW + 0.14, CH - doorH, 0.04, cx, (doorH + CH) / 2, z0, M.cabSteel);                           // transom above the opening
    const LW = 0.56, gap = 0.016, DEP = 0.09, CLOSED = LW / 2 + gap / 2, OPEN = openW / 2 + LW / 2 - 0.05;  // CLOSED → thin ~1.6 cm sliver; leaves are now DEP=9 cm thick; OPEN caps the leaf inside the shaft wall (~0.92 m clear passage)
    const L = cbox(LW, doorH, DEP, cx - CLOSED, doorH / 2, z0 + 0.055, M.cabDoor);                        // sliding cab leaf L — thicker
    const R = cbox(LW, doorH, DEP, cx + CLOSED, doorH / 2, z0 + 0.055, M.cabDoor);                        // sliding cab leaf R
    // FIXED landing door pairs at 1F (y=0) + 2F (y=FLOOR_Y[1]), parented to the WORLD (group), on the hall side.
    const mkLanding = (fy) => {
      const mk = (sx) => { const m = new THREE.Mesh(new THREE.BoxGeometry(LW, doorH, DEP), M.cabDoor); m.position.set(sx, fy + doorH / 2, z0 - 0.10); m.castShadow = true; m.receiveShadow = true; group.add(m); return m; };
      box(0.1, doorH + 0.16, DEP + 0.04, oL - 0.05, fy + (doorH + 0.16) / 2, z0 - 0.10, M.cabSteel, { receive: false });   // landing jamb L
      box(0.1, doorH + 0.16, DEP + 0.04, oR + 0.05, fy + (doorH + 0.16) / 2, z0 - 0.10, M.cabSteel, { receive: false });   // landing jamb R
      box(openW + 0.24, 0.1, DEP + 0.04, cx, fy + doorH + 0.05, z0 - 0.10, M.cabSteel, { receive: false });                // landing header
      return { L: mk(cx - CLOSED), R: mk(cx + CLOSED) };
    };
    const landings = { 1: mkLanding(0), 2: mkLanding(FLOOR_Y[1]) };
    // ── BUTTON PANEL — right return panel, WELL PROUD of the leaves (z0+0.10..0.16). Dark plate + big bright buttons. ──
    cbox(0.26, 0.74, 0.04, rpX, 1.2, z0 + 0.10, M.lacBlack);                                              // dark recessed plate
    const btnLabelMats = [];   // per-mount label mats → tracked in _indMats for dispose (textures are module-cached)
    const rbtn = (yy, mat, label) => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.04, 22), mat);
      b.rotation.x = Math.PI / 2; b.position.set(rpX, yy, z0 + 0.16); cab.add(b);                         // big round button, +z face toward the camera
      const lm = new THREE.MeshBasicMaterial({ map: _btnDigitTex(label), transparent: true, depthWrite: false });
      btnLabelMats.push(lm);
      const lp = new THREE.Mesh(new THREE.PlaneGeometry(0.088, 0.088), lm); lp.position.set(rpX, yy, z0 + 0.182); cab.add(lp);   // engraved floor numeral on the face
      return b;
    };
    const btnZ = z0 + 0.16;                                                                               // shared button base z — all three depress from here
    const btn3 = rbtn(1.44, M.cabBtn, '3'); btn3.userData.floor = 3;                                      // ③ floor-3 (top)
    const btn2 = rbtn(1.20, M.cabBtn, '2'); btn2.userData.floor = 2;                                      // ② floor-2 (middle) — the ride's setButton2 animates THIS one
    const btn1 = rbtn(0.96, M.cabBtn, '1'); btn1.userData.floor = 1;                                      // ① floor-1 (bottom)
    const buttons = { 1: btn1, 2: btn2, 3: btn3 };                                                        // SEAM (walk): raycastable button meshes, tagged by userData.floor
    const pressBtn = (b, p01) => { const on = p01 > 0.3; if (b.material !== (on ? M.lamp : M.cabBtn)) b.material = on ? M.lamp : M.cabBtn; b.position.z = btnZ - Math.min(1, Math.max(0, p01)) * 0.022; };  // shared press: >0.3 lights (M.lamp) + 0.022 depress
    // ── FLOOR INDICATORS — glowing digits. INSIDE (transom, faces the rider, ticks 1→2) + LANDING (hall side,
    //    faces the waiting camera, counts the arriving cab down startFloor→1). ──
    _dig1 = _dig1 || _digitTex('1'); _dig2 = _dig2 || _digitTex('2'); _dig3 = _dig3 || _digitTex('3');
    const digOf = (f) => (f >= 2.5 ? _dig3 : f >= 1.5 ? _dig2 : _dig1);
    const mkInd = (zz, faceMinus, fixed) => {
      const m = new THREE.MeshStandardMaterial({ color: '#0b0b0b', emissive: new THREE.Color('#ffe1b0'), emissiveIntensity: 1.9, emissiveMap: _dig1, roughness: 0.6 });
      const parent = fixed ? group : cab;                                                                // fixed → a doorway fixture in world space (does NOT ride the cab)
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.04), M.lacBlack); plate.receiveShadow = true;
      plate.position.set(cx, doorH + 0.11, zz); parent.add(plate);
      const d = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.18), m);
      d.position.set(cx, doorH + 0.11, zz + (faceMinus ? -0.026 : 0.026)); if (faceMinus) d.rotation.y = Math.PI; parent.add(d);
      return m;
    };
    const indMat = mkInd(z0 + 0.05, false, false);                                                       // INSIDE — faces +z (the rider), ticks 1→2; rides the cab
    const landMat = mkInd(z0 - 0.05, true, true);                                                        // LANDING — FIXED at the ground-floor doorway (not attached to the cab) so the number tells the truth (CORE-INT-03)

    // 2F elevator-lobby dressing (in front of the doors, +Z/left): a pair of 青花 floor vases (detail-bible)
    for (const vz of [1.9, 2.3]) cyl(0.16, 0.2, 0.6, -1.2, FLOOR_Y[1] + 0.3, vz, M.qinghua, { shadow: false });

    elevator = {
      cab, leaves: { L, R }, landings, _indMats: [indMat, landMat, ...btnLabelMats],                      // inline (non-factory) mats → dispose frees these (interior-entry dispose)
      setCabY(y) { cab.position.y = Math.max(0, Math.min(FLOOR_Y[1], y)); },                              // lift the whole cab (0=1F · 3.4=2F)
      setDoors(open01) {                                                                                  // single-arg (walk owns timing) — drives BOTH the cab leaves AND the landing pair at the cab's CURRENT floor
        const off = CLOSED + (OPEN - CLOSED) * Math.max(0, Math.min(1, open01));
        L.position.x = cx - off; R.position.x = cx + off;                                                 // cab leaves
        const f = cab.position.y > FLOOR_Y[1] / 2 ? 2 : 1;                                                // current floor from cab Y
        for (const fl of [1, 2]) { const o = fl === f ? off : CLOSED, ld = landings[fl]; ld.L.position.x = cx - o; ld.R.position.x = cx + o; }  // current floor's landing syncs; the other stays shut
      },
      setFloor(f) { const t = digOf(f); if (indMat.emissiveMap !== t) { indMat.emissiveMap = t; indMat.needsUpdate = true; } },  // inside digit ticks 1→2
      setLandingFloor(f) { const t = digOf(f); if (landMat.emissiveMap !== t) { landMat.emissiveMap = t; landMat.needsUpdate = true; } },  // hall digit counts the arriving cab down
      buttons,                                                                                            // SEAM (walk): { 1:btn1, 2:btn2, 3:btn3 } — raycast targets; userData.floor also set on each mesh
      setButton1(p01) { pressBtn(btn1, p01); },                                                           // ① press: light + depress — lets a rider select down/1F from 2F
      setButton2(p01) { pressBtn(btn2, p01); },                                                           // ② press (frozen behaviour — the ride uses this)
      setButton3(p01) { pressBtn(btn3, p01); },                                                           // ③ press: light + depress — 3F-ready
    };
    elevator.setCabY(0); elevator.setDoors(0); elevator.setFloor(1); elevator.setLandingFloor(1);
    elevator.setButton1(0); elevator.setButton2(0); elevator.setButton3(0);   // idle: 1F, doors closed (cab arriving), all buttons unlit
  })();

  // reception counter — RIGHT/−Z (back-right, under the 都一处 calligraphy wall); body 0.6 deep; z −0.39→−3.74
  (function reception1F() {
    const zc = -(0.39 + 3.74) / 2, zl = 3.74 - 0.39;
    box(0.6, 1.05, zl, SHAFT.x1 - 0.3, 0.52, zc, M.wood, { collider: true, shadow: true });             // counter body
    box(0.7, 0.06, zl + 0.1, SHAFT.x1 - 0.3, 1.08, zc, M.marbleBrown);                                  // stone top
    // B3 — counter FACE joinery: frame-and-panel front (proud dark-wood stiles/rails over the honey body),
    //   a profiled counter EDGE nosing on the stone top, and a recessed toe-KICK shadow at the base.
    const rf = SHAFT.x1 - 0.005;   // counter front face (+X side), proud a hair of the honey body
    box(0.03, 0.14, zl, rf, 0.98, zc, M.woodDk);                                                        // top rail
    box(0.03, 0.16, zl, rf, 0.17, zc, M.woodDk);                                                        // bottom rail
    for (const sz of [-3.70, -2.85, -2.00, -1.15, -0.45]) box(0.03, 0.70, 0.05, rf, 0.55, sz, M.woodDk); // stiles → the honey body reads as recessed panels between
    box(0.76, 0.03, zl + 0.14, SHAFT.x1 - 0.3, 1.045, zc, M.marbleBrown);                               // profiled EDGE nosing under the stone-top rim
    box(0.02, 0.12, zl - 0.14, rf + 0.005, 0.06, zc, M.lacBlack, { receive: false });                   // dark toe-KICK band under the overhanging bottom rail
    box(0.12, 0.9, zl - 0.4, SHAFT.x1 - 0.66, 1.9, zc, M.lamp, { receive: false });                     // fascia glow
    cyl(0.16, 0.16, 0.5, -3.8, 1.36, -1.0, M.metal, { shadow: false });                                 // stainless tea urn — ON the counter top (was floating ~1m out in the room)
    boxlight(-3.8, 1.11, -1.5); boxlight(-3.8, 1.11, -2.5);                                              // backlit menu/display boxes — SAT on the counter (were floating ~2m out mid-room)
    // (removed the four counter stools: not in any photo — they were a code-fix to use the dead stool prop, and read as random cylinders in the aisle)
  })();

  // prep room — RIGHT/−Z (follows the reception): x −8.75→−5.37, z −3.75→−0.39; +X service pass + z=−0.39 divider
  (function prep1F() {
    box(0.2, fh0, 3.36, -5.37, fh0 / 2, -(0.39 + 3.75) / 2, M.wall, { collider: true });                // +X wall of prep
    box(HX - 5.37, fh0, 0.2, (-HX - 5.37) / 2, fh0 / 2, -0.39, M.wall, { collider: true });             // z=−0.39 divider (prep | service passage)
    box(1.4, 1.0, 0.1, -5.34, 1.1, -1.2, M.red, { receive: false });                                    // red pass counter over the opening
    // B4 — open-kitchen SERVICE LINE (bible 95/144): a stainless metal-rimmed counter carrying tall bamboo
    //   steamer TOWERS (stacked 蒸笼 + domed woven lids) and a wok RANGE. All decorative (no colliders → counts hold).
    const sx = -5.12, ctop = 1.5;
    box(0.6, 0.92, 2.6, sx - 0.06, ctop - 0.46, -1.7, M.metal, { receive: false });                     // stainless counter body
    box(0.7, 0.05, 2.66, sx, ctop, -1.7, M.steel);                                                       // counter top slab
    box(0.05, 0.07, 2.66, sx + 0.35, ctop + 0.03, -1.7, M.steel);                                        // raised stainless RIM along the front (reception-facing) edge
    const steamerTower = (tx, yb, tz, n) => {
      for (let i = 0; i < n; i++) cyl(0.165, 0.165, 0.085, tx, yb + 0.085 * i + 0.042, tz, M.bamboo, { seg: 16 });   // stacked baskets
      const ly = yb + 0.085 * n;
      cyl(0.185, 0.165, 0.05, tx, ly + 0.025, tz, M.bamboo, { seg: 16 });                                // flared lid rim
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), M.bamboo); dome.position.set(tx, ly + 0.05, tz); dome.receiveShadow = true; group.add(dome);  // shallow woven dome lid
    };
    for (const tz of [-2.55, -2.15, -1.75]) steamerTower(sx, ctop + 0.03, tz, 7);                        // three tall towers
    for (const wz of [-0.95, -0.55]) {                                                                   // wok range — dark burner wells + wok bowls set into the top
      cyl(0.21, 0.21, 0.05, sx, ctop + 0.01, wz, M.lacBlack, { seg: 20 });                               // burner well ring
      const wok = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 9, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48), M.metal); wok.position.set(sx, ctop + 0.02, wz); group.add(wok);  // wok bowl (lower cap)
    }
    box(0.1, 0.7, 0.7, -5.33, 1.7, -1.2, M.lamp, { receive: false });                                   // pass glow
    // [int-look] 1F-LGT-01: warm practical INSIDE the deep -z prep room so the open kitchen glows through the pass
    // instead of reading as a black void. Steady + NOT in lanterns[] (counts unchanged); floor-culled by world-Y.
    const prepLight = new THREE.PointLight('#ffcf8e', 3.0, 4.0, 2);
    prepLight.position.set(-6.3, 2.0, -1.2); group.add(prepLight);
  })();

  // D1 — CANTEEN LIFE (standalone props; bible 95/108/145): a till + water bottles at the reception, a potted
  //   pothos by the entrance, and a floor-standing A-frame menu/promo sign. Per-table caddies/tent-cards are instanced.
  (function canteenLife1F() {
    const rx = SHAFT.x1 - 0.35, rtop = 1.14;                                                            // reception counter top
    box(0.26, 0.13, 0.32, rx, rtop + 0.065, -1.35, M.metal, { shadow: true });                          // TILL / register body
    box(0.22, 0.15, 0.03, rx + 0.02, rtop + 0.16, -1.42, M.lacBlack, { receive: false });               // register screen
    for (const wz of [-0.85, -0.68, -0.51]) cyl(0.028, 0.028, 0.19, rx + 0.06, rtop + 0.095, wz, M.glass, { shadow: false });   // water bottles (昆仑山)
    // potted POTHOS tucked into the +X/+Z entrance CORNER beside the emperador pier (out of the window bay +
    //   walkway; window-side greenery per bible 108, but framing the corner rather than blocking a window)
    const px = 8.4, pz = 3.4;
    cyl(0.17, 0.13, 0.34, px, 0.17, pz, M.woodDk, { shadow: true });                                     // pot
    for (let i = 0; i < 9; i++) { const a = i * 0.72, r = 0.11 + (i % 3) * 0.03; box(0.05, 0.42 + (i % 3) * 0.12, 0.05, px + Math.cos(a) * r, 0.5, pz + Math.sin(a) * r, M.dracaena, { ry: a, receive: false }); }  // spraying fronds
    // floor-standing A-FRAME menu/promo sign near the entry
    const ax = 6.6, az = 1.9;
    for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 0.025), M.cloth); m.rotation.x = s * 0.18; m.position.set(ax, 0.5, az + s * 0.095); m.castShadow = true; group.add(m); }   // two leaning laminate boards
    box(0.5, 0.04, 0.22, ax, 0.05, az, M.woodDk);                                                        // base foot
    // E — OPEN-STEAMING display on the reception counter, dining-facing (the B4 prep line is walled off behind
    //   the fascia; bring the canteen's signature steaming 烧麦 into the dining view). 2 short 蒸笼 stacks + lids.
    const stx = SHAFT.x1 - 0.18;
    for (const sz of [-1.85, -2.45]) {
      for (let i = 0; i < 4; i++) cyl(0.15, 0.15, 0.08, stx, 1.16 + i * 0.08, sz, M.bamboo, { seg: 16 });
      const ly = 1.16 + 4 * 0.08;
      cyl(0.165, 0.15, 0.045, stx, ly + 0.02, sz, M.bamboo, { seg: 16 });                                // flared lid rim
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 7, 0, Math.PI * 2, 0, Math.PI * 0.42), M.bamboo); dome.position.set(stx, ly + 0.045, sz); dome.receiveShadow = true; group.add(dome);   // woven dome lid
    }
  })();

  // BACK DOOR — the staff stairwell opens from a door in the −X back wall (very back, +Z, at the landing)
  (function backDoor1F() {
    const bz = 2.05;
    box(0.16, 2.35, 1.3, -HX + 0.09, y0 + 1.18, bz, M.beamWood);                                        // door frame
    box(0.06, 2.1, 1.0, -HX + 0.18, y0 + 1.05, bz, M.woodDk, { collider: true });                       // door leaf
    box(0.05, 0.34, 0.9, -HX + 0.14, y0 + 2.55, bz, M.backDoorSign);                                    // 后门 sign over the door
  })();

  // central COLUMN (coordinator R3 §3): OPEN black square-lattice FRET on all 4 faces (gaps reveal the lacquer
  // core), a draping POTHOS vine cascading down the front-left of the −z hero face (was a solid green slab), a
  // black planter base w/ dracaena + cut gladioli, the plain red name-board, and the PERMANENT 福 中国结 knot.
  (function column1F() {
    const cx = 2.44, cz = 0.01, s = 0.85;
    box(s, fh0, s, cx, fh0 / 2, cz, M.lacBlack, { collider: true, shadow: true });                       // black lacquer core
    // OPEN black-lacquer square-lattice on all 4 faces (bible 155/161): step-fret proud of the near-black core
    //   (the L672 box), gaps reveal it — a "courtyard-window" read, not 4 flat slabs. back:false = the core IS the
    //   backing. cell 0.12 ≈ bible's 10–12 cm openings; latticePanel's 0.035 bar ≈ the 2–3 cm muntin.
    //   SEAM: LOOK may retone M.woodDk → satin BLACK lacquer (#1a1917) for a more photo-true fret.
    latticePanel(cx, fh0 / 2, cz + s / 2 + 0.03, s, fh0 - 0.30, 0, M.columnLacquer, { cell: 0.12, back: false });            // +z (LOOK columnLacquer, was M.woodDk)
    latticePanel(cx, fh0 / 2, cz - s / 2 - 0.03, s, fh0 - 0.30, Math.PI, M.columnLacquer, { cell: 0.12, back: false });      // −z (hero front)
    latticePanel(cx + s / 2 + 0.03, fh0 / 2, cz, s, fh0 - 0.30, Math.PI / 2, M.columnLacquer, { cell: 0.12, back: false });  // +x
    latticePanel(cx - s / 2 - 0.03, fh0 / 2, cz, s, fh0 - 0.30, -Math.PI / 2, M.columnLacquer, { cell: 0.12, back: false }); // −x
    // draping POTHOS vine down the front-left of the −z hero face (bible 158/168) — replaces the solid green slab;
    //   3 trailing strands (stem segments + drooping heart-leaf cards) merged into ONE M.dracaena mesh (draw-call economy).
    (function pothosVine() {
      const vz = cz - 0.53, drop = 2.2, segN = 13, VG = [];                                                           // proud of the −z fret (−0.445) + the red board (−0.475); long cascade per ground-truth photos
      for (const sx of [cx - 0.40, cx - 0.30, cx - 0.20]) {                                                           // biased −x = front-left; drapes over the plain red board's left, softening the corner
        for (let k = 0; k < segN; k++) {
          const y = 3.35 - (k / (segN - 1)) * drop, sway = Math.sin(k * 0.9 + sx) * 0.05;
          { const g = new THREE.BoxGeometry(0.014, drop / segN + 0.02, 0.014); g.translate(sx + sway, y, vz); VG.push(g); }        // trailing stem segment
          for (const sgn of [-1, 1]) { const g = new THREE.BoxGeometry(0.11, 0.075, 0.006); g.rotateZ(sgn * 0.45); g.rotateX(-0.3); g.rotateY(sgn * 0.6); g.translate(sx + sway + sgn * 0.06, y, vz + 0.012); VG.push(g); }  // 2 heart-leaf cards/node, drooping down+out
        }
      }
      const vine = new THREE.Mesh(mergeGeometries(VG), M.dracaena); vine.receiveShadow = true; group.add(vine);        // decorative — no collider (counts hold 64/46/13)
    })();
    box(0.74, 0.94, 0.03, cx, 2.1, cz - s / 2 - 0.06, M.red);                                            // plain red lacquer name-board (都一处 板 REMOVED — the calligraphy appears once, on the 1F right wall)
    box(s + 0.30, 0.14, s + 0.30, cx, 0.07, cz, M.woodDk, { collider: true });                           // low floor planter tray (ground-truth: no raised black plinth ring)
    for (let i = 0; i < 6; i++) { const a = i * 1.05; box(0.04, 0.85, 0.04, cx + Math.cos(a) * 0.22, 0.78, cz + Math.sin(a) * 0.22, M.dracaena, { ry: a }); } // dracaena strap leaves
    for (const gx of [-0.16, 0.08, 0.2]) box(0.03, 0.6, 0.03, cx + gx, 0.66, cz + 0.32, M.gladioli);     // cut yellow gladioli spikes
    // permanent red 福 中国结 + gold tassel on the column front (bible 157/165 — a standing everyday feature, not seasonal)
    box(0.05, 0.44, 0.40, cx - s / 2 - 0.10, 1.55, cz, M.red);                                            // 福 medallion board
    box(0.04, 0.16, 0.05, cx - s / 2 - 0.10, 1.26, cz, M.red);                                            // knot cord
    for (const tz of [-0.06, 0, 0.06]) box(0.02, 0.18, 0.02, cx - s / 2 - 0.10, 1.08, cz + tz, M.gladioli);  // gold tassel strands
  })();

  // (the +z window corner x>4.9 is filled by the STANDARD dining tables — see the +z flank row below,
  //  extended symmetric with the −z flank — so the window side matches the normal layout, no special booths)

  // central dining FIELD — tables in the FLANKING zones only; a ~1.2 m corridor around the DRAWN path
  // (path1 z≈1.75 · gap z≈−1.79 · path2 x≈−2.41) stays CLEAR (ADDENDUM binding). 1F chairs = §12-G.
  (function diningField1F() {
    // ~1.95 m spacing (so neighbouring 4-tops' chairs clear each other). Per coordinator: fitting FOUR
    // inward-facing chairs matters MORE than strict clearance — the drawn-path corridor is RELAXED (chairs
    // may sit near the walking lanes, just never a table/chair centred ON the path or inside the column).
    const rows = [
      { z: 0.0, xs: [-0.4, 3.9, 5.85] },                     // central band (column occupies x 1.9–3.0; dropped the x=7.8 top — it sat dead-centre on the ENTRY axis, blocking the A6 vestibule; window seating stays on the ±z flanks)
      { z: -3.05, xs: [-0.3, 1.65, 3.6, 5.55, 7.5] },        // deep −z flank
      { z: 3.05, xs: [-0.3, 1.65, 3.6, 5.55, 7.5] },        // +z flank — extended to the window corner (normal 4-tops, symmetric w/ −z)
    ];
    const inColumn = (x, z) => x > 1.72 && x < 3.16 && z > -0.72 && z < 0.74;   // planter footprint + a small margin
    const CH = [[0.60, -0.42, -Math.PI / 2], [0.60, 0.42, -Math.PI / 2], [-0.60, -0.42, Math.PI / 2], [-0.60, 0.42, Math.PI / 2]]; // [dx,dz,out] — 2+2 on the LONG (±x) sides, spread for the wider table
    for (const r of rows) for (const tx of r.xs) {
      if (inColumn(tx, r.z)) continue;                       // never a table on the column
      sqTable(tx, y0, r.z, { seats: 4 });                    // rectangular 2+2 with per-seat settings
      for (const [dx, dz, out] of CH) {
        const cx = tx + dx, cz = r.z + dz;
        if (inColumn(cx, cz)) continue;   // only skip a chair inside the column (path/wall clipping to be tidied later, per user)
        chair1(cx, y0, cz, out);
      }
    }
  })();

  // 1F ceiling: exposed silver AC ductwork + white ceiling fans near the storefront (§12-I),
  // warm LED cove, downlight discs (emissive, no lights)
  (function ceiling1F() {
    box(0.5, 0.35, HZ * 2 - 0.6, 6.5, fh0 - 0.4, 0, M.metal, { receive: false });                       // silver AC duct run (front) — hung clear below the ceiling underside (was poking up through the slab; 1F-GEO-10)
    box(0.5, 0.35, HZ * 2 - 0.6, 3.5, fh0 - 0.4, 0, M.metal, { receive: false });
    for (const fx of [6.6, 3.2, -0.4]) ceilingFan(fx, fh0 - 0.12, 0.0, y0);                              // white ceiling fans
    for (const dx of [7.2, 5.0, 1.4, -1.2, -3.0]) for (const dz of [-2.4, 0, 2.4]) box(0.34, 0.04, 0.34, dx, fh0 - 0.19, dz, M.lampEdge, { receive: false }); // downlight discs — hung below the ceiling underside (1F-GEO-04) + soft edge tier (CORE-MAT-03)
    box(HX * 2 - 1, 0.1, 0.16, 0, fh0 - 0.22, HZ - 0.3, M.coveAmber, { receive: false });                // warm LED cove — honey-amber (LOOK coveAmber, was M.lampEdge)
    // A5 — HVAC supply-air DIFFUSER grilles (bible 9/180): square stepped-louver diffusers on the flat gypsum
    //   field, in the clear side zones (away from the fans/ducts/downlights); silver, matching the exposed ducts.
    const diffuser = (cx, cz) => {
      const yTop = fh0 - 0.17, size = 0.52, rings = 3, t = 0.05, G = [];
      for (let i = 0; i < rings; i++) {
        const s = size - i * 0.15, y = yTop - i * 0.035, half = s / 2 - t / 2;                          // shrinking square, stepping DOWN out of the ceiling
        for (const dz of [half, -half]) { const g = new THREE.BoxGeometry(s, 0.02, t); g.translate(cx, y, cz + dz); G.push(g); }   // ±z louver bars
        for (const dx of [half, -half]) { const g = new THREE.BoxGeometry(t, 0.02, s - 2 * t); g.translate(cx + dx, y, cz); G.push(g); }  // ±x louver bars
      }
      const m = new THREE.Mesh(mergeGeometries(G), M.metal); m.receiveShadow = true; group.add(m);
    };
    for (const dx of [6.0, 2.0, -2.5]) for (const dz of [-3.0, 3.0]) diffuser(dx, dz);                    // 6 diffusers across the two side zones
  })();

  // ═══════════════════════════════════════════════════════════════════════
  //  2F — dark timber teahouse (floor 3.4, ceiling 6.3; heights ~1:1)
  // ═══════════════════════════════════════════════════════════════════════
  const y1 = FLOOR_Y[1], fh1 = FH[1], undersoffit = 5.89;
  slab(y1, true, HZ2[0], HZ2[1], M.floor2, { elev: true });   // carve the elevator cab hole so the camera rides through
  shell(y1, true, fh1, HZ2[0], HZ2[1]);                       // outer walls at z=−3.75 & z=+10.25
  stairSet(y1, fh1);
  // perimeter ceiling soffit drop band (0.41 wide, underside 5.89) along the main-hall perimeter
  for (const sz of [-HZ + 0.2, HZ - 0.2]) box(HX * 2, 6.3 - undersoffit, 0.41, 0, (undersoffit + 6.3) / 2, sz, M.beamWood);

  // main-hall window bays (+X facade, x=+8.75): sashes z −2.60→−0.93 & +0.91→+2.57, sill 3.51 head 5.19,
  // reveal 0.8 m (real depth). Plus the secondary facade glazing on the +z extension.
  //   +X facade = SOLID wall segments AROUND the window openings (glass → __sky); no void gaps, no
  //   dead full-backing wall. Window bays stay dark WOOD-PLANK boiserie (do NOT brick — detail-bible).
  (function facade2F() {
    const gx = HX, top = y1 + fh1;                                                                       // y 3.4 → 6.3
    const wall = (yA, yB, zA, zB) => box(0.2, yB - yA, zB - zA, gx, (yA + yB) / 2, (zA + zB) / 2, M.woodDk, { collider: true, receive: false });
    // MAIN hall bays: two windows z[−2.60,−0.93] & [0.91,2.57], y[3.51,5.19]
    const mS = 3.51, mH = 5.19;
    for (const [z0, z1] of [[-2.60, -0.93], [0.91, 2.57]]) box(0.06, mH - mS, z1 - z0, gx - 0.02, (mS + mH) / 2, (z0 + z1) / 2, M.glass, { receive: false }); // glazing → sky
    wall(y1, top, HZ2[0], -2.60); wall(y1, top, -0.93, 0.91); wall(y1, top, 2.57, 0.0 + 3.75);            // piers left / mid / right of the main windows
    wall(y1, mS, -2.60, 2.57); wall(mH, top, -2.60, 2.57);                                                // sill band + head band across the main windows
    // SECONDARY hall bays: two glazings z[4.11,6.54] & [7.86,9.04], y[3.92,5.59]; carved lattice aprons below
    const sS = 3.92, sH = 5.59;
    for (const [z0, z1] of [[4.11, 6.54], [7.86, 9.04]]) {
      box(0.06, sH - sS, z1 - z0, gx - 0.02, (sS + sH) / 2, (z0 + z1) / 2, M.glass, { receive: false });  // glazing → sky
      box(0.12, sS - 3.40, z1 - z0, gx - 0.02, (3.40 + sS) / 2, (z0 + z1) / 2, M.goldLattice);            // carved lattice apron
    }
    wall(y1, top, 3.75, 4.11); wall(y1, top, 6.54, 7.86); wall(y1, top, 9.04, HZ2[1]);                    // piers around the secondary glazings
    wall(y1, sS, 4.11, 9.04); wall(sH, top, 4.11, 9.04);                                                  // sill + head bands across the secondary glazings
    for (const cz of [4.10, 6.50]) { box(0.3, fh1, 0.3, gx - 0.15, y1 + fh1 / 2, cz, M.beamWood, { collider: true, shadow: true }); box(0.42, 0.22, 0.42, gx - 0.15, 5.97 + 0.11, cz, M.beamWood); } // columns + capitals
  })();

  // window-gallery soffit (x 7.0→8.75, across both halls): exposed-beam soffit (planks 5.80, beams 5.55),
  // smoked-mirror strips, one palace lantern per bay (drum bottoms ≥5.3, over tables at x≈8.0, off the lane)
  (function windowGallery2F() {
    box(1.75, 0.1, HZ2[1] - HZ2[0], 7.87, 5.80, (HZ2[0] + HZ2[1]) / 2, M.beamWood, { receive: false }); // plank soffit
    for (const bz of [-3.0, -1.2, 0.6, 2.4, 4.2, 6.0, 7.0, 9.6]) box(0.22, 0.3, 1.75, 7.87, 5.55 + 0.15, bz, M.beamWood, { ry: Math.PI / 2 }); // cross beams — full window run, spaced to clear the smoked-mirror strips (−1.75/1.75/5.0/8.0) + lanterns; dead x-branch (bz>3 ? 7.87 : 7.87) removed (2F-DEAD-01)
    for (const bz of [-1.75, 1.75, 5.0, 8.0]) box(1.6, 0.06, 0.9, 7.87, 5.78, bz, M.mirror, { receive: false });   // smoked-mirror strips
    for (const bz of [-1.75, 1.75, 5.2, 8.4]) lanternCluster(8.0, 4.95, bz);                             // one per bay, over window tables at x≈8.0 (OFF the camera lane — hangs under the 5.80 soffit)
  })();

  // interior 仿古 eave gallery (colonnade line x≈4.80): grey-tile roof crown 5.95, eave underside 5.55,
  // black-gold 院 plaques to ~5.25, tied curtains; GATEWAY opening z +3.3→+5.0 (nothing hung, camera crosses)
  (function eaveGallery2F() {
    const ex = EAVE_X;
    for (let z = -3.0; z <= 3.3; z += 1.9) { if (z > 3.2 && z < 5.1) continue; box(0.26, fh1 * 0.9, 0.26, ex, y1 + fh1 * 0.45, z, M.beamWood, { collider: true, shadow: true }); } // posts ~1.9 o.c.
    box(0.55, 0.4, 6.6, ex, 5.75, 0.15, M.tileRoof);                                                     // grey-tile roof band crown 5.95
    box(0.3, 0.12, 6.6, ex + 0.02, 5.5, 0.15, M.beamWood);                                               // eave underside 5.55
    for (const pz of [-2.2, 0.6, 2.9]) box(0.06, 0.4, 0.7, ex - 0.3, 5.25, pz, M.hallName);              // celadon 院 court-name plaques (西院 …)
    // return along z≈+3.75 (photo-inference §11), with the GATEWAY gap z +3.3→+5.0 left OPEN (header ≥5.45)
    box(HX * 2 * 0.55, 0.3, 0.3, 2.0, 5.55, 3.75, M.beamWood);                                           // eave return (main-hall side)
    box(3.0, 0.22, 0.4, EAVE_X - 4.0, 5.62, 4.15, M.beamWood);                                           // gateway header (underside ≥5.45)
  })();

  // stair enclosure 2F face: dark 花窗 lattice wall on the shaft's hall-facing z=+0.55 (SHAFT.z0) face,
  // exhibit portion x −8.75→−4.60 (the x −4.60→−3.57 stair-head stays covered by the stairSet z-wall).
  (function exhibitFace2F() {
    const exW = -4.60 - SHAFT.x0, exCx = (SHAFT.x0 + -4.60) / 2;
    box(exW, fh1, 0.1, exCx, y1 + fh1 / 2, SHAFT.z0, M.lacBlack, { collider: true });                    // solid dark backing (enclosure)
    latticePanel(exCx, y1 + fh1 / 2, SHAFT.z0 - 0.05, exW - 0.1, fh1 - 0.1, Math.PI, M.woodDk, { cell: 0.24, back: false }); // 花窗 in front, faces −z (hall)
  })();

  // heritage exhibit (虎头匾 真迹): 3 grey-stone pedestals + glass vitrines on the z=+0.55 exhibit face,
  // facing −z into the hall; lattice transom above (filename-inference §11)
  for (let i = 0; i < 3; i++) {
    const vx = -7.8 + i * 1.25;                                                                          // within x[−8.75,−4.60]
    box(0.9, 0.9, 0.5, vx, y1 + 0.45, 0.15, M.stone, { shadow: true });                                 // pedestal
    box(0.86, 1.0, 0.46, vx, y1 + 1.4, 0.15, M.glass, { receive: false });                              // vitrine
  }
  box(3.6, 0.6, 0.1, -6.55, y1 + 2.5, 0.5, M.goldLattice);                                               // lattice transom

  // ═══ ANCESTRAL ALTAR — the 2F ARRIVAL HERO (ADDENDUM §B), framed as the camera exits the elevator.
  //     Grey-brick alcove against a dark-mirror back wall (reflects the hall + lanterns). ═══
  (function altar2F() {
    const ax = 1.3, wz = HZ2[0] + 0.13;                       // altar center x; back wall proud of the inner face (was +0.06 = mirror buried/z-fighting the cream wall)
    // alcove: SMOKED dark back panel (catches warm altar light — better than a mirror it can't fill from the static
    // env probe; 2F-MAT-01) + shallow grey-brick side returns, RAISED to meet the ceiling so no cream strip shows (2F-GEO-05)
    box(2.4, 2.75, 0.05, ax, y1 + 1.375, wz, M.altarBack);                                               // rear smoked back panel — raised
    for (const sx of [ax - 1.25, ax + 1.25]) box(0.16, 2.75, 0.4, sx, y1 + 1.375, wz + 0.2, M.brick); // shallow brick side returns (raised to match)
    box(2.7, 0.2, 0.8, ax, y1 + 2.65, wz + 0.35, M.beamWood);                                            // alcove lintel
    // dedicated warm altar practical — pools on the scroll + bronze censer without lighting the whole hall (2F-LGT-01)
    const altarLight = new THREE.PointLight('#ffcf8e', 4.0, 3.2, 2);
    altarLight.position.set(ax, y1 + 2.3, wz + 0.55); group.add(altarLight);
    // 供桌 altar table — fine ROSEWOOD (not the structural woodDk; CORE-MAT-05), pierced/carved apron + lower shelf
    box(1.7, 0.06, 0.62, ax, y1 + 0.9, wz + 0.42, M.rosewood, { collider: true, shadow: true });         // top ~0.9
    box(1.7, 0.2, 0.06, ax, y1 + 0.7, wz + 0.7, M.rosewood);                                              // apron (front) — rosewood ground
    {                                                                                                    // proud gilt openwork fret over the apron so it reads CARVED on the hero close-up (2F-GEO-04)
      const F = [_bgL(1.5, 0.03, 0.03, ax, y1 + 0.76, wz + 0.74), _bgL(1.5, 0.03, 0.03, ax, y1 + 0.64, wz + 0.74)];
      for (let i = -6; i <= 6; i++) F.push(_bgL(0.03, 0.14, 0.03, ax + i * 0.12, y1 + 0.7, wz + 0.74));
      const fret = new THREE.Mesh(mergeGeometries(F), M.goldLattice); fret.receiveShadow = true; group.add(fret);
    }
    for (const lx of [ax - 0.78, ax + 0.78]) box(0.08, 0.86, 0.5, lx, y1 + 0.45, wz + 0.42, M.rosewood); // legs
    box(1.5, 0.05, 0.5, ax, y1 + 0.28, wz + 0.42, M.rosewood);                                            // lower shelf
    // hanging scroll — QIANLONG portrait on imperial-yellow brocade + lobed silver moon-gate frame
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 20, 80), M.silverFrame); t.position.set(ax, y1 + 1.85, wz + 0.06); group.add(t);  // moon-gate aureole — smoothed (was 8×20 chunky octagon; 2F-LOD-01)
    plane(0.62, 1.35, ax, y1 + 1.8, wz + 0.08, M.brocadeYellow);                                          // imperial-yellow brocade mount
    plane(0.42, 0.95, ax, y1 + 1.85, wz + 0.09, M.scroll);                                                // emperor portrait (立轴)
    // bronze ding censer (ritual focus, center) + framed consort portrait
    cyl(0.11, 0.13, 0.22, ax, y1 + 1.05, wz + 0.42, M.censerBronze, { shadow: false });                  // 香炉
    box(0.02, 0.12, 0.04, ax, y1 + 1.18, wz + 0.42, M.red);                                              // red incense center
    box(0.26, 0.34, 0.03, ax + 0.5, y1 + 1.12, wz + 0.42, M.frame);                                      // framed Qianlong portrait (easel)
    // LEFT: 青花 vase w/ golden wheat sheaf + plate of oranges
    cyl(0.09, 0.12, 0.4, ax - 0.6, y1 + 1.14, wz + 0.42, M.qinghua, { shadow: false });
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.28; box(0.03, 0.34, 0.03, ax - 0.6 + Math.cos(a) * 0.06, y1 + 1.5, wz + 0.42 + Math.sin(a) * 0.06, M.gladioli, { ry: a }); }  // wheat sheaf 麦穗
    for (const ox of [-0.05, 0.05, 0]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), M.gladioli); o.position.set(ax - 0.28 + ox, y1 + 0.97, wz + 0.55); group.add(o); }  // oranges
    // RIGHT: plate of peaches + red gift packets + tall 青花 vase
    for (const px of [-0.05, 0.05]) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), M.porcelain); p.position.set(ax + 0.28 + px, y1 + 0.97, wz + 0.55); group.add(p); }  // peaches (pale)
    for (const rx of [0.2, 0.32]) box(0.06, 0.09, 0.02, ax + rx, y1 + 0.98, wz + 0.62, M.red);            // red gift packets
    cyl(0.1, 0.13, 0.48, ax + 0.65, y1 + 1.18, wz + 0.42, M.qinghua, { shadow: false });                 // tall 青花 vase
    // below the table: two 青花 landscape vases flanking a BLACK 福 urn
    for (const vx of [ax - 0.45, ax + 0.45]) cyl(0.1, 0.13, 0.22, vx, y1 + 0.11, wz + 0.42, M.qinghua, { shadow: false }); // shortened to clear the lower shelf (was 0.42 tall, poked through; 2F-GEO-03)
    cyl(0.16, 0.13, 0.23, ax, y1 + 0.115, wz + 0.42, M.blackUrn, { shadow: false });                     // black urn w/ gold 福 — shortened to clear the shelf (2F-GEO-03)
    box(0.18, 0.18, 0.01, ax, y1 + 0.13, wz + 0.56, M.medallion);                                        // gold 福 face (lowered onto the shortened urn)
  })();

  // heritage wall dressing (z=−3.75, +x of the altar alcove): grey brick + B&W photos + '1738' gilt niches
  (function heritageWall2F() {
    const wz = HZ2[0] + 0.13;   // proud of the inner face (was +0.06 = brick field buried behind the cream wall)
    box(7.0, 2.2, 0.06, 5.5, y1 + 1.7, wz, M.brick);                                                     // brick field (x 2.0→9.0, +x of the altar)
    for (const px of [3.3, 4.8, 6.0, 7.2]) plane(0.8, 1.0, px, y1 + 1.7, wz + 0.05, M.frieze);          // framed B&W photos
    for (const nx of [7.6, 8.2]) box(0.5, 0.6, 0.1, nx, y1 + 1.2, wz + 0.06, M.goldLattice);            // '1738' gilt lattice niches
    box(1.6, 2.4, 0.05, -7.4, y1 + 1.4, wz + 0.02, M.marbleTop);                                         // white-marble founding-story wall (incised legend) — deep −x
    box(2.0, 0.1, 0.3, -7.4, y1 + 0.12, wz + 0.2, M.lampEdge, { receive: false });                       // [int-look] pebble light-trough uplight — soft edge-glow tier (CORE-MAT-03)
  })();

  // 花窗 lattice FEATURE WALL (x=−8.75, secondary hall) — dense step-fret lattice with FOUR framed 花鸟
  //   silk paintings proud of it + calligraphy scrolls + round 团花 medallions (the photo's signature wall)
  (function scrollWall2F() {
    const z0 = 4.3, z1 = 9.9, cz = (z0 + z1) / 2, w = z1 - z0;
    box(0.06, fh1 - 0.2, w, -HX + 0.10, y1 + fh1 / 2, cz, M.lacBlack, { receive: false });                 // dark recess behind the lattice (kills the cream z-fight)
    latticePanel(-HX + 0.18, y1 + fh1 / 2, cz, w, fh1 - 0.3, Math.PI / 2, M.woodDk, { cell: 0.26, back: false }); // 步步锦 花窗 proud of the recess
    for (let i = 0; i < 4; i++) {                                                                          // framed 花鸟 paintings, proud
      const pz = z0 + 1.0 + i * 1.2;
      box(0.05, 1.5, 0.66, -HX + 0.24, y1 + 1.9, pz, M.frame);                                             // slim dark frame
      box(0.04, 1.36, 0.56, -HX + 0.28, y1 + 1.9, pz, M.red, { receive: false });                         // inner vermilion fillet
      plane(0.5, 1.28, -HX + 0.31, y1 + 1.9, pz, M.heroArt, Math.PI / 2);                                  // silk painting (faces +x)
    }
    for (const pz of [z0 + 1.6, z0 + 2.8, z0 + 4.0]) box(0.04, 0.3, 0.3, -HX + 0.22, y1 + 2.78, pz, M.medallion); // round 团花 discs between
  })();

  // baoxiang facade — the B6 subject on the far z=+10.25 wall (COMMITTED §13): door leaves + red lanterns
  (function baoxiang2F() {
    const wz = HZ2[1] - 0.08;
    box(HX * 2 - 1, fh1 * 0.9, 0.12, 0, y1 + fh1 * 0.45, wz, M.woodDk, { collider: true });             // facade wall
    for (const dx of [-1.4, 1.4]) box(1.1, 2.2, 0.1, dx, y1 + 1.1, wz - 0.08, M.red, { shadow: true }); // door leaves
    for (const dx of [-2.6, 0, 2.6]) lanternCluster(dx, y1 + 1.9, wz - 0.4, { small: true, warm: true, noLight: dx !== 0 }); // dim warm ante-glow (only the center cluster carries a light — far z=+10.25 wall)
  })();

  // demo/workshop corner — RELOCATED to the window-side corner (x≈5, z≈−3), clear of the drawn 2F loop:
  // two backlit gold honeycomb screens meeting at a corner, red stone-top demo table, drum stools, red sphere lantern
  (function demoCorner2F() {
    const dx = 5.1, dz = -3.1;
    box(0.06, 1.8, 1.0, dx - 0.5, y1 + 1.3, dz, M.goldLattice, { receive: false });                     // screen A
    box(1.0, 1.8, 0.06, dx, y1 + 1.3, dz - 0.4, M.goldLattice, { receive: false });                     // screen B (corner)
    box(1.1, 0.85, 0.7, dx, y1 + 0.42, dz + 0.05, M.oxblood, { collider: true, shadow: true });         // red stone-top demo table
    box(1.15, 0.06, 0.75, dx, y1 + 0.86, dz + 0.05, M.stone);
    for (const sx of [dx - 0.5, dx + 0.5]) cyl(0.2, 0.2, 0.45, sx, y1 + 0.22, dz + 0.05, M.oxblood, { shadow: false }); // drum stools
    const sph = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), M.lanternDrum); sph.position.set(dx, y1 + 2.2, dz + 0.05); sph.userData.bloom = true; group.add(sph);
    lanternClusterLight(dx, y1 + 2.2, dz + 0.05, { warm: true });
  })();

  // round tables (Ø1.7, marble tops, lazy susans) — placed in the FLANKING zones, ≥~1.45 m clear of the
  // drawn 2F LOOP (ADDENDUM binding). High-back 官帽椅 w/ round 都一处 medallion + blue cushions ring each.
  (function roundTables2F() {
    const spots = [[4.5, -1.3], [4.6, 1.9], [5.2, 4.8], [4.8, 8.3],   // window/eave + secondary-hall +x side
                   [-4.5, 9.2], [-1.0, 9.4], [2.2, 8.8], [-5.5, 1.2]]; // deep secondary hall + far main hall
    for (const [tx, tz] of spots) roundTable(tx, y1, tz);
  })();

  // window-bay side seating (dark-wood-plank pocket, off the loop): rect oxblood tables + 官帽椅 that
  // carry the RED '老宋' cartouche (not the round 都一处 medallion) — the by-zone chair distinction (§C)
  (function windowBays2F() {
    for (const tz of [-2.6, 1.0]) {
      box(1.2, 0.06, 0.75, 7.7, y1 + 0.75, tz, M.oxblood, { collider: true, shadow: true });            // vermilion/oxblood rect table
      box(1.2, 0.5, 0.75, 7.7, y1 + 0.45, tz, M.oxblood);
      for (const cz of [tz - 0.55, tz + 0.55]) { chair2(7.15, y1, cz, -Math.PI / 2); box(0.16, 0.22, 0.03, 6.95, y1 + 0.95, cz, M.laoSong); }
    }
  })();

  // 2F 包厢 PRIVATE ROOM (plan-implied divider) — window corner x[4.9,8.75] z[3.9,6.6] with a 垂花门
  //   doorway + 匾额, enclosed by dark-timber partitions (clear of the camera path at x>4.9)
  (function baofang2F() {
    const rx0 = 4.9, rx1 = HX, rz0 = 3.9, rz1 = 6.6, m = M.woodDk;
    box(5.6 - rx0, fh1, 0.16, (rx0 + 5.6) / 2, y1 + fh1 / 2, rz0, m, { collider: true });                 // hall-facing wall, left of door
    box(rx1 - 6.5, fh1, 0.16, (6.5 + rx1) / 2, y1 + fh1 / 2, rz0, m, { collider: true });                 // hall-facing wall, right of door
    box(0.9, fh1 - 2.1, 0.16, 6.05, y1 + 2.1 + (fh1 - 2.1) / 2, rz0, m, { collider: true });              // door header
    box(1.2, 0.28, 0.24, 6.05, y1 + 2.05, rz0 - 0.12, M.beamWood);                                        // 垂花门 lintel accent
    box(0.9, 0.3, 0.08, 6.05, y1 + 2.45, rz0 - 0.14, M.hallName2);                                        // 三五堂 hall-name 匾额 over the 包厢 door
    box(0.16, fh1, rz1 - rz0, rx0, y1 + fh1 / 2, (rz0 + rz1) / 2, m, { collider: true });                 // eave-side wall (x=4.9)
    box(rx1 - rx0, fh1, 0.16, (rx0 + rx1) / 2, y1 + fh1 / 2, rz1, m, { collider: true });                 // back wall (z=6.6)
  })();

  // 2F lantern rows in the open areas (hang from cream ceiling) — clusters carry the PointLights (§6)
  for (const [lx, lz] of [[-1.5, -1.8], [1.5, 1.5], [2.0, 6.5], [-3.0, 6.0]]) lanternCluster(lx, 5.55, lz);   // drum bottom 5.55 → tassel 5.32 ≥ 5.3, crown top 6.29 < 6.3 ceiling (lane-safe)
  // 2F ceiling fans (≥5.9) + downlight discs
  for (const fz of [-2.0, 2.0, 6.0]) ceilingFan(1.5, y1 + fh1 - 0.12, fz, y1);

  // ═══════════════════════════════════════════════════════════════════════
  //  3F — STUB (rough procedural kitchen kept, re-fit into the new extents, §3)
  // ═══════════════════════════════════════════════════════════════════════
  const y2 = FLOOR_Y[2], fh2 = FH[2];
  slab(y2, true, -HZ, HZ, M.floor2);
  shell(y2, true, fh2, -HZ, HZ, { solidFront: true });
  for (const kx of [-4, 0]) {                                                                            // dim-sum line (z≈+2.5) — hero_shaomai_station
    box(4, 0.95, 0.9, kx, y2 + 0.48, 2.5, M.metal, { collider: true, shadow: true });
    for (let i = 0; i < 5; i++) steamerAt(kx - 1.6 + i * 0.8, y2 + 0.98, 2.5);
  }
  box(6, 0.95, 0.9, -1, y2 + 0.48, -0.5, M.metal, { collider: true, shadow: true });                    // wok line (z≈−0.5) — hero_wok_range
  box(4, 0.9, 0.8, -7, y2 + 0.45, 0.0, M.metal, { collider: true });                                    // wash line (back, x≈−7)
  for (const bx of [-3, -1, 1]) { const bl = new THREE.PointLight('#ff5a1e', 3, 2.4, 2); bl.position.set(bx, y2 + 1.1, -0.5); group.add(bl); lanterns.push({ light: bl, mesh: null, base: 3, phase: lanterns.length * 1.7 }); } // burner practicals

  // ═══ WINDOW SKY — PLACEHOLDER ONLY (ADDENDUM §D). A static daylight backdrop just outside the +X
  //     glazing (storefront + 2F window bays). The real-time Beijing solar/sky + see-outside is a
  //     SEPARATE cross-lane follow-up: it swaps this mesh (find by name '__sky') and adds the angled
  //     sun. DO NOT wire the solar engine here — window OPENINGS + this hook are all this pass leaves. ═══
  (function windowSkyPlaceholder() {
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(HZ2[1] - HZ2[0] + 6, FLOOR_Y[1] + fh1 + 3), M.skyDay);
    sky.name = '__sky';
    sky.position.set(HX + 0.7, (FLOOR_Y[1] + fh1) / 2, (HZ2[0] + HZ2[1]) / 2);
    sky.rotation.y = -Math.PI / 2;                                   // faces −X, seen through the glazing
    group.add(sky);
  })();

  // ── furniture / prop builders (collect transforms → instanced at the end) ─────────────
  // square table; o.seats===4 dresses a SHARED 4-top (central steamer/teapot + a bowl+spoon per mid-side),
  // else a booth 2-top. All settings instanced (bowlXf/spoonXf/teapotXf/steamerAt) — no per-table meshes.
  function sqTable(x, y, z, o = {}) {
    sqTableXf.push([x, y, z]);
    if (o.seats === 4) {
      steamerAt(x, y + 0.79, z); teapotXf.push([x, y + 0.77, z + 0.30]);                                  // central shared steamer + teapot (along the long axis Z)
      for (const [bx, bz] of [[0.30, -0.42], [0.30, 0.42], [-0.30, -0.42], [-0.30, 0.42]]) {               // 2+2: two settings on each LONG (±x) side
        bowlXf.push([x + bx, y + 0.77, z + bz]);
        spoonXf.push([x + bx, y + 0.765, z + bz + 0.09]);
      }
      caddyXf.push([x - 0.02, y + 0.77, z - 0.34]);                                                     // D1: napkin/chopstick caddy (opposite the teapot)
      tentXf.push([x + 0.2, y + 0.78, z - 0.02]);                                                       // D1: menu tent-card
    } else {
      steamerAt(x - 0.18, y + 0.79, z + 0.08); teapotXf.push([x + 0.2, y + 0.77, z - 0.14]);
      for (const [bx, bz] of [[0, 0.28], [0.28, 0]]) bowlXf.push([x + bx, y + 0.77, z + bz]);
      caddyXf.push([x - 0.22, y + 0.77, z - 0.18]);                                                     // D1: caddy
    }
  }
  function chair1(x, y, z, out) { chair1Xf.push([x, y, z, out]); }
  function chair2(x, y, z, a) { chair2Xf.push([x, y, z, a]); }
  function stool(x, y, z) { stoolXf.push([x, y, z]); }
  function steamerAt(x, y, z) { steamerXf.push([x, y, z]); }
  function boxlight(x, y, z) { boxlightXf.push([x, y, z]); }
  function roundTable(x, y, z) {
    roundXf.push([x, y, z]);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; chair2(x + Math.cos(a) * 1.28, y, z + Math.sin(a) * 1.28, Math.PI / 2 - a); }   // yaw π/2−a → each chair faces the table CENTER (instance adds +π)
    steamerAt(x, y + 0.83, z);
  }
  function ceilingFan(x, y, z, floorY) {
    // B7 — proper fan HOUSING: ceiling canopy + downrod + a tiered motor body, then the blades hung off it
    cyl(0.10, 0.12, 0.05, x, y - 0.02, z, M.metal, { shadow: false });                                  // ceiling canopy mount
    cyl(0.022, 0.022, 0.12, x, y - 0.11, z, M.metal, { shadow: false });                                // downrod
    cyl(0.15, 0.13, 0.09, x, y - 0.20, z, M.metal, { shadow: false });                                  // motor housing (upper)
    cyl(0.10, 0.15, 0.05, x, y - 0.27, z, M.metal, { shadow: false });                                  // motor housing (lower rounded cap)
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; box(0.98, 0.022, 0.15, x + Math.cos(a) * 0.56, y - 0.22, z + Math.sin(a) * 0.56, M.cloth, { ry: a, receive: false }); }  // blades hung off the housing
  }
  // a full palace lantern (crown+drum+tassel) OR crown-only cluster; light per cluster (§5/§6).
  // `bottomY` = the drum-bottom world height (all parts share this transform; geo encodes offsets).
  function lanternCluster(x, bottomY, z, o = {}) {
    lanFrameXf.push([x, bottomY, z]);
    lanCrownXf.push([x, bottomY, z]);
    if (!o.crownOnly) lanDrumXf.push([x, bottomY, z]);
    lanTasselXf.push([x, bottomY, z]);
    if (!o.noLight) lanternClusterLight(x, bottomY + 0.2, z, o);   // emissive-only unit when a neighbour carries the cluster light
  }
  function lanternClusterLight(x, y, z, o = {}) {
    const base = o.small ? 3.0 : 5.0;
    const pl = new THREE.PointLight(o.warm ? '#ffb066' : '#ffcf9a', base, o.small ? 5 : 8, 2);
    pl.position.set(x, y, z); group.add(pl);
    lanterns.push({ light: pl, mesh: null, base, phase: lanterns.length * 1.7 });
  }

  // ── INSTANCED families (one draw call each; §9) ──
  const _bg = (w, h, d, x, y, z) => { const r = Math.min(0.013, Math.min(w, h, d) * 0.42); const g = new RoundedBoxGeometry(w, h, d, 2, r); g.translate(x, y, z); return g; };   // craft: soft chamfered edges instead of razor-sharp box corners
  // 1F 官帽椅 "official's-hat" side chair — CARVED to the detail-bible (line 91): oxblood-lacquer hardwood,
  // upswept crest EARS, a PIERCED central back SPLAT carrying a RAISED cinnabar+gilt 都一处 MEDALLION, a cobalt
  // flat cushion corner-tied to the rear posts, STRAIGHT legs (taper not in the photos). Local frame: seat at z0,
  // back at −z, open front (+z) faces the table; medallion on the splat's front (+z) face = the hero view.
  const _bgEar = (rz, sx) => { const g = new RoundedBoxGeometry(0.17, 0.05, 0.06, 2, 0.012); g.rotateZ(rz); g.translate(sx, 1.10, -0.195); return g; };  // upswept hat-ear: outer end lifts, inner end meets the crest rail
  const chair1Body = mergeGeometries([
    _bg(0.44, 0.05, 0.44, 0, 0.475, 0),                                   // seat panel
    _bg(0.05, 0.62, 0.05, 0.185, 0.79, -0.195), _bg(0.05, 0.62, 0.05, -0.185, 0.79, -0.195),  // rear posts, floor-continuous, up to the crest
    _bg(0.40, 0.055, 0.06, 0, 1.065, -0.195),                             // top crest rail (spans the posts)
    _bgEar(0.5, 0.255), _bgEar(-0.5, -0.255),                             // the two upswept "official's-hat" ears
    _bg(0.17, 0.34, 0.035, 0, 0.72, -0.195),                             // splat — lower panel (hosts the medallion)
    _bg(0.06, 0.14, 0.035, 0, 0.985, -0.195),                            // splat — narrow upper neck → open (pierced) shoulders either side
  ]);
  const chair1Frame = mergeGeometries([
    _bg(0.05, 0.48, 0.05, 0.185, 0.24, 0.185), _bg(0.05, 0.48, 0.05, 0.185, 0.24, -0.185),    // straight legs (front/back, +x)
    _bg(0.05, 0.48, 0.05, -0.185, 0.24, 0.185), _bg(0.05, 0.48, 0.05, -0.185, 0.24, -0.185),  // straight legs (front/back, −x)
    _bg(0.40, 0.06, 0.05, 0, 0.44, 0.185), _bg(0.40, 0.06, 0.05, 0, 0.44, -0.185),            // seat aprons (front/back)
    _bg(0.05, 0.06, 0.40, 0.185, 0.44, 0), _bg(0.05, 0.06, 0.40, -0.185, 0.44, 0),            // seat aprons (sides)
    _bg(0.37, 0.035, 0.035, 0, 0.13, 0.185),                             // foot rails (步步高: front low)
    _bg(0.035, 0.035, 0.37, 0.185, 0.17, 0), _bg(0.035, 0.035, 0.37, -0.185, 0.17, 0),        //          sides mid
    _bg(0.37, 0.035, 0.035, 0, 0.21, -0.185),                            //          back high
  ]);
  const chair1Cush = mergeGeometries([
    _bg(0.40, 0.05, 0.40, 0, 0.525, 0),                                   // cobalt flat box cushion
    _bg(0.03, 0.04, 0.05, 0.16, 0.55, -0.185), _bg(0.03, 0.04, 0.05, -0.16, 0.55, -0.185),    // corner ties to the rear posts
  ]);
  // 都一处 medallion, raised proud of the splat's front face and stacked outward: gilt rim → cinnabar disc → gilt seal boss
  const chair1SealRim = (() => { const g = new THREE.CylinderGeometry(0.086, 0.086, 0.014, 20); g.rotateX(Math.PI / 2); g.translate(0, 0.73, -0.168); return g; })();
  const chair1Disc = (() => { const g = new THREE.CylinderGeometry(0.072, 0.072, 0.022, 20); g.rotateX(Math.PI / 2); g.translate(0, 0.73, -0.16); return g; })();
  const chair1SealBoss = _bg(0.03, 0.03, 0.012, 0, 0.73, -0.147);
  // 2F medallion chair — dark rosewood high-back + round medallion + blue cushion
  const chair2Body = mergeGeometries([_bg(0.44, 0.05, 0.44, 0, 0.47, 0), _bg(0.05, 0.9, 0.05, 0.19, 0.9, -0.2), _bg(0.05, 0.9, 0.05, -0.19, 0.9, -0.2), _bg(0.44, 0.1, 0.05, 0, 1.32, -0.2), _bg(0.05, 0.47, 0.05, 0.19, 0.235, 0.2), _bg(0.05, 0.47, 0.05, -0.19, 0.235, 0.2)]);
  const chair2Cush = _bg(0.38, 0.06, 0.38, 0, 0.52, 0);
  const stoolBody = mergeGeometries([_bg(0.34, 0.42, 0.34, 0, 0.21, 0)]);
  const stoolCush = new THREE.CylinderGeometry(0.19, 0.19, 0.05, 14); stoolCush.translate(0, 0.44, 0);
  // 1F square table — TWO-TONE (ground truth): honey-wood TOP + oxblood-lacquer BASE (apron + legs)
  const sqTableTopGeo = mergeGeometries([
    _bg(0.75, 0.06, 1.5, 0, 0.74, 0),                                                                  // top slab
    _bg(0.79, 0.02, 1.54, 0, 0.706, 0)]);                                                              // B2: profiled edge NOSING — a proud lip under the top rim (crisp shadow-line edge)
  const sqTableGeo = mergeGeometries([
    _bg(0.62, 0.10, 1.36, 0, 0.65, 0),                                                                 // B2: recessed apron skirt (the top overhangs it)
    _bg(0.65, 0.022, 1.39, 0, 0.606, 0),                                                               // B2: apron bottom BEAD molding
    ...[[0.315, 0.69], [0.315, -0.69], [-0.315, 0.69], [-0.315, -0.69]].map(([lx, lz]) => _bg(0.06, 0.72, 0.06, lx, 0.36, lz))]);   // straight legs (long axis Z, top widened to 1.5)
  const boxlightGeo = _bg(0.32, 0.4, 0.28, 0, 0.2, 0);
  const bowlGeo = new THREE.CylinderGeometry(0.05, 0.032, 0.035, 10); bowlGeo.translate(0, 0.018, 0);
  const spoonGeo = mergeGeometries([_bg(0.11, 0.012, 0.02, 0, 0.006, 0), (() => { const g = new THREE.SphereGeometry(0.022, 6, 5); g.scale(1, 0.5, 1.3); g.translate(0.05, 0.01, 0); return g.toNonIndexed(); })()]); // little porcelain spoon (sphere de-indexed to merge with the rounded handle)
  const teapotGeo = mergeGeometries([(() => { const g = new THREE.CylinderGeometry(0.06, 0.075, 0.1, 12); g.translate(0, 0.05, 0); return g; })(), (() => { const g = new THREE.SphereGeometry(0.032, 8, 6); g.translate(0, 0.11, 0); return g; })()]);
  const steamerGeo = mergeGeometries([0, 1, 2].map(i => { const g = new THREE.CylinderGeometry(0.17, 0.17, 0.08, 14); g.translate(0, i * 0.085, 0); return g; }));
  // D1 — canteen life: a blonde-wood napkin/chopstick caddy (body + a few chopstick tips) and a menu tent-card
  const caddyGeo = mergeGeometries([
    (() => { const g = new THREE.BoxGeometry(0.11, 0.10, 0.13); g.translate(0, 0.05, 0); return g; })(),                                    // caddy body
    ...[[-0.025, 0.02], [0.01, 0.03], [-0.005, -0.02]].map(([cx, cz]) => { const g = new THREE.CylinderGeometry(0.005, 0.005, 0.18); g.translate(cx, 0.13, cz); return g; })   // chopstick tips
  ]);
  const tentGeo = mergeGeometries([
    (() => { const g = new THREE.BoxGeometry(0.10, 0.12, 0.006); g.rotateX(0.22); g.translate(0, 0.06, 0.018); return g; })(),
    (() => { const g = new THREE.BoxGeometry(0.10, 0.12, 0.006); g.rotateX(-0.22); g.translate(0, 0.06, -0.018); return g; })()             // inverted-V menu tent-card
  ]);
  // round table — oxblood base + marble top + susan (local Y; the instance transform adds the floor Y)
  const roundBase = new THREE.CylinderGeometry(0.85, 0.8, 0.72, 24); roundBase.translate(0, 0.36, 0);
  const roundTop = mergeGeometries([(() => { const g = new THREE.CylinderGeometry(0.85, 0.85, 0.06, 28); g.translate(0, 0.75, 0); return g; })(), (() => { const g = new THREE.CylinderGeometry(0.42, 0.42, 0.04, 24); g.translate(0, 0.80, 0); return g; })()]);
  // palace-lantern parts — origin at the DRUM BOTTOM, built UPWARD (crown over drum), tassel below.
  // The instance transform's Y = the desired drum-bottom world height (keeps ≥5.3 audit tractable).
  const lanDrum = new THREE.CylinderGeometry(0.28, 0.28, 0.36, 16); lanDrum.translate(0, 0.18, 0);
  const lanCrown = _bg(0.36, 0.30, 0.36, 0, 0.53, 0);
  const lanFrame = mergeGeometries([
    ...[[0.19, 0.19], [0.19, -0.19], [-0.19, 0.19], [-0.19, -0.19]].map(([fx, fz]) => _bg(0.035, 0.34, 0.035, fx, 0.53, fz)),
    _bg(0.46, 0.05, 0.46, 0, 0.71, 0),                     // top cap (highest point ≈ bottomY + 0.74)
  ]);
  const lanTassel = mergeGeometries([_bg(0.08, 0.08, 0.08, 0, -0.05, 0), _bg(0.03, 0.14, 0.03, 0, -0.16, 0)]);  // dips to bottomY − 0.23

  const _d = new THREE.Object3D();
  const instance = (geo, mat, xfs, rot, opts = {}) => {
    if (!xfs.length) return null;
    const im = new THREE.InstancedMesh(geo, mat, xfs.length);
    im.castShadow = !!opts.shadow; im.receiveShadow = opts.receive !== false;
    for (let i = 0; i < xfs.length; i++) { const t = xfs[i]; _d.position.set(t[0], t[1], t[2]); _d.rotation.set(0, rot ? rot(t) : 0, 0); _d.updateMatrix(); im.setMatrixAt(i, _d.matrix); }
    im.instanceMatrix.needsUpdate = true;
    if (opts.bloom) im.userData.bloom = true;
    group.add(im); return im;
  };
  instance(chair1Body, M.oxblood, chair1Xf, t => t[3]);   // oxblood-lacquer hardwood (bible line 91 — was black; the chair is one red-brown wood)
  instance(chair1Frame, M.oxblood, chair1Xf, t => t[3]);  // legs + aprons + stretchers, same oxblood wood
  instance(chair1Cush, M.cushionBlue, chair1Xf, t => t[3]);
  instance(chair1SealRim, M.brass, chair1Xf, t => t[3]);  // gilt rim  (#c9a24a ≈ bible gilt #c9a24e)
  instance(chair1Disc, M.red, chair1Xf, t => t[3]);       // cinnabar disc (#a8352a ≈ bible cinnabar #a83228)
  instance(chair1SealBoss, M.brass, chair1Xf, t => t[3]); // gilt seal boss
  instance(chair2Body, M.woodDk, chair2Xf, t => t[3] + Math.PI, { shadow: false });
  instance(chair2Cush, M.cushionBlue, chair2Xf, t => t[3] + Math.PI);
  instance(stoolBody, M.woodDk, stoolXf, null);
  instance(stoolCush, M.cushionBlue, stoolXf, null);
  instance(sqTableGeo, M.oxblood, sqTableXf, null, { shadow: true });    // BASE: red-brown oxblood lacquer (apron + legs)
  instance(sqTableTopGeo, M.wood, sqTableXf, null, { shadow: true });    // TOP: warm honey-wood slab + nosing (ground-truth two-tone)
  instance(boxlightGeo, M.lamp, boxlightXf, null, { bloom: true, receive: false });
  instance(bowlGeo, M.porcelain, bowlXf, null);       // B6: 1F tableware = WHITE porcelain (celadon is the 2F register) — bible line 7 override
  instance(spoonGeo, M.porcelain, spoonXf, null);
  instance(teapotGeo, M.porcelain, teapotXf, null);   // B6 (same fix): teapotXf is 1F-only too → white, not celadon
  instance(steamerGeo, M.bamboo, steamerXf, null);
  instance(caddyGeo, M.bamboo, caddyXf, null);        // D1: per-table napkin/chopstick caddies (blonde wood)
  instance(tentGeo, M.cloth, tentXf, null);           // D1: per-table menu tent-cards (pale laminate)
  instance(roundBase, M.oxblood, roundXf, null, { shadow: true });
  instance(roundTop, M.marbleTop, roundXf, null);
  instance(lanFrame, M.beamWood, lanFrameXf, null, { receive: false });
  instance(lanCrown, M.lanternCrown, lanCrownXf, null, { bloom: true, receive: false });
  instance(lanDrum, M.lanternDrum, lanDrumXf, null, { bloom: true, receive: false });
  instance(lanTassel, M.red, lanTasselXf, null, { receive: false });

  // spawn — just inside the storefront glass, centered, facing −X down the spine (§1)
  const spawn = new THREE.Vector3(8.10, FLOOR_Y[0], DOOR_Z);   // 0.65 m inside the glass, at the -Z door (moved with the entrance)
  const _m = new THREE.Matrix4().lookAt(spawn, new THREE.Vector3(spawn.x - 1, spawn.y, spawn.z), new THREE.Vector3(0, 1, 0));
  const spawnQuat = new THREE.Quaternion().setFromRotationMatrix(_m);

  return { group, colliders, floors, lanterns, spawn, spawnQuat, materials: M, elevator };
}

// ── optional Blender/Rhino hero GLB — APPLIES the material contract (glass→transparent, emit→glow) ──
export async function loadModel(scene, url, M = makeMaterials()) {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const { DRACOLoader } = await import('three/addons/loaders/DRACOLoader.js');
  const loader = new GLTFLoader();
  const draco = new DRACOLoader(); draco.setDecoderPath('/draco/'); loader.setDRACOLoader(draco);
  return new Promise((resolve) => {
    loader.load(url, (gltf) => {
      const colliders = [], floors = [];
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true; o.receiveShadow = true;
        const n = (o.name || '').toLowerCase();
        if (/^floor_|slab|stair|step/.test(n)) floors.push(o);
        else if (/^collider_|wall|partition|counter/.test(n)) colliders.push(o);
      });
      applyMaterialContract(gltf.scene, M);
      scene.add(gltf.scene);
      resolve({ colliders, floors, spawn: new THREE.Vector3(8.10, 0, -1.75), materials: M });   // §12-C: spawn at the -Z door
    }, undefined, () => resolve(null));
  });
}
