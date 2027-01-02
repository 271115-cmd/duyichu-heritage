/* ============================================================================
 * shaomai3d.js — a WebGL vitrine for the printed 都一处 shaomai (shaomai.stl).
 *
 * Art direction (after igloo.inc): one object at a time, image-based light,
 * extreme restraint. The STL ships as triangle-soup with hard normals — we weld
 * the seams and recompute smooth normals so the pleats read as soft steamed
 * dough. A prefiltered studio environment gives quiet reflections; a warm
 * physical material keeps it lantern-warm, and a raking key self-shadows the
 * pleats so it reads as dough, not a lamp.
 *
 * Motion is a horizontal carousel: FOUR filling-shaomai ride a scroll-driven
 * conveyor — each swipes IN from the right, centres to be read, and swipes OUT
 * to the left as the next arrives, its label riding with it. (We only have one
 * printed model, so all four are the same mesh for now — a placeholder until the
 * real fillings exist.) Each panel is posed at the angle that shows its feature.
 * Falls back to a text mark where WebGL is unavailable. Mirrors scene.js's guard.
 * ==========================================================================*/
import * as THREE from 'three';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export function initShaomai3d() {
  const canvas = document.getElementById('sm-canvas');
  if (!canvas) return;

  let failed = false;
  const showFallback = () => {
    failed = true;
    document.querySelectorAll('.sm-label, .sm-hero').forEach(el => {
      el.style.removeProperty('transform');
      el.style.removeProperty('opacity');
    });
    document.body.classList.add('no-webgl');
    const fb = document.getElementById('sm-fallback'); if (fb) fb.hidden = false;
  };
  const webglOK = (() => {
    try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); }
    catch { return false; }
  })();
  if (!webglOK) { showFallback(); return; }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) document.body.classList.add('sm-static');   // CSS lays the labels out as a readable column
  const wrap = canvas.parentElement;
  const scrollEl = document.querySelector('.sm-scroll');   // the tall wrapper we read progress from
  const heroEl = document.querySelector('.sm-hero');       // the title, fades once the carousel begins
  const labelEls = [...document.querySelectorAll('.sm-label')];

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;      // filmic roll-off keeps the warm highlights from clipping
  renderer.toneMappingExposure = 0.7;
  // the models slide, so their self-shadow is refreshed each frame (off when still)
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = !reduce;

  const scene = new THREE.Scene();

  // ── image-based light: a prefiltered studio env for soft, premium reflections ──
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  // a fixed camera — a calm three-quarter, a hair above; the models come to it
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(-1.3, 1.05, 6.5);
  camera.lookAt(0, 0.05, 0);

  // lantern-warm key (self-shadowing), cool fill, gold rim, soft top glow
  scene.add(new THREE.HemisphereLight(0xfff1d8, 0x2a2016, 0.3));
  const key = new THREE.DirectionalLight(0xffe3ba, 1.35); key.position.set(-3.4, 3.6, 2.4);
  key.castShadow = true;                          // self-shadow the pleats → reads as dough, not a lamp
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5;
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  { const c = key.shadow.camera; c.left = -2.6; c.right = 2.6; c.top = 2.6; c.bottom = -2.6; c.near = 0.2; c.far = 16; }
  scene.add(key); scene.add(key.target);
  const rim = new THREE.DirectionalLight(0xffcf86, 1.05); rim.position.set(2.6, 1.1, -3.4); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xc4d4ff, 0.15); fill.position.set(3, -1.5, 2); scene.add(fill);
  const top = new THREE.DirectionalLight(0xffdca6, 0.28); top.position.set(0.5, 5.2, 1.4); scene.add(top);

  // ── the carousel ────────────────────────────────────────────────────────────
  const COUNT = 4;
  const GAP = 7;                                  // world-X between conveyor slots (neighbours sit off-screen)
  const DC = 0.28;                                // scroll-progress between panel centres → 0, .28, .56, .84
  // each panel is posed at the angle that tells its feature (all one mesh for now)
  const POSE = [
    { yaw:  0.48, tilt: 0.02 },                   // 01 二十四褶 — a three-quarter side, the pleats fan down
    { yaw:  0.00, tilt: 0.40 },                   // 02 石榴嘴 — tipped forward, into the open crown
    { yaw: -0.32, tilt: 0.26 },                   // 03 荷叶边 — angled onto the frilled rim
    { yaw:  0.14, tilt: 0.48 },                   // 04 时令馅 — tipped further, into the filling
  ];

  const conveyor = new THREE.Group();
  scene.add(conveyor);

  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const progress = () => {
    if (!scrollEl) return 0;
    const r = scrollEl.getBoundingClientRect();
    const span = r.height - window.innerHeight;
    return span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
  };
  const slidePx = () => window.innerWidth * 1.12; // a label is off-screen one slot away
  const CENTERS = Array.from({ length: COUNT }, (_, i) => i * DC);  // panel centres, in scroll-progress

  // LINEAR mapping — the carousel tracks the scroll 1:1, so it stays connected and
  // smooth as you scroll. The "clip" is a separate snap (below) that eases the
  // scroll to the nearest centre once it settles, so a shaomai always ends framed.
  const layout = (p) => {
    if (failed || reduce) return;
    const e = Math.max(0, Math.min(COUNT - 1, p / DC));  // slot position; ends hold centred
    conveyor.position.x = -e * GAP;
    if (heroEl) heroEl.style.opacity = String(1 - smooth(0.0, 0.06, p));
    for (let i = 0; i < labelEls.length; i++) {
      const d = e - i;                              // 0 when this panel is centred
      const tx = -d * slidePx();                    // enters from the right (+), leaves to the left (−)
      const op = 1 - smooth(0.12, 0.6, Math.abs(d));
      const el = labelEls[i];
      el.style.transform = `translate(-50%, 0) translateX(${tx.toFixed(1)}px)`;
      el.style.opacity = op.toFixed(3);
    }
  };

  new STLLoader().load('/shaomai.stl', (raw) => {
    // weld the triangle-soup and recompute smooth normals → soft dough, not facets.
    raw.deleteAttribute('normal'); raw.deleteAttribute('uv');
    const geo = mergeVertices(raw);
    geo.computeVertexNormals(); geo.center(); geo.computeBoundingSphere();
    const s = 1.06 / (geo.boundingSphere.radius || 1);
    // warm steamed-wheat — one placeholder mesh reused for all four fillings
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xba8340, roughness: 0.74, metalness: 0.0,
      emissive: 0x1c0d02, emissiveIntensity: 0.04, envMapIntensity: 0.18,
    });
    for (let i = 0; i < COUNT; i++) {
      const slot = new THREE.Group();
      slot.position.x = i * GAP;                    // conveyor slot
      slot.rotation.y = POSE[i].yaw;
      slot.rotation.x = POSE[i].tilt;               // tip forward to present the feature
      const mesh = new THREE.Mesh(geo, mat);        // same placeholder for every filling, for now
      mesh.rotation.x = -Math.PI / 2;               // stand the STL up inside the pose group
      mesh.scale.setScalar(s);
      mesh.castShadow = true; mesh.receiveShadow = true;
      slot.add(mesh);
      conveyor.add(slot);
    }
    canvas.classList.add('ready');
    const hint = document.getElementById('sm-hint'); if (hint) hint.classList.add('on');
    layout(progress());                             // place everything for the current scroll
    renderer.shadowMap.needsUpdate = true;          // bake the first self-shadow
    renderer.render(scene, camera);                 // paint one frame now (in case rAF is throttled)
  }, undefined, () => {
    renderer.setAnimationLoop(null);
    showFallback();
  });

  const resize = () => {
    const w = wrap.clientWidth, h = wrap.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix();
    layout(progress());
    renderer.render(scene, camera);
  };
  resize();
  window.addEventListener('resize', resize, { passive: true });

  // ── clip-to-centre ──────────────────────────────────────────────────────────
  // Keep the smooth scroll, but once it settles ease it to the nearest panel centre
  // so a shaomai always ends framed dead-centre, never caught mid-swipe. We scroll
  // through the site's own Lenis (window.__lenis) so the snap stays smooth and
  // doesn't fight it; native smooth-scroll is the fallback.
  if (!reduce) {
    let idle = null;
    const snapToCentre = () => {
      if (failed) return;
      const p = progress();
      if (p > 0.9) return;                          // past the last panel → let the reader flow into the close
      let c = CENTERS[0];
      for (const v of CENTERS) if (Math.abs(v - p) < Math.abs(c - p)) c = v;
      if (Math.abs(c - p) < 0.006) return;          // already centred — don't nudge
      const r = scrollEl.getBoundingClientRect();
      const spanPx = r.height - window.innerHeight;
      const targetY = window.scrollY + r.top + c * spanPx;
      const lenis = window.__lenis;
      if (lenis) lenis.scrollTo(targetY, { duration: 0.55, easing: (t) => 1 - Math.pow(1 - t, 3) });
      else window.scrollTo({ top: targetY, behavior: 'smooth' });
    };
    addEventListener('scroll', () => { clearTimeout(idle); idle = setTimeout(snapToCentre, 150); }, { passive: true });
  }

  // reduced-motion: hold the first panel (load/resize paint it), no carousel loop
  if (!reduce) {
    renderer.setAnimationLoop(() => {
      layout(progress());
      renderer.render(scene, camera);
    });
  }
}
