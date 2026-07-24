/* ============================================================
   interior/lighting.js — the per-floor rig (SOLE writer of
   scene.environmentIntensity + hemisphere + fog). Real-floorplan retune:
   the KEY is re-aimed to STREET DAYLIGHT from +X (rakes in through the
   storefront / 2F window bays toward −X). Per-floor mood carries the strong
   verticality cue in LIGHT, not just materials: 1F is a bright low-contrast
   canteen; 2F is a dark lantern-lit teahouse (highest contrast at the window
   bays); 3F keeps its working light. A committed deep-core practical at the
   −X stair mouth is the "light at the end" that pulls the eye down the spine.
   ============================================================ */
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';   // required for RectAreaLight shading (the cool daylight window panel)
import { FLOOR_Y } from './world.js';   // per-floor Y bases — used to classify point lights for CORE-LGT-01 culling

RectAreaLightUniformsLib.init();   // one-time global LTC uniform patch (idempotent across re-mounts)

export function makeLightingRig(scene, renderer, opts = {}) {
  const reduce = !!opts.reduce;

  // CORE-MAT-01: env raised way off the old 0.14 (which cancelled every material's tuned envMapIntensity and
  // left mirrors/black-tile/steel reading as flat dark grey). It is now driven PER FLOOR in setFloorMood so the
  // bright 1F canteen (0.42) reads reflective while the 2F teahouse (0.30) keeps its darker high-contrast mood —
  // both far above 0.14, so the reflective materials still catch real environment energy. The probe is neutral,
  // so key/hemi/lanterns carry the WARMTH; key + hemi are trimmed to balance exposure against the added fill.
  scene.environmentIntensity = 0.42;   // initial (1F); overridden per floor below

  // KEY = street daylight from +X, raking toward −X down the 17.5 m spine (base intensity trimmed 2.4→2.0
  // to balance the raised env fill; per-floor intensity + AIM are set in setFloorMood — CORE-LGT-02).
  const key = new THREE.DirectionalLight('#ffe7c2', 2.0);
  const KEY_POS = new THREE.Vector3(30, 22, 6);   // base (1F) position; the WHOLE rig lifts by the floor base per floor in setFloorMood so the shadow camera rides UP with the active floor (CORE-LGT-02)
  key.position.copy(KEY_POS); key.castShadow = true;
  key.shadow.mapSize.set(opts.shadowSize || 2048, opts.shadowSize || 2048);
  const c = key.shadow.camera;         // tightened 20→15 to snugly fit the widest floor footprint (17.5×14 shell) — ~1.8× the texel density, so the raking daylight shadow resolves as a soft fall-off, not a coarse grid
  c.near = 1; c.far = 72; c.left = -15; c.right = 15; c.top = 15; c.bottom = -15;
  // CORE-LGT-02 softness: PCF blur radius up (hard edge → daylight penumbra) + a firmer normalBias — together
  // they kill the self-shadow "checkerboard" the low, grazing key raked across the flat floor. Cheap, no new light.
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05; key.shadow.radius = 5;
  key.target.position.set(-4, 0.6, 0);
  scene.add(key); scene.add(key.target);

  // warm hemisphere fill (NOT a cool grey-wash) — base trimmed 0.16→0.12 vs the raised env fill
  const hemi = new THREE.HemisphereLight('#7a6a4a', '#241a12', 0.12);
  scene.add(hemi);

  // committed deep-core practical (§6) — warm pool at the 1F stair mouth / eave zone; steady, not flickered.
  // Tagged `core`: the CORE-LGT-01 per-floor cull leaves it (+ the elevator cab light) on regardless of floor.
  const deepCore = new THREE.PointLight('#ffcf8e', 6, 9, 2);
  deepCore.position.set(-3.2, 2.4, 1.4);   // warm pool at the +Z stair mouth / back — "light at the end" (mirrored to +Z)
  deepCore.userData.core = true;
  scene.add(deepCore);

  // COOL DAYLIGHT WINDOW (1F) — the "daylight / window light" the seam assigns to look. Modelled as a glowing
  // RectAreaLight PANEL just inside the +X storefront glass, facing −X into the hall: it emits cool ~6000K
  // daylight ONLY forward (into the room), so it rims the window-side diners cool against the warm ~3000K
  // canteen WITHOUT ever splashing the glass/curtain behind it (a point light there blew a fake bulb-hotspot;
  // layers can't fix it because a light must share the camera's layer to be collected at all). Uniform emission
  // → no circular artifact; ~1/d² falloff → the deep hall stays warm. No shadow (a soft fill). Its visibility
  // is floor-gated in setFloorMood (1F only) — the per-floor point cull ignores non-point lights.
  const dayWindow = new THREE.RectAreaLight('#cfe0f5', 2.0, 7.2, 2.0);   // intensity/geometry tuned in-browser: clear cool rim, no flood, no lacquer hotspot
  dayWindow.position.set(8.5, 1.15, 0);
  dayWindow.lookAt(0, 0.9, 0);          // normal points −X and rakes slightly DOWN onto the diners (not up into the ceiling)
  scene.add(dayWindow);

  // 1F WALL-WASH GRAZES (Task 4) — warm-white accents raking the two hero walls so their surface actually reads:
  // the −z GLOSS-BLACK feature wall (polished stone + baked vertical downlight streaks + the 都一处 signboard),
  // which otherwise sits dead-dark in the deep hall; and the +z PICTURE wall (the framed art row). Placed CLOSE +
  // HIGH so light rakes DOWN the plane (a graze, not a flat frontal wash). Plain point lights → the per-floor cull
  // keeps them on the ground floor only. No shadow (accents).
  const featureGraze = new THREE.PointLight('#fff0d8', 5.5, 6, 2); featureGraze.position.set(2.4, 3.05, -3.25);   // dark wall absorbs → can take a firm graze
  const pictureGraze = new THREE.PointLight('#fff2dc', 1.0, 5, 2); pictureGraze.position.set(1.2, 2.7, 3.3);   // CREAM wall (high albedo) → a SUBTLE lift only; a firm graze blows the cream wall/ceiling white
  scene.add(featureGraze); scene.add(pictureGraze);

  // ── FEATURE-WALL REFLECTION PROBE (R2·7) ─────────────────────────────────────────────────────────────
  // The near-mirror black-tile wall reflected only the NEUTRAL RoomEnvironment probe → a dead grey gradient.
  // Bible feature-wall deep-dive wants it mirroring the REAL warm room (gilt board, gold lattice, downlights,
  // diners). A CubeCamera baked ONCE from the wall centre gives that: its cube texture is assigned as the tile
  // material's OWN envMap (overrides scene.environment for that material only). One-time bake at load (static
  // room), hidden-self during capture, so it is cheap. Lives here because lighting.js already owns the scene
  // environment; no world.js edit, no render-loop change. (Dynamic re-bake on TOD / a planar reflection are the
  // render-lane follow-ups noted in the seam.)
  const probeRT = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const probeCam = new THREE.CubeCamera(0.2, 60, probeRT);
  probeCam.position.set(3.4, 2.1, -3.3);   // feature-wall centre, proud into the room (the board/lattice sit behind it, the hall in front)
  scene.add(probeCam);
  let probeBaked = false;
  function bakeFeatureWallProbe() {
    const tiles = [];
    // STABLE selector: match the explicit userData tag on M.blackTile (materials.js), NOT a fragile
    // roughnessMap/normalMap/dark-colour heuristic that a future material could accidentally satisfy.
    scene.traverse((o) => { if (o.isMesh && o.material && o.material.userData && o.material.userData.featureWallTile) tiles.push(o); });
    if (!tiles.length) return false;                       // world not built yet — try again next floor commit
    const vis = tiles.map((t) => t.visible);
    tiles.forEach((t) => { t.visible = false; });          // hide the wall so it can't reflect itself
    probeCam.update(renderer, scene);
    tiles.forEach((t, k) => { t.visible = vis[k]; t.material.envMap = probeRT.texture; t.material.envMapIntensity = 1.0; t.material.needsUpdate = true; });
    return true;
  }

  // per-floor mood — colour-temp · key intensity · hemi fill · fog · KEY AIM (target xyz). Intensities are
  // trimmed vs the raised env; `aim` re-points the raking key at the ACTIVE floor so upper-floor geometry
  // (2F altar/lanterns, 3F line) is lit and the "daylight through the bays" reaches the bays (CORE-LGT-02).
  const FLOOR = [
    { col: '#ffe7c2', int: 2.0,  hemi: 0.12, env: 0.42, fog: '#1a130c', far: 50, aim: [-4, 0.6, 0] },   // 1F: bright casual warm-neutral canteen, low contrast
    { col: '#ffd9a0', int: 1.0,  hemi: 0.05, env: 0.30, fog: '#140d08', far: 34, aim: [-2, 4.6, 1.5] }, // 2F: lanterns take over, warm/cool duotone, high contrast at the bays
    { col: '#fff0d8', int: 2.25, hemi: 0.09, env: 0.38, fog: '#120c08', far: 30, aim: [-2, 7.4, 0] },   // 3F: brighter working light
  ];
  scene.fog = new THREE.Fog(FLOOR[0].fog, 8, FLOOR[0].far);
  const _a = new THREE.Color(), _b = new THREE.Color(), _wp = new THREE.Vector3();
  let curFloor = -1;

  // CORE-LGT-01 — classify a LIGHT by the vertical band its world-Y sits in: the floor-BASE rule
  // (FLOOR_Y[i] ≤ y < FLOOR_Y[i+1]). This is deliberately NOT the camera eye-height rule interior-entry
  // uses — practicals hang HIGH near their floor's ceiling (2F open-area lanterns ~5.75, altar light 5.7,
  // under the 6.3 ceiling), so the eye rule (2F if y>4.0, 3F if y>5.5) would wrongly bin them one floor up.
  const floorOfY = (y) => (y >= FLOOR_Y[2] ? 2 : y >= FLOOR_Y[1] ? 1 : 0);
  // Toggle every practical POINT light so only the active floor's (plus `core`-tagged deep-core + cab) stay live:
  // ~15 always-on point lights → ~4–6, and off-floor burners no longer evaluate on every surface.
  function cullPointLights(i) {
    scene.traverse((o) => {
      if (!o.isPointLight || o.userData.core) return;
      o.getWorldPosition(_wp);
      o.visible = floorOfY(_wp.y) === i;
    });
  }

  function setFloorMood(i, blend = 1) {
    i = Math.max(0, Math.min(2, i | 0));
    const f = FLOOR[i];
    if (blend >= 1 || curFloor < 0) { key.color.set(f.col); key.intensity = f.int; hemi.intensity = f.hemi; }
    else {
      const g = FLOOR[curFloor];
      _a.set(g.col); _b.set(f.col); key.color.copy(_a.lerp(_b, blend));
      key.intensity = g.int + (f.int - g.int) * blend;
      hemi.intensity = g.hemi + (f.hemi - g.hemi) * blend;
    }
    if (blend >= 1) {                                        // fog · env · key re-aim + shadow re-center · point-light cull all snap on the floor commit
      scene.fog.color.set(f.fog); scene.fog.far = f.far;
      scene.environmentIntensity = f.env;
      // CORE-LGT-02: lift the WHOLE key rig (position + target) by the active floor's base. three.js pins the
      // shadow camera to key.position, so this rides the shadow view UP with the floor — the active slab sits
      // centered in the frustum (same quality as 1F) instead of grazing its far edge, which is why upstairs
      // shadows read low-quality/missing today. Translating position AND target by the SAME Δy leaves the light
      // DIRECTION — and the batch-1 diffuse rake into the storefront / window bays — byte-for-byte unchanged.
      const lift = FLOOR_Y[i];
      key.position.set(KEY_POS.x, KEY_POS.y + lift, KEY_POS.z);
      key.target.position.set(f.aim[0], f.aim[1] + lift, f.aim[2]); key.target.updateMatrixWorld();
      cullPointLights(i);
      dayWindow.visible = (i === 0);   // cool daylight window belongs to the bright ground-floor canteen (the point cull ignores non-point lights, so gate it here)
      curFloor = i;
    }
  }

  // per-lantern flicker (deep-core practical stays steady, excluded). Off-floor lanterns are skipped: their
  // lights are culled invisible anyway, so the 3F burners stop flickering while you're on 1F/2F (CORE-LGT-01).
  function tick(time, lanterns) {
    if (reduce || !lanterns) return;
    for (let k = 0; k < lanterns.length; k++) {
      const L = lanterns[k];
      if (L.floor === undefined) { L.light.getWorldPosition(_wp); L.floor = floorOfY(_wp.y); }   // classify once (lanterns don't move)
      if (L.floor !== curFloor) continue;
      const f = 0.94 + 0.06 * Math.sin(time * 7 + L.phase) + 0.02 * Math.sin(time * 23 + L.phase * 2);
      L.light.intensity = L.base * f;
    }
  }

  function dispose() {
    if (probeTimer) clearTimeout(probeTimer);
    key.shadow.map?.dispose();
    scene.remove(key); scene.remove(key.target); scene.remove(hemi); scene.remove(deepCore); scene.remove(dayWindow);
    scene.remove(featureGraze); scene.remove(pictureGraze); scene.remove(probeCam);
    key.dispose?.(); hemi.dispose?.(); deepCore.dispose?.(); dayWindow.dispose?.();
    featureGraze.dispose?.(); pictureGraze.dispose?.(); probeRT.dispose();
  }

  setFloorMood(0);
  // SELF-SCHEDULED one-time probe bake: retry on a setTimeout chain until the world (the tile meshes) exists,
  // then bake ONCE. Deliberately setTimeout, NOT requestAnimationFrame — rAF is PAUSED in a hidden/background tab
  // (so relying on main.js's animate loop is unsafe), whereas setTimeout still fires. Independent of main.js.
  // Stops the moment it succeeds (or after ~9 s of no wall). dispose() cancels a pending retry.
  let probeTimer = 0, probeTries = 0;
  function scheduleProbeBake() {
    if (typeof setTimeout === 'undefined') return;
    const attempt = () => { probeTimer = 0; if (probeBaked) return; probeTries++; if (bakeFeatureWallProbe()) { probeBaked = true; return; } if (probeTries < 60) probeTimer = setTimeout(attempt, 150); };
    probeTimer = setTimeout(attempt, 120);
  }
  scheduleProbeBake();
  // bakeProbe(): re-capture the feature-wall reflection (the render lane can call this after a TOD / lighting
  // change so the wall's mirror stays current). Returns true once it finds the tiles + bakes.
  return { key, hemi, setFloorMood, tick, dispose, bakeProbe: bakeFeatureWallProbe };
}
