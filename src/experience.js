/* ============================================================
   experience.js — 都一处 · The House
   A first-person scroll walkthrough of a procedural 3-floor
   Duyichu interior. Rendering set up like three.js' keyframe
   example: RoomEnvironment IBL + ACES tone-mapping + soft
   shadows. Scroll drives the camera along a Catmull-Rom path:
     door → ground-floor tables → reception/elevator → up →
     second-floor rooms → up → third-floor kitchen.
   No-WebGL / reduced-motion → graceful, readable fallback.
   ============================================================ */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import Lenis from 'lenis';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.getElementById('scene');

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); }
  catch { return false; }
}

// ── building dimensions (metres) ─────────────────────────────────────────────
const HW = 7;          // half-width  (x: -7..7)
const HD = 9;          // half-depth  (z: -9..9)
const FH = 3.5;        // floor-to-floor height
const FLOOR_Y = [0, FH, FH * 2];   // ground / second / third

if (!canvas || !webglOK()) { document.body.classList.add('no-webgl'); hideLoader(); }
else {
  try { boot(); }
  catch (e) { window.__xpError = (e && e.stack) || String(e); console.error('[xp] boot failed:', e); hideLoader(); }
}

function hideLoader() {
  const l = document.getElementById('xp-loader');
  const f = document.getElementById('xpl-fill'); const p = document.getElementById('xpl-pct');
  if (f) f.style.width = '100%'; if (p) p.textContent = '100%';
  setTimeout(() => l && l.classList.add('done'), 350);
}

function boot() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0c0a08');
  scene.fog = new THREE.Fog('#0c0a08', 14, 40);

  // soft global light: a RoomEnvironment IBL, tamed (it is bright by default)
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;

  const camera = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.1, 200);
  camera.position.set(3.5, 1.7, 13);

  // ── materials ──────────────────────────────────────────────────────────────
  const M = {
    floor:   new THREE.MeshStandardMaterial({ color: '#3a2a1d', roughness: 0.82, metalness: 0.0 }),
    wall:    new THREE.MeshStandardMaterial({ color: '#d8ccb2', roughness: 0.96 }),
    wallLo:  new THREE.MeshStandardMaterial({ color: '#7a2420', roughness: 0.5 }),   // red wainscot
    ceiling: new THREE.MeshStandardMaterial({ color: '#1b1510', roughness: 1.0 }),
    wood:    new THREE.MeshStandardMaterial({ color: '#6b4a2f', roughness: 0.7 }),
    woodDk:  new THREE.MeshStandardMaterial({ color: '#42301f', roughness: 0.7 }),
    cloth:   new THREE.MeshStandardMaterial({ color: '#efe7d6', roughness: 0.92 }),
    red:     new THREE.MeshStandardMaterial({ color: '#b3271f', roughness: 0.38, metalness: 0.1 }),
    brass:   new THREE.MeshStandardMaterial({ color: '#c9a24a', roughness: 0.34, metalness: 0.85 }),
    steel:   new THREE.MeshStandardMaterial({ color: '#b9bdc1', roughness: 0.3, metalness: 0.9 }),
    bamboo:  new THREE.MeshStandardMaterial({ color: '#cBa86a', roughness: 0.8 }),
    plate:   new THREE.MeshStandardMaterial({ color: '#f3efe6', roughness: 0.55 }),
    glass:   new THREE.MeshStandardMaterial({ color: '#1a1410', roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.35 }),
    lampE:   new THREE.MeshStandardMaterial({ color: '#3a1410', emissive: new THREE.Color('#ff7a3a'), emissiveIntensity: 2.2, roughness: 0.6 }),
  };

  const box = (parent, w, h, d, x, y, z, mat, shadow = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (shadow) { m.castShadow = true; m.receiveShadow = true; }
    parent.add(m); return m;
  };
  const cyl = (parent, rt, rb, h, x, y, z, mat, seg = 18) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };

  // warm lantern: a glowing shade + a cheap point light (no shadow)
  const lanterns = [];
  function lantern(parent, x, y, z, intensity = 6) {
    const g = new THREE.Group();
    cyl(g, 0.16, 0.16, 0.28, 0, 0, 0, M.lampE, 12);
    cyl(g, 0.02, 0.02, 0.5, 0, 0.39, 0, M.woodDk, 6);
    const pl = new THREE.PointLight('#ff9248', intensity, 7, 2.2);
    pl.position.set(0, -0.1, 0); g.add(pl);
    g.position.set(x, y, z); parent.add(g);
    lanterns.push(pl);
    return g;
  }

  // ── reusable furniture ───────────────────────────────────────────────────
  function squareTable() {
    const g = new THREE.Group();
    box(g, 1.1, 0.06, 1.1, 0, 0.74, 0, M.wood);            // top
    box(g, 1.16, 0.5, 1.16, 0, 0.5, 0, M.cloth);           // tablecloth skirt
    for (const sx of [-0.46, 0.46]) for (const sz of [-0.46, 0.46]) box(g, 0.06, 0.74, 0.06, sx, 0.37, sz, M.woodDk);
    // two steamers + a teapot
    steamerStack(g, -0.22, 0.8, 0.1);
    box(g, 0.3, 0.02, 0.3, 0.28, 0.79, -0.1, M.plate);
    cyl(g, 0.12, 0.14, 0.16, 0.28, 0.88, -0.1, M.red, 12);
    return g;
  }
  function chair() {
    const g = new THREE.Group();
    box(g, 0.42, 0.05, 0.42, 0, 0.46, 0, M.woodDk);        // seat
    box(g, 0.42, 0.5, 0.05, 0, 0.71, -0.19, M.woodDk);     // back
    for (const sx of [-0.18, 0.18]) for (const sz of [-0.18, 0.18]) box(g, 0.04, 0.46, 0.04, sx, 0.23, sz, M.woodDk);
    return g;
  }
  function steamerStack(parent, x, y, z) {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) cyl(g, 0.17, 0.17, 0.08, 0, i * 0.085, 0, M.bamboo, 16);
    cyl(g, 0.17, 0.12, 0.06, 0, 0.085 * 3 + 0.02, 0, M.bamboo, 16);   // lid
    g.position.set(x, y, z); parent.add(g); return g;
  }
  function roundTable() {
    const g = new THREE.Group();
    cyl(g, 0.95, 0.95, 0.05, 0, 0.75, 0, M.cloth, 32);     // cloth top
    cyl(g, 0.9, 0.9, 0.72, 0, 0.38, 0, M.cloth, 24);       // skirt
    cyl(g, 0.55, 0.55, 0.04, 0, 0.81, 0, M.red, 28);       // lazy susan
    steamerStack(g, 0, 0.83, 0);
    return g;
  }
  function lazyChairsRound(parent, cx, cy, cz, r, n) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const c = chair();
      c.position.set(cx + Math.cos(a) * r, cy, cz + Math.sin(a) * r);
      c.rotation.y = -a + Math.PI / 2;
      parent.add(c);
    }
  }

  // a stainless kitchen line: counter + backsplash + woks/steamers/shelf
  function kitchenLine(parent, x, z, len, kind) {
    const g = new THREE.Group();
    box(g, len, 0.9, 0.9, 0, 0.45, 0, M.steel);            // counter body
    box(g, len, 0.06, 0.96, 0, 0.93, 0, M.steel);          // top
    box(g, len, 1.1, 0.08, 0, 1.6, -0.45, M.steel);        // backsplash
    box(g, len, 0.05, 0.4, 0, 2.4, -0.4, M.woodDk);        // shelf
    if (kind === 'wok') {
      for (let i = 0; i < Math.floor(len / 0.9); i++) {
        const wx = -len / 2 + 0.55 + i * 0.9;
        cyl(g, 0.26, 0.18, 0.16, wx, 1.02, 0.05, M.steel, 20);   // wok
        const burner = new THREE.PointLight('#ff5a1e', 3, 2, 2); burner.position.set(wx, 0.98, 0.05); g.add(burner);
        lanterns.push(burner);
      }
      box(g, len, 0.5, 1.0, 0, 3.0, -0.2, M.steel);        // range hood
    } else if (kind === 'dimsum') {
      for (let i = 0; i < Math.floor(len / 0.7); i++) steamerStack(g, -len / 2 + 0.45 + i * 0.7, 0.96, 0.05);
    } else { // wash
      for (let i = 0; i < Math.floor(len / 1.1); i++) box(g, 0.8, 0.2, 0.6, -len / 2 + 0.6 + i * 1.1, 0.86, 0.05, M.steel);
    }
    g.position.set(x, 0, z); parent.add(g); return g;
  }

  // a boxed private dining room (3 walls + a round table inside)
  function privateRoom(parent, x, z, w, d, faceY) {
    const g = new THREE.Group();
    box(g, w, 2.6, 0.1, 0, 1.3, -d / 2, M.wall);           // back
    box(g, 0.1, 2.6, d, -w / 2, 1.3, 0, M.wall);           // left
    box(g, 0.1, 2.6, d, w / 2, 1.3, 0, M.wall);            // right
    box(g, w, 0.6, 0.1, 0, 2.4, d / 2, M.wallLo);          // lintel over the opening
    const rt = roundTable(); rt.scale.setScalar(0.8); rt.position.set(0, 0, 0); g.add(rt);
    lazyChairsRound(g, 0, 0, 0, 1.2, 6);
    g.position.set(x, 0, z); g.rotation.y = faceY || 0; parent.add(g); return g;
  }

  // a stair flight (楼梯) — steps + a side wall
  function stairsFlight(parent, x, baseY, z) {
    const g = new THREE.Group();
    for (let i = 0; i < 14; i++) box(g, 1.5, 0.2, 0.28, 0, baseY + 0.1 + i * 0.235, 1.8 - i * 0.28, M.woodDk);
    box(g, 0.12, FH, 4, 0.78, baseY + FH / 2, 0, M.wall, false);
    g.position.set(x, 0, z); parent.add(g); return g;
  }

  // ── floor shell (slab + walls + ceiling + a strip of windows at the front) ──
  function shell(y, opts = {}) {
    const g = new THREE.Group();
    box(g, HW * 2, 0.2, HD * 2, 0, y - 0.1, 0, M.floor);              // slab
    if (!opts.openCeil) box(g, HW * 2, 0.16, HD * 2, 0, y + FH - 0.2, 0, M.ceiling, false);
    // walls
    box(g, 0.16, FH, HD * 2, -HW, y + FH / 2, 0, M.wall);            // left
    box(g, 0.16, FH, HD * 2, HW, y + FH / 2, 0, M.wall);             // right
    box(g, HW * 2, FH, 0.16, 0, y + FH / 2, -HD, M.wall);            // back
    // red wainscot band
    box(g, 0.18, 0.9, HD * 2, -HW + 0.02, y + 0.45, 0, M.wallLo, false);
    box(g, 0.18, 0.9, HD * 2, HW - 0.02, y + 0.45, 0, M.wallLo, false);
    // front wall with a wide window/door gap (entrance on the right on the ground floor)
    if (opts.front) {
      box(g, 5.5, FH, 0.16, -HW + 2.75, y + FH / 2, HD, M.wall);     // left segment
      box(g, HW * 2 - 5.5 - 3, FH, 0.16, HW - (HW * 2 - 5.5 - 3) / 2, y + FH, HD, M.wall, false); // header strip
    }
    scene.add(g); return g;
  }

  // ── assemble the three floors ──────────────────────────────────────────────
  // GROUND — 12 tables (3 across × 4 deep), reception opposite the door, elevator left
  const g0 = FLOOR_Y[0];
  shell(g0, { front: true });
  const tableXs = [-3.6, 0, 3.6], tableZs = [5.2, 1.7, -1.8, -5.3];
  for (const tx of tableXs) for (const tz of tableZs) {
    const t = squareTable(); t.position.set(tx, g0, tz); scene.add(t);
    for (const [cx, cz, ry] of [[0, 0.75, 0], [0, -0.75, Math.PI], [0.75, 0, -Math.PI / 2], [-0.75, 0, Math.PI / 2]]) {
      const c = chair(); c.position.set(tx + cx, g0, tz + cz); c.rotation.y = ry; scene.add(c);
    }
    lantern(scene, tx, g0 + 2.7, tz, 5);
  }
  // reception counter (back-left, facing the door) + name board
  const rec = new THREE.Group();
  box(rec, 3, 1.05, 0.7, 0, 0.52, 0, M.wood); box(rec, 3.1, 0.07, 0.8, 0, 1.07, 0, M.woodDk);
  box(rec, 2.2, 0.7, 0.1, 0, 2.4, -0.45, M.red); box(rec, 1.6, 0.4, 0.12, 0, 2.4, -0.44, M.brass);  // 都一处 board
  rec.position.set(-3.2, g0, -7.6); scene.add(rec);
  // elevator (left wall, near reception)
  const el = new THREE.Group();
  box(el, 1.9, 2.6, 0.2, 0, 1.3, 0, M.woodDk); box(el, 1.4, 2.3, 0.06, 0, 1.25, 0.12, M.brass);
  box(el, 0.04, 2.3, 0.08, 0, 1.25, 0.16, M.woodDk);   // door seam
  el.position.set(-HW + 0.2, g0, -6); el.rotation.y = Math.PI / 2; scene.add(el);

  // SECOND — built from the real 1:100 plan: 包房 private rooms hold the round tables; a
  // central service core (男/女 restrooms + 备餐 pantry) sits by the lift + stairs; 4-seat
  // dining tables fill the open floor.
  const g1 = FLOOR_Y[1];
  shell(g1);
  // 包房 private rooms (round tables, 8–10 seats) along the front and left, glass-partitioned
  privateRoom(scene, -4.2, 6.0, 3.8, 3.6, 0).position.y = g1;            // 包房1 (~10 seat)
  privateRoom(scene, 0.6, 6.4, 3.6, 3.0, 0).position.y = g1;             // 包房2 (8 人)
  privateRoom(scene, -5.0, 1.2, 3.2, 3.6, Math.PI / 2).position.y = g1;  // 包房3 (left wall)
  // central service core — 男/女卫生间 (two rooms) with doors facing the floor
  const core2 = new THREE.Group();
  box(core2, 3.6, FH - 0.2, 0.16, 0, (FH - 0.2) / 2, 1.0, M.wall);
  box(core2, 0.16, FH - 0.2, 3.0, -1.8, (FH - 0.2) / 2, -0.5, M.wall);
  box(core2, 0.16, FH - 0.2, 3.0, 1.8, (FH - 0.2) / 2, -0.5, M.wall);
  box(core2, 3.6, FH - 0.2, 0.16, 0, (FH - 0.2) / 2, -2.0, M.wall);
  box(core2, 0.02, FH - 0.2, 3.0, 0, (FH - 0.2) / 2, -0.5, M.wallLo, false); // dividing wall
  box(core2, 0.9, 2.0, 0.06, -0.85, 1.0, 1.06, M.woodDk);                // 男 door
  box(core2, 0.9, 2.0, 0.06, 0.85, 1.0, 1.06, M.woodDk);                 // 女 door
  core2.position.set(-3.2, g1, -6.4); scene.add(core2);
  // 备餐间 service pantry counter + the lift + a stair flight, clustered at the back
  box(scene, 2.4, 1.0, 0.7, 0.8, g1 + 0.5, -7.4, M.steel);
  { const e = el.clone(); e.position.set(-HW + 0.2, g1, -6); scene.add(e); }
  stairsFlight(scene, 2.8, g1, -6.0);
  // regular 4-seat dining through the open middle / right
  for (const [tx, tz] of [[3.9, 4.6], [3.9, 1.6], [5.0, -1.6], [5.0, -4.6], [-0.6, -0.4], [2.6, -0.8], [-4.7, -3.4]]) {
    const t = squareTable(); t.position.set(tx, g1, tz); scene.add(t);
    for (const [cx, cz, ry] of [[0, 0.75, 0], [0, -0.75, Math.PI], [0.75, 0, -Math.PI / 2], [-0.75, 0, Math.PI / 2]]) {
      const c = chair(); c.position.set(tx + cx, g1, tz + cz); c.rotation.y = ry; scene.add(c);
    }
  }
  for (const [lx, lz] of [[-4.2, 6], [0.6, 6.4], [4, 2], [4.6, -3], [-4.6, -3.4]]) lantern(scene, lx, g1 + 2.7, lz, 5);

  // THIRD — dim sum kitchen at the front, woks in the middle, wash at the back
  const g2 = FLOOR_Y[2];
  shell(g2, { openCeil: true });
  kitchenLine(scene, -3.4, 6.2, 4.5, 'dimsum').position.y = g2;
  kitchenLine(scene, 3.4, 6.2, 4.5, 'dimsum').position.y = g2;
  kitchenLine(scene, 0, 0.5, 6, 'wok').position.y = g2;
  kitchenLine(scene, -2.4, -6.5, 4, 'wash').position.y = g2;
  kitchenLine(scene, 3, -6.5, 3.5, 'wash').position.y = g2;
  for (const lx of [-3.5, 0, 3.5]) for (const lz of [5, -5]) lantern(scene, lx, g2 + 2.9, lz, 5);
  { const e = el.clone(); e.position.y = g2; scene.add(e); }

  // ── lighting rig — one warm shadow key + cool fill (RoomEnvironment does ambient) ──
  const key = new THREE.DirectionalLight('#ffdca6', 1.5);
  key.position.set(8, 16, 10); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  const sc = key.shadow.camera; sc.near = 1; sc.far = 60; sc.left = -12; sc.right = 12; sc.top = 22; sc.bottom = -4;
  key.shadow.bias = -0.0004;
  scene.add(key);
  scene.add(new THREE.HemisphereLight('#bcd0ff', '#241a12', 0.35));

  // ── camera PATH — door → tables → elevator → up → rooms → up → kitchen ──
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const eye0 = 1.55, eye1 = FH + 1.55, eye2 = FH * 2 + 1.55;
  const posPts = [
    V(3.4, 1.7, 13), V(3.4, eye0, 8.4), V(3.1, eye0, 5.5), V(1.6, eye0, 1.6),
    V(-1.4, eye0, -3), V(-3.4, eye0, -6.4), V(-5.4, eye0, -6.1),
    V(-5.6, FH + 0.4, -6.1), V(-4.6, eye1, -6),                       // rise to 2F
    V(-1.6, eye1, -2.6), V(1.8, eye1, 0.6), V(3.2, eye1, 3.4), V(-3, eye1, -4.4),
    V(-5.6, FH * 2 - 1.0, -6.1), V(-4.4, eye2, -6),                   // rise to 3F
    V(-3, eye2, 3.6), V(0.4, eye2, 5.2), V(1.8, eye2, 0.6), V(-0.4, eye2, -3.6), V(0, eye2, -6.5),
  ];
  const lookPts = [
    V(2.2, 1.5, 0), V(0.5, 1.4, 0), V(-1, 1.35, -2), V(-2.4, 1.35, -3.6),
    V(-3.4, 1.5, -7), V(-5.2, 1.6, -7.2), V(-6.4, 1.7, -6.1),
    V(-6.2, FH + 1.0, -5), V(-2, eye1 - 0.1, -4),
    V(1.6, eye1 - 0.15, 0.6), V(4.6, eye1 - 0.15, 3.6), V(0, eye1 - 0.15, 2), V(-5.4, eye1, -6),
    V(-5, FH * 2 + 0.6, -5), V(-1, eye2 - 0.1, -3),
    V(0.6, eye2 - 0.15, 6.6), V(3.4, eye2 - 0.15, 5.6), V(-1, eye2 - 0.2, -4), V(0, eye2 - 0.2, -8.6), V(0, eye2 - 0.2, -9),
  ];
  const posCurve = new THREE.CatmullRomCurve3(posPts, false, 'catmullrom', 0.5);
  const lookCurve = new THREE.CatmullRomCurve3(lookPts, false, 'catmullrom', 0.5);

  // ── scroll → t ───────────────────────────────────────────────────────────
  let lenis = null;
  if (!reduce) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  const docT = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    return max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
  };

  // captions + floor rail + scroll hint
  const caps = [...document.querySelectorAll('.cap')];
  const floorBtns = [...document.querySelectorAll('.floors button')];
  floorBtns.forEach((b) => b.addEventListener('click', () => {
    const tt = parseFloat(b.dataset.t);
    const max = document.documentElement.scrollHeight - innerHeight;
    const y = tt * max;
    if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else scrollTo({ top: y, behavior: 'auto' });
  }));
  const hint = document.getElementById('scroll-hint');

  // ── pointer parallax (subtle) ──
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!reduce) addEventListener('pointermove', (e) => { mouse.tx = (e.clientX / innerWidth - 0.5); mouse.ty = (e.clientY / innerHeight - 0.5); });

  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  const _p = new THREE.Vector3(), _l = new THREE.Vector3();
  let t0 = performance.now();
  function frame(now) {
    const time = (now - t0) / 1000;
    const t = docT();
    posCurve.getPoint(t, _p);
    lookCurve.getPoint(t, _l);
    mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;
    // gentle handheld sway + pointer parallax
    const sway = reduce ? 0 : Math.sin(time * 0.7) * 0.02 + Math.sin(time * 1.3) * 0.012;
    camera.position.copy(_p);
    camera.position.x += mouse.x * 0.5; camera.position.y += sway + mouse.y * -0.25;
    camera.lookAt(_l);
    // lantern flicker
    for (let i = 0; i < lanterns.length; i++) lanterns[i].intensity *= 1; // (kept steady; flicker optional)
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  // captions/rail update on scroll
  function onScroll() {
    const t = docT();
    caps.forEach((c) => c.classList.toggle('in', t >= +c.dataset.from && t <= +c.dataset.to));
    floorBtns.forEach((b, i) => {
      const ranges = [[0.14, 0.42], [0.44, 0.68], [0.7, 1]];
      b.classList.toggle('active', t >= ranges[i][0] && t <= ranges[i][1]);
    });
    if (hint) hint.classList.toggle('gone', t > 0.02);
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
  window.__xpReady = true;
  hideLoader();
}
