import './site/region.js';
/* ============================================================
   scene.js — 都一处 · Real-time PBR diorama (spec: refs/duyichu-rendering-spec.md)
   ------------------------------------------------------------
   Roadmap step 2: the RENDERING LAYER core. Replaces the legacy baked-unlit
   MeshBasic display with full real-time PBR:

     • Relightable asset  /duyichu-pbr.glb (flat albedo, outward normals, uv2)
     • Real-time SUN (DirectionalLight, lux) + sky-fill (HemisphereLight)
     • three.js Sky (Preetham) → PMREM env/IBL (throttled), ACES tone-map
     • A physically-grounded TIME-OF-DAY model (closed-form solar arc at
       Beijing 39.9°N) honoring the WEST-FACING facade: morning shade →
       afternoon/golden-hour direct rake (the hero) → night artificial.

   Kept from the legacy machine (port, don't rebuild): scroll-move + drag-look
   camera on a Catmull-Rom path, Lenis smooth scroll, the post chain
   (Bloom→Grade→Output), season particles, atmosphere, reduced-motion +
   visibility quiescence, the canvas 都一处 sign + flanking lanterns.

   Debug hooks (verification): window.__scene.setTOD(0..1), setSeason(0..1),
   freeze(bool).
   ============================================================ */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Sky } from 'three/addons/objects/Sky.js';
import Lenis from 'lenis';
// --- T10 exterior film ---  the SHARED cinema engine (FROZEN API): the exterior film is authored on the
//   same player/machine the interior continues, so ONE timed film runs continuously across the L1↔L5 seam.
import { createPlayer } from './cinema/player.js';
import { createMachine } from './cinema/machine.js';
import { createCameraLife } from './cinema/camera-life.js';
import { beat as mkBeat } from './cinema/timeline.js';
// ── pure simulation modules (one-directional: season → weather → lighting/world/UI) ──
import { computeSeason, SOLAR_TERMS, SOLAR_N, realSolarS } from './sim/season.js';
import { computeWeather } from './sim/weather.js';
import { cr24, clamp01, lerp, smooth } from './sim/curves.js';   // --- TOD --- + smooth (low-sun halo gate)
// --- TOD ---  real-time Beijing sun (orthogonal to season; a bounded modulator on top). L5 imports it too.
import { computeSun, formatBeijingClock, beijingParts, BEIJING_LON, BEIJING_TZ_HOURS } from './sim/solar.js';
// --- /TOD ---

// ── config ──────────────────────────────────────────────────────────────────
const MODEL_URL  = '/duyichu-detail.glb';    // detailed layered model + carved 都一处 plaque + 6 lanterns (blender/duyichu_detail.py)
const TARGET_SIZE = 9;                        // longest model dim scaled to this
const FACADE_AZ = 270;                        // real-world facade normal azimuth (WEST). §0.3
const FACADE_NX = true;                      // this model's facade faces −X (street/statues side)
const LUX_SCALE = 5.0e-5;                   // maps physical lux (spec §2.3) → three intensity (ACES exposure tuned)
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;

const canvas = document.getElementById('scene');

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); }
  catch { return false; }
}
function showFallback() {
  document.body.classList.add('no-webgl');
  if (canvas) canvas.style.display = 'none';
  const fb = document.getElementById('sc-fallback'); if (fb) fb.hidden = false;
  hideLoader();
}
function hideLoader() {
  const l = document.getElementById('sc-loader');
  const f = document.getElementById('scl-fill'); const p = document.getElementById('scl-pct');
  if (f) f.style.width = '100%'; if (p) p.textContent = '100%';
  setTimeout(() => l && l.classList.add('done'), 400);
}

// ── colour helpers ────────────────────────────────────────────────────────────
const _kc = new THREE.Color();
function kelvin(k) {                          // Tanner-Helland blackbody → sRGB Color
  k /= 100; let r, g, b;
  if (k <= 66) { r = 255; g = 99.4708025861 * Math.log(k) - 161.1195681661; }
  else { r = 329.698727446 * Math.pow(k - 60, -0.1332047592); g = 288.1221695283 * Math.pow(k - 60, -0.0755148492); }
  if (k >= 66) b = 255; else if (k <= 19) b = 0; else b = 138.5177312231 * Math.log(k - 10) - 305.0447927307;
  const c = (x) => Math.min(1, Math.max(0, x / 255));
  return _kc.setRGB(c(r), c(g), c(b), THREE.SRGBColorSpace);
}
// clamp01 / lerp / smooth / cr24 now come from ./sim/curves.js (single source)

/* ── analytic film color-grade (linear HDR, before OutputPass) — kept verbatim ── */
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uSlope: { value: new THREE.Vector3(1.07, 1.04, 1.00) },   // gain (contrast)
    uOffset: { value: new THREE.Vector3(-0.006, -0.012, -0.020) },  // --- lighting --- crush blacks a touch deeper → shadow contrast
    uPower: { value: new THREE.Vector3(1.05, 1.06, 1.09) },   // deepen midtones
    uSaturation: { value: 1.08 },
    uShadowTint: { value: new THREE.Color(0.99, 1.01, 1.05) },   // --- lighting --- faint COOL shadows (golden-hour complement → colour contrast, not grey)
    uHighlightTint: { value: new THREE.Color(1.07, 1.00, 0.85) },   // warm highlights → warm-sun / cool-shadow split
    uSplitBalance: { value: 0.5 }, uVignette: { value: 0.42 }, uGrain: { value: 0.035 }, uTime: { value: 0 },   // --- lighting --- deeper vignette for cinematic depth
  },
  vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: /* glsl */`
    precision highp float; varying vec2 vUv; uniform sampler2D tDiffuse;
    uniform vec3 uSlope,uOffset,uPower,uShadowTint,uHighlightTint;
    uniform float uSaturation,uSplitBalance,uVignette,uGrain,uTime;
    const vec3 LUMA = vec3(0.2126,0.7152,0.0722);
    float hash21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      c = c*uSlope + uOffset; c = max(c,0.0); c = pow(c, uPower);
      float l = dot(c, LUMA); c = mix(vec3(l), c, uSaturation);
      float w = smoothstep(0.0, uSplitBalance*2.0, l); c *= mix(uShadowTint, uHighlightTint, w);
      vec2 q = vUv-0.5; float vig = smoothstep(0.85,0.25,length(q)*(1.0+uVignette)); c *= mix(1.0,vig,uVignette);
      float g = hash21(vUv*vec2(1920.,1080.)+fract(uTime)*100.)-0.5; c += g*uGrain*(1.0-smoothstep(0.6,1.0,l));
      gl_FragColor = vec4(max(c,0.0),1.0);
    }`,
};

// ════════ 二十四节气 celestial ring — UI SINK (reads s → renders; never writes state) ════════
const SOLAR_SEG = 1 / 24, SOLAR_CX = 100, SOLAR_CY = 100, SOLAR_R = 84;   // SOLAR_TERMS/SOLAR_N ← ./sim/season.js
const SOLAR_CARD = new Set([0, 6, 12, 18]);   // 立春/立夏/立秋/立冬 — the four cardinals
const _solarSmooth = t => t * t * (3 - 2 * t);
let _solarEls = null;
function solarInit() {
  const id = x => document.getElementById(x);
  _solarEls = { root: id('sc-solar'), ticks: id('solar-ticks'), marker: id('solar-marker'),
    prog: id('solar-progress'), prev: id('solar-prev'), cur: id('solar-cur'), next: id('solar-next'),
    py: id('solar-pinyin'), sr: id('solar-sr') };
  if (!_solarEls.root || !_solarEls.ticks) return;
  const NS = 'http://www.w3.org/2000/svg';
  _solarEls.tickEls = [];   // --- T-JIEQI --- kept so the current term's tick can be highlighted statically
  for (let i = 0; i < SOLAR_N; i++) {
    const a = (i / SOLAR_N) * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    const inner = SOLAR_CARD.has(i) ? SOLAR_R - 7 : SOLAR_R - 4;
    const ln = document.createElementNS(NS, 'line');
    ln.setAttribute('x1', (SOLAR_CX + inner * c).toFixed(2)); ln.setAttribute('y1', (SOLAR_CY + inner * s).toFixed(2));
    ln.setAttribute('x2', (SOLAR_CX + SOLAR_R * c).toFixed(2)); ln.setAttribute('y2', (SOLAR_CY + SOLAR_R * s).toFixed(2));
    if (SOLAR_CARD.has(i)) ln.classList.add('is-cardinal');
    _solarEls.ticks.appendChild(ln); _solarEls.tickEls.push(ln);
  }
  if (_solarEls.marker) _solarEls.marker.style.display = 'none';   // --- T-JIEQI --- no orbiting marker: the ring is a static calendar, not a cycle
}
// --- T-JIEQI ---  STATIC ring: highlight ONLY the current term's tick (today, or the debug pin) and
//   dim the other 23; no orbit, no crossfade, no per-frame animation. Early-returns unless the term
//   actually changes (i.e. at boot, at a real term boundary, or on a setS debug scrub).
function updateSolarRing(s) {
  if (!_solarEls || !_solarEls.root) return;
  s = ((s % 1) + 1) % 1; const e = _solarEls;
  const i = Math.floor(s / SOLAR_SEG) % SOLAR_N;
  if (e.cur._i === i) return;
  e.cur._i = i;
  if (e.tickEls) e.tickEls.forEach((t, k) => t.classList.toggle('is-today', k === i));
  if (e.prog) e.prog.setAttribute('stroke-dashoffset', (1 - s).toFixed(4));   // static year-position arc (set once per term)
  e.cur.textContent = SOLAR_TERMS[i].cn; e.py.textContent = SOLAR_TERMS[i].py;
  if (e.sr) e.sr.textContent = `节气 ${SOLAR_TERMS[i].cn} · ${SOLAR_TERMS[i].py}`;
  e.cur.style.opacity = '0.92';
  if (e.prev) { e.prev.textContent = ''; e.prev.style.opacity = '0'; }
  if (e.next) { e.next.textContent = ''; e.next.style.opacity = '0'; }
}
// --- /T-JIEQI ---
// ════════ scene driver + the one-directional apply pipeline ════════
function boot() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const DPR = Math.min(devicePixelRatio, coarse ? 1.5 : 2);
  renderer.setPixelRatio(DPR);
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;     // set once; exposure keyframed per frame
  renderer.toneMappingExposure = 0.9;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(new THREE.Color('#9fb0c4'), 0.008);

  // ── SKY (Preetham) — also the source for the PMREM environment ──
  const sky = new Sky(); sky.scale.setScalar(100); scene.add(sky);   // within camera.far (200); follows camera
  const skyU = sky.material.uniforms;
  // --- lighting --- deeper zenith + warmer/hazier horizon golden-hour sky (also the IBL source; deepens the pale wash)
  skyU.turbidity.value = 8; skyU.rayleigh.value = 1.6; skyU.mieCoefficient.value = 0.010; skyU.mieDirectionalG.value = 0.86;
  // --- /lighting ---
  const sunDir = new THREE.Vector3(0, 1, 0);     // scene-space (facade faces +Z)

  // ── DIRECTIONAL ATMOSPHERE: warm forward-scatter on the sun side ──
  // Replaces flat isotropic haze with a light-direction-aware in-scatter: looking
  // toward the (fixed) sun the mid/far air warms + brightens; away it stays the base
  // fog tone. Gives the atmosphere a sun-side/shadow-side read → depth separation,
  // without darkening anything. Consumed by the building shader's <fog_fragment>.
  const fogDirU = {
    uFogSunDir: { value: new THREE.Vector3(0, 1, 0) },      // set to sunDir once the sun is aimed
    uFogSunCol: { value: new THREE.Color('#ffe6c6') },      // warm scatter tone (tracks sun in applyLighting)
    uFogSunPow: { value: 3.2 },                             // forward lobe tightness
    uFogSunAmt: { value: 0.55 },                            // scatter strength (eased by clarity)
  };

  // ── real-time SUN + sky fill ──
  const sun = new THREE.DirectionalLight(0xffffff, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 0.5; sun.shadow.camera.far = 40;
  const SB = TARGET_SIZE * 0.8;
  sun.shadow.camera.left = -SB; sun.shadow.camera.right = SB; sun.shadow.camera.top = SB; sun.shadow.camera.bottom = -SB;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun); scene.add(sun.target);
  const hemi = new THREE.HemisphereLight(0xbfd2ea, 0x8a857a, 2.0);
  scene.add(hemi);

  // --- T-GLOW ---  warm storefront light that SPILLS onto the sidewalk + casts FAINT statue shadows at night.
  //   Reuses the shadow budget freed when the sun's shadow switches off at night; intensity driven by applyLighting.
  const streetLight = new THREE.SpotLight(0xffab52, 0, 7.0, 1.02, 0.85, 1.4);   // (colour, intensity, distance, angle, penumbra, decay) — resting warm amber; applyLighting overrides colour live with the shop-hours _tmpGlow
  streetLight.position.set(-1.32, 1.85, 0.85);       // just IN FRONT of the facade wall (else the opaque wall blocks the spill), above the entrance
  streetLight.target.position.set(-2.6, 0.0, 0.6);   // aim steeply down + out onto the sidewalk (back-lights the statues → shadows fall into the street)
  streetLight.castShadow = true;
  streetLight.shadow.mapSize.set(1024, 1024);
  streetLight.shadow.camera.near = 0.4; streetLight.shadow.camera.far = 8.5;
  streetLight.shadow.bias = -0.0006; streetLight.shadow.radius = 5;   // soft → the shadows read faint, not hard
  scene.add(streetLight); scene.add(streetLight.target);
  // cool MOON fill — shadowless (the warm rig owns the single night shadow budget); aimed like the sun, from moonDir
  const moonLight = new THREE.DirectionalLight(0xc8d2e8, 0); moonLight.castShadow = false;
  moonLight.target.position.set(0, TARGET_SIZE * 0.35, 0);
  scene.add(moonLight); scene.add(moonLight.target);
  // --- /T-GLOW ---

  // --- TOD ---  REAL-TIME sun: no longer fixed. Aim it once at boot to the CURRENT Beijing sun (first
  //   paint + the initial IBL bake); applyLighting(sun3) re-aims it every frame (throttled) from computeSun.
  //   Facade faces −X (FACADE_NX/FACADE_AZ=270 WEST): solar.js's canonical basis maps a WEST sun to x<0,
  //   so an afternoon sun rakes the facade head-on (the hero) exactly as the old fixed key did — but live.
  {
    const s0 = computeSun(new Date());
    sunDir.set(s0.sunDir.x, s0.sunDir.y, s0.sunDir.z).normalize();
    console.assert(!(s0.sunAzimuth > Math.PI && sunDir.x > 0), '[TOD] west sun must give sunDir.x<0 (facade-hero)');
    sun.position.copy(sunDir).multiplyScalar(TARGET_SIZE * 3);
    sun.target.position.set(0, TARGET_SIZE * 0.35, 0);
    sun.castShadow = s0.aboveHorizon;         // no shadow pass at night (re-set per frame)
    skyU.sunPosition.value.copy(sunDir);      // Preetham sun follows the real sun → IBL re-bakes (throttled)
    fogDirU.uFogSunDir.value.copy(sunDir);
  }
  // --- /TOD ---

  // ── PMREM environment baked ONCE from the (now fixed) Sky ──
  const pmrem = new THREE.PMREMGenerator(renderer); pmrem.compileEquirectangularShader();
  const skyScene = new THREE.Scene();   // sky baked in isolation (no building)
  let envRT = null, lastEnvElev = -999, _lastEnvBakeT = -1e9;   // --- TOD --- revived: IBL re-bakes on Δelev, throttled, skipped at night
  function refreshEnv() {
    skyScene.add(sky);                  // borrow the sky into the bake scene
    if (envRT) envRT.dispose();
    envRT = pmrem.fromScene(skyScene);
    scene.add(sky);                     // return it to the main scene
    scene.environment = envRT.texture;
  }

  const camera = new THREE.PerspectiveCamera(44, innerWidth / innerHeight, 0.1, 200);
  camera.position.set(0, TARGET_SIZE * 0.7, TARGET_SIZE * 1.7);

  // ── loaders ──
  const draco = new DRACOLoader(); draco.setDecoderPath('/draco/');
  const gltf = new GLTFLoader(); gltf.setDRACOLoader(draco);

  const lanternObjs = [];   // swaying nodes
  const flameMats = [];     // emissive mats (sign/lanterns) — ignite at night
  const pbrMats = [];       // building PBR mats — envMapIntensity scaled by time
  const snowMeshes = [];    // --- T-SNOW-FADE --- L2's baked snow meshes → opacity driven by weather.snow (empty until the snow GLB lands)
  const glassMats = [];     // glass — opaque tinted glazing, TOD-driven grey↔teal (built once at load)
  let glassMat = null, giltMat = null;   // --- TOD --- glass + gilt-sign refs, driven live by applyLighting
  const glassMeshes = [], glowCards = [], glowHaze = [];   // --- T-GLOW --- window panes → warm lit-room cards + outward glow-haze
  // --- TOD ---  photo-faithful runtime material palette, keyed to GLB material NAMES (research-doc grounded).
  //   The loader applies these once; TOD drives glass/lantern/gilt live. Weathering is BAKED (L2), never here.
  const MAT_OVERRIDE = {
    bld_brick: { hex: '#2b2a27', rough: 0.92, env: 1.0 },              // --- T-BRICK-DARK --- dark Claude-charcoal 青砖 (much darker; composes with the TOD tint) — brick relief/normal is L2's baked job now
    bld_render:{ hex: '#cfc9bc', rough: 0.82, env: 0.8 },              // 水刷石 cream-render Tuscan columns + surrounds
    roof_tile: { hex: '#7e8482', rough: 0.78, env: 1.0 },              // grey 灰瓦 clay tile (NOT red)
    oxblood:   { hex: '#8c4a38', rough: 0.55, env: 1.0 },              // muted 额枋 oxblood — the ONLY large warm mass (NOT vermilion)
    plaque:    { hex: '#22302c', rough: 0.20, env: 0.4 },              // dark teal-green lacquer cartouche (binding-brief override of ref red)
    gilt:      { hex: '#a8853c', rough: 0.30, env: 1.6, metal: 0.9 },  // aged gilt 都一处 chars — HERO (fires golden, glows night)
    timber:    { hex: '#2e2823', rough: 0.62, env: 0.5 },              // dark bronzed-brown oiled timber/frames (NOT black/red)
    granite:   { hex: '#c2c0bc', rough: 0.72, env: 1.0 },              // pale grey limestone surrounds + guardian lions
    stone:     { hex: '#c2c0bc', rough: 0.72, env: 1.2 },              // bluestone steps/paving (key wet-reflection surface)
    bronze:    { hex: '#5a4a38', rough: 0.50, env: 1.2, metal: 0.85 }, // aged bronze Qing-figure tableau
    context:   { hex: '#686b70', rough: 0.82, env: 0.6 },              // neutral neighbour backdrop (stay austere)
  };
  // --- /TOD ---
  let model = null, dust = null, steam = null, steamData = null;
  const steamPts = [];

  // --- T-JIEQI ---  season = TODAY'S REAL 节气, always. The old two-state machine (State-1 preview
  //   drift → scroll-locked settle) is GONE: no cycling, no ease — the scene simply IS today, and
  //   scroll never moves the season. (`setS` remains as the DEV/debug scrub; it just re-pins.)
  const S_TODAY = realSolarS();               // real current term (solar longitude → 0..1)
  let seasonState = 2;                        // always locked (field kept — debug getter + setS contract)
  let sPinned = S_TODAY;
  let frozen = false;                         // --- T10 --- `frozen` now means the VERIFICATION hold only (freeze()); it gates the
  //   film clock. Reduced-motion no longer freezes — it FAST-FORWARDS the film (camera-life sway stays off via `reduce`).
  function resolveS(dt) { return sPinned; }   // the single season source: today (or the debug pin)
  // --- /T-JIEQI ---
  // --- TOD ---  real Beijing sun driver — an INDEPENDENT input, sampled off the wall clock (throttled),
  //   NEVER read back off the rig. Season stays a bounded modulator on top. Not gated by frozen/season state.
  const TOD_THROTTLE_MS = 15000;               // imperceptible recompute cadence (real sun advances ~0.25°/min)
  const DEV = !!(import.meta && import.meta.env && import.meta.env.DEV);
  let _sun = null, _lastSunT = -1e9, _todOverride = null, _dayF = 1, _hiSun = 0, _snowNow = 0;   // _dayF: last dayFactor; _hiSun: --- T-WARM-NOON --- high-sun weight (fog reads it); _snowNow: --- T-SNOW-FADE --- last weather.snow (debug)
  const nowProvider = () => (_todOverride != null ? _todOverride : new Date());
  function resolveSun(nowMs) {                  // cache within the throttle window; forced recompute on override/first/resume
    if (_sun && _todOverride == null && (nowMs - _lastSunT) < TOD_THROTTLE_MS) return _sun;
    _lastSunT = nowMs; _sun = computeSun(nowProvider()); return _sun;
  }
  // 0..1 v → a synthetic instant whose BEIJING wall-clock is that fraction of TODAY (dev scrub only)
  function _synthDate(v) { const bp = beijingParts(new Date());
    const mins = clamp01(v) * 1440, hh = Math.floor(mins / 60), mm = Math.floor(mins % 60);
    return new Date(Date.UTC(bp.year, bp.month - 1, bp.day, hh - BEIJING_TZ_HOURS, mm, 0)); }
  // --- /TOD ---
  solarInit(); updateSolarRing(S_TODAY);       // wire + first-paint the celestial ring at today's term

  // season particle systems + ground covers (kept)
  const FOOT = TARGET_SIZE * 0.62;
  // soft round sprite so falling particles read as flakes/petals, NOT hard squares
  const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.arc(32, 32, 32, 0, 6.2832); x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  // --- T-GLOW ---  window MIST-HALO texture: the pane's own rectangle, breathed outward. Light leaves
  //   the WHOLE perimeter — edges and corners alike — and dissolves like vapour: a stack of increasingly
  //   wide gaussian blurs of the window shape (≈ an atmospheric point-spread function). No rays, no
  //   vector shapes, no drawable outline anywhere — only falloff. One texture per window (aspect baked in).
  function makeHaloTex(aw, ah) {
    const S = 384, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
    const rc = document.createElement('canvas'); rc.width = rc.height = S; const rx = rc.getContext('2d');
    const k = S * 0.30 / Math.max(aw, ah), w = aw * k, h = ah * k;   // window rect ≈30% of canvas → the widest blur still dies before the border
    rx.fillStyle = '#fff'; rx.fillRect((S - w) / 2, (S - h) / 2, w, h);
    x.globalCompositeOperation = 'lighter';
    for (const [blur, a] of [[6, 0.42], [16, 0.28], [30, 0.16], [52, 0.09]]) {   // narrow+bright → wide+faint (mist tail)
      x.filter = `blur(${blur}px)`; x.globalAlpha = a; x.drawImage(rc, 0, 0);
    }
    x.filter = 'none'; x.globalAlpha = 1;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  // --- /T-GLOW ---
  function fallSys(n, color, size) {
    const pos = new Float32Array(n * 3), spd = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { pos[i*3]=(Math.random()-0.5)*FOOT*2.3; pos[i*3+1]=Math.random()*TARGET_SIZE*1.4; pos[i*3+2]=(Math.random()-0.5)*FOOT*2.3; spd[i*2]=0.18+Math.random()*0.5; spd[i*2+1]=Math.random()*6.28; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ color, size, map: dotTex, alphaMap: dotTex, transparent: true, opacity: 0, depthWrite: false }));
    p.userData.spd = spd; p.frustumCulled = false; scene.add(p); return p;
  }
  const leaves = fallSys(220, new THREE.Color('#c8862f'), 0.09 * TARGET_SIZE / 8);
  const snow = fallSys(620, new THREE.Color('#f4f8fc'), 0.07 * TARGET_SIZE / 8);
  const fluff = fallSys(130, new THREE.Color('#f3ead8'), 0.05 * TARGET_SIZE / 8);
  function gTex(draw) { const c = document.createElement('canvas'); c.width = c.height = 512; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  const leafTex = gTex(x => { x.clearRect(0,0,512,512); const cs=['#b4751f','#c8862f','#9c5a22','#caa23f','#7e4a1e']; for(let i=0;i<460;i++){ x.save(); x.translate(Math.random()*512,Math.random()*512); x.rotate(Math.random()*6.28); x.globalAlpha=0.5+Math.random()*0.45; x.fillStyle=cs[i%cs.length]; x.beginPath(); x.ellipse(0,0,5+Math.random()*5,2.5+Math.random()*2.5,0,0,6.28); x.fill(); x.restore(); } });
  const snowTex = gTex(x => { x.fillStyle='#eef3f8'; x.fillRect(0,0,512,512); for(let i=0;i<2600;i++){ x.globalAlpha=0.05+Math.random()*0.08; x.fillStyle=Math.random()<0.5?'#ffffff':'#d6e1ec'; const s=2+Math.random()*3; x.fillRect(Math.random()*512,Math.random()*512,s,s); } x.globalAlpha=1; });
  function ground(tex) { const p = new THREE.Mesh(new THREE.PlaneGeometry(FOOT*2.05, FOOT*2.05), new THREE.MeshStandardMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, roughness: 1.0 })); p.rotation.x = -Math.PI/2; p.position.y = 0.02; p.receiveShadow = true; scene.add(p); return p; }
  const leafGround = ground(leafTex), snowGround = ground(snowTex);

  // spring petal-fall (clone of the leaf system, pale pink→white) + a dry↔green ground base
  const blossomPts = fallSys(180, new THREE.Color('#f6dfe6'), 0.06 * TARGET_SIZE / 8);
  const _dryEarth = new THREE.Color('#8a8270'), _summerGreen = new THREE.Color('#6f7e58');
  const groundBase = new THREE.Mesh(new THREE.PlaneGeometry(FOOT * 2.1, FOOT * 2.1),
    new THREE.MeshStandardMaterial({ color: _dryEarth.clone(), roughness: 1.0, depthWrite: true }));
  groundBase.rotation.x = -Math.PI / 2; groundBase.position.y = 0.008; groundBase.receiveShadow = true; scene.add(groundBase);

  // --- snow --- ROOF-SHED clumps: when accumulation gets deep a slab lets go and slides/drops off the eave.
  const SHED_CAP = 150;
  const shedPos = new Float32Array(SHED_CAP * 3), shedVel = new Float32Array(SHED_CAP * 3), shedLife = new Float32Array(SHED_CAP);
  for (let i = 0; i < SHED_CAP; i++) shedPos[i * 3 + 1] = -999;                     // park unused grains below ground
  const SHED_EAVES = [                                                              // front (−X) eave of the tiled roof + the neoclassical cornice, scene units
    { x: -1.30, y: 2.04, z: 0.20, spread: 0.45 }, { x: -1.30, y: 2.04, z: 0.95, spread: 0.45 },
    { x: -1.30, y: 2.04, z: 1.70, spread: 0.45 }, { x: -1.12, y: 2.30, z: 2.05, spread: 0.35 }];
  const shedGeo = new THREE.BufferGeometry(); shedGeo.setAttribute('position', new THREE.BufferAttribute(shedPos, 3));
  const shedMat = new THREE.PointsMaterial({ color: 0xfdfeff, size: 0.095 * TARGET_SIZE / 8, map: dotTex, alphaMap: dotTex, transparent: true, opacity: 0.9, depthWrite: false });
  const shedPts = new THREE.Points(shedGeo, shedMat); shedPts.frustumCulled = false; scene.add(shedPts);
  let _shedCursor = 0, _snowPrev = 0, _shedTimer = 0;
  function shedBurst(e, n) {                                                        // a TIGHT clump lets go at one point along the eave, slides OUT, then gravity drops it
    const cz = e.z + (Math.random() - 0.5) * e.spread;                             // where along the eave this slab breaks free
    for (let k = 0; k < n; k++) { const i = _shedCursor; _shedCursor = (_shedCursor + 1) % SHED_CAP;
      shedPos[i*3] = e.x + (Math.random()-0.5)*0.13; shedPos[i*3+1] = e.y + (Math.random()-0.3)*0.08; shedPos[i*3+2] = cz + (Math.random()-0.5)*0.16;
      shedVel[i*3] = -(0.12 + Math.random()*0.20); shedVel[i*3+1] = -(0.05 + Math.random()*0.10); shedVel[i*3+2] = (Math.random()-0.5)*0.08;
      shedLife[i] = 0.8 + Math.random()*0.5; }
    shedGeo.attributes.position.needsUpdate = true;
  }
  function stepShed(dt, amt) {
    const TH = 0.42;                                                                // thickness threshold: a slab lets go on crossing
    if (_snowPrev < TH && amt >= TH) shedBurst(SHED_EAVES[(Math.random()*SHED_EAVES.length)|0], 18);
    _snowPrev = amt;
    if (amt >= 0.55) { _shedTimer -= dt; if (_shedTimer <= 0) { _shedTimer = 1.8 + Math.random()*3.4; shedBurst(SHED_EAVES[(Math.random()*SHED_EAVES.length)|0], 10 + ((Math.random()*9)|0)); } }   // deep roofs keep shedding
    let any = false;
    for (let i = 0; i < SHED_CAP; i++) { if (shedLife[i] <= 0) continue; any = true;
      shedVel[i*3+1] -= 2.4 * dt;                                                   // gravity
      shedPos[i*3] += shedVel[i*3]*dt; shedPos[i*3+1] += shedVel[i*3+1]*dt; shedPos[i*3+2] += shedVel[i*3+2]*dt;
      shedLife[i] -= dt * 0.6;
      if (shedPos[i*3+1] <= 0.04 || shedLife[i] <= 0) { shedLife[i] = 0; shedPos[i*3+1] = -999; } }
    shedMat.opacity = 0.9 * clamp01(amt * 1.6);
    if (any) shedGeo.attributes.position.needsUpdate = true;
  }
  // --- /snow ---

  // ════════ LIGHTING's own seasonal response curves (evaluated at season.s → write only the rig) ════════
  const KOFF     = [-380,-420,-320,-180,-120,-160,-40,40,-80,100,260,360,200,120,40,-20,-120,-260,-340,-420,-460,-480,-460,-420];
  const SHADOW   = [3.6,4.0,3.4,2.9,3.1,3.4,2.7,2.5,3.6,2.4,2.6,2.9,2.8,2.9,3.2,3.1,3.4,3.8,3.9,4.0,4.2,4.1,4.0,3.8];
  const CONTRAST = [0.94,0.90,0.96,1.02,1.05,1.04,1.06,1.08,1.03,1.10,1.07,1.05,1.05,1.04,1.02,1.06,1.08,1.07,0.98,0.92,0.88,0.86,0.88,0.90];
  const EXPTRIM  = [-0.04,-0.05,-0.03,-0.01,0.00,-0.01,0.01,0.02,-0.02,0.03,0.04,0.05,0.02,0.01,0.00,0.01,0.00,-0.01,-0.02,-0.04,-0.05,-0.06,-0.05,-0.05];
  const MU = THREE.MathUtils, _white = new THREE.Color(), _fogWarm = new THREE.Color('#ffe4c0');
  // --- TOD --- reusable colour temps (no per-frame allocation)
  const _DEG = 180 / Math.PI, _hemiSky = new THREE.Color(), _navySky = new THREE.Color('#0a1326'),
    _dayGround = new THREE.Color('#5a5044'), _nightGround = new THREE.Color('#100e12'), _coolFog = new THREE.Color('#2a3450'),
    _glassDay = new THREE.Color('#565d5e'), _glassNight = new THREE.Color('#26323f'),
    _glowOpen = new THREE.Color('#ffbe5c'), _glowClosed = new THREE.Color('#d99150'), _tmpGlow = new THREE.Color(),   // --- T-GLOW --- SHOP-HOURS palette (WARM): incandescent/lantern amber-gold (~2800K) while 都一处 is serving → reads occupied & inviting; a deeper dimmer ember once closed. Was pale #f6d391 (read clinical/fluorescent).
    _moonPos = new THREE.Vector3(), _moonSky = new THREE.Color('#4e5f7e'),   // --- T-GLOW --- moon position temp + moonlit-SKY hemi tint (silvery — was #1c2740, too close to the base navy to ever read)
    _warmNoon = new THREE.Color('#efdcbe');   // --- T-WARM-NOON --- warm cream the midday sky-fill + haze lean toward (kills the cold-blue high-sun cast; 夏至 haze preserved)
  // --- T-GLOW ---  NIGHT SKY RIG (camera-followed): gradient dome + starfield + moon, so the night reads as a deep,
  //   ALIVE space (not a flat navy void) with ONE cool counter-accent (the moon), per the research doc.
  const SKY_R = 90, _moonBaseR = 0.75;
  const nightRig = new THREE.Group(); nightRig.renderOrder = -10; scene.add(nightRig);
  // (1) gradient dome — deep indigo zenith → lifted navy horizon (matched to the night fog) + a faint WARM west skyglow
  const skyDomeMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, transparent: true,
    uniforms: { uNight: { value: 0 }, uZenith: { value: new THREE.Color('#070b18') }, uHorizon: { value: new THREE.Color('#141d33') },
      uGlow: { value: new THREE.Color('#3a2a1c') }, uGlowDir: { value: new THREE.Vector3(-1, 0, 0) } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vDir; uniform float uNight; uniform vec3 uZenith, uHorizon, uGlow, uGlowDir;\n' +
      'void main(){ float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);\n' +
      '  vec3 c = mix(uHorizon, uZenith, smoothstep(0.12, 0.62, h));\n' +
      '  float g = pow(clamp(dot(normalize(vec3(vDir.x, 0.0, vDir.z)), normalize(uGlowDir)), 0.0, 1.0), 2.5) * smoothstep(0.4, -0.05, vDir.y);\n' +
      '  c += uGlow * g * 0.7;\n' +
      '  gl_FragColor = vec4(c, uNight); }' });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(SKY_R * 1.5, 32, 16), skyDomeMat);
  skyDome.renderOrder = -11; skyDome.visible = false; nightRig.add(skyDome);
  // (2) starfield — 420 pts, acos-biased upper hemisphere, cool-biased colour, per-star twinkle, horizon-thinned, night-gated
  let stars, starMat;
  {
    const N = 420, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), siz = new Float32Array(N), pha = new Float32Array(N);
    const cCool = new THREE.Color('#dfe8ff'), cWarm = new THREE.Color('#fff2dd'), _sc = new THREE.Color();
    for (let i = 0; i < N; i++) { const theta = Math.acos(Math.random() * 0.96 + 0.02), phi = Math.random() * Math.PI * 2, r = SKY_R * 0.98, sr = Math.sin(theta);
      pos[i*3] = sr * Math.cos(phi) * r; pos[i*3+1] = Math.cos(theta) * r; pos[i*3+2] = sr * Math.sin(phi) * r;
      _sc.copy(cCool).lerp(cWarm, Math.pow(Math.random(), 2) * 0.7); col[i*3] = _sc.r; col[i*3+1] = _sc.g; col[i*3+2] = _sc.b;
      siz[i] = 0.35 + 2.4 * Math.pow(Math.random(), 3); pha[i] = Math.random() * 6.283; }
    const gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gg.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    gg.setAttribute('aSize', new THREE.BufferAttribute(siz, 1)); gg.setAttribute('aPhase', new THREE.BufferAttribute(pha, 1));
    starMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 }, uDpr: { value: Math.min(devicePixelRatio, coarse ? 1.5 : 2) } },
      vertexShader: 'attribute vec3 aColor; attribute float aSize; attribute float aPhase; uniform float uTime, uOpacity, uDpr;\n' +
        'varying vec3 vCol; varying float vTw;\n' +
        'void main(){ vCol = aColor; float tw = 0.72 + 0.28 * sin(uTime * 1.7 + aPhase);\n' +
        '  float horizon = smoothstep(0.02, 0.35, normalize(position).y);\n' +
        '  vTw = tw * uOpacity * horizon;\n' +
        '  vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;\n' +
        '  gl_PointSize = aSize * uDpr * (300.0 / -mv.z); }',
      fragmentShader: 'varying vec3 vCol; varying float vTw; void main(){ float d = length(gl_PointCoord - 0.5);\n' +
        '  gl_FragColor = vec4(vCol, smoothstep(0.5, 0.05, d) * vTw); }' });
    stars = new THREE.Points(gg, starMat); stars.frustumCulled = false; stars.renderOrder = -9; nightRig.add(stars);
  }
  // (3) moon disc + soft additive halo (reuses dotTex). Placed at moonDir·SKY_R each frame; kept UNDER the bloom threshold.
  const moonMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#cfd8ff'), toneMapped: false, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(_moonBaseR, 24, 24), moonMat); moonMesh.renderOrder = -9; nightRig.add(moonMesh);
  const haloMat = new THREE.SpriteMaterial({ map: dotTex, color: new THREE.Color('#c8d2e8'), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const moonHalo = new THREE.Sprite(haloMat); moonHalo.renderOrder = -9; nightRig.add(moonHalo);
  // --- /T-GLOW ---

  function updateEnvironment(dt) {
    // ONE-DIRECTIONAL PIPELINE — `s` (resolveS) is the single source of truth. Each stage
    // reads immutable upstream state and writes only its own targets. No reverse dependency.
    const s = resolveS(dt);                  // driver — the ONLY writer of seasonal state
    const season = computeSeason(s);         // → phenology            (sim/season.js · pure)
    const weather = computeWeather(season);  // → atmosphere/moisture  (sim/weather.js · pure; reads season only)
    const sun3 = resolveSun(performance.now());   // --- TOD --- real Beijing sun (throttled); orthogonal to season
    applyLighting(season, weather, sun3);    // → the light rig        (sink; TOD base × season modulator)
    applyWorld(season, weather, dt);         // → particles/ground/materials/fog (sink)
    updateSolarRing(s);                      // → the celestial ring   (sink; reads s, never writes)
    updateClockUI(sun3);                     // --- TOD --- Beijing clock readout (read-only UI sink)
  }

  // LIGHTING SINK — TOD base × season MODULATOR. sunDir derived ONLY from sun3 (computeSun); never fed back.
  // --- TOD ---
  function applyLighting(season, weather, sun3) {
    const T = window.__tune || (window.__tune = { exp: 1, sun: 1, hemi: 1, env: 1 });   // live calibration multipliers
    const s = season.s;
    const df = sun3.dayFactor, gf = sun3.goldenFactor;                                    // day/night envelope + golden-hour weight
    const night01 = 1 - df;                                                               // --- T-GLOW --- dusk→night envelope (single source of truth for all night elements)
    const moonAltDeg = sun3.moonAlt * _DEG, moonVis = night01 * sun3.moonIllum * smooth(-2, 8, moonAltDeg);   // 0 by day / new-moon / below-horizon → no dead disc
    const altDeg = sun3.sunAltitude * _DEG;
    _dayF = df;                                                                           // publish for applyWorld's fog + material TOD
    // --- T-WARM-NOON --- weight that ramps in ONLY under a high, NON-golden sun (0 at night/dusk AND at
    //   golden hour, → 1 at true midday). dayFactor alone stays ~0.94 through golden hour, so gate it OUT
    //   with (1 − goldenFactor): golden hour is already warm (its own path) and must not be double-warmed.
    const hiSun = smooth(0.55, 1.0, df) * (1 - smooth(0.15, 0.55, gf)); _hiSun = hiSun;

    // RE-AIM the rig from the real sun (the four sinks the boot block used to write once) — one-directional, no readback
    sunDir.set(sun3.sunDir.x, sun3.sunDir.y, sun3.sunDir.z).normalize();
    sun.position.copy(sunDir).multiplyScalar(TARGET_SIZE * 3);                            // sun.target stays (0, SIZE*0.35, 0)
    skyU.sunPosition.value.copy(sunDir);
    fogDirU.uFogSunDir.value.copy(sunDir);

    // SUN: TOD base kelvin (2450 dawn → 5800 noon white) + season KOFF warmth; wider clamp so noon reads WHITE
    sun.color.copy(kelvin(MU.clamp(sun3.sunColorKelvin + cr24(KOFF, s) - 1050 * hiSun, 2200, 6200)));   // --- T-WARM-NOON --- warm the high-noon sun ~1050K (5800→~4750), so midday isn't a cold white
    sun.intensity = 78000 * LUX_SCALE * sun3.sunIntensity01 * lerp(1.0, 0.86, weather.haze) * T.sun;   // TOD gates the base → 0 at night
    sun.castShadow = sun3.aboveHorizon;                                                   // NIGHT: skip the 2048² shadow pass
    sun.shadow.radius = cr24(SHADOW, s) * 0.72;

    // FILL: hemi + env follow the day↔night envelope; WIDER per-phase clamps (noon can't clip, night can't crush)
    // --- T-GLOW --- moon-scattered SKYLIGHT: on a moonlit night the whole sky glows faintly, so even
    //   surfaces the moon never strikes (the west facade) rise just barely out of black — the eye's
    //   scotopic read, not the photometer's. Gated on moonVis → new-moon nights stay properly dark.
    hemi.intensity = MU.clamp((lerp(0.075, 0.17, df) + moonVis * 0.085) * lerp(0.9, 1.25, weather.haze * 0.6 + weather.snow * 0.4), 0.06, 0.26) * T.hemi;
    _hemiSky.setRGB(weather.skyTint.r, weather.skyTint.g, weather.skyTint.b, THREE.LinearSRGBColorSpace).lerp(_white.set('#c2ccd8'), 0.5)
      .lerp(_warmNoon, hiSun * 0.58);                                                     // --- T-WARM-NOON --- warm the midday sky-FILL (the cold-blue facade ambient was the main culprit)
    hemi.color.copy(_navySky).lerp(_hemiSky, df).lerp(_moonSky, moonVis * 0.5);           // day skylight · night deep navy · silver-blue moonlit-sky cast under a bright moon
    hemi.groundColor.copy(_nightGround).lerp(_dayGround, df);                             // day warm bounce · night dark
    scene.environmentIntensity = MU.clamp(lerp(0.05, 0.10, df) * lerp(0.82, 1.12, season.canopy * 0.4 + (1 - weather.haze) * 0.3), 0.045, 0.135) * T.env;
    // exposure compensates for scene brightness: bright noon controlled (no clip) · golden warm · night lifted to charcoal (emitters toneMapped=false → unaffected)
    const keyLevel = clamp01(sun3.sunIntensity01 * 0.82 + sun3.ambient01 * 0.20);
    renderer.toneMappingExposure = MU.clamp((0.52 + MU.clamp(cr24(EXPTRIM, s), -0.06, 0.06)) * lerp(1.42, 0.84, keyLevel) * lerp(1.0, 1.10, gf), 0.42, 0.80) * T.exp;
    grade.uniforms.uSaturation.value = lerp(1.20, 1.34, (cr24(CONTRAST, s) - 0.86) / 0.24);
    // --- T-WARM-NOON --- a small warm lift in the grade at high sun (R/G up, B down) → warm midtones without touching exposure or the haze
    grade.uniforms.uOffset.value.set(-0.006 + 0.017 * hiSun, -0.012 + 0.006 * hiSun, -0.020 - 0.008 * hiSun);
    // --- T-WARM-NOON --- warm the SHADOW split-tint at high sun (the cool shadow tint was blue-casting the ambient-lit
    //   west facade); at golden/night hiSun=0 → the warm-sun / cool-shadow split is fully preserved
    grade.uniforms.uShadowTint.value.setRGB(0.99 + 0.07 * hiSun, 1.01, 1.05 - 0.15 * hiSun);
    // --- T-GLOW --- NIGHT SKY: gradient dome replaces the flat navy void; stars + moon fade in over dusk (gated on nightF / moonVis)
    nightRig.position.copy(camera.position);                                              // sits at infinity — never parallaxes on scroll
    nightRig.visible = night01 > 0.02;
    skyDome.visible = !sun3.aboveHorizon;                                                 // the dome only replaces Preetham once the sun is down
    if (!sun3.aboveHorizon) { sky.visible = false; scene.background = null; skyDomeMat.uniforms.uNight.value = night01; }
    else { sky.visible = true; scene.background = null; }
    starMat.uniforms.uOpacity.value = night01 * 0.9 * lerp(1.0, 0.85, sun3.moonIllum);    // fade in over dusk; thin slightly under a bright moon
    if (!reduce && !frozen) starMat.uniforms.uTime.value = performance.now() * 0.001;     // twinkle (frozen under reduced-motion)
    _moonPos.copy(sun3.moonDir).normalize();                                              // real moon position (canonical basis, live from solar.js)
    moonMesh.position.copy(_moonPos).multiplyScalar(SKY_R); moonHalo.position.copy(moonMesh.position);
    const _swell = lerp(1.0, 1.35, sun3.moonIllum * smooth(35, 8, moonAltDeg));           // Mid-Autumn 'larger & lower' swell
    moonMesh.scale.setScalar(_swell); moonHalo.scale.setScalar(_moonBaseR * 6 * _swell);
    moonMat.opacity = moonVis; haloMat.opacity = moonVis * 0.28;                          // gated → no dead grey disc at new moon / daytime / below horizon
    moonLight.position.copy(_moonPos).multiplyScalar(TARGET_SIZE * 3);                    // cool fill from above → lands on tiles/pediment, NOT the warm sidewalk
    moonLight.intensity = 0.75 * moonVis;                                                 // --- T-GLOW --- perceptual (scotopic) level, not physical lux: moon-struck surfaces show a faint cool outline; the amber street still dominates (~4:1)

    // --- T-GLOW --- ONE shared interior-light colour, keyed to the SHOP'S HOURS (not the sun):
    //   lightest while open (09:00–21:00 Beijing, Duyichu's service hours), darker amber once closed —
    //   fades over the half-hour around opening/closing so the switch is lived-in, never a pop.
    const hBJ = sun3.hourBJ + sun3.minBJ / 60;
    const openF = smooth(8.5, 9.0, hBJ) * (1 - smooth(21.0, 21.5, hBJ));
    _tmpGlow.copy(_glowClosed).lerp(_glowOpen, openF);
    // bloom-energy guard: HUE carries open/closed; LUMA is pinned. The old code deepened the colour at
    // night, which silently kept the toneMapped:false cards under the bloom threshold — a bright warm
    // colour at full night intensity blows out without this cap (closed #d99150 luma ≈0.37 passes untouched;
    // the warm amber open #ffbe5c is deeper than the old pale yellow, so it keeps MORE energy under the cap).
    const _gLum = _tmpGlow.r * 0.2126 + _tmpGlow.g * 0.7152 + _tmpGlow.b * 0.0722;
    if (_gLum > 0.48) _tmpGlow.multiplyScalar(0.48 / _gLum);
    // GLASS (TOD): grey↔teal + env. --- T-GLOW --- layer a warm interior emissive + a night opacity dip so lit rooms read through
    if (glassMat) {
      glassMat.color.copy(_glassNight).lerp(_glassDay, df);
      glassMat.envMapIntensity = lerp(1.4, 0.6, df);
      glassMat.emissive.copy(_tmpGlow);   // shop-hours colour (open = lightest, closed = darker)
      glassMat.emissiveIntensity = (0.46 + 0.55 * night01) * (reduce ? 1 : 1 + Math.sin(performance.now() * 0.0031) * 0.045 + Math.sin(performance.now() * 0.0071) * 0.028);   // --- T-GLOW --- warmer + a whisper brighter (was 0.42+0.55); lights stay ON by day (sun outshines) → full at night. Two-rate breath = subtle candle-flicker.
      glassMat.opacity = lerp(0.92, 0.7, smooth(0.15, 0.7, night01));                       // slight day dip too, so the lit rooms read faintly through the glass
    }
    // --- T-GLOW --- glow-cards = lit ROOMS behind the windows; gated to (1−dayFactor)>0.15, per-window ±20% variation
    if (glowCards.length) {
      const glow = smooth(0.15, 0.55, night01);   // --- T-GLOW --- rooms stay lit by DAY too (dim floor; night total 0.9+1.3 = the tuned 2.2)
      for (let i = 0; i < glowCards.length; i++) { const c = glowCards[i]; c.visible = true;
        c.material.emissive.copy(_tmpGlow); c.material.emissiveIntensity = c.userData.baseGlow * (0.80 + glow * 1.05); }   // --- T-GLOW --- lit rooms (was 0.9+1.3): PULLED DOWN — these are toneMapped:false so they bloom at night, and the warm amber's high red channel blows the window centres white; keep them a soft backing so the panes hold amber, not white-hot
    }
    // --- T-GLOW --- window GLOW-HAZE: a soft warm halo billboard that spills PAST the frame into the night air (additive)
    if (glowHaze.length) {
      const glow = smooth(0.12, 0.55, night01);   // --- T-GLOW --- a whisper of halo survives daylight (0.08 floor; night total 0.08+0.32 = the tuned 0.40)
      for (let i = 0; i < glowHaze.length; i++) { const hz = glowHaze[i]; hz.visible = true;
        hz.material.opacity = hz.userData.baseGlow * (0.085 + glow * 0.34); hz.material.color.copy(_tmpGlow); }   // --- T-GLOW --- panes radiate warmth into the air a hair more (was 0.08+0.32); kept SOFT so it doesn't wash the facade; colour tracks the warm shop-hours amber
    }
    // --- T-GLOW --- the shopfront actually CASTS warm light onto the sidewalk (+ faint statue shadows) at night
    streetLight.intensity = smooth(0.15, 0.6, night01) * 12.5 * lerp(0.85, 1.0, 1 - weather.haze);   // --- T-GLOW --- lift the warm sidewalk pool a little (was 11.5) so the shop reads like it's spilling out to greet you
    streetLight.color.copy(_tmpGlow);   // the sidewalk spill IS the shop's light → same warm shop-hours amber (overrides the resting 0xffab52)
    streetLight.castShadow = night01 > 0.25;          // shadow pass only once the shop is lit (sun's is off by then)
    // GILT sign: metallic reflection FIRES at golden hour (envMap→1.6); a warm emissive glows at night (the sole bloom star)
    if (giltMat) { giltMat.envMapIntensity = lerp(0.9, 1.6, gf); giltMat.emissiveIntensity = (1 - df) * 1.05; }   // --- T-GLOW --- was 2.4 → too bright/fluorescent at night; aged gold glows softly

    // EMITTERS: lanterns ignite at dusk, full at night (0.10 pre-warm by day, below the bloom threshold)
    const nowS = performance.now() * 0.001, ignite = 0.04 + 1.10 * (1 - df);             // ×baseEmissive 2.6 → ~0.10 day … ~2.96 night
    for (let i = 0; i < flameMats.length; i++) { const m = flameMats[i];
      const flick = reduce ? 1 : 1 + Math.sin(nowS * 11 + i) * 0.04 + Math.sin(nowS * 27 + i * 2) * 0.025;
      m.emissiveIntensity = (m.userData.baseEmissive || 1.0) * ignite * flick;
    }
    // BLOOM: night-gated strength; threshold stays HIGH so daylit surfaces NEVER bloom — only toneMapped emitters
    bloom.strength = lerp(0.10, 0.85, 1 - df);

    // directional atmosphere: warm sun-side halo by day → cool/off at night
    fogDirU.uFogSunCol.value.copy(sun.color).lerp(_fogWarm, 0.5).lerp(_coolFog, 1 - df);
    // forward-scatter halo: gentle, and CUT when the sun is very low so a low in-view sun doesn't white out the frame
    fogDirU.uFogSunAmt.value = lerp(0.05, 0.16, df) * lerp(0.8, 1.0, 1 - weather.haze) * smooth(1, 16, altDeg);   // --- T-FOG-DOWN --- halve the daytime forward-scatter veil (0.30→0.16) that flattened the noon facade

    // IBL RE-BAKE: Δelev-gated + wall-clock throttled + SKIPPED at night → only a handful of bakes/hour
    const pnow = performance.now();
    if (sun3.aboveHorizon && Math.abs(altDeg - lastEnvElev) > 2.5 && (pnow - _lastEnvBakeT) > 8000) {
      refreshEnv(); lastEnvElev = altDeg; _lastEnvBakeT = pnow;
    }
  }
  // --- /TOD ---

  // WORLD SINK — reads season+weather, writes particles/ground/materials/fog; never feeds back.
  function applyWorld(season, weather, dt) {
    // atmosphere: fog straight from weather values (no readback off scene.fog)
    // --- TOD --- fog tracks the day↔night sky: warm golden horizon by day → cool navy at night (reads _dayF from applyLighting)
    scene.fog.density = MU.clamp(weather.fogDensity, 0.003, 0.006);   // --- T-FOG-DOWN --- pull the ceiling hard (0.012→0.006): noon read murky + winter white-out (fog-only, no snow mesh on L1); dark brick must read intentional
    scene.fog.color.setRGB(weather.fogColor.r, weather.fogColor.g, weather.fogColor.b, THREE.LinearSRGBColorSpace).lerp(_fogWarm, 0.28 * _dayF + 0.34 * _hiSun).lerp(_navySky, (1 - _dayF) * 0.7);   // --- T-WARM-NOON --- warm the HAZE at high sun (colour only; density unchanged → 夏至 haze preserved)
    // --- /TOD ---
    // vegetation + ground covers (phenology ← season · precipitation ← weather)
    leaves.material.opacity     = season.leafFall * 0.9;
    snow.material.opacity       = weather.snow * 0.15;   // --- T-SNOW-DEPTH --- falling snow de-emphasized to a whisper: the hero is the ACCUMULATED depth, not snowfall
    fluff.material.opacity      = season.blossom * 0.35 + clamp01(season.canopy - 0.85) * 0.15;   // 柳絮 + faint summer drift
    blossomPts.material.opacity = season.blossom * 0.85;
    leafGround.material.opacity = season.litter * 0.9;
    snowGround.material.opacity = weather.snow * 0.96;
    snowGround.position.y = 0.02 + weather.snow * 0.12;   // runtime flat ground cover (kept; the removed shader was the roof/ledge VOLUME, now L2)
    // --- T-SNOW-FADE --- L2's baked snow VOLUME meshes: lit by the rig, faded by season (≈0 summer → full winter).
    //   No-op until the snow GLB lands (snowMeshes empty). Per-mesh set is cheap and material-share safe.
    _snowNow = weather.snow;
    for (let i = 0; i < snowMeshes.length; i++) snowMeshes[i].material.opacity = weather.snow;
    leafGround.material.roughness = lerp(1.0, 0.6, weather.wetness);                       // wet-litter sheen
    groundBase.material.color.copy(_dryEarth).lerp(_summerGreen, season.canopy);          // dry↔green ground
    // subtle building wetness (form/legibility unchanged; ≤0.22 rough / ≤12% darken)
    for (const m of pbrMats) {
      const r0 = m.userData.r0 ?? (m.userData.r0 = m.roughness);
      m.roughness = MU.clamp(r0 - weather.wetness * 0.22, 0.08, 1.0);
      const c0 = m.userData.c0 ?? (m.userData.c0 = m.color.clone());
      m.color.copy(c0).multiplyScalar(lerp(1.0, 0.88, weather.wetness));
    }
    // fall stepping (rate scales with amount → sparse↔dense, not just opacity)
    function stepFall(p, vy, swayX) { if (p.material.opacity < 0.01) return; const a = p.geometry.attributes.position, arr = a.array, sp = p.userData.spd;
      for (let i = 0; i < arr.length / 3; i++) { arr[i*3+1] -= vy*sp[i*2]*dt; arr[i*3] += Math.sin(performance.now()*0.001*0.8+sp[i*2+1])*swayX*dt; if (arr[i*3+1] < 0.05) { arr[i*3+1]=TARGET_SIZE*1.4; arr[i*3]=(Math.random()-0.5)*FOOT*2.3; arr[i*3+2]=(Math.random()-0.5)*FOOT*2.3; } } a.needsUpdate = true; }
    if (!reduce && !frozen) {
      const lr = 0.4 + season.leafFall * 0.9, pr = 0.5 + season.blossom * 0.6, sr = 0.6 + weather.snow * 0.8;
      stepFall(leaves, 1.1 * lr, 0.5); stepFall(snow, 1.6 * sr, 0.25); stepFall(fluff, 0.6, 0.6); stepFall(blossomPts, 0.7 * pr, 0.65);
      stepShed(dt, weather.snow);   // --- snow --- roof shedding (motion → off in reduced-motion, like the falls)
    }
  }

  // --- T-SNOW-RIP ---  The runtime GEOMETRY-AWARE SNOW shader (vertex push / uSnowDepth + snow coverage)
  //   is REMOVED — snow VOLUME is now L2's baked mesh. What survives here is ONLY the DIRECTIONAL-FOG
  //   atmosphere (warm haze on sun-facing surfaces + forward-scatter halo), which is NOT snow but needs
  //   the world-space varyings. This is a cheap fragment-only tint (no vertex work, no derivatives).
  function applyFogShader(m) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uFogSunDir = fogDirU.uFogSunDir; sh.uniforms.uFogSunCol = fogDirU.uFogSunCol;
      sh.uniforms.uFogSunPow = fogDirU.uFogSunPow; sh.uniforms.uFogSunAmt = fogDirU.uFogSunAmt;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWNrm; varying vec3 vWPos;')
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  vWNrm = normalize(mat3(modelMatrix) * objectNormal);')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vWPos = (modelMatrix * vec4(transformed,1.0)).xyz;');   // no displacement — plain world position
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWNrm; varying vec3 vWPos; uniform vec3 uFogSunDir; uniform vec3 uFogSunCol; uniform float uFogSunPow; uniform float uFogSunAmt;')
        // DIRECTIONAL fog: warm the haze on SUN-FACING surfaces (vWNrm·sun) + a forward-scatter halo when
        // looking toward the (frontal) sun; base tone on the shadow side → sun-side/shadow-side atmosphere.
        // Gated by fogFactor, so near-facade air stays clear and the read builds with distance.
        .replace('#include <fog_fragment>', '#ifdef USE_FOG\n  float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );\n  vec3 _vdir = normalize(vWPos - cameraPosition);\n  float _nSun = clamp(dot(normalize(vWNrm), uFogSunDir), 0.0, 1.0);\n  float _vSun = pow(clamp(dot(_vdir, uFogSunDir), 0.0, 1.0), uFogSunPow);\n  float _warm = clamp(_nSun*0.7 + _vSun*0.5, 0.0, 1.0) * uFogSunAmt;\n  vec3 _fogC = mix(fogColor, uFogSunCol, _warm);\n  gl_FragColor.rgb = mix(gl_FragColor.rgb, _fogC, fogFactor);\n#endif');
    };
    m.needsUpdate = true;
  }
  // --- /T-SNOW-RIP ---

  // ── load the relightable PBR model ──
  gltf.load(MODEL_URL, (g) => {
    model = g.scene;
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3(); box.getSize(size);
    const center = new THREE.Vector3(); box.getCenter(center);
    const s = TARGET_SIZE / Math.max(size.x, size.y, size.z);
    model.scale.setScalar(s);
    model.position.set(-center.x * s, -box.min.y * s, -center.z * s);

    model.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true;
      const m = o.material;
      const name = ((m && m.name) || o.name || '').toLowerCase();
      const isGlass = /glass/.test(name);
      const isEmit = /^em_|glow|lantern|lamp|flame|sign|deng|灯/.test(name);
      const isSnowMesh = /(^|[^a-z])snow/.test(name);   // --- T-SNOW-FADE --- L2's baked volumetric snow mesh (by material name)
      if (isSnowMesh) {
        // --- T-SNOW-FADE --- baked snow VOLUME from L2: lit by the scene rig (no shader, no displacement),
        //   just faded by season — transparent, opacity driven from weather.snow each frame in applyWorld.
        //   No-ops until the snow GLB lands (snowMeshes stays empty). Kept OUT of pbrMats (no fog shader).
        m.transparent = true; m.depthWrite = true; m.opacity = 0;   // start invisible (summer)
        o.castShadow = false; o.receiveShadow = true;
        snowMeshes.push(o);
      } else if (isGlass) {
        // --- TOD --- opaque tinted glazing (NOT transmission): smudgy neutral grey #565d5e by day → teal-charcoal #26323f
        //   by night (applyLighting drives colour/env). Reflects scene.environment; roughness floored so it never mirrors.
        if (!glassMat) {
          glassMat = new THREE.MeshStandardMaterial({
            name: 'glass', color: new THREE.Color('#565d5e'), metalness: 0.0, roughness: 0.16,
            envMapIntensity: 0.9, side: THREE.DoubleSide,
            transparent: true, opacity: 1.0,   // --- T-GLOW --- opacity dips at night so the interior glow-cards read as lit rooms
          });
          glassMat.emissive = new THREE.Color('#e8b46a');   // --- T-GLOW --- warm interior amber, intensity driven by applyLighting
          glassMat.userData.glass = true;
        }
        o.material = glassMat; o.castShadow = false;
        if (glassMats.indexOf(glassMat) < 0) glassMats.push(glassMat);
        glassMeshes.push(o);   // --- T-GLOW --- collect the panes → build a glow-card behind each
      } else if (isEmit) {
        // the model's 6 red lanterns → deep-red silk, solid by day, warm inner glow that ignites at night
        m.toneMapped = false;
        m.emissive = new THREE.Color('#e8643b');    // warm lantern glow (~2200K)
        if (m.color) m.color.set('#b7202a');        // --- TOD --- deep-red silk (the ONLY true saturated red; unlit fabric by day)
        m.emissiveIntensity = 0;                     // driven by applyLighting (0.10 pre-warm day → full night)
        if ('envMapIntensity' in m) m.envMapIntensity = 0;
        m.userData.bloom = true; m.userData.baseEmissive = 2.6;
        o.castShadow = false;
        if (flameMats.indexOf(m) < 0) flameMats.push(m);
        lanternObjs.push(o);
      } else {
        // --- TOD --- building PBR: photo-faithful palette by material name + geometry-aware snow
        const ov = MAT_OVERRIDE[name.replace(/\.\d+$/, '')];
        if (ov) { if (m.color) m.color.set(ov.hex); if (ov.rough != null) m.roughness = ov.rough; if (ov.metal != null) m.metalness = ov.metal; m.envMapIntensity = ov.env; }
        else m.envMapIntensity = 0.6;
        if (name.replace(/\.\d+$/, '') === 'gilt') { giltMat = m; m.emissive = new THREE.Color('#b57e34'); m.emissiveIntensity = 0; }   // --- T-GLOW --- deeper aged gold (less fluorescent yellow); night glow driven by applyLighting
        applyFogShader(m); pbrMats.push(m);   // --- T-SNOW-RIP --- directional-fog atmosphere only (snow shader removed)
        // --- T-ZFIX --- the grey brick (bld_brick) is COPLANAR with the cream stone-render (bld_render) at the
        //   neoclassical pediment / oculus / columns → depth-fighting flicker. Push the brick (the BACK layer)
        //   behind in the depth test so the render always wins. Runtime only; L2's #6 facade pass cleans the source.
        if (/^bld_brick/.test(name)) { m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1; }
        // --- /T-ZFIX ---
      }
    });

    scene.add(model);
    model.updateWorldMatrix(true, true);
    buildGlowCards();          // --- T-GLOW --- warm "lit room" cards behind each window pane
    buildAtmosphere(scene, steamPts);
    // sign + lanterns now live in the model (carved 都一处 plaque relief + 6 lanterns) — no runtime sign
    refreshEnv();              // initial IBL bake
    window.__sceneReady = true;
    hideLoader();
    if (hint) hint.classList.remove('gone');
    startFilm();               // --- T10 --- the facade is up → roll the exterior film (BOOT→FILM_EXT)
  },
  (ev) => { if (!ev.lengthComputable) return; const pct = Math.round((ev.loaded / ev.total) * 100);
    const f = document.getElementById('scl-fill'); const p = document.getElementById('scl-pct'); if (f) f.style.width = pct + '%'; if (p) p.textContent = pct + '%'; },
  (err) => { window.__scError = String(err); console.error('[scene] GLB load failed:', err); showFallback(); });

  // ── camera PATH (scroll = position) + LOOK (drag = orientation) ──
  const F = TARGET_SIZE / 8;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);   // path authored in real (normalized-scene) units, facade −X
  // --- T7 camera ---  exterior scroll-cam choreography over the −X facade.
  //   8 stations, each PINNED to a scroll fraction (stationT) so a chapter frames
  //   EXACTLY at its scroll position; FOV eases per station (tilt-shift wide → walk).
  //   Exterior owns scroll t∈[0, SEAM]; the interior (T9) owns [SEAM, 1].
  //   Arc: 門臉 establishing → approach → 柱廊 columns (out +Z) → 露臺 balcony (back −Z)
  //        → descend → 燈火 glow → threshold (poised at the door for the T9 push-inside).
  const SEAM = 0.85;
  const posPts = [
    V(-6.20, 3.00, -1.12),   // 0 門臉 establishing — 3/4, nudged ~2.5° more face-on (was z −1.40) // --- camera ---
    V(-5.00, 2.55,  0.72),   // 1 approach — dolly-in bridge, nudged ~2.5° more face-on (was z 0.55) // --- camera ---
    V(-3.05, 2.40,  1.80),   // 2 柱廊 columns — arrival at the neoclassical wing (high +Z)
    V(-3.95, 2.05,  1.35),   // 3 transition — lateral slide back across the facade
    V(-3.55, 1.85,  0.60),   // 4 露臺 balcony — the cream wing's lattice railing under the eave
    V(-3.18, 1.45,  0.92),   // 5 descend — glide down toward the entrance
    V(-2.75, 1.05,  1.12),   // 6 燈火 glow — intimate on sign + six lanterns + door
    V(-2.25, 0.85,  1.12),   // 7 threshold — poised at the door, facing +X (T9 pushes inside)
  ];
  const lookPts = [
    V(-1.05, 1.40, 1.32),   // 0 facade plane; whole building fits with margin (pitch ≈ −15°)
    V(-1.12, 1.80, 1.35),   // 1 rides the signboard / upper-storey band, on-plane
    V(-1.12, 2.12, 2.00),   // 2 cornice under the pediment — column height reads, no sky void
    V(-1.10, 1.72, 1.45),   // 3 mid-height; eave + balcony ease into frame
    V(-1.10, 1.55, 1.05),   // 4 balcony railing band
    V(-1.12, 1.12, 1.13),   // 5 drop below the railing toward the sign
    V(-1.15, 0.90, 1.13),   // 6 plaque + lanterns + door, centered and warm
    V(-1.10, 0.60, 1.12),   // 7 the door itself (≈ −1.1, 0.45, 1.11) — interior handoff target
  ];
  // scroll fraction each station is framed at (門臉 .00 · 柱廊 .28 · 露臺 .55 · 燈火 .79 · threshold .85)
  const stationT = [0.00, 0.12, 0.28, 0.41, 0.55, 0.68, 0.79, SEAM];
  const fovPts   = [38,   40,   45,   43,   44,   42,   40,   45];   // deg: tilt-shift wides → open for columns/entry
  // centripetal → no overshoot/cusps at the Z reversals (columns out at #2, balcony back at #4)
  const posCurve  = new THREE.CatmullRomCurve3(posPts,  false, 'centripetal');
  const lookCurve = new THREE.CatmullRomCurve3(lookPts, false, 'centripetal');
  // interior (T9) fills these to own scroll t∈[SEAM,1]; until then the camera holds at the threshold.
  let interiorPosCurve = null, interiorLookCurve = null, interiorFovAt = null;
  let _enteredInterior = false;   // --- T9 interior --- one-shot seam guard (t ≥ SEAM → hand the canvas to the interior)
  // scroll-t → curve param u∈[0,1] via the piecewise station map (each station lands on its scroll fraction)
  function stationU(t) {
    const seg = stationT.length - 1, tt = MU.clamp(t, stationT[0], stationT[seg]);
    let i = 0; while (i < seg && tt > stationT[i + 1]) i++;
    const f = (tt - stationT[i]) / ((stationT[i + 1] - stationT[i]) || 1);
    return (i + f) / seg;
  }
  function stationScalar(arr, t) {   // piecewise-linear scalar (fov) over the same stations
    const seg = stationT.length - 1, tt = MU.clamp(t, stationT[0], stationT[seg]);
    let i = 0; while (i < seg && tt > stationT[i + 1]) i++;
    const f = (tt - stationT[i]) / ((stationT[i + 1] - stationT[i]) || 1);
    return lerp(arr[i], arr[i + 1], f);
  }
  // --- /T7 ---

  let lenis = null, lenisRaf = 0;
  if (!reduce) {
    lenis = new Lenis({ duration: 1.2, smoothWheel: true });
    const raf = (t) => { lenis.raf(t); if (lenisRaf) lenisRaf = requestAnimationFrame(raf); };
    lenisRaf = requestAnimationFrame(raf);
  }
  const docT = () => { const max = document.documentElement.scrollHeight - innerHeight; return max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0; };

  const look = { yaw: 0, pitch: 0, tyaw: 0, tpitch: 0, dragging: false, px: 0, py: 0 };
  let reqRender = () => {};
  const YAW_MAX = 1.2, PITCH_MAX = 0.6;
  function onDown(e) { look.dragging = true; look.px = e.clientX; look.py = e.clientY; document.body.classList.add('is-looking'); if (hint) hint.classList.add('gone'); }
  function onMove(e) { if (!look.dragging) return; const k = 0.0042;
    look.tyaw = THREE.MathUtils.clamp(look.tyaw - (e.clientX - look.px) * k, -YAW_MAX, YAW_MAX);
    look.tpitch = THREE.MathUtils.clamp(look.tpitch - (e.clientY - look.py) * k, -PITCH_MAX, PITCH_MAX);
    look.px = e.clientX; look.py = e.clientY; if (frozen) reqRender(); }
  function onUp() { look.dragging = false; document.body.classList.remove('is-looking'); }
  canvas.addEventListener('pointerdown', onDown); addEventListener('pointermove', onMove); addEventListener('pointerup', onUp); addEventListener('pointercancel', onUp);

  // ── post ── Render → Bloom(selective via threshold) → Grade → Output(ACES) ──
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(DPR);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.35, 0.5, 0.9);
  composer.addPass(bloom);
  const grade = new ShaderPass(GradeShader);
  composer.addPass(grade);
  const outputPass = new OutputPass(); composer.addPass(outputPass);   // --- T9 interior --- keep the ref for disposal

  function onResize() {   // --- T9 interior --- named so teardownExterior can remove it
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight, false); composer.setSize(innerWidth, innerHeight);
    bloom.setSize(innerWidth / 2, innerHeight / 2); if (frozen) reqRender();
  }
  addEventListener('resize', onResize);

  // overlay chrome
  const title = document.getElementById('sc-title');
  const caps = [...document.querySelectorAll('.cap')];
  const railBtns = [...document.querySelectorAll('.rail button')];
  var hint = document.getElementById('hint');
  // --- T10 --- rail = CHAPTER JUMPS on the film clock (was scrollTo): each button seeks its beat. `player`
  //   is defined just below; the click closure runs long after boot, so the reference is always initialised.
  const RAIL_BEATS = ['E1', 'E2', 'E3', 'E4'];
  railBtns.forEach((b, i) => b.addEventListener('click', () => { if (!_enteredInterior) player.seekChapter(RAIL_BEATS[i] || 'E1'); }));
  // scroll no longer drives the camera or the seam (the film clock does) — kept as a defined no-op so the
  //   teardown's removeEventListener('scroll', onScroll) stays valid; chrome is driven by player.on('beat:enter').
  function onScroll() {}
  addEventListener('scroll', onScroll, { passive: true });

  // ── frame loop ──
  const _p = new THREE.Vector3(), _l = new THREE.Vector3(), _m = new THREE.Matrix4();
  const UP = new THREE.Vector3(0, 1, 0);
  const baseQ = new THREE.Quaternion(), offQ = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
  let raf = 0, t0 = performance.now(), lastNow = performance.now();
  let camLock = null;   // debug: lock a fixed pose while finding the framing

  // ════════ T10 EXTERIOR FILM ACT ════════
  // --- T10 exterior film ---  a TIMED facade film on the SHARED cinema player, handed CONTINUOUSLY across the
  //   seam into the interior (which continues the SAME film in FILM_INT). The exterior camera is no longer
  //   scroll-scrubbed: the tuned T7 rail (posCurve/lookCurve/fovPts) is driven by the film CLOCK, not scroll.
  const extLife = createCameraLife();
  const player  = createPlayer();
  const machine = createMachine({ initial: 'BOOT' });
  // EXTERIOR beats (host 'ext') = SPANS over the T7 rail in scroll-fraction space [t0,t1], so the framing
  //   dialed in T7 is preserved byte-for-byte — only the driver changes. arc: establishing → golden-hour rake
  //   (hero) → balcony descend → approach the warm glow → arrive at the door (SEAM, fov 45 = interior START_FOV).
  // Spans END on a HERO station so the DWELL holds on it (travel PASSES THROUGH the between stations):
  //   E1→st1 establishing-settle · E2→st2 columns (HERO) · E3→st4 balcony · E4→st6 glow · E5→st7 door.
  const EXT_BEATS = [
    mkBeat({ id: 'E1', host: 'ext', act: 'ext', span: { t0: 0.00, t1: 0.12 }, travel: 6.0, dwell: { hold: 2.5, pushIn: 0.03 } }), // 門臉 establishing wide → settle
    mkBeat({ id: 'E2', host: 'ext', act: 'ext', span: { t0: 0.12, t1: 0.28 }, travel: 6.0, dwell: { hold: 3.5, pushIn: 0.05 } }), // 柱廊 golden-hour rake UP to the columns/pediment (HERO)
    mkBeat({ id: 'E3', host: 'ext', act: 'ext', span: { t0: 0.28, t1: 0.55 }, travel: 7.0, dwell: { hold: 2.0, pushIn: 0.02 } }), // 露臺 slide across → the cream-wing balcony
    mkBeat({ id: 'E4', host: 'ext', act: 'ext', span: { t0: 0.55, t1: 0.79 }, travel: 7.0, dwell: { hold: 3.0, pushIn: 0.04 } }), // 燈火 descend to the warm glowing shopfront
    mkBeat({ id: 'E5', host: 'ext', act: 'ext', span: { t0: 0.79, t1: SEAM }, travel: 4.0, dwell: { hold: 1.0 } }),                // arrive at the door (fov 45) → seam
  ];
  // EXTERIOR host ADAPTER — one player snapshot → T7 rail pose (reuse stationU/posCurve/lookCurve/
  //   stationScalar at the beat's scroll-fraction t), then the shared camera-life (lag/breath/dwell push-in).
  function extAdapter(snap) {
    const sp = snap.beat.span, t = sp.t0 + (sp.t1 - sp.t0) * snap.p;
    const u = stationU(Math.min(t, SEAM));
    posCurve.getPoint(u, _p); lookCurve.getPoint(u, _l);
    const fov = stationScalar(fovPts, Math.min(t, SEAM));
    if (Math.abs(camera.fov - fov) > 0.02) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.position.copy(_p);
    _m.lookAt(_p, _l, UP); camera.quaternion.setFromRotationMatrix(_m);   // base pose; life layers lag/breath/push-in
    extLife(camera, player.now, snap.dwellAmt, reduce, snap.gazeAnchor, snap.gazeAmt, snap.fovBias);
  }
  player.register('ext', EXT_BEATS, extAdapter);
  player.setReduce(reduce);
  const EXT_DUR = player.duration;         // total exterior-film seconds (interior beats append AFTER this at the seam)

  // film-clock gating: pause (Space / machine substate) and the verification freeze HOLD the clock; reduce FAST-FORWARDS.
  let _filmPlaying = false, _filmStarted = false;
  const FF_REDUCE = 4;                      // reduced-motion fast-forward: N clamped(0.05) steps/frame ≈ 12× (≈42s → ~3.5s)
  function driveFilm(dt) {
    if (_enteredInterior) return;           // after the seam the INTERIOR owns the loop (exterior is torn down)
    if (!_filmPlaying || frozen || machine.paused) return;   // held → camera stays on the last-applied snapshot
    if (reduce) { for (let k = 0; k < FF_REDUCE; k++) player.update(0.05); }
    else player.update(dt);
  }
  function startFilm() {                    // called once the model is up (facade present)
    if (_filmStarted) return; _filmStarted = true;
    _filmPlaying = true; player.play();     // emits film:start/season:lock (no boot listeners) → clock runs
    if (machine.is('BOOT')) machine.to('FILM_EXT');
  }
  // SEAM — fire ONCE when the exterior film reaches its end (now === EXT_DUR): the camera has arrived at the
  //   door and the clock has stopped, so registering the interior beats never lands `now` inside an ext beat.
  let filmEndedOff = player.on('film:ended', () => enterInterior());

  // CHROME driven by the FILM (not scroll): title on the establishing beat, caps + rail track the current beat.
  const CAP_OF = { E1: 0, E2: 1, E3: 2, E4: 3, E5: 3 };
  player.on('beat:enter', ({ id }) => {
    const ci = CAP_OF[id]; if (ci == null) return;
    if (title) title.classList.toggle('gone', id !== 'E1');   // the title holds on the establishing beat, then fades
    if (hint) hint.classList.toggle('gone', id !== 'E1');     // "step inside" hint shows during establishing, fades after
    caps.forEach((c, i) => c.classList.toggle('in', i === ci));
    railBtns.forEach((b, i) => { const on = i === ci; b.classList.toggle('active', on); b.setAttribute('aria-current', on ? 'true' : 'false'); });
  });
  player.seek(0);                          // NOW paint the establishing frame (E1) + its chrome (handler is wired above)

  // the tall scroll-spacer drove the old scroll-cam; the film clock drives the camera now → retire it so the page doesn't dead-scroll
  { const sp = document.querySelector('.scroll-spacer'); if (sp) sp.style.display = 'none'; }
  // AFFORDANCES — skip/enter + Space-pause + rail = chapter jumps (seekChapter, not scroll)
  const skipBtn = document.getElementById('sc-skip');
  if (skipBtn) skipBtn.addEventListener('click', () => enterInterior());
  function onFilmKey(e) {
    if (e.key === 'Enter' || e.key === 'Escape') { enterInterior(); }
    else if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); machine.paused ? machine.resume() : machine.pause(); }
    else return;
  }
  addEventListener('keydown', onFilmKey);

  // ════════ interior END-CARD + film SKIP (int-walk) ════════
  // The film continues on the SHARED machine past the seam (…→FILM_INT→FILM_END→TOUR). Nothing surfaced a
  // way INTO the walk (the tour never started — the visitor was stranded on the last frame) or a way to
  // skip the interior film. These two controls, gated on the shared machine's state, drive the interior's
  // own entry points on window.__interior: skipFilm() (FILM_INT→TOUR, in place) and explore() (FILM_END→TOUR).
  const INT_CTA_CSS = `
  #sc-int-cta{position:fixed;inset:0;z-index:95;pointer-events:none;}
  .sc-int-skip{position:fixed;top:max(20px,env(safe-area-inset-top,20px));right:max(20px,env(safe-area-inset-right,20px));
    display:none;align-items:center;gap:.7em;padding:9px 16px;pointer-events:auto;cursor:pointer;
    background:rgba(15,10,6,.82);border:1px solid rgba(212,175,55,.24);border-radius:2px;color:#efe6d2;
    font-family:'Noto Serif SC','Songti SC',serif;font-size:13px;letter-spacing:.12em;
    -webkit-tap-highlight-color:transparent;transition:opacity .3s ease,border-color .3s ease;}
  #sc-int-cta.skip-on .sc-int-skip{display:inline-flex;}
  .sc-int-skip:hover{border-color:rgba(212,175,55,.5);}
  .sc-int-skip .sc-int-k{opacity:.55;font-size:11px;letter-spacing:.16em;text-transform:uppercase;
    font-family:'Space Grotesk',system-ui,sans-serif;}
  .sc-int-end{position:fixed;left:50%;bottom:max(11vh,84px);transform:translateX(-50%) translateY(8px);
    display:none;flex-direction:column;align-items:center;gap:15px;pointer-events:none;
    opacity:0;transition:opacity .8s ease,transform .8s ease;}
  #sc-int-cta.end-on .sc-int-end{display:flex;opacity:1;transform:translateX(-50%) translateY(0);}
  .sc-int-lede{margin:0;color:#cbb892;font-family:'Noto Serif SC','Songti SC',serif;font-size:12px;letter-spacing:.42em;opacity:.82;}
  .sc-int-explore{pointer-events:auto;cursor:pointer;padding:15px 40px;
    background:rgba(15,10,6,.78);border:1px solid rgba(212,175,55,.45);border-radius:2px;color:#f3ead2;
    font-family:'Noto Serif SC','Songti SC',serif;font-size:17px;letter-spacing:.28em;
    -webkit-tap-highlight-color:transparent;transition:border-color .35s ease,background .35s ease,box-shadow .35s ease;}
  .sc-int-explore:hover,.sc-int-explore:focus-visible{border-color:rgba(212,175,55,.85);
    background:rgba(28,19,10,.9);box-shadow:0 0 26px rgba(212,175,55,.18);outline:none;}
  .sc-int-explore .sc-int-en{opacity:.55;font-size:12px;letter-spacing:.22em;text-transform:uppercase;
    font-family:'Space Grotesk',system-ui,sans-serif;margin-left:.55em;}
  @media (prefers-reduced-motion: reduce){.sc-int-end,.sc-int-skip,.sc-int-explore{transition:none;}}`;
  let intCta = null;
  function buildIntCta() {
    const style = document.createElement('style'); style.textContent = INT_CTA_CSS; document.head.appendChild(style);
    const wrap = document.createElement('div'); wrap.id = 'sc-int-cta';
    wrap.innerHTML =
      '<button type="button" class="sc-int-skip" aria-label="跳過影片 · Skip the film">' +
        '<span lang="zh-Hant">跳過影片</span><span class="sc-int-k">Skip</span></button>' +
      '<div class="sc-int-end" role="group" aria-label="導覽">' +
        '<p class="sc-int-lede" lang="zh-Hant">影片結束</p>' +
        '<button type="button" class="sc-int-explore" lang="zh-Hant">進入導覽<span class="sc-int-en">Explore</span></button>' +
      '</div>';
    const locale = document.documentElement.lang.split('-')[0];
    const [skip, end, explore] = ({
      zh:['跳过','影片结束','进入导览'],ja:['スキップ','上映終了','見学する'],ko:['건너뛰기','영상 종료','둘러보기'],
      fr:['Passer','Fin du film','Explorer'],de:['Überspringen','Filmende','Erkunden'],
      es:['Saltar','Fin del vídeo','Explorar'],ru:['Пропустить','Конец фильма','Осмотреть']
    })[locale] || ['Skip','End of film','Explore'];
    const skipButton = wrap.querySelector('.sc-int-skip'), exploreButton = wrap.querySelector('.sc-int-explore');
    skipButton.setAttribute('aria-label',skip);
    wrap.querySelector('.sc-int-end').setAttribute('aria-label',explore);
    for (const [selector,text] of [['.sc-int-k',skip],['.sc-int-lede',end],['.sc-int-en',explore]]) {
      const el = wrap.querySelector(selector); el.lang = locale; el.textContent = text;
    }
    if (locale === 'zh') {
      skipButton.textContent = '跳过影片'; exploreButton.textContent = explore; exploreButton.lang = locale;
    }
    document.body.appendChild(wrap);
    wrap.querySelector('.sc-int-skip').addEventListener('click', () => { if (window.__interior) window.__interior.skipFilm(); });
    wrap.querySelector('.sc-int-explore').addEventListener('click', () => { if (window.__interior) window.__interior.explore(); });
    intCta = { wrap, explore: wrap.querySelector('.sc-int-explore') };
  }
  machine.on('change', ({ to }) => {
    if ((to === 'FILM_INT' || to === 'FILM_END') && !intCta) buildIntCta();   // lazy — only once the interior is reachable
    if (!intCta) return;
    intCta.wrap.classList.toggle('skip-on', to === 'FILM_INT');               // film playing → offer the skip
    intCta.wrap.classList.toggle('end-on', to === 'FILM_END');                // film ended  → offer the walk
    if (to === 'FILM_END') { try { intCta.explore.focus(); } catch (e) {} }   // land focus on the CTA (a11y)
  });

  function applyCamera(t, time) {
    if (camLock) { camera.position.copy(camLock.p); _m.lookAt(camLock.p, camLock.l, UP); baseQ.setFromRotationMatrix(_m); camera.quaternion.copy(baseQ); return; }
    // --- T7 camera ---  scroll-t → position/look/fov via the station map; [SEAM,1] = interior (T9) or a threshold hold
    let _fov;
    if (t <= SEAM || !interiorPosCurve) {
      const u = stationU(Math.min(t, SEAM));
      posCurve.getPoint(u, _p); lookCurve.getPoint(u, _l);
      _fov = stationScalar(fovPts, Math.min(t, SEAM));
    } else {
      const it = (t - SEAM) / (1 - SEAM);
      interiorPosCurve.getPoint(it, _p); interiorLookCurve.getPoint(it, _l);
      _fov = interiorFovAt ? interiorFovAt(it) : fovPts[fovPts.length - 1];
    }
    if (Math.abs(camera.fov - _fov) > 0.02) { camera.fov = _fov; camera.updateProjectionMatrix(); }
    // --- /T7 ---
    if (!reduce && !frozen) { _p.x += Math.sin(time * 0.5) * 0.05 * F; _p.y += Math.sin(time * 0.73) * 0.04 * F; }
    camera.position.copy(_p);
    _m.lookAt(_p, _l, UP); baseQ.setFromRotationMatrix(_m);
    look.yaw += (look.tyaw - look.yaw) * 0.08; look.pitch += (look.tpitch - look.pitch) * 0.08;
    if (!look.dragging) { look.tyaw *= 0.992; look.tpitch *= 0.992; }
    _e.set(look.pitch, look.yaw, 0); offQ.setFromEuler(_e); camera.quaternion.copy(baseQ).multiply(offQ);
  }
  function frame(now) {
    const time = (now - t0) / 1000; const dt = Math.min((now - lastNow) / 1000, 0.05); lastNow = now;
    driveFilm(dt);               // --- T10 --- the film CLOCK drives the camera (was scroll → applyCamera); adapter sets the pose
    if (!reduce && !frozen) { for (let i = 0; i < lanternObjs.length; i++) { const o = lanternObjs[i]; if (o.userData.rest === undefined) o.userData.rest = o.rotation.z; o.rotation.z = o.userData.rest + Math.sin(time*1.1+i*1.7)*0.05 + Math.sin(time*2.3+i)*0.02; } stepAtmosphere(time); }
    updateEnvironment(dt);
    grade.uniforms.uTime.value = time;
    sky.position.copy(camera.position);
    composer.render();
    raf = requestAnimationFrame(frame);
  }
  // --- T10 --- ONE running loop (the film needs continuous updates, incl. reduced-motion fast-forward). `reqRender`
  //   stays for the VERIFICATION hold (freeze()) so a single still can be re-rendered while the clock is paused.
  {
    let pending = false;
    const renderStill = () => { pending = false; updateEnvironment(0); grade.uniforms.uTime.value = 0; sky.position.copy(camera.position); composer.render(); };
    reqRender = () => { if (!pending) { pending = true; requestAnimationFrame(renderStill); } };
  }
  raf = requestAnimationFrame(frame);

  function onVisibility() {   // --- T9 interior --- named so teardownExterior can remove it
    if (document.hidden) { if (raf) { cancelAnimationFrame(raf); raf = 0; } if (lenisRaf) { cancelAnimationFrame(lenisRaf); lenisRaf = 0; } }
    else { t0 = performance.now(); lastNow = performance.now();
      _lastSunT = -1e9;                    // --- TOD --- SNAP the sun to real-now after a (possibly hours-long) hidden gap — never interpolate across it
      if (!raf && !_enteredInterior) raf = requestAnimationFrame(frame); if (lenis && !lenisRaf) { const r = (tt) => { lenis.raf(tt); if (lenisRaf) lenisRaf = requestAnimationFrame(r); }; lenisRaf = requestAnimationFrame(r); } }
  }
  document.addEventListener('visibilitychange', onVisibility);

  // ════════ T9 interior SEAM — dispose the exterior, hand the live renderer + canvas to the interior ════════
  // --- T9 interior ---
  // Fully tears down the exterior (loops, listeners, post chain, IBL, model, particles, sky, GPU
  // resources) while PERSISTING the renderer + canvas. Passed to the interior as `disposeExterior`,
  // so the interior calls it once IT is ready to take over (the black mask hides the swap until then).
  function teardownExterior() {
    const seen = new WeakSet();
    const dTex = (t) => { if (t && t.isTexture && !seen.has(t)) { seen.add(t); t.dispose(); } };
    const dMat = (m) => { if (!m || seen.has(m)) return; seen.add(m); for (const k in m) { const v = m[k]; if (v && v.isTexture) dTex(v); } m.dispose(); };
    const dObj = (o) => { if (!o) return; if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); } const mt = o.material; Array.isArray(mt) ? mt.forEach(dMat) : dMat(mt); };
    // 1 — stop every loop
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (lenisRaf) { cancelAnimationFrame(lenisRaf); lenisRaf = 0; }
    if (lenis) { try { lenis.destroy(); } catch (e) {} lenis = null; }
    // 2 — remove every listener we own (resize · scroll×2 · visibilitychange · pointer×4 · keydown)   --- T-JIEQI --- onFirstScroll gone
    removeEventListener('resize', onResize);
    removeEventListener('scroll', onScroll);
    removeEventListener('scroll', reqRender);
    removeEventListener('keydown', onFilmKey);   // --- T10 --- the film skip/pause key handler
    document.removeEventListener('visibilitychange', onVisibility);
    canvas.removeEventListener('pointerdown', onDown);
    removeEventListener('pointermove', onMove);
    removeEventListener('pointerup', onUp);
    removeEventListener('pointercancel', onUp);
    // 3 — post chain
    try { composer.dispose(); } catch (e) {}
    bloom.dispose(); grade.dispose?.(); outputPass.dispose?.();
    // 4 — IBL
    if (envRT) { envRT.dispose(); envRT = null; }
    pmrem.dispose();
    // 5 — the model (geometries + materials + their maps/textures; WeakSet dedups shared instances)
    if (model) { model.traverse((o) => { if (o.isMesh) dObj(o); }); model = null; }
    // 6 — particles + their canvas textures + ground planes + steam
    [leaves, snow, fluff, blossomPts, shedPts, leafGround, snowGround, groundBase]
      .concat(glowCards).concat(glowHaze).concat([skyDome, stars, moonMesh, moonHalo]).forEach(dObj);   // --- T-GLOW --- + glow-cards/haze + night-sky rig
    dTex(dotTex); dTex(leafTex); dTex(snowTex);
    if (steam) { dObj(steam); steam = null; }
    // 7 — lights + sky
    if (sun.shadow && sun.shadow.map) sun.shadow.map.dispose();
    if (streetLight.shadow && streetLight.shadow.map) streetLight.shadow.map.dispose();   // --- T-GLOW ---
    sky.material.dispose(); sky.geometry?.dispose?.();
    // 8 — clear the graph + free the Draco worker pool
    scene.environment = null; skyScene.clear(); scene.clear();
    try { draco.dispose(); } catch (e) {}
    window.__sceneReady = false;
  }
  // Full-screen black cover raised at the threshold so the exterior→interior swap is never seen.
  // The interior (L5) removes/fades `#sc-enter-mask` once its first frame is up.
  function raiseMask() {
    let mask = document.getElementById('sc-enter-mask');
    if (mask) return mask;
    mask = document.createElement('div'); mask.id = 'sc-enter-mask';
    mask.style.cssText = 'position:fixed;inset:0;z-index:100;background:#000;opacity:0;transition:opacity 420ms ease;pointer-events:auto;';
    document.body.appendChild(mask);
    requestAnimationFrame(() => { mask.style.opacity = '1'; });   // fade to black
    return mask;
  }
  function enterInterior() {
    if (_enteredInterior) return; _enteredInterior = true;
    // hide the EXTERIOR film chrome so it never overlays the interior once the mask lifts (the interior has its own captions)
    if (title) title.classList.add('gone'); if (hint) hint.classList.add('gone');
    document.querySelectorAll('.rail, .caps, .sc-skip').forEach((el) => { el.style.display = 'none'; });
    // --- T10 --- one film across the seam: stop listening for the ext film end, drive the machine
    //   FILM_EXT→SEAM_WAIT, then hand the SHARED player+machine to the interior in mode:'film'. The interior
    //   registers its beats onto the same player and continues `now` (== EXT_DUR) straight into them; we finish
    //   SEAM_WAIT→FILM_INT once it has mounted. (Skip/Enter/rail may call this before the film ends, too.)
    if (filmEndedOff) { filmEndedOff(); filmEndedOff = null; }
    _filmPlaying = false;                                  // release the ext clock; the interior's tick() takes over player.update
    // SKIP-SAFE: jump the shared clock to the END of the ext beats. On a natural film:ended this is a no-op; on an
    //   EARLY skip it prevents the interior tick from replaying the remaining ext beats on the (now torn-down) exterior
    //   camera — so mountInterior's play() resumes straight into the interior beats (now === EXT_DUR is their boundary).
    player.seek(EXT_DUR);
    if (machine.is('FILM_EXT')) machine.to('SEAM_WAIT');
    else if (machine.is('BOOT')) machine.to('FILM_INT');  // skipped before the film even started → legal BOOT→FILM_INT
    raiseMask();
    // The interior is now SHIPPED — a STATIC literal import so Vite/Rollup code-splits it into a real lazy
    // chunk: correct hashed URL in prod (the old /* @vite-ignore */ + variable path emitted NOTHING to the
    // build, so the chunk 404'd and the mask hung black forever), and pre-included in the dev graph (no
    // mid-import dep re-optimize reload). wait for BOTH the module AND the mask fade (≥420ms) so the
    // interior's mask-LIFT never reveals a mid-fade swap.
    Promise.all([import('./interior/interior-entry.js'), new Promise((r) => setTimeout(r, 460))])
      .then(([m]) => m.mountInterior({ renderer, canvas, disposeExterior: teardownExterior, mode: 'film', player, machine }))
      .then(() => { if (machine.is('SEAM_WAIT')) machine.to('FILM_INT'); })   // the shared player continues into the interior beats
      .catch((e) => { console.warn('[scene] interior mount failed:', e); recoverFromInteriorFailure(); });
  }
  // SAFETY NET — a failed interior mount must NEVER leave the black #sc-enter-mask up forever (the old
  //   catch just warned → permanent black screen). Drop the mask (revealing the still-live exterior held at
  //   the threshold), restore the exterior chrome, and re-arm the seam so "入内 / Step inside" can be retried.
  //   Pure DOM/flag work, fully guarded so the recovery can never itself throw.
  function recoverFromInteriorFailure() {
    try {
      const mask = document.getElementById('sc-enter-mask');
      if (mask) { mask.style.opacity = '0'; setTimeout(() => { try { mask.remove(); } catch (e) {} }, 460); }
      if (title) title.classList.remove('gone'); if (hint) hint.classList.remove('gone');
      document.querySelectorAll('.rail, .caps, .sc-skip').forEach((el) => { el.style.display = ''; });
      _enteredInterior = false;   // allow the guest to try the seam again
    } catch (e) { const m = document.getElementById('sc-enter-mask'); if (m) m.remove(); }   // at least free the pointer-blocking mask
  }
  // --- /T9 interior ---

  // --- T-GLOW ---  a thin warm emissive plane just BEHIND each window pane (inside the shell) so windows read as
  //   lit ROOMS, not glowing panes. Per-window ±20% intensity → inhabited, not uniform. Driven/gated by applyLighting.
  const _gBox = new THREE.Box3(), _gCtr = new THREE.Vector3(), _gSize = new THREE.Vector3();
  function buildGlowCards() {
    for (const o of glassMeshes) {
      o.updateWorldMatrix(true, false);
      _gBox.setFromObject(o); _gBox.getCenter(_gCtr); _gBox.getSize(_gSize);
      const w = Math.max(_gSize.z, 0.12) * 1.05, h = Math.max(_gSize.y, 0.12) * 1.05;   // opening ≈ pane extent (facade width=Z, height=Y)
      const mat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: new THREE.Color('#e8b46a'),
        emissiveIntensity: 0, toneMapped: false, side: THREE.DoubleSide, transparent: true, opacity: 0.96, depthWrite: false });
      const card = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      card.position.set(_gCtr.x + 0.03, _gCtr.y, _gCtr.z);   // just BEHIND the −X-facing pane (into the shell, +X)
      card.rotation.y = Math.PI / 2;                          // face ∥X so the emissive reads through the pane toward the street
      card.userData.baseGlow = 0.8 + Math.random() * 0.4;    // ±20% inhabited variation
      card.renderOrder = -2; card.frustumCulled = false; card.visible = false;
      glowCards.push(card); scene.add(card);
      // outward GLOW-HAZE: a MIST HALO on the wall plane — the window's own shape breathed outward
      //   past the frame in every direction (makeHaloTex), hugging the facade so it foreshortens WITH
      //   the window. depthTest OFF: halation is an eye/lens phenomenon, so protruding columns/frames
      //   can never depth-clip a hard edge into it (they just receive the soft wash — like a photograph).
      const hz = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(w, h) * 3.3, Math.max(w, h) * 3.3),
        new THREE.MeshBasicMaterial({ map: makeHaloTex(w, h), color: new THREE.Color('#f0b968'), transparent: true, opacity: 0,
          depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
      hz.position.set(_gCtr.x - 0.07, _gCtr.y, _gCtr.z); hz.rotation.y = Math.PI / 2;   // just street-side of the pane, ON the facade plane (facade faces −X)
      hz.userData.baseGlow = card.userData.baseGlow; hz.renderOrder = 3; hz.frustumCulled = false; hz.visible = false;
      glowHaze.push(hz); scene.add(hz);
    }
  }
  // --- /T-GLOW ---

  // ── atmosphere: kitchen steam only (the old drifting "dust" cubes were removed) ──
  function buildAtmosphere(scn, emitters) {
    if (emitters.length) {
      const per = 26, M = emitters.length * per; const sp = new Float32Array(M * 3); steamData = new Float32Array(M * 2);
      for (let e = 0; e < emitters.length; e++) for (let j = 0; j < per; j++) { const idx = e*per+j; sp[idx*3]=emitters[e].x+(Math.random()-0.5)*0.2; sp[idx*3+1]=emitters[e].y+Math.random()*0.6; sp[idx*3+2]=emitters[e].z+(Math.random()-0.5)*0.2; steamData[idx*2]=Math.random(); steamData[idx*2+1]=0.2+Math.random()*0.3; }
      steam = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sp, 3)),
        new THREE.PointsMaterial({ color: '#f6efe2', size: 0.05 * TARGET_SIZE/8, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }));
      steam.userData.emitters = emitters; steam.userData.per = per; scn.add(steam);
    }
  }
  function stepAtmosphere(time) {
    if (steam) { const pos = steam.geometry.attributes.position; const arr = pos.array; const em = steam.userData.emitters, per = steam.userData.per;
      for (let i = 0; i < arr.length/3; i++) { const sp = steamData[i*2+1]; arr[i*3+1] += sp*0.016; steamData[i*2] += 0.006; if (steamData[i*2] > 1) { const e = em[Math.floor(i/per)]; arr[i*3]=e.x+(Math.random()-0.5)*0.2; arr[i*3+1]=e.y; arr[i*3+2]=e.z+(Math.random()-0.5)*0.2; steamData[i*2]=0; } arr[i*3] += Math.sin(time*0.8+i)*0.0008; }
      pos.needsUpdate = true; }
  }

  // --- TOD ---  Beijing clock readout (read-only UI sink). Writes DOM only when HH:MM (or 节气) changes.
  let _clockEls = null, _clockLast = '';
  function updateClockUI() {
    if (_clockEls === null) _clockEls = { t: document.getElementById('sc-clock-time'), m: document.getElementById('sc-clock-meta') };
    if (!_clockEls.t) return;
    const now = nowProvider(), bp = beijingParts(now);
    const bjLocal = new Date(bp.year, bp.month - 1, bp.day, 12, 0, 0);            // local Date carrying Beijing's Y/M/D → correct 节气 (always Beijing)
    const term = computeSeason(realSolarS(bjLocal)).term;                         // season-free solar.js gets the term passed IN
    const clk = formatBeijingClock(now, { withDate: true, withTerm: term });
    const key = clk.time + term.cn;
    if (key === _clockLast) return; _clockLast = key;
    _clockEls.t.textContent = clk.time;
    if (_clockEls.m) _clockEls.m.textContent = `${clk.date} · ${term.cn} ${term.py}`;
  }
  // --- /TOD ---

  // ── debug hooks for verification ──
  window.__scene = {
    setS: (v) => { seasonState = 2; sPinned = clamp01(v); if (frozen || reduce) reqRender(); },   // --- T-JIEQI --- no settle machinery left; just re-pin
    setSeason: (v) => { window.__scene.setS(v); },           // alias (back-compat)
    // --- TOD ---  DEV scrub: 0..1 → that fraction of today's Beijing day; a Date → that instant; null → live clock. No-op in prod.
    setTOD: (v) => { if (!DEV) return null; _todOverride = (v == null) ? null : (typeof v === 'number' ? _synthDate(v) : v); _lastSunT = -1e9; if (frozen || reduce) reqRender(); return window.__scene.info().sun; },
    lockNow: () => {},   // --- T-JIEQI --- no-op (kept for back-compat: the season is ALWAYS locked to today now)
    freeze: (b) => { frozen = !!b; if (!frozen && !raf && !_enteredInterior) { t0 = performance.now(); lastNow = performance.now(); raf = requestAnimationFrame(frame); } },   // --- T10 --- frozen holds the film clock; unfreeze resumes the one loop
    get s() { return resolveS(0); }, get seasonState() { return seasonState; }, get sToday() { return S_TODAY; },
    // live tuning / introspection (verification)
    renderer, scene, camera, sun, hemi, bloom, fogDirU, snowMeshes, player, machine,   // --- T10 --- expose the shared cinema player+machine
    setBg: (hex) => { if (hex === null) { scene.background = null; sky.visible = true; } else { sky.visible = false; scene.background = new THREE.Color(hex); } },
    // --- T10 --- film verification hooks: seek the shared clock / a chapter, report film+machine state, or force the seam
    seekFilm: (t) => { if (!_enteredInterior) player.seek(t); return window.__scene.renderNow(); },
    seekBeat: (id) => { if (!_enteredInterior) player.seekChapter(id); return window.__scene.renderNow(); },
    enterInteriorNow: () => enterInterior(),
    filmInfo: () => ({ mode: machine.state, paused: machine.paused, now: +player.now.toFixed(2), duration: +player.duration.toFixed(2), extDur: +EXT_DUR.toFixed(2), entered: _enteredInterior, playing: _filmPlaying, beats: EXT_BEATS.map((b) => b.id) }),
    // force a fresh frame regardless of the preview's rAF pause-on-blur (film-aware: re-apply the current snapshot, not scroll)
    renderNow: (v) => { if (v != null) window.__scene.setS(v); if (camLock) applyCamera(0, 0); else if (!_enteredInterior) player.seek(player.now); updateEnvironment(0); grade.uniforms.uTime.value = 0; sky.position.copy(camera.position); composer.render(); return window.__scene.info(); },
    setExposureBias: (b) => { window.__expBias = b; },
    placeCam: (px,py,pz, lx,ly,lz) => { camera.position.set(px,py,pz); camera.lookAt(lx,ly,lz); },
    lockCam: (px,py,pz, lx,ly,lz) => { camLock = { p: new THREE.Vector3(px,py,pz), l: new THREE.Vector3(lx,ly,lz) }; return window.__scene.renderNow(); },
    unlockCam: () => { camLock = null; },
    gotoT: (t) => { camLock = null; const max = document.documentElement.scrollHeight - innerHeight; window.scrollTo(0, MU.clamp(t, 0, 1) * max); return window.__scene.renderNow(); },   // --- T7 --- jump to a scroll fraction + render (verification)
    camAt: () => ({ t: +docT().toFixed(3), fov: +camera.fov.toFixed(1), pos: [camera.position.x, camera.position.y, camera.position.z].map(v => +v.toFixed(2)) }),   // --- T7 --- live camera station report
    shedTest: (steps) => { shedBurst(SHED_EAVES[(Math.random()*SHED_EAVES.length)|0], 18); for (let k = 0; k < (steps || 6); k++) stepShed(0.05, 1.0); return window.__scene.renderNow(); },   // --- snow --- trigger + advance a roof clump-fall for verification
    liveSnow: () => _snowNow,   // --- T-SNOW-FADE --- last weather.snow (drives the baked-snow-mesh opacity)
    enterInterior: () => enterInterior(),         // --- T9 interior --- trigger the seam handoff (raise mask + import interior)
    teardownExterior: () => teardownExterior(),   // --- T9 interior --- dispose the exterior (verification / what the interior calls)
    get enteredInterior() { return _enteredInterior; },   // --- T9 interior ---
    layers: () => { const s = {}; if (model) model.traverse(o => { if (o.isMesh) { const k = (o.material&&o.material.name)||'?'; s[k]=(s[k]||0)+1; } }); return s; },
    info: () => ({
      exposure: +renderer.toneMappingExposure.toFixed(3), sunI: +sun.intensity.toFixed(3),
      sunDir: [sun.position.x,sun.position.y,sun.position.z].map(v=>+v.toFixed(2)),
      hemiI: +hemi.intensity.toFixed(2), envI: +scene.environmentIntensity.toFixed(2),
      pbrMats: pbrMats.length, glassMats: glassMats.length, flameMats: flameMats.length,
      modelBox: model ? (()=>{const b=new THREE.Box3().setFromObject(model);return {min:[b.min.x,b.min.y,b.min.z].map(v=>+v.toFixed(2)),max:[b.max.x,b.max.y,b.max.z].map(v=>+v.toFixed(2))};})() : null,
      cam: [camera.position.x,camera.position.y,camera.position.z].map(v=>+v.toFixed(2)),
      // --- TOD --- resolved sun state — L5's interior-env follow-up reads this (or a live getter)
      sun: (() => { const u = _sun || computeSun(nowProvider()); return {
        tod: +u.tod.toFixed(3), hourBJ: u.hourBJ, minBJ: u.minBJ, phase: u.phase,
        dir: [sunDir.x, sunDir.y, sunDir.z].map(v => +v.toFixed(3)),
        elev: +(u.sunAltitude * 180 / Math.PI).toFixed(1), az: +(u.sunAzimuth * 180 / Math.PI).toFixed(1),
        dayFactor: +u.dayFactor.toFixed(3), goldenFactor: +u.goldenFactor.toFixed(3),
        kelvin: Math.round(u.sunColorKelvin), aboveHorizon: u.aboveHorizon,
        override: _todOverride != null }; })(),
    }),
  };
}

// ── entry ──
if (!canvas || !webglOK()) { showFallback(); }
else { try { boot(); } catch (e) { window.__scError = (e && e.stack) || String(e); console.error('[scene] boot failed:', e); showFallback(); } }
