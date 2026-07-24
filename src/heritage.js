/* ============================================================
   heritage.js — 都一处 · A Spatial Passage (built in USDL)
   ------------------------------------------------------------
   Not a page; an ENVIRONMENT you move through. Composed from the
   Unified Spatial Design Language:

     SPACE   — a dark warm volume (fog), lit only by one lantern.
     OBJECT  — the 都 seal, a real volumetric thing with weight.
     SURFACE — cinnabar lacquer + gold, read through how light hits it.
     FORCE   — the seal answers the cursor with inertia; the lantern's
               light travels and flares; the seal PRESSES at 1752.
     PATH    — scrolling dollies the camera through the dark toward
               each lit station (light-led, not "next slide").
   Text is the SEMANTIC layer — signage that scrolls past, last.

   Robust: no WebGL / reduced-motion / mobile → a flat, readable
   dark fallback (CSS); the story still reads.
   ============================================================ */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { VignetteShader } from 'three/addons/shaders/VignetteShader.js';
import Lenis from 'lenis';
import { initCommon } from './bootstrap.js';
import { playGong, playChime } from './sound.js';

initCommon();

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 820px)').matches;

const stations = [...document.querySelectorAll('.station')];
const rail = [...document.querySelectorAll('.year-rail .yr')];
const canvas = document.getElementById('space-gl');

// ── smooth scroll (the PATH) — skipped under prefers-reduced-motion: those
// visitors keep native scrolling (no 1.15s eased momentum / scroll-hijack).
// The render loop reads scroll from window.scrollY, not a Lenis event. ────────
const lenis = reduce ? null : new Lenis({ duration: 1.15, smoothWheel: true });
let lenisRaf = 0;
function startLenis() {
  if (lenis && !lenisRaf) {
    const step = (t) => { lenis.raf(t); lenisRaf = requestAnimationFrame(step); };
    lenisRaf = requestAnimationFrame(step);
  }
}
startLenis();

const docProgress = () => {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
};

// ── the LIGHTING AUTHORITY ───────────────────────────────────────────────────
// One field, written here, read by every layer. The DOM (nav · signage · the year
// monoliths) is NOT a separate flat UI: it is lit by the same lantern (--lx/--ly =
// the lantern's SCREEN position, --lum/--warm its strength) and hazed by the same
// depth (--depth) as the 3D seal. One continuous spatial environment, not 3D + UI.
const fieldStyle = document.documentElement.style;
function setField(lx, ly, lum, warm, depth) {
  fieldStyle.setProperty('--lx', lx);   fieldStyle.setProperty('--ly', ly);
  fieldStyle.setProperty('--lum', lum); fieldStyle.setProperty('--warm', warm);
  fieldStyle.setProperty('--depth', depth);
}

// ── signage: each station lights as you arrive, dims as you leave ────────────
// (DOM text is the symbolic layer — secondary, scrolls past the lit space)
function updateStations() {
  const mid = window.innerHeight / 2;
  let active = 0;
  stations.forEach((s, i) => {
    const r = s.getBoundingClientRect();
    const center = r.top + r.height / 2;
    const d = Math.abs(center - mid) / window.innerHeight;     // 0 = centred
    const lit = Math.max(0, 1 - d * 1.5);
    s.style.setProperty('--lit', lit.toFixed(3));
    if (r.top <= mid && r.bottom >= mid) active = i;
  });
  // un-year'd stations (都 / 24 / visit) must CLEAR the rail, not leave a stale pip
  // lit — the rail is the only wayfinding, so it can't lie about position. aria-current
  // carries the state to assistive tech (the visual cue is colour/underline alone).
  const yr = stations[active]?.dataset.year;
  rail.forEach((b) => {
    const on = !!yr && b.dataset.year === yr;
    b.classList.toggle('active', on);
    b.setAttribute('aria-current', on ? 'true' : 'false');
  });
  // flat / no-WebGL: there's no lantern to project, so publish a station-driven field
  // (the DOM spatial layers still warm at the decree and rest cool elsewhere). In the
  // live scene the frame loop owns the field instead, projecting the real lantern.
  if (FLAT) {
    const decree = yr === '1752' ? 1 : 0;
    setField('66%', '24%', (0.5 + decree * 0.4).toFixed(2), decree.toFixed(2), '0');
  }
}
window.addEventListener('scroll', updateStations, { passive: true });

// rail → glide to a station (PATH, made navigable); instant snap under reduced-motion
rail.forEach((b) => b.addEventListener('click', () => {
  const s = stations.find((st) => st.dataset.year === b.dataset.year);
  if (!s) return;
  if (lenis) lenis.scrollTo(s, { duration: 1.1 });
  else s.scrollIntoView({ behavior: 'auto' });
}));

// ── custom cursor (a small warm point; FORCE source for the seal) ────────────
const cur = document.getElementById('cursor');
const mouse = { nx: 0, ny: 0, x: innerWidth / 2, y: innerHeight / 2, tx: innerWidth / 2, ty: innerHeight / 2 };
addEventListener('mousemove', (e) => {
  mouse.tx = e.clientX; mouse.ty = e.clientY;
  mouse.nx = (e.clientX / innerWidth) * 2 - 1;
  mouse.ny = (e.clientY / innerHeight) * 2 - 1;
});

// ── WebGL support test ──────────────────────────────────────────────────────
function webglOK() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); }
  catch (e) { return false; }
}

const FLAT = reduce || small || !canvas || !webglOK();

if (FLAT) {
  // ── flat fallback: a readable dark passage, no live scene ──
  document.body.classList.add('is-flat');
  if (canvas) canvas.style.display = 'none';
  updateStations();
} else {
  buildSpace();
}

// 都 seal face → a canvas texture (cinnabar ground, carved paper glyph)
function sealFaceTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#BE2A22'; x.fillRect(0, 0, 512, 512);
  x.strokeStyle = 'rgba(244,237,222,0.92)'; x.lineWidth = 18;
  x.strokeRect(34, 34, 444, 444);
  x.fillStyle = '#F4EDDE';
  x.font = '900 320px "Noto Serif SC","Songti SC","STSong",serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.shadowColor = 'rgba(60,8,6,0.6)'; x.shadowBlur = 10; x.shadowOffsetY = 6;
  x.fillText('都', 256, 286);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// a 2-stop gradient environment (warm top → deep cool bottom) so metals catch COLORED
// stage light, not a mirror of black. ≥64px each side (three.js #27716 silently fails small).
function gradientEnv() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#3a2410');     // warm top (the lantern's sky)
  g.addColorStop(0.5, '#15110c');
  g.addColorStop(1, '#0a0c1a');     // deep cool bottom
  x.fillStyle = g; x.fillRect(0, 0, 64, 128);
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buildSpace() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (e) { document.body.classList.add('is-flat'); canvas.style.display = 'none'; updateStations(); return; }

  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;   // applied once, in OutputPass
  renderer.toneMappingExposure = 0.9;                   // moody; the frame loop drives it by state

  const scene = new THREE.Scene();
  const VOID = new THREE.Color('#10131f');      // cool near-black-blue — the background value
  scene.background = VOID;
  // fog a few % lighter & bluer than the void, so distance reads as cool HAZE the rim light
  // can land on — not erasure into the same value. Lower density → a gradient, not a wall.
  scene.fog = new THREE.FogExp2(new THREE.Color('#171b2c'), 0.024);
  // a COLORED environment so the gold/lacquer catch warm-over-cool light, never dead black.
  // PMREM-prefilter it once → correct roughness IBL + silences THREE's runtime sigmaRadians
  // clip warning (the raw equirect canvas can't be prefiltered for MeshStandardMaterial).
  const envSrc = gradientEnv();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromEquirectangular(envSrc);
  scene.environment = envRT.texture;
  envSrc.dispose(); pmrem.dispose();
  scene.environmentIntensity = 0.35;            // the real colored lights still dominate

  const camera = new THREE.PerspectiveCamera(46, innerWidth / innerHeight, 0.1, 100);
  camera.position.set(0, 0, 6.2);

  // OBJECT — the 都 seal (lacquer cuboid; cinnabar sides + gold rim; the carved 都 is the
  // emissive HERO that survives past 1.0 and blooms)
  const sealTex = sealFaceTexture();
  const cinnabar = new THREE.MeshStandardMaterial({ color: '#7E1A15', roughness: 0.55, metalness: 0.0,
    emissive: new THREE.Color('#CE1126'), emissiveIntensity: 0.22 });   // faint warm presence; mostly lit
  const face = new THREE.MeshStandardMaterial({ map: sealTex, roughness: 0.4, metalness: 0.0,
    emissive: new THREE.Color('#FFE6B0'), emissiveMap: sealTex, emissiveIntensity: 1.15 });
  face.toneMapped = false;                     // the carved 都 keeps its value → it blooms
  // box material order: px,nx,py,ny,pz(front),nz
  const seal = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.1, 0.9), [cinnabar, cinnabar, cinnabar, cinnabar, face, cinnabar]);
  seal.position.y = 0.8;
  scene.add(seal);
  // gold rim — catches the warm key as a single glint, not a mirror of black
  const rim = new THREE.Mesh(new THREE.BoxGeometry(2.26, 2.26, 0.82), new THREE.MeshStandardMaterial({ color: '#C9A227', roughness: 0.5, metalness: 0.6, envMapIntensity: 0.25 }));
  rim.position.set(0, 0.8, -0.06); scene.add(rim);

  // LIGHT — theatrical rig: warm KEY (the lantern) + cool RIM + low colored fill (no flat ambient)
  const lantern = new THREE.PointLight('#FFB860', 26, 24, 2.0);   // the warm KEY (dominant, biased)
  lantern.position.set(2.4, 1.6, 3.2);
  scene.add(lantern);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), new THREE.MeshBasicMaterial({ color: '#EFAE66' }));
  glow.position.copy(lantern.position); scene.add(glow);
  // cool RIM behind the seal (complementary temperature) — separates warm seal from cool void
  const rimLight = new THREE.DirectionalLight('#6EA0FF', 1.7);
  rimLight.position.set(-3.5, 2.2, -4); scene.add(rimLight);
  // colored, directional fill — NOT flat white ambient (which would raise the shadow floor flat)
  scene.add(new THREE.HemisphereLight('#3A4A8A', '#241A10', 0.22));   // cool sky / warm-dark ground, low

  // ATMOSPHERE — dust drifting in the light (particles)
  const N = 360, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 16; pos[i * 3 + 1] = (Math.random() - 0.5) * 10; pos[i * 3 + 2] = (Math.random() - 0.5) * 10 - 1; }
  const dust = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)),
    new THREE.PointsMaterial({ color: '#FFCF94', size: 0.03, transparent: true, opacity: 0.5, depthWrite: false })
  );
  scene.add(dust);

  // ── POST — tone-map ONCE (OutputPass) + selective bloom on the emissive 都 + vignette ──
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  // strength · radius · threshold(0.95 → only the emissive seal/glow blooms, not the whole frame)
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.7, 0.6, 0.96);
  composer.addPass(bloom);
  const vignette = new ShaderPass(VignetteShader);          // pull the eye to the lit seal
  vignette.uniforms.offset.value = 1.15; vignette.uniforms.darkness.value = 1.2;
  composer.addPass(vignette);
  composer.addPass(new OutputPass());                        // ACES tone map + sRGB, applied once, last

  // resize
  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    composer.setSize(innerWidth, innerHeight);
    bloom.setSize(innerWidth, innerHeight);
  });

  // 1752 press — fire once when scroll enters the decree window
  let pressed = false, pressT = 0;
  const decreeIdx = stations.findIndex((s) => s.dataset.year === '1752');
  const safeguardIdx = stations.findIndex((s) => s.dataset.year === '2008');   // the cool counter-beat

  // FORCE state (cursor inertia)
  let rx = 0, ry = 0;
  let lx = lantern.position.x, ly = lantern.position.y;
  let raf2 = 0, t0 = performance && performance.now ? performance.now() : 0;
  const __v = new THREE.Vector3();   // reused: projects the lantern → screen for the field

  function frame(now) {
    const t = (now - t0) / 1000;
    const p = docProgress();

    // PATH — scroll dollies the camera through the dark toward the seal
    camera.position.z = 6.4 - p * 3.0;            // 6.4 → 3.4
    camera.position.y = Math.sin(p * Math.PI) * 0.25;
    camera.lookAt(0, 0.5, 0);

    // how centred a station is (0..1), from its real rect — events peak on the ACTUAL
    // station, since the seven are NOT evenly spaced in scroll progress (a hard-coded
    // p≈0.45 used to put the flare on 1956 instead of the 1752 decree).
    const centered = (rect) => {
      const d = Math.abs((rect.top + rect.height / 2) - innerHeight / 2) / innerHeight;
      return Math.max(0, 1 - d * 1.6);
    };
    // 1752 decree — the warm narrative climax (light, glow, exposure, gong all peak here)
    let decreeP = 0, decreeRect = null;
    if (decreeIdx >= 0) { decreeRect = stations[decreeIdx].getBoundingClientRect(); decreeP = centered(decreeRect); }
    // 2008 'safeguarded' — the COOL institutional counter-beat (a silent rim swell, no gong)
    let safeguardP = 0;
    if (safeguardIdx >= 0) safeguardP = centered(stations[safeguardIdx].getBoundingClientRect());

    // LIGHT travels with the journey + a slow flame flicker; flares at the decree. The
    // lantern opens LOW-left (beside the seal), not up in the nav band, then descends.
    const tx = -2.4 + p * 4.9, ty = 1.05 - p * 0.45;
    lx += (tx - lx) * 0.04; ly += (ty - ly) * 0.04;
    const flick = 1 + Math.sin(t * 9) * 0.05 + Math.sin(t * 23) * 0.03;
    lantern.position.set(lx, ly, 3.0);
    lantern.intensity = (16 + decreeP * 30) * flick;
    rimLight.intensity = 1.7 + safeguardP * 1.7;     // cool swell as 2008 centres — 'enshrined'
    glow.position.copy(lantern.position);
    // the lantern bulb stays a small point — the FLARE is the seal blazing + the key
    // brightening, not a growing disc (which the dolly-in magnifies into a hard orb).
    glow.scale.setScalar(0.5 + decreeP * 0.28);

    // the hero PERFORMS: the carved 都 face is calm at rest (just under the bloom threshold)
    // and BLAZES only as the 1752 decree centres — value escalation ON the subject, not only
    // the surroundings (which the exposure dip darkens). The lower at-rest emissive is also
    // what buys back signage legibility everywhere the face used to sit at constant max-bloom.
    face.emissiveIntensity = 0.8 + decreeP * 0.95;

    // publish the LIGHTING AUTHORITY: project the real lantern to screen space, so the DOM's
    // nav and signage are lit from exactly where the 3D lantern is and warm with its flare.
    __v.copy(lantern.position).project(camera);
    setField(
      ((__v.x * 0.5 + 0.5) * 100).toFixed(1) + '%',
      ((-__v.y * 0.5 + 0.5) * 100).toFixed(1) + '%',
      (0.45 + decreeP * 0.55).toFixed(2),
      decreeP.toFixed(2),
      p.toFixed(2),
    );

    // OBJECT + FORCE — the seal answers the cursor with inertia over a slow,
    // BOUNDED sway. The emissive 都 face is the only lit face and the whole
    // image, so the idle motion must OSCILLATE — never accumulate into a spin
    // that turns the lit face into the dark (which blacked the scene out).
    const targetY = mouse.nx * 0.45 + Math.sin(t * 0.18) * 0.10;
    const targetX = mouse.ny * 0.30 + Math.sin(t * 0.13) * 0.04;
    ry += (targetY - ry) * 0.06; rx += (targetX - rx) * 0.06;
    seal.rotation.set(rx, ry, 0); rim.rotation.set(rx, ry, 0);

    // the press at 1752 — scale punch that settles (weight), with a gong
    if (decreeIdx >= 0 && !pressed && decreeRect) {
      if (decreeRect.top <= innerHeight * 0.5 && decreeRect.bottom >= innerHeight * 0.5) { pressed = true; pressT = t; playGong(); }
    }
    if (pressed) {
      const e = Math.min(1, (t - pressT) / 0.6);
      const punch = 1 + (1 - e) * 0.18 * Math.cos(e * Math.PI * 1.5);   // overshoot→settle
      seal.scale.setScalar(punch); rim.scale.setScalar(punch);
    }

    dust.rotation.y = t * 0.012;

    // mood follows state: underexpose toward the decree (focus), open up elsewhere
    renderer.toneMappingExposure = 1.0 - decreeP * 0.22;

    composer.render();
    raf2 = requestAnimationFrame(frame);
  }
  raf2 = requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf2); raf2 = 0; } else if (!raf2) { t0 = performance.now(); raf2 = requestAnimationFrame(frame); } });

  window.__spaceReady = true;     // for verification
  updateStations();
}

// custom cursor follow (light point) — runs only where the gold dot is actually live
// (not on mobile / reduced-motion / no-dot, where the OS cursor shows instead), and skips
// idle DOM writes. Handle stored so it pauses with the tab.
let curRaf = 0, clx = -1, cly = -1;
function cursorLoop() {
  if (small || reduce || !cur) { curRaf = 0; return; }
  mouse.x += (mouse.tx - mouse.x) * 0.2; mouse.y += (mouse.ty - mouse.y) * 0.2;
  if (Math.abs(mouse.x - clx) > 0.5 || Math.abs(mouse.y - cly) > 0.5) {
    cur.style.left = mouse.x + 'px'; cur.style.top = mouse.y + 'px'; clx = mouse.x; cly = mouse.y;
  }
  curRaf = requestAnimationFrame(cursorLoop);
}
cursorLoop();

// quiescence — pause the always-on loops (smooth-scroll + cursor) while the tab is hidden,
// so the page costs nothing in the background. (The WebGL frame loop pauses itself inside
// buildSpace.) On return, restart only the loops that should be live.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (lenisRaf) { cancelAnimationFrame(lenisRaf); lenisRaf = 0; }
    if (curRaf) { cancelAnimationFrame(curRaf); curRaf = 0; }
  } else {
    startLenis();
    if (!curRaf) cursorLoop();
  }
});

updateStations();
