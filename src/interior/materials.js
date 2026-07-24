/* ============================================================
   interior/materials.js — the interior PBR vocabulary (REBUILT to the
   real-floorplan brief §4 + §12 photo corrections; photos are the ONLY
   colour authority). FACTORY (not a singleton): makeMaterials() returns
   FRESH instances per scene so teardown disposes them without corrupting
   a re-mount. Governing read (from the on-site photos):
     1F = bright cream-and-mirror canteen with red/gold heraldry;
     2F = dark timber teahouse lit by amber-crowned palace lanterns.
   Interior glass stays a tinted TRANSPARENT MeshStandard — NEVER
   transmission (banned: it forces a full extra scene pass).
   ============================================================ */
import * as THREE from 'three';

// heritage palette — kept in sync with makeMaterials so procedural build + GLB
// contract read ONE palette. (gilt is aged #A8853C, NOT #FFD700.)
export const HEX = {
  floor1: '#c7c2b9', floor2: '#6f6d6a', wall: '#e9e2d2', ceiling: '#eeeae2',   // 1F floor → warm rice-grey (R2: bible 178 #c7c2b9) · ceiling → warm off-white #eeeae2 (bible 178, was #ede7d8) · 2F floor COOL graphite (override)
  wood: '#a97e4a', woodDk: '#3f2f22', beamWood: '#382a1e', step: '#5a4630',
  rosewood: '#4a3324',                                                          // CORE-MAT-05: warm red-brown hardwood for the altar furniture (distinct from structural woodDk)
  vermillion: '#a8352a', oxblood: '#7d2f22', lacBlack: '#14100e',
  cushionBlue: '#2f4e8e', ribbonYellow: '#d9a53a',
  brick: '#8f9091', tileRoof: '#9a9894', stone: '#8a8d86',                       // 青砖 → COOL blue-grey (override)
  marbleTop: '#e8e4dc', marbleBrown: '#5a4030', porcelain: '#f0f0ea',
  blackTile: '#1b1c1f', brocadeYellow: '#e8c24e', qinghua: '#e8ebe9', blackUrn: '#26241f',
  silverFrame: '#b4b2ae', dracaena: '#5a7a3e', gladioli: '#e8c33a',             // (CORE-DEAD-04 removed dead `stainless`; 1F-DEAD-02 removed dead `plasterTan` — the tan is baked into the portraitBand canvas)
  cloth: '#efe7d6', bamboo: '#cba86a',
  steel: '#b9bdc1', brass: '#c9a24a', gilt: '#A8853C', goldLattice: '#c79a3e',
  bronze: '#5A4A38', celadon: '#9DA294', mirror: '#8f9498', altarBack: '#1a1510',  // altarBack: warm-dark smoked panel (2F-MAT-01)
};

// ── CanvasTexture builders (cheap — no image fetches; flat colours won't read
//    for brick/marble/plaque, so give them procedural detail) ──
function ctx2d(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, repeat) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); } return t; }

function brickTex() {                              // 青砖 running-bond — COOL blue-grey #8f9091 per-brick + LIGHTER mortar #b4b0a8 (bible L46 + CORRECTIONS-OVERRIDE L8: cool, per-brick tonal variation, NOT flat). Absolute-colour map → M.brick colour = white.
  const [c, x] = ctx2d(128, 128); x.fillStyle = '#b4b0a8'; x.fillRect(0, 0, 128, 128);   // mortar ground (lighter grey)
  const bh = 128 / 6;
  for (let r = 0; r < 6; r++) { const y = r * bh, off = (r % 2) ? 32 : 0;
    for (let bx = -64; bx < 128; bx += 64) { const j = (Math.random() * 16 - 8) | 0;      // per-brick cool-grey tonal jitter around #8f9091
      x.fillStyle = `rgb(${Math.max(120, 143 + j)},${144 + j},${145 + j})`; x.fillRect(bx + off + 1, y + 1, 62, bh - 2); }   // ~1 px recessed mortar joint (inset)
  }
  return tex(c, [3, 3]);
}
function brickNormalTex() {                        // 青砖 RELIEF — recessed mortar joints (edge bevels) + per-brick facet tilt so the dado isn't flat (bible L46 "model with normal/bump, NOT flat grey"). Linear data, repeat matched to brickTex.
  const [c, x] = ctx2d(128, 128); x.fillStyle = '#8080ff'; x.fillRect(0, 0, 128, 128);
  const bh = 128 / 6, B = 2;
  for (let r = 0; r < 6; r++) { const y = r * bh, off = (r % 2) ? 32 : 0;
    for (let bx = -64; bx < 128; bx += 64) { const gx = bx + off, dx = (((r * 7 + bx / 64) % 5 + 5) % 5 - 2) * 5, dy = ((r * 3 % 5) - 2) * 5;
      x.fillStyle = `rgb(${128 + dx},${128 + dy},255)`; x.fillRect(gx + B, y + B, 64 - 2 * B, bh - 2 * B);   // brick face facet (lippage)
      x.fillStyle = 'rgb(74,128,236)'; x.fillRect(gx, y, B, bh); x.fillStyle = 'rgb(182,128,236)'; x.fillRect(gx + 64 - B, y, B, bh);   // −X / +X mortar bevels
      x.fillStyle = 'rgb(128,182,236)'; x.fillRect(gx, y, 64, B); x.fillStyle = 'rgb(128,74,236)'; x.fillRect(gx, y + bh - B, 64, B);   // +Y / −Y mortar bevels
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t;
}
function veinTex(base, vein) {                     // marble — soft diagonal veins over a base wash
  const [c, x] = ctx2d(128, 128); x.fillStyle = base; x.fillRect(0, 0, 128, 128);
  x.strokeStyle = vein; x.lineWidth = 1; x.globalAlpha = 0.5;
  for (let i = 0; i < 7; i++) { x.beginPath(); const y0 = Math.random() * 128; x.moveTo(0, y0);
    x.bezierCurveTo(40, y0 + 20, 80, y0 - 25, 128, y0 + 10); x.stroke(); }
  return tex(c);
}
function plaqueTex() {                             // HERO 都一处 signboard — BLACK field · GOLD cursive chars ·
  const [c, x] = ctx2d(384, 128);                 // RED-ON-RED raised 回纹 fret border (NO gold in border) ·
  x.fillStyle = '#c0392c'; x.fillRect(0, 0, 384, 128);                 // vermilion lacquer frame  郭沫若 sig+seal gilt (detail-bible override)
  x.fillStyle = '#8f271d'; for (let i = 4; i < 384; i += 20) { x.fillRect(i, 5, 12, 4); x.fillRect(i, 119, 12, 4); }  // deeper-red 回纹 relief (red-on-red)
  x.fillStyle = '#0c0c0e'; x.fillRect(18, 15, 348, 98);              // deep-black lacquer field
  x.fillStyle = '#cf9f3e'; x.font = 'bold 78px "Songti SC","SimSun",serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('都一处', 176, 64);                                       // gilt running-cursive characters
  x.font = '15px "Songti SC","SimSun",serif'; x.fillText('郭沫若', 338, 40);   // gilt Guo Moruo signature column (right)
  x.fillStyle = '#b0271f'; x.fillRect(330, 60, 16, 16);                // vermilion seal beneath the signature
  return tex(c);
}
function plaqueMetalTex() {                        // metalness MASK for M.plaque — WHITE only where the gilt chars are (都一处 + 郭沫若), black elsewhere → ONLY the gold glints metallic (bible 140), red/black lacquer stays dielectric
  const [c, x] = ctx2d(384, 128); x.fillStyle = '#000'; x.fillRect(0, 0, 384, 128);
  x.fillStyle = '#fff'; x.font = 'bold 78px "Songti SC","SimSun",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('都一处', 176, 64);
  x.font = '15px "Songti SC","SimSun",serif'; x.fillText('郭沫若', 338, 40);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;   // linear data map (same 384×128 UV as plaqueTex)
}
function plaqueRoughTex() {                        // roughness MASK for M.plaque — gilt chars ~0.30 (glinty gold), red/black lacquer ~0.40 (semi-gloss)
  const [c, x] = ctx2d(384, 128); x.fillStyle = '#666666'; x.fillRect(0, 0, 384, 128);   // 0.40 base
  x.fillStyle = '#4d4d4d'; x.font = 'bold 78px "Songti SC","SimSun",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('都一处', 176, 64);   // 0.30 on the chars
  x.font = '15px "Songti SC","SimSun",serif'; x.fillText('郭沫若', 338, 40);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}
function hallNameTex(text) {                       // 2F celadon 匾额 — gilt hall/court name on seafoam-green (NOT 都一处)
  const w = text.length > 2 ? 200 : 128, [c, x] = ctx2d(w, 96);
  x.fillStyle = '#3e2a20'; x.fillRect(0, 0, w, 96);                  // dark carved border
  x.fillStyle = '#b6c6b4'; x.fillRect(7, 7, w - 14, 82);            // celadon field
  x.fillStyle = '#d4af5a'; x.font = 'bold 54px "Songti SC","SimSun",serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, w / 2, 50);                                       // raised gilt hall name
  return tex(c);
}
function backDoorTex() {                           // 后门 staff-door sign — pale text on a dark field
  const [c, x] = ctx2d(96, 44); x.fillStyle = '#1c1712'; x.fillRect(0, 0, 96, 44);
  x.fillStyle = '#c9c7c2'; x.font = 'bold 28px "Songti SC","SimSun",serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('后门', 48, 24);
  return tex(c);
}
function laoSongTex() {                            // 2F window-bay chair backsplat — red cartouche, gilt 老宋
  const [c, x] = ctx2d(64, 96); x.fillStyle = '#a5322a'; x.fillRect(0, 0, 64, 96);
  x.strokeStyle = '#c9a24e'; x.lineWidth = 3; x.strokeRect(5, 5, 54, 86);
  x.fillStyle = '#c9a24e'; x.font = 'bold 30px "Songti SC","SimSun",serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('老', 32, 32); x.fillText('宋', 32, 64);
  return tex(c);
}
// 1F RIGHT feature wall — GLOSS BLACK TILE GRID (bible CORRECTIONS-OVERRIDE line 4: ~30–40 cm modules, visible
// grout, near-MIRROR isotropic — NOT veined stone; the round-1 vertical-streak signature is DROPPED). The grid is
// carried by a matching ALBEDO + ROUGHNESS map pair: albedo gives the near-black bodies + a lighter grout joint,
// and the roughness map makes the tile FACES glossy while the GROUT is MATTE — that reflectivity contrast is what
// makes the grid read on a near-mirror (albedo alone washes out under the reflection).
const _DT = { COLS: 27, ROWS: 7, TS: 38 };           // ~35 cm modules across the 9.6 m hero wall
function darkStoneTex() {                             // ALBEDO
  const { COLS, ROWS, TS } = _DT, W = COLS * TS, H = ROWS * TS, [c, x] = ctx2d(W, H);
  x.fillStyle = '#34373d'; x.fillRect(0, 0, W, H);                 // grout joint (a shade off #1b1c1f)
  for (let r = 0; r < ROWS; r++) for (let col = 0; col < COLS; col++) {
    const gx = col * TS, gy = r * TS, v = (col * 7 + r * 13) % 10; // deterministic per-tile tone drift (#191a1d → #23242b, within bible #1b1c1f–#26282c)
    x.fillStyle = `rgb(${25 + v},${26 + v},${29 + v})`;
    x.fillRect(gx + 1, gy + 1, TS - 2, TS - 2);                    // polished tile face, inset 1 px → a ~2 cm grout reveal all round
  }
  return tex(c);                                                   // maps ONCE per wall face (streak repeat removed)
}
function darkStoneRoughTex() {                       // ROUGHNESS map (linear data): grout = MATTE, tile = GLOSSY, with faint per-tile gloss drift
  const { COLS, ROWS, TS } = _DT, W = COLS * TS, H = ROWS * TS, [c, x] = ctx2d(W, H);
  x.fillStyle = '#dadada'; x.fillRect(0, 0, W, H);                // grout → green ≈0.855 (matte joint)
  const GLOSS = ['#292929', '#2e2e2e', '#343434'];               // eff ~0.089 / 0.101 / 0.113 — kiln/wear variation, all near-mirror
  for (let r = 0; r < ROWS; r++) for (let col = 0; col < COLS; col++) {
    x.fillStyle = GLOSS[(col * 7 + r * 5) % 3]; x.fillRect(col * TS + 1, r * TS + 1, TS - 2, TS - 2);   // tile → glossy face, faintly varied
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}
function darkStoneNormalTex() {                      // NORMAL map — RECESSED joints (edge bevels) + a tiny per-tile facet tilt so the near-mirror
  const { COLS, ROWS, TS } = _DT, W = COLS * TS, H = ROWS * TS, [c, x] = ctx2d(W, H);   // reflection BREAKS tile-to-tile (real glazed tile, not a printed grid). Kept subtle per bible.
  x.fillStyle = '#8080ff'; x.fillRect(0, 0, W, H);               // flat tangent normal (+Z)
  const B = 3;                                                    // bevel width px
  for (let r = 0; r < ROWS; r++) for (let col = 0; col < COLS; col++) {
    const gx = col * TS, gy = r * TS, dx = ((col * 13 + r * 7) % 7 - 3) * 4, dy = ((col * 5 + r * 11) % 7 - 3) * 4;   // lippage tilt ±12
    x.fillStyle = `rgb(${128 + dx},${128 + dy},255)`; x.fillRect(gx, gy, TS, TS);                       // whole-tile facet tilt
    x.fillStyle = 'rgb(74,128,236)';  x.fillRect(gx, gy, B, TS);                                        // left edge  → −X (recessed valley meets the neighbour's +X)
    x.fillStyle = 'rgb(182,128,236)'; x.fillRect(gx + TS - B, gy, B, TS);                               // right edge → +X
    x.fillStyle = 'rgb(128,182,236)'; x.fillRect(gx, gy, TS, B);                                        // top edge   → +Y
    x.fillStyle = 'rgb(128,74,236)';  x.fillRect(gx, gy + TS - B, TS, B);                               // bottom edge → −Y
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}
function qinghuaTex() {                            // 青花 blue-and-white porcelain — cobalt bands on white
  const [c, x] = ctx2d(64, 128); x.fillStyle = '#e8ebe9'; x.fillRect(0, 0, 64, 128);
  x.fillStyle = '#28407a';
  for (const by of [18, 60, 104]) { x.fillRect(0, by, 64, 3); for (let i = 4; i < 64; i += 12) { x.beginPath(); x.arc(i, by + 12, 5, 0, 7); x.stroke(); x.fillRect(i - 1, by + 8, 3, 9); } }
  return tex(c);
}
function portraitTex() {                           // 1F left wall — row of framed Qing period-figure portraits on cream
  const [c, x] = ctx2d(512, 128); x.fillStyle = '#d6ccbe'; x.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 6; i++) { const fx = 30 + i * 82;
    x.fillStyle = '#2a2018'; x.fillRect(fx - 3, 22, 58, 84);          // thin dark frame
    x.fillStyle = '#efe6d2'; x.fillRect(fx, 25, 52, 78);             // cream ground
    x.fillStyle = '#7a6a52'; x.beginPath(); x.arc(fx + 26, 48, 8, 0, 7); x.fill();   // figure head
    x.beginPath(); x.moveTo(fx + 12, 100); x.quadraticCurveTo(fx + 26, 58, fx + 40, 100); x.fill();  // robe
    x.fillStyle = '#9e2b25'; x.fillRect(fx + 40, 90, 6, 6); }        // red seal
  return tex(c);
}
function medallionTex() {                          // round gold-on-brown honor board (§12-K)
  const [c, x] = ctx2d(128, 128); x.fillStyle = '#4a3220'; x.fillRect(0, 0, 128, 128);
  x.strokeStyle = '#c79a3e'; x.lineWidth = 5; x.beginPath(); x.arc(64, 64, 46, 0, 7); x.stroke();
  x.fillStyle = '#c79a3e'; x.font = 'bold 60px "Songti SC","SimSun",serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('都', 64, 66);
  return tex(c);
}
function friezeTex() {                             // 1F honor-wall folk-art frieze — a row of Qing figure silhouettes on cream
  const [c, x] = ctx2d(512, 128); x.fillStyle = '#efe6d2'; x.fillRect(0, 0, 512, 128);
  x.fillStyle = '#7a6a52';
  for (let i = 0; i < 7; i++) { const fx = 40 + i * 68;
    x.beginPath(); x.arc(fx, 44, 10, 0, 7); x.fill();                 // head
    x.beginPath(); x.moveTo(fx - 16, 118); x.quadraticCurveTo(fx, 56, fx + 16, 118); x.fill();  // robe
  }
  x.strokeStyle = '#b08a3a'; x.lineWidth = 3; x.strokeRect(4, 4, 504, 120);
  return tex(c);
}
function scrollTex() {                             // hanging calligraphy scroll — cream paper, ink column, red border (kept)
  const [c, x] = ctx2d(96, 256); x.fillStyle = '#eae0cb'; x.fillRect(0, 0, 96, 256);
  x.fillStyle = '#20160e';
  for (let i = 0; i < 8; i++) { const cy = 22 + i * 29; x.globalAlpha = 0.85;
    x.fillRect(40, cy, 16, 4); x.fillRect(46, cy - 8, 4, 22); x.fillRect(34, cy + 6, 28, 3); x.fillRect(38 + (i % 2) * 8, cy + 2, 3, 12); }
  x.globalAlpha = 1; x.strokeStyle = '#7a2420'; x.lineWidth = 5; x.strokeRect(6, 6, 84, 244);
  return tex(c);
}
function heroArtTex() {                            // hero ink-landscape (山水) — layered ridges + red seal (kept)
  const [c, x] = ctx2d(256, 120); x.fillStyle = '#efe7d2'; x.fillRect(0, 0, 256, 120);
  const ridge = (col, pts) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, pts[0][1]); pts.forEach(p => x.lineTo(p[0], p[1])); x.lineTo(256, 120); x.lineTo(0, 120); x.fill(); };
  ridge('#b9c2c0', [[0, 80], [40, 50], [90, 72], [140, 44], [200, 70], [256, 52]]);
  ridge('#6b746f', [[0, 95], [60, 70], [120, 92], [180, 66], [256, 88]]);
  ridge('#2b322f', [[0, 112], [80, 96], [150, 110], [220, 94], [256, 104]]);
  x.fillStyle = '#9e2b25'; x.fillRect(226, 14, 15, 15);
  return tex(c);
}

/* ── 1F PICTURE-WALL bespoke art (detail-bible §FRAMED ART, lines 101-102 + 43). Each texture bakes:
   cream silk ground #f0e9da · slim inner vermilion fillet #8b3a2e · the painting/photo · red seal(s) ·
   a short ink inscription. ROOMS places the plane inside its dark-wood M.frame box (this is the SEAM —
   look authors the texture, rooms places the geometry). Brushwork is procedural (no image fetches). ── */
const SILK = '#f0e9da', FILLET = '#8b3a2e', SEAL_RED = '#9c2b23', INK = '#241c14';
function _cap(x) { x.lineCap = 'round'; x.lineJoin = 'round'; }
function _branch(x, col, pts, w0, w1) {              // tapered ink stalk/branch through a polyline (width eases w0→w1)
  _cap(x); const n = pts.length - 1;
  for (let i = 0; i < n; i++) { x.strokeStyle = col; x.lineWidth = w0 + (w1 - w0) * (i / n);
    x.beginPath(); x.moveTo(pts[i][0], pts[i][1]); x.lineTo(pts[i + 1][0], pts[i + 1][1]); x.stroke(); }
}
function _lancet(x, col, bx, by, tx, ty, belly) {    // filled lancet leaf (bamboo/orchid/strap) — base→tip with a belly bulge
  const mx = (bx + tx) / 2, my = (by + ty) / 2, dx = tx - bx, dy = ty - by, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  x.fillStyle = col; x.beginPath(); x.moveTo(bx, by);
  x.quadraticCurveTo(mx + nx * belly, my + ny * belly, tx, ty);
  x.quadraticCurveTo(mx - nx * belly, my - ny * belly, bx, by); x.fill();
}
function _petal(x, col, cx, cy, rx, ry, rot) { x.save(); x.translate(cx, cy); x.rotate(rot); x.fillStyle = col; x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, 7); x.fill(); x.restore(); }
function _blob(x, col, cx, cy, r) { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); }
function _roundRect(x, X, Y, W, H, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); }
function _silk(x, W, H) {                             // cream silk ground + faint weave/age mottle + slim inner vermilion fillet → returns inset margin
  x.fillStyle = SILK; x.fillRect(0, 0, W, H);
  x.globalAlpha = 0.04; x.strokeStyle = '#c7bda2'; x.lineWidth = 1;
  for (let y = 2; y < H; y += 3) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }        // silk weave
  x.globalAlpha = 0.05; x.fillStyle = '#d6cbaf';
  for (let i = 0; i < 26; i++) { x.beginPath(); x.ellipse(Math.random() * W, Math.random() * H, 24 + Math.random() * 46, 16 + Math.random() * 32, 0, 0, 7); x.fill(); }  // age mottle
  x.globalAlpha = 1;
  const m = Math.round(W * 0.045);
  x.strokeStyle = FILLET; x.lineWidth = Math.max(3, W * 0.014); x.strokeRect(m, m, W - 2 * m, H - 2 * m);
  return m;
}
function _seal(x, cx, cy, s, glyph) {                // red intaglio artist's chop (朱文: red field, ground-coloured glyph)
  x.fillStyle = SEAL_RED; _roundRect(x, cx - s / 2, cy - s / 2, s, s, s * 0.14); x.fill();
  x.fillStyle = SILK; x.font = `bold ${Math.round(s * 0.62)}px "Songti SC","STSong","SimSun",serif`;
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(glyph, cx, cy + s * 0.02);
}
function _inscribe(x, cx, cy, chars, sz) {           // short vertical ink inscription up a side column
  x.fillStyle = INK; x.font = `${sz}px "Songti SC","STSong","SimSun",serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let i = 0; i < chars.length; i++) x.fillText(chars[i], cx, cy + i * sz * 1.15);
}

function huaOrchidTex() {                             // 兰竹图 — orchid & bamboo
  const W = 512, H = 1024, [c, x] = ctx2d(W, H), m = _silk(x, W, H), base = H - 150;
  x.globalAlpha = 0.45; x.fillStyle = '#3a4230'; x.beginPath(); x.ellipse(W / 2, base + 22, 150, 32, 0, 0, 7); x.fill(); x.globalAlpha = 1;   // ink soil
  for (const [sx, sway, col] of [[300, 14, '#3c4a2b'], [352, -8, '#2c3820']]) {                        // two bamboo culms
    const top = 170; _branch(x, col, [[sx, base], [sx + sway, (base + top) / 2], [sx + sway * 1.4, top]], 11, 6);
    x.strokeStyle = '#20281a'; x.lineWidth = 3;
    for (let ny = base - 60; ny > top; ny -= 90) { x.beginPath(); x.moveTo(sx - 8, ny); x.lineTo(sx + 12, ny - 3); x.stroke(); }              // culm nodes
    for (const [lx, ly] of [[sx + sway, top + 40], [sx + sway, top + 118]]) {
      _lancet(x, '#46592f', lx, ly, lx + 92, ly - 42, 10); _lancet(x, '#37491f', lx, ly, lx + 72, ly + 36, 9); _lancet(x, '#2c3a1b', lx, ly, lx - 66, ly + 8, 8);
    }
  }
  const ox = 196, oy = base - 24;                                                                       // orchid clump — arching grass leaves + blossoms
  for (const [ex, ey, b] of [[ox - 130, oy - 250, 26], [ox - 44, oy - 336, 20], [ox + 74, oy - 250, 24], [ox + 150, oy - 140, 20], [ox - 160, oy - 118, 18]]) _lancet(x, '#4c6033', ox, oy, ex, ey, b);
  for (const [fx, fy] of [[ox - 74, oy - 244], [ox + 30, oy - 300], [ox + 96, oy - 196]]) { for (let p = 0; p < 5; p++) _petal(x, '#e9dfca', fx, fy, 16, 6, p * 1.256); _blob(x, '#a86a78', fx, fy, 5); }
  _seal(x, W - m - 46, H - m - 62, 42, '都'); _inscribe(x, m + 48, m + 74, '清芬', 34);
  return tex(c);
}
function huaLotusTex() {                              // 荷花图 — lotus & aquatic
  const W = 512, H = 1024, [c, x] = ctx2d(W, H), m = _silk(x, W, H), base = H - 130;
  x.globalAlpha = 0.5; x.strokeStyle = '#9fb0ad'; x.lineWidth = 2;                                      // water ripples
  for (const ry of [base + 8, base + 30]) { x.beginPath(); x.moveTo(m + 20, ry); x.bezierCurveTo(W * 0.35, ry - 8, W * 0.65, ry + 8, W - m - 20, ry); x.stroke(); }
  x.globalAlpha = 1;
  // lotus leaf — an ORGANIC lily pad (wobbled rim + a cleft), NOT a perfect wheel
  const lcx = 300, lcy = base - 140, lr = 150;
  x.fillStyle = '#6f8b6a'; x.beginPath();
  for (let a = 0; a <= 44; a++) { const t = a / 44 * Math.PI * 2; const wob = 1 + 0.045 * Math.sin(t * 6);
    const cleft = 1 - 0.45 * Math.exp(-Math.pow((t - 2.55) / 0.24, 2));                                 // characteristic notch (lower-left)
    const r = lr * wob * cleft, px = lcx + Math.cos(t) * r, py = lcy + Math.sin(t) * r * 0.92;
    a ? x.lineTo(px, py) : x.moveTo(px, py); }
  x.closePath(); x.fill();
  x.fillStyle = '#7f9a78'; x.beginPath(); x.ellipse(lcx - 18, lcy - 22, lr * 0.66, lr * 0.56, 0, 0, 7); x.fill();   // top-lit sheen
  x.globalAlpha = 0.5; x.strokeStyle = '#5a7654'; x.lineWidth = 2; _cap(x);                             // sparse organic veins from an off-centre hub
  const vx = lcx + 8, vy = lcy + 10;
  for (let a = 0; a < 9; a++) { const t = a / 9 * Math.PI * 2 + 0.3; x.beginPath(); x.moveTo(vx, vy);
    x.quadraticCurveTo(vx + Math.cos(t) * lr * 0.42 - 6, vy + Math.sin(t) * lr * 0.42, vx + Math.cos(t) * lr * 0.8, vy + Math.sin(t) * lr * 0.7); x.stroke(); }
  x.globalAlpha = 1;
  const sx = 210; _branch(x, '#6a7f4e', [[sx, base], [sx - 16, base - 280], [sx + 8, base - 468]], 6, 4);           // tall bloom stem
  x.strokeStyle = '#5c7044'; x.lineWidth = 1.4; for (let ty = base - 40; ty > base - 448; ty -= 24) { x.beginPath(); x.moveTo(sx - 6, ty); x.lineTo(sx - 13, ty - 6); x.stroke(); }
  const fx = sx + 8, fy = base - 468;                                                                   // lotus bloom — teardrop petals fanning upward
  const petalUp = (ang, len, wid, col) => { x.save(); x.translate(fx, fy); x.rotate(ang); x.fillStyle = col; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(wid, -len * 0.55, 0, -len); x.quadraticCurveTo(-wid, -len * 0.55, 0, 0); x.fill(); x.restore(); };
  for (let p = 0; p < 5; p++) petalUp((p - 2) / 2 * 0.9, 98, 21, '#cf97a4');                            // outer petals
  for (let p = 0; p < 3; p++) petalUp((p - 1) / 1 * 0.5, 78, 15, '#e3b2ba');                            // inner petals
  _blob(x, '#e8d38f', fx, fy - 8, 11);                                                                  // seed cup
  _branch(x, '#6a7f4e', [[366, base], [378, base - 150]], 4, 3);                                        // side bud (closed)
  x.save(); x.translate(378, base - 150); x.fillStyle = '#cf97a4'; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(13, -30, 0, -48); x.quadraticCurveTo(-13, -30, 0, 0); x.fill(); x.restore();
  _seal(x, W - m - 46, H - m - 62, 42, '处'); _inscribe(x, m + 48, m + 74, '香远', 34);
  return tex(c);
}
function huaNarcissusTex() {                          // 水仙图 — narcissus & 太湖石
  const W = 512, H = 1024, [c, x] = ctx2d(W, H), m = _silk(x, W, H), base = H - 150;
  x.globalAlpha = 0.85; x.fillStyle = '#5a5f52'; x.beginPath();                                         // 太湖石 ink rock (right)
  x.moveTo(300, base); x.bezierCurveTo(300, base - 160, 384, base - 150, 402, base - 80); x.bezierCurveTo(432, base - 120, 442, base - 20, 402, base); x.closePath(); x.fill();
  x.globalAlpha = 0.25; x.fillStyle = '#20241c'; x.beginPath(); x.arc(360, base - 92, 14, 0, 7); x.arc(392, base - 40, 10, 0, 7); x.fill(); x.globalAlpha = 1;
  const nx = 208, ny = base;                                                                            // strap leaves
  for (const [ex, ey, b] of [[nx - 126, ny - 330, 22], [nx - 52, ny - 402, 16], [nx + 44, ny - 360, 20], [nx + 124, ny - 250, 20], [nx + 12, ny - 300, 16], [nx - 172, ny - 190, 16]]) _lancet(x, '#5c7a45', nx, ny, ex, ey, b);
  for (const [bx, by] of [[nx - 62, ny - 360], [nx + 12, ny - 412], [nx + 72, ny - 330], [nx - 10, ny - 300]]) {        // narcissus blossoms
    for (let p = 0; p < 6; p++) _petal(x, '#f2ecdd', bx, by, 15, 7, p * Math.PI / 3); _blob(x, '#e6c24a', bx, by, 7); _blob(x, '#c99a2e', bx, by, 3);
  }
  _seal(x, W - m - 46, H - m - 62, 42, '一'); _inscribe(x, m + 48, m + 74, '凌波', 34);
  return tex(c);
}
function huaBerriesTex() {                            // 花鸟 — 南天竹 nandina berries & a perched bird
  const W = 512, H = 1024, [c, x] = ctx2d(W, H), m = _silk(x, W, H);
  _branch(x, '#5a4632', [[m + 30, H - 180], [190, H - 360], [300, H - 520], [382, 260]], 12, 4);        // diagonal main branch
  _branch(x, '#6a5540', [[300, H - 520], [402, H - 560]], 5, 2); _branch(x, '#6a5540', [[250, H - 430], [150, H - 470]], 5, 2);   // twigs
  for (const [lx, ly, col] of [[402, H - 560, '#7a8a44'], [150, H - 470, '#9a6a34'], [382, 300, '#6f8140'], [210, H - 300, '#8a5a2e']]) for (let k = -2; k <= 2; k++) _lancet(x, col, lx, ly, lx + 42, ly - 10 + k * 18, 5);   // compound leaves
  for (const [cx, cy] of [[170, H - 440], [408, H - 540], [262, H - 384]]) for (let b = 0; b < 12; b++) { const bx = cx + (Math.random() - 0.5) * 42, by = cy + (Math.random() - 0.5) * 46; _blob(x, b % 5 ? '#bb3526' : '#cf7a2a', bx, by, 7); _blob(x, '#e8b8a0', bx - 2, by - 2, 2); }   // berry clusters
  const bx = 300, by = H - 520;                                                                         // perched bird
  _petal(x, '#7a5a3a', bx, by - 10, 26, 16, -0.5); _blob(x, '#d8c49a', bx - 14, by - 2, 10); _blob(x, '#7a5a3a', bx + 18, by - 22, 9);
  x.fillStyle = '#2a2018'; x.beginPath(); x.moveTo(bx + 26, by - 22); x.lineTo(bx + 42, by - 20); x.lineTo(bx + 26, by - 15); x.fill();   // beak
  _lancet(x, '#34291d', bx + 6, by - 14, bx - 42, by + 6, 8); _lancet(x, '#3a5a86', bx + 8, by - 12, bx - 20, by - 2, 4); _blob(x, '#141210', bx + 22, by - 24, 2.4);   // wing + sheen + eye
  _seal(x, W - m - 46, H - m - 62, 42, '都'); _inscribe(x, m + 48, m + 74, '同春', 34);
  return tex(c);
}
function histPhotoTex(kind) {                         // framed B/W historic photo — sepia-grey, thin black mat, glass glare
  const W = 560, H = 400, [c, x] = ctx2d(W, H), gy = H - 70;
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#d9d0bd'); g.addColorStop(1, '#b3a88f'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (kind === 'shop') {                                                                                // old street storefront
    x.fillStyle = '#9c927b'; x.fillRect(0, gy, W, H - gy);
    x.fillStyle = '#7c735f'; x.fillRect(120, 120, 320, gy - 120);
    x.fillStyle = '#5f5849'; x.beginPath(); x.moveTo(100, 120); x.lineTo(460, 120); x.lineTo(432, 96); x.lineTo(128, 96); x.closePath(); x.fill();   // eave roof
    x.fillStyle = '#4a4335'; x.fillRect(230, 150, 100, 34);                                             // signboard
    x.fillStyle = '#cfc6b0'; x.font = 'bold 22px "Songti SC","SimSun",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('都一处', 280, 168);
    x.fillStyle = '#3f3a30'; x.fillRect(260, 210, 40, gy - 210);                                        // door
    x.fillStyle = '#655c4a'; x.fillRect(150, 210, 70, 70); x.fillRect(340, 210, 70, 70);               // windows
    for (const fx of [180, 372]) { x.fillStyle = '#3c372c'; _blob(x, '#3c372c', fx, gy - 42, 9); x.fillRect(fx - 8, gy - 36, 16, 36); }   // passers-by
  } else {                                                                                              // staff group portrait
    for (let i = 0; i < 6; i++) { const fx = 68 + i * 84, hr = 24 + (i % 3) * 2, hy = 150 + (i % 2 ? 6 : 0);   // slight height/size variation → not identical "pins"
      x.fillStyle = '#3a352b'; _blob(x, '#3a352b', fx, hy, hr);
      x.beginPath(); x.moveTo(fx - hr - 16, H - 40); x.lineTo(fx - hr + 2, hy + 40); x.lineTo(fx + hr - 2, hy + 40); x.lineTo(fx + hr + 16, H - 40); x.closePath(); x.fill(); _blob(x, '#b8ad93', fx, hy - 2, hr - 6); }
  }
  const vg = x.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.78); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(30,24,16,0.5)'); x.fillStyle = vg; x.fillRect(0, 0, W, H);   // vignette
  x.globalAlpha = 0.1; x.strokeStyle = '#efe8d6'; x.lineWidth = 1; for (let i = 0; i < 14; i++) { const sx = Math.random() * W; x.beginPath(); x.moveTo(sx, 0); x.lineTo(sx + (Math.random() - 0.5) * 10, H); x.stroke(); } x.globalAlpha = 1;   // scratches
  x.fillStyle = 'rgba(255,255,255,0.1)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(W * 0.42, 0); x.lineTo(W * 0.16, H); x.lineTo(0, H); x.closePath(); x.fill();   // glass glare
  x.strokeStyle = '#14110d'; x.lineWidth = 14; x.strokeRect(7, 7, W - 14, H - 14);                       // thin black mat
  return tex(c);
}
function laoZihaoCertTex() {                          // 中华老字号 certificate — gold on dark lacquer, red seal
  const W = 512, H = 680, [c, x] = ctx2d(W, H);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3a1c17'); g.addColorStop(1, '#291310'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#c9a24e'; x.lineWidth = 6; x.strokeRect(28, 28, W - 56, H - 56); x.lineWidth = 2; x.strokeRect(42, 42, W - 84, H - 84);   // gold double border
  x.fillStyle = '#c9a24e'; for (const [rx, ry] of [[42, 42], [W - 42, 42], [42, H - 42], [W - 42, H - 42]]) { x.beginPath(); x.arc(rx, ry, 9, 0, 7); x.fill(); }   // corner bosses
  x.fillStyle = '#e0bd66'; x.font = 'bold 46px "Songti SC","STSong","SimSun",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('中华老字号', W / 2, 108);   // title
  x.strokeStyle = '#c9a24e'; x.lineWidth = 4; x.beginPath(); x.arc(W / 2, 250, 62, 0, 7); x.stroke(); x.lineWidth = 1.5; x.beginPath(); x.arc(W / 2, 250, 52, 0, 7); x.stroke();   // medallion ring
  x.strokeStyle = '#b8923f'; x.lineWidth = 2; for (let a = 0; a < 8; a++) { const an = a / 8 * 7; x.beginPath(); x.moveTo(W / 2, 250); x.lineTo(W / 2 + Math.cos(an) * 44, 250 + Math.sin(an) * 44); x.stroke(); }
  x.fillStyle = '#e6c877'; x.font = 'bold 60px "Songti SC","STSong","SimSun",serif'; x.fillText('都一处', W / 2, 372);   // company name
  x.fillStyle = '#c9a24e'; x.font = '22px "Songti SC","STSong","SimSun",serif'; x.fillText('始创于清乾隆三年（1738）', W / 2, 442); x.fillText('商务部认定 · 中华老字号', W / 2, 482);
  const sx = W - 150, sy = H - 152;                                                                     // red official seal
  x.fillStyle = '#b0271f'; _roundRect(x, sx - 46, sy - 46, 92, 92, 12); x.fill();
  x.strokeStyle = '#e7c0b2'; x.lineWidth = 3; x.strokeRect(sx - 34, sy - 34, 68, 68);
  x.fillStyle = '#f0d9d2'; x.font = 'bold 26px "Songti SC","STSong","SimSun",serif'; x.fillText('老字', sx, sy - 14); x.fillText('号印', sx, sy + 16);
  return tex(c);
}
function tuanhuaTex() {                               // 团花 roundel — near-black disc, faint gold-carved rosette (transparent corners → reads round on any wall)
  const W = 256, H = 256, [c, x] = ctx2d(W, H);
  x.clearRect(0, 0, W, H);
  x.fillStyle = '#241c16'; x.beginPath(); x.arc(128, 128, 118, 0, 7); x.fill();
  x.save(); x.translate(128, 128);
  for (let a = 0; a < 8; a++) { x.rotate(Math.PI / 4); x.fillStyle = 'rgba(150,120,70,0.14)'; x.beginPath(); x.ellipse(0, -66, 20, 40, 0, 0, 7); x.fill(); }   // 8-fold petals
  x.fillStyle = 'rgba(160,130,74,0.22)'; x.beginPath(); x.arc(0, 0, 26, 0, 7); x.fill();                // center boss
  x.restore();
  x.strokeStyle = 'rgba(120,96,56,0.3)'; x.lineWidth = 4; x.beginPath(); x.arc(128, 128, 112, 0, 7); x.stroke();   // rim
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function skyDayTex() {                                // WINDOW DAYLIGHT — luminous cool-sky gradient (cool blue-grey zenith → warm Qianmen-
  const [c, x] = ctx2d(64, 256);                     // street horizon glow). Replaces the flat #c3d2de slab that tone-mapped to a dead grey panel.
  const g = x.createLinearGradient(0, 0, 0, 256);    // v=0 top → world +Y (up); v=256 bottom → horizon.
  g.addColorStop(0.00, '#b0c4d8');                   // zenith — cool blue-grey
  g.addColorStop(0.45, '#cfdbe4');                   // mid daylight haze
  g.addColorStop(0.78, '#e4e6dd');                   // bright pale band (eye-level daylight)
  g.addColorStop(1.00, '#ecebda');                   // warm horizon glow (street-light spill) — peak luma ~0.81 < 0.9 → luminous, never blooms
  x.fillStyle = g; x.fillRect(0, 0, 64, 256);
  x.globalAlpha = 0.05; x.fillStyle = '#ffffff';     // faint atmospheric haze bands near the horizon
  for (let i = 0; i < 5; i++) x.fillRect(0, 150 + i * 16, 64, 4);
  x.globalAlpha = 1;
  return tex(c);
}

function plasterTex() {                               // subtle cream-plaster break-up (C4) — low-contrast mottle so the wall reads as troweled plaster, not a dead-flat Lambertian panel. Mean tone = HEX.wall so overall colour is unchanged.
  const [c, x] = ctx2d(256, 256); x.fillStyle = '#e9e2d2'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 130; i++) {
    x.globalAlpha = 0.03 + Math.random() * 0.045;
    x.fillStyle = Math.random() < 0.5 ? '#dbd2bd' : '#f2ecdd';
    const r = 18 + Math.random() * 64;
    x.beginPath(); x.ellipse(Math.random() * 256, Math.random() * 256, r, r * 0.72, Math.random() * 3, 0, 7); x.fill();
  }
  x.globalAlpha = 1;
  return tex(c, [3, 2]);
}

function floorTex() {                                 // 1F dining floor — polished porcelain tile (bible line 178): ~60 cm modules, near-invisible grout,
  const W = 1024, H = 440, [c, x] = ctx2d(W, H);     // faux-travertine + worn aisle + near-invisible grout + blurred vertical DOWNLIGHT SMEARS (reflection cue, bible L22). ABSOLUTE colour → M.floor1 colour = white. Maps once across the 17.5×7.5 m floor box (U=X spine, V=Z width).
  x.fillStyle = '#c7c2b9'; x.fillRect(0, 0, W, H);   // #c7c2b9 rice-grey porcelain body
  for (let i = 0; i < 140; i++) { x.globalAlpha = 0.05 + Math.random() * 0.05; x.fillStyle = Math.random() < 0.5 ? '#bbb5a8' : '#d6d0c4'; const r = 14 + Math.random() * 40; x.beginPath(); x.ellipse(Math.random() * W, Math.random() * H, r, r * 0.7, 0, 0, 7); x.fill(); }   // faux-travertine mottle
  const g = x.createLinearGradient(0, H * 0.30, 0, H * 0.70); g.addColorStop(0, 'rgba(120,114,102,0)'); g.addColorStop(0.5, 'rgba(120,114,102,0.18)'); g.addColorStop(1, 'rgba(120,114,102,0)');
  x.globalAlpha = 1; x.fillStyle = g; x.fillRect(0, H * 0.30, W, H * 0.40);   // darker worn central-aisle band down the spine (Z centre)
  for (const u of [0.12, 0.24, 0.40, 0.56, 0.72, 0.86]) {                     // dim warm vertically-stretched smears of the ceiling downlights (bible L22: reflections vertically stretched, ~20-30%)
    const lg = x.createLinearGradient(0, H * 0.12, 0, H * 0.9); lg.addColorStop(0, 'rgba(255,244,216,0)'); lg.addColorStop(0.5, 'rgba(255,244,216,0.16)'); lg.addColorStop(1, 'rgba(255,244,216,0)');
    x.fillStyle = lg; x.beginPath(); x.ellipse(u * W, H * 0.5, W * 0.018, H * 0.34, 0, 0, 7); x.fill();
  }
  x.strokeStyle = '#a49b8c'; x.globalAlpha = 0.30; x.lineWidth = 1;            // NEAR-INVISIBLE grout — exact bible joint #a49b8c (was #bcb6a8)
  for (let i = 0; i <= 29; i++) { const gx = Math.round(i / 29 * W) + 0.5; x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, H); x.stroke(); }   // 29 cols ≈ 60 cm on the 17.5 m spine
  for (let j = 0; j <= 12; j++) { const gy = Math.round(j / 12 * H) + 0.5; x.beginPath(); x.moveTo(0, gy); x.lineTo(W, gy); x.stroke(); }   // 12 rows ≈ 60 cm on the 7.5 m width
  x.globalAlpha = 1;
  return tex(c);
}

function mottoTex() {                                 // A7 eave motto plaque (seam from rooms) — gilt 天道酬勤 on dark lacquer, worn-gold patina
  const [c, x] = ctx2d(512, 128);
  const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#1a1410'); g.addColorStop(1, '#0d0a07'); x.fillStyle = g; x.fillRect(0, 0, 512, 128);   // dark lacquer field
  x.strokeStyle = '#8f7233'; x.lineWidth = 4; x.strokeRect(9, 9, 494, 110);         // thin gilt inner border
  x.fillStyle = '#c9a24e'; x.font = 'bold 84px "Songti SC","STSong","SimSun",serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('天道酬勤', 256, 68);                                                    // gilt 4-char motto (worn gold)
  x.globalAlpha = 0.16; x.fillStyle = '#4a3a1e';                                     // worn patina — faint darker scuffs over the gold
  for (let i = 0; i < 22; i++) x.fillRect(Math.random() * 512, Math.random() * 128, 2 + Math.random() * 34, 1);
  x.globalAlpha = 1;
  return tex(c);
}

function menuBoardTex() {                             // 1F backlit MENU BOARD (bible L43/L295 food-photography lightbox) — printed menu on a warm-white ground; used as BOTH map + emissiveMap so only the bright cells self-illuminate (a real lit board, never a blown panel)
  const W = 512, H = 384, [c, x] = ctx2d(W, H);
  x.fillStyle = '#f4efe2'; x.fillRect(0, 0, W, H);                  // warm off-white board (bible price-laminate #ecefea family)
  x.fillStyle = '#8c1c17'; x.fillRect(0, 0, W, 62);                 // red header band
  x.fillStyle = '#cba860'; x.font = 'bold 33px "Songti SC","STSong","SimSun",serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('都一处 · 招牌菜单', W / 2, 32);                        // gilt title
  const cellW = (W - 44) / 3, cellH = 108;
  const plates = ['#c6dac9', '#f4f6f5'], foods = ['#d9a24e', '#cbb07a', '#c14a2e'];   // celadon/white porcelain · dumpling-gold/steamer-straw/red (bible tableware)
  let idx = 0;
  for (let r = 0; r < 2; r++) for (let col = 0; col < 3; col++) {
    const cx = 14 + col * (cellW + 6), cy = 74 + r * (cellH + 34);
    x.fillStyle = '#fffdf7'; _roundRect(x, cx, cy, cellW, cellH, 6); x.fill();        // photo cell
    x.fillStyle = plates[idx % 2]; x.beginPath(); x.ellipse(cx + cellW / 2, cy + cellH * 0.56, cellW * 0.36, cellH * 0.32, 0, 0, 7); x.fill();   // plate
    x.fillStyle = foods[idx % 3]; for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(cx + cellW / 2 + (k - 2) * 10, cy + cellH * 0.5, 10, 8, 0, 0, 7); x.fill(); }   // 烧麦 cluster
    x.fillStyle = '#242422'; x.font = '16px "Songti SC","SimSun",serif'; x.fillText('¥' + (16 + idx * 4), cx + cellW / 2, cy + cellH + 16);      // price row (ink)
    idx++;
  }
  return tex(c);
}
function courtyardFacadeTex() {                       // A7 "now-solid" eave wall → courtyard facade: 青砖 dado (cool #8f9091) + cream upper #e8e3da. Grey pent-eave crown is ALREADY 3D geometry (M.tileRoof), so it is NOT baked here.
  const W = 512, H = 768, [c, x] = ctx2d(W, H), split = Math.round(H * 0.38);        // top 38% cream, bottom 62% 青砖 (flipY default → cream at ceiling, dado at floor)
  x.fillStyle = '#e8e3da'; x.fillRect(0, 0, W, split);                               // cream upper register (bible L27 soffit/upper #e8e3da)
  x.globalAlpha = 0.05; x.fillStyle = '#d6d0c4'; for (let i = 0; i < 20; i++) { x.beginPath(); x.ellipse(Math.random() * W, Math.random() * split, 20 + Math.random() * 30, 14 + Math.random() * 18, 0, 0, 7); x.fill(); } x.globalAlpha = 1;
  x.fillStyle = '#b4b0a8'; x.fillRect(0, split, W, H - split);                        // mortar ground (bible L46 mortar #b4b0a8, lighter)
  const rows = 24, brickH = (H - split) / rows, brickW = W / 4;                       // ~22–24 cm bricks × 5–6 cm courses (running bond, seamless over the 4-brick width)
  for (let row = 0; row < rows; row++) { const by = split + row * brickH, off = (row % 2) ? brickW / 2 : 0;
    for (let bx = -brickW; bx < W; bx += brickW) { const j = (Math.random() * 16 - 8) | 0;   // per-brick cool-grey tonal jitter around #8f9091
      x.fillStyle = `rgb(${Math.max(120, 143 + j)},${144 + j},${145 + j})`; x.fillRect(bx + off + 1, by + 1, brickW - 2, brickH - 2); }   // ~1 cm recessed mortar joint (inset)
  }
  return tex(c, [2, 1]);                                                              // tiles horizontally (ROOMS tunes repeat per box for brick scale); V not tiled → the cream/dado split holds
}

function scrollPaintingTex() {                        // 1F LEFT WALL — WIDE continuous figural 长卷 (bible 298/409: a row of standing period-costume figures on cream silk, ink + soft colour). Full-bleed (the frame box supplies the edge) → fill SILK directly, NO _silk fillet.
  const W = 2048, H = 360, [c, x] = ctx2d(W, H);
  x.fillStyle = SILK; x.fillRect(0, 0, W, H);
  x.globalAlpha = 0.04; x.strokeStyle = '#c7bda2'; x.lineWidth = 1; for (let y = 2; y < H; y += 3) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }   // silk weave
  x.globalAlpha = 0.05; x.fillStyle = '#d6cbaf'; for (let i = 0; i < 60; i++) { x.beginPath(); x.ellipse(Math.random() * W, Math.random() * H, 24 + Math.random() * 46, 16 + Math.random() * 32, 0, 0, 7); x.fill(); }   // age mottle
  x.globalAlpha = 1; x.fillStyle = '#e3d8bf'; x.fillRect(0, 0, W, 18); x.fillRect(0, H - 18, W, 18);   // warm 天头/地头 mount bands
  x.globalAlpha = 0.22; x.fillStyle = '#cabfa0'; x.fillRect(0, H - 62, W, 44); x.globalAlpha = 1;       // soft ground/rail wash
  const N = 8, step = W / (N + 1);
  for (let i = 0; i < 3; i++) { const tx = step * (2.4 + i * 2.5); _branch(x, '#5a4632', [[tx, H - 66], [tx - 6, H - 180], [tx + 10, 64]], 6, 2); for (let k = 0; k < 5; k++) _lancet(x, '#6f8140', tx + (k - 2) * 4, 96 + k * 14, tx + 30, 86 + k * 14, 4); }   // willow context between figures
  const robeCols = ['#6a5540', '#7d3a2e', '#4c6033', '#3a5a86', '#8b5a2e', '#6a4a6a', '#5a6a52', '#7a5a3a'];
  for (let i = 0; i < N; i++) { const fx = step * (i + 1), fy = H - 66, col = robeCols[i % robeCols.length];
    x.fillStyle = col; x.beginPath(); x.moveTo(fx - 26, fy); x.quadraticCurveTo(fx - 18, fy - 140, fx, fy - 158); x.quadraticCurveTo(fx + 18, fy - 140, fx + 26, fy); x.closePath(); x.fill();   // soft-colour gown
    x.strokeStyle = INK; x.lineWidth = 2; x.stroke();
    x.globalAlpha = 0.25; x.fillStyle = INK; x.fillRect(fx - 24, fy - 68, 48, 6); x.globalAlpha = 1;      // sash
    _blob(x, '#e0cba6', fx, fy - 172, 13); _blob(x, '#3a2e22', fx, fy - 185, 12);                          // face + hat
    if (i % 3 === 0) { x.strokeStyle = '#5a4632'; x.lineWidth = 3; x.beginPath(); x.moveTo(fx + 24, fy - 150); x.lineTo(fx + 30, fy); x.stroke(); }   // a staff
  }
  _seal(x, W - 120, H - 116, 40, '都'); _seal(x, step * 3, 74, 34, '一'); _seal(x, W - 300, 92, 34, '处');
  _inscribe(x, W - 66, 62, '燕京旧事', 30);
  return tex(c);
}
function certTex(title, sub1, sub2, seal) {           // gold-on-dark AWARD/CERT (bible 143), 都一处 house style (matches laoZihaoCertTex)
  const W = 512, H = 680, [c, x] = ctx2d(W, H);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3a1c17'); g.addColorStop(1, '#291310'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#c9a24e'; x.lineWidth = 6; x.strokeRect(28, 28, W - 56, H - 56); x.lineWidth = 2; x.strokeRect(42, 42, W - 84, H - 84);
  x.fillStyle = '#c9a24e'; for (const [rx, ry] of [[42, 42], [W - 42, 42], [42, H - 42], [W - 42, H - 42]]) { x.beginPath(); x.arc(rx, ry, 9, 0, 7); x.fill(); }
  x.fillStyle = '#e0bd66'; x.font = 'bold 44px "Songti SC","STSong","SimSun",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(title, W / 2, 122);
  x.strokeStyle = '#c9a24e'; x.lineWidth = 4; x.beginPath(); x.arc(W / 2, 262, 60, 0, 7); x.stroke(); x.lineWidth = 1.5; x.beginPath(); x.arc(W / 2, 262, 50, 0, 7); x.stroke();
  x.strokeStyle = '#b8923f'; x.lineWidth = 2; for (let a = 0; a < 8; a++) { const an = a / 8 * 7; x.beginPath(); x.moveTo(W / 2, 262); x.lineTo(W / 2 + Math.cos(an) * 42, 262 + Math.sin(an) * 42); x.stroke(); }
  x.fillStyle = '#e6c877'; x.font = 'bold 52px "Songti SC","STSong","SimSun",serif'; x.fillText('都一处', W / 2, 382);
  x.fillStyle = '#c9a24e'; x.font = '22px "Songti SC","STSong","SimSun",serif'; x.fillText(sub1, W / 2, 450); x.fillText(sub2, W / 2, 488);
  const sx = W - 150, sy = H - 152; x.fillStyle = '#b0271f'; _roundRect(x, sx - 46, sy - 46, 92, 92, 12); x.fill();
  x.strokeStyle = '#e7c0b2'; x.lineWidth = 3; x.strokeRect(sx - 34, sy - 34, 68, 68);
  x.fillStyle = '#f0d9d2'; x.font = 'bold 26px "Songti SC","STSong","SimSun",serif'; x.fillText(seal.slice(0, 2), sx, sy - 14); x.fillText(seal.slice(2, 4), sx, sy + 16);
  return tex(c);
}
function honorPlaqueTex() {                           // carved-STONE 始建于公元1738年 plaque (bible 382) — DISTINCT from the paper certs (incised gold on dark stone, no seal)
  const W = 512, H = 320, [c, x] = ctx2d(W, H);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#33302b'); g.addColorStop(1, '#232019'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.globalAlpha = 0.06; for (let i = 0; i < 80; i++) { x.fillStyle = Math.random() < 0.5 ? '#454036' : '#1c1913'; x.beginPath(); x.arc(Math.random() * W, Math.random() * H, 1 + Math.random() * 2, 0, 7); x.fill(); } x.globalAlpha = 1;   // stone speckle
  x.strokeStyle = '#8f7233'; x.lineWidth = 3; x.strokeRect(16, 16, W - 32, H - 32);
  x.fillStyle = '#c9a24e'; x.font = 'bold 54px "Songti SC","STSong","SimSun",serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('始建于公元', W / 2, 116); x.fillText('一七三八年', W / 2, 186);
  x.fillStyle = '#a08a4a'; x.font = '20px Georgia,serif'; x.fillText('FOUNDED IN 1738 AD', W / 2, 252);
  return tex(c);
}

function noSmokingTex() {                             // NO-SMOKING placard (bible 145): white ground, red #c81e20 circle-slash over a cigarette
  const [c, x] = ctx2d(256, 256); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 256);
  x.strokeStyle = '#c81e20'; x.lineWidth = 18; x.beginPath(); x.arc(128, 122, 92, 0, 7); x.stroke();       // red ring
  x.fillStyle = '#dcdcdc'; x.fillRect(66, 116, 96, 14); x.fillStyle = '#e8a23a'; x.fillRect(150, 116, 12, 14); x.fillStyle = '#c81e20'; x.fillRect(160, 116, 8, 14);   // cigarette + ember
  x.strokeStyle = '#cfcfcf'; x.lineWidth = 3; x.beginPath(); x.moveTo(78, 112); x.quadraticCurveTo(90, 92, 80, 78); x.stroke();   // smoke wisp
  x.strokeStyle = '#c81e20'; x.lineWidth = 18; x.beginPath(); x.moveTo(62, 56); x.lineTo(194, 188); x.stroke();   // diagonal slash
  x.fillStyle = '#c81e20'; x.font = 'bold 30px "Songti SC","SimSun",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('禁止吸烟', 128, 234);
  return tex(c);
}
function frostedStencilTex() {                        // frosted vestibule panel WITH a white paint-stencil figure/tree (#eae7dd) baked in (bible 23/40) — milky ground + WHITE silhouette (not grey blobs)
  const [c, x] = ctx2d(256, 512); x.fillStyle = '#d7d2c6'; x.fillRect(0, 0, 256, 512);   // milky frosted ground
  x.fillStyle = '#eae7dd'; x.strokeStyle = '#eae7dd'; x.lineCap = 'round';
  x.fillRect(120, 200, 12, 288);                                                          // trunk
  x.lineWidth = 6; for (const [ax, ay, bx, by] of [[126, 240, 72, 200], [126, 270, 182, 230], [126, 312, 62, 302], [126, 322, 192, 322]]) { x.beginPath(); x.moveTo(ax, ay); x.quadraticCurveTo((ax + bx) / 2, Math.min(ay, by) - 28, bx, by); x.stroke(); }   // branches
  for (const [fx, fy] of [[72, 200], [182, 230], [62, 302], [192, 322], [126, 182]]) { x.beginPath(); x.arc(fx, fy, 24, 0, 7); x.fill(); }   // foliage
  return tex(c);
}

export function makeMaterials() {
  const std = (color, roughness, metalness = 0.0, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

  return {
    // ── structure ──
    floor1:  std('#ffffff', 0.28, 0.0, { map: floorTex(), envMapIntensity: 0.6 }),  // 1F polished porcelain (bible L178/L22): floorTex is now ABSOLUTE-colour (#c7c2b9 body) so colour=white; adds blurred vertical downlight smears (reflection cue) over the grout/aisle/travertine; rooms owns optional coursing geometry
    floor2:  std(HEX.floor2, 0.55),                                 // 2F/3F grey porcelain, satin sheen (photographed)
    wall:    std(HEX.wall, 0.8, 0.0, { map: plasterTex() }),        // 1F cream plaster — subtle troweled break-up (C4) so it isn't a dead-flat Lambertian panel; mean tone = HEX.wall (CORE-MAT-01)
    ceiling: std(HEX.ceiling, 0.9),                                 // both photographed floors are LIGHT (softened 1.0→0.9)
    brick:   std('#ffffff', 0.9, 0.0, { map: brickTex(), normalMap: brickNormalTex(), normalScale: new THREE.Vector2(0.5, 0.5) }),   // 青砖 — cool #8f9091 per-brick + lighter mortar (absolute map → colour white) + relief normalMap; matte 0.9 (bible L46 + override L8)
    stone:   std(HEX.stone, 0.85),                                  // grey-green carved stone
    tileRoof: std(HEX.tileRoof, 0.8),                               // 筒瓦 eave-band roofing
    step:    std(HEX.step, 0.8),                                    // UNVERIFIED — no stair photographed (§4/§11)

    // ── timber ──
    wood:    new THREE.MeshPhysicalMaterial({ color: HEX.wood, roughness: 0.45, clearcoat: 0.25, clearcoatRoughness: 0.4, envMapIntensity: 0.6 }),  // honey varnished tabletop
    woodDk:  std(HEX.woodDk, 0.75, 0.05, { envMapIntensity: 0.6 }), // chocolate lattice/panel (structural walls, doors, lattice)
    // fine rosewood for the ancestral-altar furniture — richer than the flat structural woodDk: lower roughness +
    // a thin clearcoat sheen so the carved apron/legs read as polished 供桌 hardwood, not a plaster stand-in (CORE-MAT-05)
    rosewood: new THREE.MeshPhysicalMaterial({ color: HEX.rosewood, roughness: 0.4, metalness: 0.05, clearcoat: 0.3, clearcoatRoughness: 0.35, envMapIntensity: 0.7 }),
    beamWood: std(HEX.beamWood, 0.8),                               // 2F espresso beams / eave posts / lantern frames

    // ── reds & lacquer ──
    red:     new THREE.MeshPhysicalMaterial({ color: HEX.vermillion, roughness: 0.34, metalness: 0.1, clearcoat: 0.6, clearcoatRoughness: 0.18, envMapIntensity: 0.7 }),  // vermillion signboard/festive — polished lacquer
    oxblood: new THREE.MeshPhysicalMaterial({ color: HEX.oxblood, roughness: 0.42, clearcoat: 0.32, clearcoatRoughness: 0.3, envMapIntensity: 0.4 }),  // dining-table oxblood lacquer — a SATIN sheen (not a mirror): the polished 0.3/0.6 read blew the window-side tops white reflecting the daylight panel; softened so it's a soft lacquer glow, not a clipped hotspot
    lacBlack: new THREE.MeshPhysicalMaterial({ color: HEX.lacBlack, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25 }),                   // 1F chair BLACK lacquer body (§12-G)

    // ── stone / marble ──
    marbleTop:   std(HEX.marbleTop, 0.26, 0.0, { map: veinTex('#e8e4dc', '#b9b4a8'), envMapIntensity: 1.1 }),   // 2F round-table tops / susans — glossy; the raised env now gives it reflective shine (CORE-MAT-01)
    marbleBrown: std(HEX.marbleBrown, 0.24, 0.0, { map: veinTex('#5a4030', '#c9b48a'), envMapIntensity: 1.1 }), // 1F emperador pier/wainscot — nudged off 0.18 so the single key stops making a harsh plasticky hotspot
    porcelain:   std(HEX.porcelain, 0.15),                                                // vases/ware glaze

    // ── textiles ──
    cushionBlue:  std(HEX.cushionBlue, 0.9),                        // cobalt seat cushions (1F stools + 2F medallion chairs) — matte fabric, correct
    ribbonYellow: std(HEX.ribbonYellow, 0.8),                       // gold ribbon/piping accent
    cloth:   std(HEX.cloth, 0.82),                                  // banners / fan blades — softened off dead-flat 0.92 (CORE-MAT-01)

    // ── metals & mirror ──
    metal:   std(HEX.steel, 0.3, 0.9),
    brass:   std(HEX.brass, 0.30, 0.9),
    bronze:  std(HEX.bronze, 0.55, 0.7),
    goldLattice: std(HEX.goldLattice, 0.4, 0.7, { envMapIntensity: 1.0 }),   // gilt pierced lattice / '1738' niches — metalness 0.4→0.7 + env so raised fret faces catch warm glints (reads with RELIEF/depth vs the flat grid); grooves stay dark (bible 141). True groove AO = a rooms geometry hand-off.
    // SMOKED dark-metal panel — env-reflection ONLY (no SSR/no real mirror), OPAQUE. Roughness raised
    // 0.05→0.25 so it reads as an honest brushed dark panel (the enclosed cab + window-gallery strips can
    // never reflect real geometry from the static env probe) rather than a "broken flat mirror" (CORE-MAT-06).
    // env is now PER FLOOR (lighting.js): the smoked-mirror strips live on 2F → effective reflection ≈ 1.2 ×
    // env 0.30 ≈ 0.36 (the cab back panel rides floors) — present, not the old 1.5 × global-0.14 ≈ 0.21 dead grey.
    mirror:  std(HEX.mirror, 0.25, 1.0, { envMapIntensity: 1.2 }),
    // altar back wall — its own smoked panel (2F-MAT-01): part-metal so the dedicated altar practical throws
    // a soft warm specular/diffuse bloom across it and light actually pools (world.js drops receive:false).
    altarBack: std(HEX.altarBack, 0.32, 0.5, { envMapIntensity: 1.1 }),
    celadon: std(HEX.celadon, 0.35),
    bamboo:  std(HEX.bamboo, 0.8),

    // ── glass — tinted TRANSPARENT standard, NEVER transmission (banned) ──
    glass:   new THREE.MeshStandardMaterial({ color: '#ccd4d4', roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.32, envMapIntensity: 1.0 }),   // storefront/display glass — roughness 0.12→0.04 for SHARP downlight speculars (bible 39)
    // warm-frosted screen glass (lattice apron infill, lantern behind = glow)
    screen:  new THREE.MeshStandardMaterial({ color: '#e6ddc8', roughness: 0.3, metalness: 0.0, transparent: true, opacity: 0.5, envMapIntensity: 0.6 }),

    // ── emissive lanterns (§5 two-tier composite; §12-J crown AMBER, drum warm-WHITE) ──
    // Emissive dropped (crown 2.0→1.4, drum 2.6→1.85) so the pinned-bright signature lanterns stop washing
    // out on the dark, low-keyed 2F floor where many are on-screen at once (CORE-MAT-03).
    lanternCrown: new THREE.MeshStandardMaterial({ color: '#e8c68a', emissive: new THREE.Color('#ffca7a'), emissiveIntensity: 1.4, roughness: 0.6, toneMapped: false }),
    lanternDrum:  new THREE.MeshStandardMaterial({ color: '#f2e8d2', emissive: new THREE.Color('#fff1d6'), emissiveIntensity: 1.85, roughness: 0.6, toneMapped: false }),
    // GLOW TIERS (CORE-MAT-03): one M.lamp used to drive ~12 different fixtures at a single pinned 1.7 — a
    // uniform "gamey" glow. Split into a soft edge tier and a stronger backlit-box tier. NOTE the real bloom
    // rule in THIS pipeline: RenderPass draws into the composer's HDR render target, so three.js forces
    // NoToneMapping for EVERY material there (material.toneMapped is inert; ACES runs once at OutputPass on the
    // whole frame). Bloom (UnrealBloom threshold 0.9) therefore keys on each material's RAW linear luminance.
    // So the tiers are chosen by that: lampEdge ~luma 0.81 (< 0.9 → a soft edge-glow, NO bloom); lamp ~luma
    // 1.22 (> 0.9 → the backlit box blooms, as intended). toneMapped is left default — it changes nothing here.
    lampEdge: new THREE.MeshStandardMaterial({ color: '#efe6d0', emissive: new THREE.Color('#ffe6bc'), emissiveIntensity: 1.0, roughness: 0.6 }),  // LED strings / coves / uplight troughs — soft edge-glow (below bloom)
    lamp:    new THREE.MeshStandardMaterial({ color: '#f0e8d2', emissive: new THREE.Color('#ffe6bc'), emissiveIntensity: 1.5, roughness: 0.6 }),   // backlit menu boxes / fascia / discs — stronger box-glow (blooms)

    // ── 1F feature wall + hero board (detail-bible: RIGHT wall = gloss black TILE grid, near-mirror) ──
    // GLOSS BLACK TILE grid (bible override line 4), ISOTROPIC. base roughness 0.55 × roughnessMap → tile FACES
    // effective ~0.10 (near-MIRROR, bible) while the GROUT stays MATTE (~0.47) so the grid reads; metalness 0.05.
    blackTile: std(HEX.blackTile, 0.55, 0.05, { map: darkStoneTex(), roughnessMap: darkStoneRoughTex(), normalMap: darkStoneNormalTex(), normalScale: new THREE.Vector2(0.4, 0.4), envMapIntensity: 1.2, userData: { featureWallTile: true } }),   // userData tag = the STABLE selector the lighting.js reflection probe matches (not a fragile map/colour heuristic)
    // ── altar hero objects (ADDENDUM §B / detail-bible) ──
    brocadeYellow: std(HEX.brocadeYellow, 0.55),                       // imperial-yellow silk scroll mount
    qinghua:   std('#f2f4f2', 0.10, 0.0, { map: qinghuaTex() }),       // 青花 blue-and-white porcelain
    blackUrn:  std(HEX.blackUrn, 0.5, 0.3),                            // black 福 gourd urn
    censerBronze: std('#4a3e2c', 0.4, 0.7, { emissive: new THREE.Color('#ff7b2e'), emissiveIntensity: 0.28 }),  // patinated bronze ding censer + faint ember glow (2F-LGT-01; emissive ~luma 0.10 sits well under the 0.9 bloom threshold → it warms, never blooms)
    silverFrame: std(HEX.silverFrame, 0.45, 0.6),                     // lobed silver moon-gate cartouche
    dracaena:  std(HEX.dracaena, 0.75),                                // column-base strap foliage
    gladioli:  std(HEX.gladioli, 0.7),                                 // cut yellow gladiolus spikes
    // (CORE-DEAD-04: removed dead M.stainless — the cab is built from cabSteel/cabDoor/cabFloor/cabBtn/mirror; nothing consumed it)
    cabSteel:  std('#9fa3a7', 0.5, 0.5, { envMapIntensity: 0.4 }),      // CONTROLLED brushed steel — reads in the enclosed cab without blowing out
    cabDoor:   std('#b0b4b8', 0.4, 0.6, { envMapIntensity: 0.4 }),      // brushed steel DOORS — a soft sheen catches the light + shows the seam, without a blown hotspot in the enclosed cab
    cabFloor:  std('#33302c', 0.9, 0.0, { envMapIntensity: 0.3 }),      // dark MATTE cab floor (won't blow out under the cab light)
    cabBtn:    std('#c8ccce', 0.45, 0.5, { envMapIntensity: 0.4 }),     // bright button on the DARK plate (the selected one is M.lamp)
    // (1F-DEAD-02: removed dead M.plasterTan — the left wall builds its band from M.brick dado + M.portraitBand; the tan ground is baked into the portraitBand canvas, never a separate surface)
    // ── printed / carved dressing (CanvasTexture) ──
    plaque:    new THREE.MeshStandardMaterial({ map: plaqueTex(), metalnessMap: plaqueMetalTex(), roughnessMap: plaqueRoughTex(), metalness: 1.0, roughness: 1.0, envMapIntensity: 1.2 }),  // HERO 都一处 — ONLY the gilt chars are METALLIC (metal/rough maps: gold→metal 1.0/rough 0.30 warm glints; red/black lacquer→dielectric 0.40); bible 140
    hallName:  new THREE.MeshStandardMaterial({ map: hallNameTex('西院'), roughness: 0.4, metalness: 0.1 }),   // 2F 院 court-name plaques
    hallName2: new THREE.MeshStandardMaterial({ map: hallNameTex('三五堂'), roughness: 0.4, metalness: 0.1 }), // 2F hall-name 匾额 (per bible)
    backDoorSign: new THREE.MeshStandardMaterial({ map: backDoorTex(), roughness: 0.6 }),  // 后门 staff-door sign
    laoSong:   new THREE.MeshStandardMaterial({ map: laoSongTex(), roughness: 0.4 }),  // 老宋 window-chair cartouche
    portraitBand: new THREE.MeshStandardMaterial({ map: portraitTex(), roughness: 0.82 }), // 1F left figure-portrait row (softened off dead-flat 0.9)
    medallion: new THREE.MeshStandardMaterial({ map: medallionTex(), roughness: 0.55 }), // round honor boards
    frieze:    new THREE.MeshStandardMaterial({ map: friezeTex(), roughness: 0.85 }),   // folk-art figure frieze
    scroll:    new THREE.MeshStandardMaterial({ map: scrollTex(), roughness: 0.85 }),   // 2F hanging calligraphy
    heroArt:   new THREE.MeshStandardMaterial({ map: heroArtTex(), roughness: 0.85 }),  // framed 山水
    frame:     std('#2e2013', 0.55, 0.1),                                              // dark art frame

    // ── 1F PICTURE-WALL bespoke art (detail-bible §FRAMED ART) — REPORT THESE NAMES TO ROOMS for leftWall1F.
    // Glazed silk paintings carry a FAINT sheen (roughness ~0.42 + low env), NOT dead-matte paper, per bible. ──
    huaOrchid:      new THREE.MeshStandardMaterial({ map: huaOrchidTex(),         roughness: 0.42, metalness: 0.0, envMapIntensity: 0.35 }),  // 兰竹 orchid & bamboo 国画
    huaLotus:       new THREE.MeshStandardMaterial({ map: huaLotusTex(),          roughness: 0.42, metalness: 0.0, envMapIntensity: 0.35 }),  // 荷 lotus & aquatic 国画
    huaNarcissus:   new THREE.MeshStandardMaterial({ map: huaNarcissusTex(),      roughness: 0.42, metalness: 0.0, envMapIntensity: 0.35 }),  // 水仙 narcissus & rock 国画
    huaBerries:     new THREE.MeshStandardMaterial({ map: huaBerriesTex(),        roughness: 0.42, metalness: 0.0, envMapIntensity: 0.35 }),  // 花鸟 nandina berries + bird 国画
    histPhotoShop:  new THREE.MeshStandardMaterial({ map: histPhotoTex('shop'),   roughness: 0.20, metalness: 0.0, envMapIntensity: 0.55 }),  // B/W old-storefront photo (glass glare)
    histPhotoGroup: new THREE.MeshStandardMaterial({ map: histPhotoTex('group'),  roughness: 0.20, metalness: 0.0, envMapIntensity: 0.55 }),  // B/W staff group photo (glass glare)
    laoZihaoCert:   new THREE.MeshStandardMaterial({ map: laoZihaoCertTex(),      roughness: 0.32, metalness: 0.12, envMapIntensity: 0.45 }), // 中华老字号 certificate (gold-on-dark, red seal)
    tuanhua:        new THREE.MeshStandardMaterial({ map: tuanhuaTex(),           roughness: 0.5,  metalness: 0.1,  alphaTest: 0.5 }),         // 团花 near-black roundel (round; transparent corners)

    // ── R2 SEAM materials — LOOK authors, ROOMS places the geometry (report names to rooms) ──
    // Task 3: the ground-floor "wow" = WARM internally-lit glass cabinets (jewel-box contrast). Glow box + crisp glass front.
    vitrineGlow:  new THREE.MeshStandardMaterial({ color: '#f0e2c4', emissive: new THREE.Color('#ffce88'), emissiveIntensity: 0.65, roughness: 0.6 }),   // warm internally-lit CASE — emissive pulled 1.6→0.65 (raw linear luma ~0.44 « the 0.9 bloom threshold) so the cabinet reads warm-LIT with visible contents, NOT a blown-white light source (bug). toneMapped:false dropped (inert in the composer path)
    vitrineGlass: new THREE.MeshStandardMaterial({ color: '#dfe6e6', roughness: 0.045, metalness: 0.0, transparent: true, opacity: 0.16, envMapIntensity: 1.4 }),           // crisp glass cabinet front (bible roughness 0.03–0.06; sharp reflections) — tinted-transparent, NEVER transmission
    // Task 4: bronze-tinted entry MIRROR zone behind the red hero board (bible feature-wall REFLECTION params).
    bronzeMirror: std('#5a4a38', 0.12, 0.7, { envMapIntensity: 0.45 }),           // warm-bronze near-mirror, reflection ~45 % dimmed (metal 0.7 / rough 0.12)
    // Task 5: A7 eave motto plaque — gilt 天道酬勤 on dark lacquer (seam: rooms published an M.lacBlack field awaiting this).
    mottoPlaque:  new THREE.MeshStandardMaterial({ map: mottoTex(), roughness: 0.42, metalness: 0.15 }),
    // R3 — real MENU BOARD (replaces the blown-white M.lamp on the menu lightboxes): printed menu, driven as map + emissiveMap
    // with LOW emissiveIntensity 0.5 → worst-case white pixel raw-linear luma ~0.43 < the 0.9 bloom threshold → glows, never blooms.
    menuBoard:    new THREE.MeshStandardMaterial({ map: menuBoardTex(), emissive: new THREE.Color('#ffe9c8'), emissiveMap: menuBoardTex(), emissiveIntensity: 0.5, roughness: 0.35, metalness: 0.0 }),
    // R3 — courtyard facade for the A7 "now-solid" eave wall: 青砖 dado #8f9091 (cool) + cream #e8e3da upper; matte, zero specular.
    courtyardFacade: std('#ffffff', 0.9, 0.0, { map: courtyardFacadeTex() }),        // white base × absolute-colour map (青砖 + cream); pent-eave crown is separate 3D M.tileRoof geometry

    // ── FINISH-1F LEFT-WALL textures (LOOK authors, ROOMS places via leftWall1F framed()) ──
    // Wide continuous figural 长卷 (the dominant left-wall period-figure motif, bible 298/409) — glazed-silk like the 花鸟.
    scrollPainting: new THREE.MeshStandardMaterial({ map: scrollPaintingTex(), roughness: 0.42, metalness: 0.0, envMapIntensity: 0.35 }),
    // award/cert cluster for the below-scroll / reception stretch (bible 143), matching M.laoZihaoCert house style.
    certMingdian: new THREE.MeshStandardMaterial({ map: certTex('中国名店', '中国烹饪协会认定', '中华餐饮名店', '名店之印'), roughness: 0.32, metalness: 0.12, envMapIntensity: 0.45 }),
    certFeiyi:    new THREE.MeshStandardMaterial({ map: certTex('非物质文化遗产', '国家级 · 传统技艺', '中华人民共和国文化部', '文化遗产'), roughness: 0.32, metalness: 0.12, envMapIntensity: 0.45 }),
    honorPlaque:  new THREE.MeshStandardMaterial({ map: honorPlaqueTex(), roughness: 0.5, metalness: 0.1, envMapIntensity: 0.3 }),   // carved-stone 始建于1738年 plaque

    // ── FINISH-1F correction seam materials (LOOK authors, ROOMS re-points the one box) ──
    eaveFascia:   std('#7a5a38', 0.7),   // warm-timber 封檐板 fascia/rafter band (bible 31) — rooms swaps M.beamWood→this on the eave fascia mesh
    columnLacquer: new THREE.MeshPhysicalMaterial({ color: '#1a1917', roughness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.3 }),   // black semi-gloss lattice cladding (bible 35/155/207) — rooms swaps M.woodDk→this on the column faces
    coveAmber:    new THREE.MeshStandardMaterial({ color: '#e8c68a', emissive: new THREE.Color('#e8b24e'), emissiveIntensity: 1.0, roughness: 0.6 }),   // honey-amber perimeter cove (bible 28/182) — sub-bloom; rooms swaps M.lampEdge→this on the cove strip ONLY

    // ── 1F POLISH seam materials (LOOK authors, ROOMS re-points/places) ──
    wallTan:      std('#e0d7c6', 0.9),                              // warm-tan LEFT/menu-wall register behind the scroll (bible 43/189) — rooms swaps M.wall→this on the left-wall plaster
    vestibuleTile: std('#8f8a84', 0.35),                           // cooler-grey entry-vestibule porcelain (bible 40/188) — rooms swaps M.stone→this on the vestibule tile
    frostedStencil: new THREE.MeshStandardMaterial({ map: frostedStencilTex(), roughness: 0.55, metalness: 0.0, transparent: true, opacity: 0.72, envMapIntensity: 0.4 }),   // frosted vestibule panel + WHITE stencil figure (bible 23/40) — rooms swaps M.screen→this on the vestibule flank
    noSmoking:    new THREE.MeshStandardMaterial({ map: noSmokingTex(), roughness: 0.5 }),   // NO-SMOKING placard (bible 145) — rooms places a small plane on the feature wall
    queueGlow:    new THREE.MeshStandardMaterial({ color: '#4a3e7e', emissive: new THREE.Color('#3a2e6e'), emissiveIntensity: 2.0, roughness: 0.6 }),   // cool purple-blue queue/promo-stand glow — the ONE cool note in the warm canteen (bible 49); deep #3a2e6e → luma ~0.08 « 0.9, never blooms

    // ── greenery ──
    plant:   std('#3d5a34', 0.85),
    pot:     std('#6b3f2a', 0.8),

    // window-sky PLACEHOLDER (ADDENDUM §D) — unlit daylight behind the glazing; the real-time solar/sky driver
    // is a SEPARATE follow-up that swaps this out (finds the mesh by its '__sky' name in world.js — unaffected here).
    // 1F-LGT-DAY: the old FLAT #c3d2de tone-mapped to a lifeless grey slab (read as a dead lightbox / white-out
    // with no daylight character). Now a luminous vertical GRADIENT (cool blue-grey zenith → warm street horizon)
    // so the windows read as real BRIGHT DAYLIGHT with depth. Still MeshBasic (unlit); peak raw luma ~0.81 stays
    // under the 0.9 bloom threshold so it glows without ever blooming. '__sky' name hook intact for the solar swap.
    skyDay:  new THREE.MeshBasicMaterial({ map: skyDayTex() }),
  };
}

// dispose every material instance (+ its maps) exactly once — for teardown.
// (New CanvasTextures live on `.map`, already covered.)
export function disposeMaterials(M) {
  for (const k in M) {
    const m = M[k]; if (!m) continue;
    for (const p of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap']) m[p]?.dispose?.();
    m.dispose?.();
  }
}

/* ── CORE-MAT-02 DECISION: interior bloom is BRIGHTNESS-ONLY ──────────────────────────────────
   The interior composer runs ONE global UnrealBloomPass with a luminance threshold of 0.9
   (walk/postfx.js). NOTHING in the interior render path reads `userData.bloom` — bloom is purely
   luminance-gated, so any surface above threshold blooms and any below it does not. The chosen
   contract is therefore "glow = brightness" (no selective-bloom compositor). Consequence: the
   `userData.bloom` tags scattered across world.js (the instancer, boxlight, demo sphere) and
   hotspots.js discs are INERT and should be removed by those files' owners (coordinate) — they only
   mislead. The `userData.bloom`/`baseEmissive` writes in applyMaterialContract BELOW are deliberately
   kept: this is the SHARED hero-GLB contract L2 reuses on the EXTERIOR, where scene.js DOES read
   both (day/night emissive modulation) — inert here, live there.
   ── Blender-hero material contract — the SAME name tokens L2 uses on the exterior, so a hero lantern
   glows and hero glass transmits (→ transparent here) when a GLB drops in. EMIT warmed to §4 ivory. */
const GLASS_RE = /glass/;
const EMIT_RE = /^em_|glow|lantern|lamp|flame|sign|deng|灯/;
export function applyMaterialContract(root, M) {
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const name = ((o.material.name || o.name) || '').toLowerCase();
    if (GLASS_RE.test(name)) {
      o.material = M.glass; o.castShadow = false;
    } else if (EMIT_RE.test(name)) {
      const m = o.material;
      m.emissive = new THREE.Color('#ffdfae'); m.emissiveIntensity = 2.4; m.toneMapped = false;   // interior lantern ivory (§4)
      if (m.color) m.color.setHex(0xe8c68a);
      m.userData.bloom = true; m.userData.baseEmissive = 2.4; o.castShadow = false;
    } else if ('envMapIntensity' in o.material) {
      o.material.envMapIntensity = 0.6;
    }
  });
}
