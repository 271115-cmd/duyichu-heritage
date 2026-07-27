/**
 * 都一处 hero plaque — molten liquid metal, the buttermax way.
 * -------------------------------------------------------------------------
 * buttermax.net (Active Theory's "Hydra" engine) makes chrome look molten by
 * running a real GPU fluid simulation (Pavel Dobryakov's Stable-Fluids solver)
 * off the cursor, then using that VELOCITY field to warp a reflective PBR/IBL
 * surface, all graded through a bloom + velocity-smear + RGB-split composite.
 * There is no 2D filter and no pixel-dither in the real effect — the motion is
 * a fluid, and the metal is a real object reflecting a prefiltered HDRI.
 *
 * This module reproduces that faithfully in three.js on our real 3D relief 匾额:
 *   · FluidSim (./fluid.js)        → a live velocity field, mouse-driven splats
 *   · MeshPhysicalMaterial(metal)  → reflects a PMREM'd HDRI (split-sum IBL)
 *   · onBeforeCompile              → the fluid velocity gradient perturbs the
 *                                    shading normal → the reflection FLOWS = molten
 *   · UnrealBloomPass              → bright reflections melt into light
 *   · NukePass (composite)         → velocity smear + RGB split + grain + tonemap
 *
 * At rest the plaque is the flat gold 匾額 (emissive crossfade); on hover it wakes
 * into liquid metal that flows under the cursor. Fine-pointer + motion-allowed +
 * float-render-target only; otherwise the plain <img> is kept.
 */
import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { FluidSim } from './fluid.js';

// per-HDRI "mood": which room the metal reflects + how hot the molten state runs.
export const ENVS = {
  brown:    { hdr: '/env/brown_photostudio_02_1k.hdr', env: 1.25, bloom: 0.5, rough: 0.22 }, // molten GOLD
  workshop: { hdr: '/env/aircraft_workshop_01_1k.hdr',  env: 1.1, bloom: 0.55, rough: 0.22 }, // busy highlights
  studio:   { hdr: '/env/studio_small_09_1k.hdr',       env: 0.9, bloom: 0.45, rough: 0.18 }, // cool CHROME/silver
  photostudio: { hdr: '/env/photo_studio_01_1k.hdr',    env: 1.0, bloom: 0.5,  rough: 0.24 }, // soft warm softboxes
  studio8:  { hdr: '/env/studio_small_08_1k.hdr',       env: 1.0, bloom: 0.5,  rough: 0.24 }, // studio softboxes
  autoshop: { hdr: '/env/autoshop_01_1k.hdr',           env: 1.0, bloom: 0.5,  rough: 0.24 }, // dramatic dark garage
};

const SPLAT_FORCE = 1400;   // cursor delta (uv) → injected fluid velocity (calmer, viscous)
const MAX_FLOW = 0.24;      // reflection bend — a visible liquid ripple, still crisp enough to read

/* Final composite ("NukePass" in buttermax): the fluid velocity smears the lit
 * frame, splits R/B along the flow (chromatic aberration), tonemaps, and lays a
 * fine grain. Alpha comes from a silhouette mask so the plaque keeps its shape. */
const NukeShader = {
  uniforms: {
    tDiffuse: { value: null }, uMask: { value: null }, uVelocity: { value: null },
    uResolution: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 },
    uExposure: { value: 0.9 }, uVelScale: { value: 0.0 }, uSmear: { value: 0.0 },
    uAberration: { value: 0.0 }, uGrain: { value: 0.03 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse, uMask, uVelocity;
    uniform vec2 uResolution; uniform float uTime, uExposure, uVelScale, uSmear, uAberration, uGrain;
    varying vec2 vUv;
    vec3 aces(vec3 x){ const float a=2.51,b=0.03,c=2.43,d=0.59,e=0.14; return clamp((x*(a*x+b))/(x*(c*x+d)+e),0.0,1.0); }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main(){
      vec2 vel = texture2D(uVelocity, vUv).xy * uVelScale;
      vel = clamp(vel, vec2(-0.03), vec2(0.03));           // cap so fast strokes don't rainbow-explode
      vec2 sUv = vUv - vel * uSmear;                       // (a) motion smear along the flow
      // (b) chromatic dispersion CONFINED to edges (buttermax: a thin fringe, never a face-wide band)
      float lC = dot(texture2D(tDiffuse, sUv).rgb, vec3(0.333));
      float lX = dot(texture2D(tDiffuse, sUv + vec2(1.5 / uResolution.x, 0.0)).rgb, vec3(0.333));
      float lY = dot(texture2D(tDiffuse, sUv + vec2(0.0, 1.5 / uResolution.y)).rgb, vec3(0.333));
      vec2 grad = vec2(lX - lC, lY - lC);
      float edge = clamp(length(grad) * 4.0, 0.0, 1.0);
      vec2 ca = (vel + normalize(grad + 1e-5) * 0.06) * uAberration * edge;
      float r = texture2D(tDiffuse, sUv + ca).r;
      float g = texture2D(tDiffuse, sUv     ).g;
      float b = texture2D(tDiffuse, sUv - ca).b;
      vec3 col = aces(vec3(r, g, b) * uExposure);          // (c) exposure + filmic tonemap
      vec2 gp = vUv * uResolution / 3.0;                   // (d) fine tiled grain
      vec3 grain = vec3(hash(gp + uTime), hash(gp + uTime + 17.3), hash(gp + uTime + 43.7)) - 0.5;
      col += grain * uGrain;
      col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));    // linear → sRGB (this pass owns colour)
      gl_FragColor = vec4(col, texture2D(uMask, vUv).a);   // silhouette alpha keeps the plaque shape
    }`,
};

/* A tiling fbm normal for the wet clearcoat ripple, scrolled over time. */
function makeFlowNormal(THREE_) {
  const S = 256;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const ctx = c.getContext('2d'); const img = ctx.createImageData(S, S);
  const rnd = new Float32Array(S * S); for (let i = 0; i < rnd.length; i++) rnd[i] = Math.random();
  const g = (x, y) => rnd[((y % S + S) % S) * S + ((x % S + S) % S)];
  const noise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const sx = xf * xf * (3 - 2 * xf), sy = yf * yf * (3 - 2 * yf);
    return (g(xi, yi) * (1 - sx) + g(xi + 1, yi) * sx) * (1 - sy) + (g(xi, yi + 1) * (1 - sx) + g(xi + 1, yi + 1) * sx) * sy; };
  const fbm = (x, y) => { let s = 0, a = 0.5, f = 1; for (let k = 0; k < 4; k++) { s += a * noise(x * f, y * f); f *= 2; a *= 0.5; } return s; };
  const sc = 8 / S, str = 2.0;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (fbm((x - 1) * sc, y * sc) - fbm((x + 1) * sc, y * sc)) * str;
    const dy = (fbm(x * sc, (y - 1) * sc) - fbm(x * sc, (y + 1) * sc)) * str;
    const len = Math.hypot(dx, dy, 1), o = (y * S + x) * 4;
    img.data[o] = (dx / len * 0.5 + 0.5) * 255; img.data[o + 1] = (dy / len * 0.5 + 0.5) * 255;
    img.data[o + 2] = (1 / len * 0.5 + 0.5) * 255; img.data[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE_.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE_.RepeatWrapping; tex.repeat.set(2, 2); tex.needsUpdate = true;
  return tex;
}

export async function initPlaque3D(img, cfg) {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return false;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const box = img.parentElement;
  if (!box) return false;
  if (!img.naturalWidth) await new Promise((res) => { img.onload = res; img.onerror = res; });
  if (!img.naturalWidth) return false;

  box.classList.add('plaque-fx');
  const canvas = document.createElement('canvas');
  canvas.className = 'pg-canvas';
  canvas.setAttribute('aria-hidden', 'true');

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: false });
  } catch (e) { return false; }
  const gl = renderer.getContext && renderer.getContext();
  if (!gl) return false;
  if (!gl.getExtension('EXT_color_buffer_float')) { renderer.dispose(); return false; } // fluid needs float RTs
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the NukePass does tonemap + sRGB itself
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const aspect = img.naturalWidth / img.naturalHeight;
  const cam = new THREE.OrthographicCamera(-aspect, aspect, 1, -1, 0.1, 10);
  cam.position.z = 2;

  // ---- reflected environment: HDRI → PMREM (split-sum IBL)
  let envMap;
  try {
    const loader = new RGBELoader().setDataType(THREE.FloatType);
    const hdr = await new Promise((res, rej) => loader.load(cfg.hdr, res, undefined, rej));
    // Re-contrast the studio into a dark surround + a few hot key lights, so the chrome reads
    // as a dark body catching bright speculars (buttermax) instead of a uniform bright wash.
    // Measure the luminance, keep only the brightest as "key", crush the rest toward dark.
    const dta = hdr.image.data; let mx = 1e-4;
    for (let i = 0; i < dta.length; i += 4) mx = Math.max(mx, 0.21 * dta[i] + 0.72 * dta[i + 1] + 0.07 * dta[i + 2]);
    const cut = mx * 0.14;   // everything dimmer than ~14% of the peak → crushed toward black
    for (let i = 0; i < dta.length; i += 4) {
      for (let k = 0; k < 3; k++) {
        const v = Math.max(0, dta[i + k]);
        dta[i + k] = v <= cut ? v * 0.12 : (v - cut) * 1.5 + cut * 0.12;
      }
    }
    hdr.needsUpdate = true;
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    envMap = pmrem.fromEquirectangular(hdr).texture;
    hdr.dispose(); pmrem.dispose();
  } catch (e) { renderer.dispose(); return false; }
  scene.environment = envMap;
  if ('environmentRotation' in scene) scene.environmentRotation = new THREE.Euler();

  // ---- the plaque art, kept EXACTLY as crisp/legible as the original: gold albedo (premultiplied,
  // transparent surround, black field crushed) + a sharp EDGE-EMBOSS normal map so the gold reads
  // as raised polished metal catching an edge light — dimensional with NO puffy displacement.
  const { albedo, reliefNormal } = (() => {
    const W0 = img.naturalWidth, H0 = img.naturalHeight, N = W0 * H0;
    const sc = document.createElement('canvas'); sc.width = W0; sc.height = H0;
    const sx = sc.getContext('2d'); sx.drawImage(img, 0, 0);
    const sd = sx.getImageData(0, 0, W0, H0).data;
    const ac = document.createElement('canvas'); ac.width = W0; ac.height = H0;
    const ax = ac.getContext('2d'); const ad = ax.createImageData(W0, H0);
    const mask = new Float32Array(N);
    for (let p = 0, i = 0; p < N; p++, i += 4) {
      const a = sd[i + 3] / 255;
      let r = sd[i] * a, g = sd[i + 1] * a, b = sd[i + 2] * a;
      const L = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      if (L < 0.16) { r = g = b = 0; mask[p] = 0; } else { mask[p] = 1; } // gold mask; crush field
      ad.data[i] = r; ad.data[i + 1] = g; ad.data[i + 2] = b; ad.data[i + 3] = sd[i + 3]; // keep alpha (shape)
    }
    ax.putImageData(ad, 0, 0);
    const albedo = new THREE.CanvasTexture(ac); albedo.colorSpace = THREE.SRGBColorSpace;
    albedo.anisotropy = renderer.capabilities.getMaxAnisotropy();
    // blur the gold mask ~2px so the emboss edge is smooth, then Sobel → tangent-space normal
    const bl = new Float32Array(N), Rk = 2;
    for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) {
      let s = 0, n = 0;
      for (let dy = -Rk; dy <= Rk; dy++) for (let dx = -Rk; dx <= Rk; dx++) {
        const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W0 || yy >= H0) continue; s += mask[yy * W0 + xx]; n++;
      }
      bl[y * W0 + x] = s / n;
    }
    const at = (x, y) => bl[Math.min(H0 - 1, Math.max(0, y)) * W0 + Math.min(W0 - 1, Math.max(0, x))];
    const nc = document.createElement('canvas'); nc.width = W0; nc.height = H0;
    const ncx = nc.getContext('2d'); const nn = ncx.createImageData(W0, H0);
    const st = 4.0;
    for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * st, dy = (at(x, y - 1) - at(x, y + 1)) * st;
      const len = Math.hypot(dx, dy, 1), o = (y * W0 + x) * 4;
      nn.data[o] = (dx / len * 0.5 + 0.5) * 255; nn.data[o + 1] = (dy / len * 0.5 + 0.5) * 255;
      nn.data[o + 2] = (1 / len * 0.5 + 0.5) * 255; nn.data[o + 3] = 255;
    }
    ncx.putImageData(nn, 0, 0);
    const reliefNormal = new THREE.CanvasTexture(nc); reliefNormal.colorSpace = THREE.NoColorSpace;
    reliefNormal.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return { albedo, reliefNormal };
  })();
  const flowNormal = makeFlowNormal(THREE);

  const material = new THREE.MeshPhysicalMaterial({
    map: albedo, metalness: 1.0, roughness: 0.5,
    normalMap: reliefNormal, normalScale: new THREE.Vector2(0.85, 0.85), // crisp raised-edge relief
    envMap, envMapIntensity: 0.0,
    emissive: 0xffffff, emissiveMap: albedo, emissiveIntensity: 1.0, // rest: flat self-lit plaque
    clearcoat: 0.0, clearcoatRoughness: 0.12,
    clearcoatNormalMap: flowNormal, clearcoatNormalScale: new THREE.Vector2(0, 0),
    transparent: true, alphaTest: 0.5, depthWrite: false,           // flat quad: shape from the art's alpha
  });

  // fluid velocity perturbs the shading normal → the reflection flows like liquid
  let matShader = null;
  material.customProgramCacheKey = () => 'molten-fluid-v1';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uVelocity = { value: null };
    shader.uniforms.uDye = { value: null };
    shader.uniforms.uResolution = { value: new THREE.Vector2(1, 1) };
    shader.uniforms.uFlowStrength = { value: 0.0 };
    shader.uniforms.uRim = { value: 0.0 };
    shader.uniforms.uMelt = { value: 0.0 };
    shader.fragmentShader = `uniform sampler2D uVelocity, uDye; uniform vec2 uResolution; uniform float uFlowStrength, uRim, uMelt;\n` +
      shader.fragmentShader
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        vec2 sUv = gl_FragCoord.xy / uResolution;
        vec2 e = 1.0 / uResolution;
        float dvx = texture2D(uVelocity, sUv + vec2(e.x, 0.0)).x - texture2D(uVelocity, sUv - vec2(e.x, 0.0)).x;
        float dvy = texture2D(uVelocity, sUv + vec2(0.0, e.y)).y - texture2D(uVelocity, sUv - vec2(0.0, e.y)).y;
        vec3 flowN = normalize(vec3(-dvx, -dvy, 1.0));
        normal = normalize(normal + uFlowStrength * vec3(flowN.xy, 0.0));
      }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        float fres = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.5);
        totalEmissiveRadiance += fres * vec3(1.0, 0.96, 0.88) * uRim;   // near-white Fresnel rim → melt into light
        // where the cursor has stirred the fluid (its dye trail), drop the self-lit gold so the
        // FLOWING reflection shows through → a molten liquid-chrome trail that follows the cursor.
        float dye = clamp(dot(texture2D(uDye, gl_FragCoord.xy / uResolution).rgb, vec3(1.8)), 0.0, 1.0);
        totalEmissiveRadiance *= (1.0 - 0.9 * dye * uMelt);
      }`);
    matShader = shader;
  };

  // ---- the plaque as a FLAT, crisp quad (default): shape comes from the artwork's alpha, and
  // dimensionality from the emboss normal + reflection — NOT from puffy displaced geometry. The
  // old relief GLB is kept behind ?geo=relief for comparison only.
  let mesh;
  if (new URLSearchParams(location.search).get('geo') === 'relief') {
    try {
      const gltf = await new GLTFLoader().loadAsync('/models/plaque-smooth.glb');
      gltf.scene.traverse((o) => { if (o.isMesh && !mesh) mesh = o; });
      if (mesh) {
        mesh.material = material; mesh.rotation.x = Math.PI / 2; mesh.updateMatrixWorld(true);
        let bb = new THREE.Box3().setFromObject(mesh);
        mesh.scale.setScalar(2 / bb.getSize(new THREE.Vector3()).y); mesh.updateMatrixWorld(true);
        bb = new THREE.Box3().setFromObject(mesh); mesh.position.sub(bb.getCenter(new THREE.Vector3()));
      }
    } catch (e) { mesh = null; }
  }
  if (!mesh) mesh = new THREE.Mesh(new THREE.PlaneGeometry(2 * aspect, 2), material);
  scene.add(mesh);

  // ---- the live fluid field, driven by the cursor
  // low sim resolution = broad low-frequency swells (viscous "honey", not fine turbulence);
  // high dissipation = the flow settles back to legible fast (<~0.4s)
  const fluid = new FluidSim(renderer, { aspect, sim: 64, dye: 256, velocityDissipation: 2.6, densityDissipation: 0.9, curl: 20 });

  // ---- composer: scene → bloom → nuke (grade). Alpha via a silhouette mask.
  const dbs = renderer.getDrawingBufferSize(new THREE.Vector2());
  const hdrRT = new THREE.WebGLRenderTarget(dbs.x, dbs.y, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, hdrRT);
  composer.addPass(new RenderPass(scene, cam));
  const bloomPass = new UnrealBloomPass(dbs.clone(), 0.0, 0.40, 0.82); // tight radius, high threshold: only hot speculars bloom
  composer.addPass(bloomPass);
  const nuke = new ShaderPass(NukeShader);
  composer.addPass(nuke);

  const maskRT = new THREE.WebGLRenderTarget(dbs.x, dbs.y, { depthBuffer: false });
  nuke.uniforms.uMask.value = maskRT.texture;
  const renderMask = () => {
    renderer.setRenderTarget(maskRT);
    renderer.setClearColor(0x000000, 0); renderer.clear();
    renderer.render(scene, cam);
    renderer.setRenderTarget(null);
  };

  const state = { hover: 0, time: 0 };
  const lerp = (a, b, t) => a + (b - a) * t;
  function applyHover(h) {
    material.emissiveIntensity = lerp(1.0, 0.50, h);          // gold stays legible; a bit more reflection so the flow reads as liquid
    material.envMapIntensity = lerp(0.0, cfg.env, h);
    material.roughness = lerp(0.5, cfg.rough, h);
    material.clearcoat = h;                                   // dielectric coat → hot near-white speculars (untinted)
    material.clearcoatNormalScale.set(0.2 * h, 0.2 * h);      // gentle coat ripple → clean pinpoint hits
    bloomPass.strength = h * cfg.bloom;
    nuke.uniforms.uVelScale.value = 0.0009 * h;
    nuke.uniforms.uSmear.value = 0.20 * h;                    // subtle motion smear, not a swirl
    nuke.uniforms.uAberration.value = 0.04 * h;               // thin edge dispersion, not a rainbow band
    if (matShader) {
      matShader.uniforms.uFlowStrength.value = MAX_FLOW * h;
      matShader.uniforms.uRim.value = 0.22 * h;               // Fresnel white rim → "melting into light"
      matShader.uniforms.uMelt.value = h;                     // cursor trail liquefies the gold (reveals reflection)
    }
  }
  function frame(t) {
    if (matShader) {
      matShader.uniforms.uVelocity.value = fluid.velocityTexture;
      matShader.uniforms.uDye.value = fluid.dyeTexture;
      renderer.getDrawingBufferSize(matShader.uniforms.uResolution.value);
    }
    nuke.uniforms.uVelocity.value = fluid.velocityTexture;
    nuke.uniforms.uTime.value = t;
    renderer.getDrawingBufferSize(nuke.uniforms.uResolution.value);
    if (scene.environmentRotation) scene.environmentRotation.y = t * 0.03;
    flowNormal.offset.set(t * 0.02, -t * 0.015);
  }

  const resize = () => {
    const rect = img.getBoundingClientRect();
    if (!rect.width) return;
    renderer.setSize(rect.width, rect.height, false);
    composer.setSize(rect.width, rect.height);
    const d = renderer.getDrawingBufferSize(new THREE.Vector2());
    bloomPass.setSize(d.x, d.y); maskRT.setSize(d.x, d.y);
    fluid.setAspect(rect.width / rect.height);
  };
  resize();
  if (window.ResizeObserver) new ResizeObserver(resize).observe(img);
  else window.addEventListener('resize', resize, { passive: true });

  // ---- cursor → fluid splats (only while over the plaque)
  let thov = 0, px = 0.5, py = 0.5, hasPrev = false;
  window.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    const u = (e.clientX - rect.left) / rect.width;
    const v = 1.0 - (e.clientY - rect.top) / rect.height;   // texture space (y up)
    const over = u > -0.08 && u < 1.08 && v > -0.08 && v < 1.08;
    thov = over ? 1 : 0;
    if (over && state.hover > 0.05) {
      if (hasPrev) {
        const dx = (u - px) * SPLAT_FORCE, dy = (v - py) * SPLAT_FORCE;
        if (dx || dy) fluid.splat(u, v, dx, dy, 0.35, 0.22, 0.05); // subtle warm dye
      }
      px = u; py = v; hasPrev = true;
    } else hasPrev = false;
  }, { passive: true });

  box.appendChild(canvas);
  box.classList.add('fx-on');

  const t0 = performance.now();
  const draw = (now) => {
    const t = (now - t0) / 1000;
    state.hover += (thov - state.hover) * (thov > state.hover ? 0.05 : 0.03);
    applyHover(state.hover);
    fluid.step(1 / 60);   // advance the fluid first, then read its (post-step) velocity
    frame(t);
    renderMask();
    composer.render();
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);

  // ---- headless verify/tune rig (?fxdebug=1): deterministically inject a fluid
  // stroke, step, and render one molten frame (rAF is paused in background tabs).
  if (new URLSearchParams(location.search).has('fxdebug')) {
    window.__plaque = {
      stroke(n = 26, force = 1.0) {
        let ax = 0.15, ay = 0.5;
        for (let i = 0; i < n; i++) {
          const tt = i / (n - 1);
          const x = 0.15 + 0.7 * tt, y = 0.5 + 0.24 * Math.sin(tt * 6.283);
          fluid.splat(x, y, (x - ax) * SPLAT_FORCE * force, (y - ay) * SPLAT_FORCE * force, 0.35, 0.22, 0.05);
          ax = x; ay = y;
        }
      },
      render({ hover = 1, time = 2.0, steps = 8, splat = true } = {}) {
        applyHover(hover); frame(time);
        if (splat) this.stroke();
        for (let i = 0; i < steps; i++) fluid.step(1 / 60);
        applyHover(hover); frame(time);
        renderMask(); composer.render();
        return { hover, time, steps, backing: [canvas.width, canvas.height] };
      },
      set(name, v) { if (nuke.uniforms[name]) return (nuke.uniforms[name].value = v); if (name in material) return (material[name] = v); return null; },
      mat: material, bloomPass, nuke, fluid, composer, renderer, scene, cam, canvasEl: canvas,
    };
  }
  return true;
}
