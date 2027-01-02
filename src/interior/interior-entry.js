/* ============================================================
   interior/interior-entry.js — the L1↔L5 SEAM.

   mountInterior({ renderer, canvas, disposeExterior, mode }) is the single
   entry L1's scene.js (T9 half) dynamic-imports at scroll t >= SEAM(0.85),
   after it has raised the black #sc-enter-mask (z100). It builds the whole
   interior on the SAME renderer + canvas it is handed (never a 2nd
   WebGLRenderer), draws the first frame BEHIND the mask, and only THEN tears
   the exterior down — the one-world invariant (exterior gone before we hold
   both, but not before we can draw, or the mask lifts onto an empty screen).

   Continuity (verified vs L1 scene.js @4e6257a): the exterior hands off at
   FOV 45 (the per-station value at t=SEAM, NOT the 44 creation default),
   camera moving +X into the door. The mask covers a coordinate-space
   teleport, so exact positional continuity into world.js spawn/spawnQuat is
   NOT required — we only match FOV + rough facing (forward, into the space).

   After teardown WE own the loop: a cinematic camera path climbing the three
   floors (ground -> 2F detailed hall -> 3F kitchen) driven by scroll progress
   in mode:'scroll', or auto-advanced in mode:'selftest' for the standalone
   L5 preview harness (see src/interior/selftest.js).
   ============================================================ */
import * as THREE from 'three';
import { createRenderer, createEnvironment } from '../walk/renderer.js';
import { createComposer } from '../walk/postfx.js';
import { buildWorld, FLOOR_Y } from './world.js';
import { makeLightingRig } from './lighting.js';
import { disposeMaterials } from './materials.js';
import { createPlayer } from '../cinema/player.js';
import { createCameraLife } from '../cinema/camera-life.js';
import { createMachine } from '../cinema/machine.js';
import { createCaptions } from '../cinema/captions.js';
import { buildInteriorBeats } from './film-beats.js';
import { CAPTION_TEXT } from './caption-text.js';
import { startTour } from './tour.js';
import { createElevatorSelect } from './elevator-scene.js';

const SEAM_DEFAULT = 0.85;   // scroll fraction where L1 hands off; we remap [SEAM,1] -> [0,1]
const START_FOV = 45;        // exterior per-station FOV at handoff — seamless cut
const END_FOV = 52;          // ease slightly wider once inside (interior reads roomier)
const FOLLOW_TAU = 0.14;     // scroll-follow damping time-constant (s): higher = heavier/filmic, lower = snappier

export async function mountInterior(opts) {
  const {
    renderer: existing,
    canvas,
    disposeExterior = () => {},
    mode = 'scroll',
    // SEAM-CONTRACT v2: the shared cinema instances (L1 passes these for 'film'/'tour')
    player: extPlayer = null,
    machine: extMachine = null,
    // OPTIONAL legacy hooks (kept for 'scroll'/'selftest'):
    getProgress = null,        // L1 may supply its own 0..1 tail-progress source
    seam = SEAM_DEFAULT,       // ...else we derive it from window scroll remapped past `seam`
  } = opts || {};

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── 1) REUSE the exterior renderer + canvas (createRenderer returns `existing`
  //       untouched-but-reconfigured; a fresh one only if none was handed over). ──
  const renderer = createRenderer(canvas, existing);

  // ── 2) build the interior scene on that renderer ──
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0c0a08');
  const env = createEnvironment(renderer);           // PMREM RoomEnvironment (subtle IBL)
  scene.environment = env;
  scene.fog = new THREE.Fog('#140d08', 10, 34);      // warm fog: pools fall off to warm dark

  const camera = new THREE.PerspectiveCamera(START_FOV, window.innerWidth / window.innerHeight, 0.05, 200);

  const rig = makeLightingRig(scene, renderer, { reduce });   // SOLE writer of env-intensity + hemi
  const world = buildWorld(scene);                            // fresh materials per mount (factory)
  const { composer, setSize } = createComposer(renderer, scene, camera);

  // ── perf-guard ratchet (slice-3): under SUSTAINED frame-budget pressure, step the INTERNAL render
  //    resolution DOWN — monotonically (a ratchet; never oscillates). Restored on dispose so L1's
  //    renderer is left as found. Never trips in the manual-pump harness (tick() is paused there). ──
  const BASE_PR = renderer.getPixelRatio();
  const PR_LEVELS = [BASE_PR, Math.min(BASE_PR, 1.25), 1.0].filter((v, i, a) => i === 0 || v < a[i - 1] - 1e-3);
  const PERF_BUDGET = 1 / 45;                                 // ~22ms EMA sustained ⇒ pressure
  let lastW = window.innerWidth, lastH = window.innerHeight;
  let perfLevel = 0, emaDt = 1 / 60, perfOver = 0, perfFrames = 0;
  function setInternalPR(pr) {
    renderer.setPixelRatio(pr); renderer.setSize(lastW, lastH, false);   // false: never restyle L1's canvas
    composer.setPixelRatio(pr); composer.setSize(lastW, lastH);          // RTs + every pass, consistent
  }
  function perfGuard(dt) {
    if (dt > 0.1) return;                                     // a stall (tab blur / GC), not load — ignore
    perfFrames++; emaDt += (dt - emaDt) * 0.1;                // ~10-frame EMA
    if (perfFrames < 30 || perfLevel >= PR_LEVELS.length - 1) return;    // warm-up · already at the floor
    if (emaDt > PERF_BUDGET) { if (++perfOver >= 45) { setInternalPR(PR_LEVELS[++perfLevel]); perfOver = 0; emaDt = 1 / 60; } }
    else perfOver = 0;
  }

  // cinematic real-floorplan path (§7); W0 is a hardcoded literal at the storefront glass
  const path = makeCameraPath();
  placeCamera(camera, path, 0);
  rig.setFloorMood(0);

  // pathInfo.tOfWaypoint — the arc-length fraction at each waypoint, from the SAME mapping placeCamera
  // uses (getPointAt/getUtoTmapping), computed via a FINE getLengths LUT indexed at u=i/(N−1); NOT the
  // coarse chord 'at control points' (must-fix SEAM #4) — else interior beat spans land off-waypoint.
  const N_WP = 19, _LEN_M = 32;                                   // W0..W18 · 32 sub-samples per span
  const _lens = path.pos.getLengths((N_WP - 1) * _LEN_M);
  const _total = _lens[_lens.length - 1] || 1;
  const pathInfo = { tOfWaypoint: (i) => _lens[Math.round(i * _LEN_M)] / _total };

  // ── 3) FIRST interior frame — drawn while the black mask still covers it ──
  camera.updateProjectionMatrix();
  composer.render();

  // ── 4) one-world invariant: exterior is disposed only now that we can draw ──
  try { disposeExterior(); } catch (e) { console.warn('[interior] disposeExterior threw:', e); }

  // ── 5) own the loop. Seam v2: the shared PLAYER drives the film/cutscene camera through the interior
  //       ADAPTER; TOUR mode hands the camera to FirstPerson; legacy 'scroll'/'selftest' keep auto-advance. ──
  const clock = new THREE.Clock();
  let running = true, curFloor = 0, selfT = 0, _curT = 0;
  const lerpN = (a, b, t) => a + (b - a) * t;
  const driveMode = mode === 'film' ? 'film' : mode === 'tour' ? 'tour' : 'legacy';

  const scrollProgress = () => {
    if (getProgress) return clamp01(getProgress());
    const el = document.documentElement;
    const max = el.scrollHeight - el.clientHeight;
    const p = max > 0 ? el.scrollTop / max : 0;
    return clamp01((p - seam) / (1 - seam));
  };
  const frameProgress = (dt) => {
    if (mode === 'selftest') { selfT = Math.min(1, selfT + dt / 14); return selfT; }
    return scrollProgress();
  };
  function applyState(t) {   // legacy/harness: place camera + per-floor mood by height
    placeCamera(camera, path, t);
    const y = camera.position.y, fi = y > FLOOR_Y[2] - 0.8 ? 2 : y > FLOOR_Y[1] + 0.6 ? 1 : 0;
    if (fi !== curFloor) { rig.setFloorMood(fi); curFloor = fi; }
  }

  // ── interior host ADAPTER — one player snapshot → world state TRACKS + camera (waypoint span
  //     via placeCamera, or appendix MINI-RAIL via a per-beat cached curve pair) + camera LIFE ──
  const life = createCameraLife();
  const _rp = new THREE.Vector3(), _rl = new THREE.Vector3();
  function interiorAdapter(snap) {
    const st = snap.state || {};
    if (st.elevatorDoors && world.elevator && !(elevSel && elevSel.active)) world.elevator.setDoors(st.elevatorDoors.open01);  // beats drive the doors — UNLESS the ritual is active (it owns the door timing then)
    const sp = snap.beat && snap.beat.span;
    if (sp && sp.rail) {
      // appendix mini-rail: same paired-sampling discipline as placeCamera (pos arc-length, look paired)
      const rc = snap.beat._rail || (snap.beat._rail = {
        pos: new THREE.CatmullRomCurve3(sp.rail.pos.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal'),
        look: new THREE.CatmullRomCurve3(sp.rail.look.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal'),
      });
      const nt = rc.pos.getUtoTmapping(clamp01(snap.p));
      rc.pos.getPoint(nt, _rp); camera.position.copy(_rp);
      rc.look.getPoint(nt, _rl); camera.lookAt(_rl);
      // rail fov: a beat may specify a wide fov (e.g. the elevator cab). Ease p^3 so it HOLDS the wide
      // head-on framing through close+ride and only narrows near the end (the reveal). Else START_FOV.
      const bf = snap.beat.fov, k = clamp01(snap.p), rfov = bf ? bf.from + (bf.to - bf.from) * k * k * k : START_FOV;
      if (Math.abs(camera.fov - rfov) > 1e-3) { camera.fov = rfov; camera.updateProjectionMatrix(); }
    } else {
      const t = sp && sp.wp0 != null ? lerpN(pathInfo.tOfWaypoint(sp.wp0), pathInfo.tOfWaypoint(sp.wp1), snap.p) : _curT;
      placeCamera(camera, path, t);
    }
    const y = camera.position.y, fi = y > FLOOR_Y[2] - 0.8 ? 2 : y > FLOOR_Y[1] + 0.6 ? 1 : 0;
    if (fi !== curFloor) { rig.setFloorMood(fi); curFloor = fi; }
    if (world.elevator && world.elevator.setCabY && !(elevSel && elevSel.cabLocked())) {   // the cab tracks the camera's floor — but NEVER moves while the ritual holds the doors (user-directed: no move until shut)
      const cy = Math.max(0, Math.min(FLOOR_Y[1], (y - 1.55) / (4.70 - 1.55) * FLOOR_Y[1]));
      world.elevator.setCabY(cy); world.elevator.setFloor(1 + cy / FLOOR_Y[1]);
    }
    const b = snap.beat;
    if (world.elevator && world.elevator.setLandingFloor) {                // WAIT: live countdown while I3w plays; else the last-write-wins latch (idempotent under seek/skip)
      if (b.landing) { const from = b.landing.from, cp = Math.min(1, snap.p / 0.72); world.elevator.setLandingFloor(Math.max(1, Math.round(from - cp * (from - 1)))); }
      else if (st.landingFloor != null) world.elevator.setLandingFloor(st.landingFloor);
    }
    if (world.elevator && world.elevator.setButton2) {                     // RIDE: live press animation while I4 plays; else the last-write-wins latch
      if (b.press) world.elevator.setButton2((snap.p - b.press.at) / 0.09);
      else if (st.button2Lit != null) world.elevator.setButton2(st.button2Lit);
    }
    life(camera, player.now, snap.dwellAmt, reduce, snap.gazeAnchor, snap.gazeAmt, snap.fovBias);
  }

  // the elevator's starting floor is RANDOM (1/2/3, equal chance) → the wait/countdown duration varies per session.
  // ?elevStart=N forces it (verification). The beats are built once here so player.seek stays deterministic this session.
  const _forced = +(new URLSearchParams(location.search).get('elevStart'));
  const startFloor = _forced >= 1 && _forced <= 3 ? _forced : 1 + Math.floor(Math.random() * 3);
  const INTERIOR_BEATS = buildInteriorBeats(startFloor);
  const player = extPlayer || createPlayer();
  player.register('int', INTERIOR_BEATS, interiorAdapter);
  player.setReduce(reduce);

  // ── seam v2: the mode MACHINE + the shared CAPTION system (film + tour) ──
  const ownMachine = !extMachine;                     // only dispose what WE created (L1 owns its instances)
  const machine = extMachine || createMachine({
    initial: mode === 'film' ? 'FILM_INT' : mode === 'tour' ? 'TOUR' : 'BOOT',
  });
  const captions = createCaptions({ reduce, texts: CAPTION_TEXT });

  // ── the interactive ELEVATOR CALL PANEL (int-walk). Reused by the film pause (below) + tour.js rides. ──
  const elevSel = createElevatorSelect({ camera, dom: renderer.domElement, world, THREE, captions, reduce, FLOOR_Y });

  const unsubs = [];                                   // shared player/machine may OUTLIVE this mount — unsubscribe on dispose
  unsubs.push(player.on('caption', (c) => captions.set(c)));
  unsubs.push(player.on('film:ended', () => { if (machine.is('FILM_INT')) machine.to('FILM_END'); }));

  // ── ELEVATOR STOPS THE FILM (user decision B) + the real-lift RITUAL (user-directed door TIMING): the guided
  //    film delivers the visitor into the cab, then the boundary into I4b FREEZES it and the elevator-scene
  //    ritual takes over the doors — dwell (~2s, buttons flash) → auto-close (regardless of any press) → and
  //    only once the doors are SHUT does the cab move: onRide RESUMES the film, which rides on to the altar,
  //    the ritual sliding the doors back open as the camera reaches 2F. Fires ONCE, only in the film (a tour
  //    ride plays I4b as a segment in CUTSCENE state → guarded out). ──
  let filmElevatorHandled = false;
  unsubs.push(player.on('beat:enter', ({ id }) => {
    if (id !== 'I4b' || filmElevatorHandled || player.inSegment() || !machine.is('FILM_INT')) return;
    filmElevatorHandled = true;
    player.pause();
    elevSel.open({ floors: [2], current: 1, mode: 'film', defaultFloor: 2,
      arriveTest: (y) => y >= 4.4,                        // the cab has reached 2F → slide the doors open
      onRide: () => player.resume(),                      // doors SHUT → the film rides on (cab rises, gated on cabLocked)
      onArrived: () => {} });                             // doors opened in sync; the film flows into I5 (altar)
  }));
  unsubs.push(player.on('cutscene:start', () => { life.reset(); if (machine.is('TOUR')) machine.to('CUTSCENE'); }));  // reset lag → no whip on frame 1
  unsubs.push(player.on('cutscene:end', () => { if (machine.is('CUTSCENE')) machine.to('TOUR'); }));
  unsubs.push(machine.on('change', ({ from, to }) => {
    // Only a completed film has a known walkable final view.
    // (USER DECISION 4: the tour spawns WHERE THE FILM ENDS — the altar-bookend pose is walkable)
    if (to === 'TOUR' && from !== 'CUTSCENE') {
      captions.set({ id: null });                       // clear any film dwell card before the first-person walk
      // fromFilmEnd = the film ran to completion (it toured BOTH floors) → tour marks both visited, so a later
      //   elevator trip is a RETURN (walk). A mid-film SKIP (from FILM_INT) only marks the floor you land on.
      const skipped = from === 'FILM_INT';
      if (skipped) {
        if (elevSel.active) elevSel.close();
        camera.fov = END_FOV;
        camera.updateProjectionMatrix();
      }
      beginTour({ skipped, atPose: from === 'FILM_END', fromFilmEnd: from === 'FILM_END' });
    }
  }));
  machine.setCheckpointProvider(() => ({ filmTime: player.now }));

  let tour = null;
  function beginTour(opts) {
    if (!tour) tour = startTour({ camera, world, renderer, composer, player, path, placeCamera, pathInfo, reduce, FLOOR_Y, THREE, captions, machine, beats: INTERIOR_BEATS, elevSel });
    tour.enterWalk(opts);
    return tour;
  }

  function tick() {
    if (!running) return;
    const dt = clock.getDelta();
    perfGuard(dt);
    rig.tick(clock.elapsedTime, world.lanterns);
    if (elevSel.active) elevSel.update(dt);                         // flash the call-panel buttons while a floor pick is open
    if (player.inSegment()) player.update(dt);                      // cutscene owns the camera (adapter sets it)
    else if (tour && tour.walking()) tour.update(dt);               // FirstPerson walk
    else if (driveMode === 'film') player.update(dt);               // the film timeline
    else { const target = frameProgress(dt); _curT += (target - _curT) * (1 - Math.exp(-dt / FOLLOW_TAU)); applyState(_curT); }
    composer.render();
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  if (driveMode === 'film') player.play();
  else if (driveMode === 'tour') beginTour();

  // ── 6) lift the mask (L1's, or self-created for the standalone test) once a frame is up ──
  const mask = ensureMask(mode);
  liftMask(mask, reduce);

  // resize — one path for the window event and the verification harness (setSize
  // is the composer wrapper: it also resizes the bloom + GTAO passes, not just RTs)
  function resize(w, h) {
    lastW = w; lastH = h;                              // perf-guard resizes at the current pixelRatio use these
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    setSize(w, h);
  }
  const onResize = () => resize(window.innerWidth, window.innerHeight);
  addEventListener('resize', onResize);

  // teardown — renderer + canvas are the HOST's; we never dispose those
  function dispose() {
    running = false;
    if (perfLevel > 0) { renderer.setPixelRatio(BASE_PR); renderer.setSize(lastW, lastH, false); }   // leave L1's renderer as found
    removeEventListener('resize', onResize);
    elevSel.dispose();                                 // tear down any open call-panel (DOM + flash rings + input)
    if (tour) { try { tour.dispose(); } catch (e) { console.warn('[interior] tour.dispose threw:', e); } tour = null; }
    // SEAM v2: if we borrowed L1's player/machine, don't strand them mid-cutscene (inSegment forever /
    // machine stuck in CUTSCENE would deadlock the next mount). Cancel the in-flight segment silently
    // (no dead-tour onDone) and unwind CUTSCENE→TOUR to a legal resumable state.
    if (extPlayer && player.inSegment()) player.cancelSegment();
    if (extMachine && machine.is('CUTSCENE')) machine.to('TOUR');
    unsubs.forEach((u) => { try { u && u(); } catch (e) {} });
    if (ownMachine) machine.dispose();
    captions.dispose();
    scene.traverse((o) => { if (o.geometry) o.geometry.dispose?.(); });
    disposeMaterials(world.materials);
    // the two elevator indicator materials are inline (not in the factory) → free them here, but null the
    // emissiveMap first so the MODULE-CACHED digit texture (shared with the next mount) is left intact.
    world.elevator?._indMats?.forEach((m) => { m.emissiveMap = null; m.dispose(); });
    rig.dispose();
    env.dispose?.();
    composer.passes?.forEach((p) => p.dispose?.());
    composer.renderTarget1?.dispose?.();
    composer.renderTarget2?.dispose?.();
  }

  // debug / verification API (decoupled screenshot harness drives setProgress → render)
  const api = {
    scene, camera, composer, world, rig, renderer, mode, dispose,
    setProgress(t) { t = clamp01(t); _curT = t; applyState(t); composer.render(); },   // EXACT — bypasses damping (deterministic hook)
    render() { composer.render(); },
    resize,
    followTau: FOLLOW_TAU,             // damping time-constant in use (introspection)
    get curT() { return _curT; },      // the damped progress the camera is actually following
    pause() { running = false; },
    resume() { if (!running) { running = true; clock.getDelta(); requestAnimationFrame(tick); } },
    // ── seam v2 / cinema handles ──
    player, machine, captions, pathInfo, elevSel, get tour() { return tour; }, beginTour,
    playCutscene(csId, o) { return beginTour().playCutscene(csId, o); },   // harness/hotspot convenience
    glideTo(stationId) { return beginTour().glideTo(stationId); },         // mobile station-glide (L1 tap-UI / harness)
    get stations() { return (tour || beginTour()).stations; },
    explore() { if (machine.is('FILM_END') || machine.is('FILM_INT')) machine.to('TOUR'); },   // end-card CTA
    skipFilm() { if (machine.is('FILM_INT')) { player.pause(); machine.to('TOUR'); } },        // begin at the entrance
    counts: {
      colliders: world.colliders.length,
      floors: world.floors.length,
      lanterns: world.lanterns.length,
    },
  };
  window.__interior = api;
  return api;
}

/* ── camera path: the USER-DRAWN journey (rebuild ADDENDUM §A, supersedes the synthesized §7) ──
   1F front-to-back HERO DOLLY along the drawn aisle (z≈1.75) → column slip → turn to the ELEVATOR →
   ride the stainless cab up (the vertical transition, NOT the stairs) → 2F ARRIVAL framing the
   ancestral ALTAR → the drawn 2F TOUR LOOP (round tables · window/eave side · deep secondary hall ·
   baoxiang) → back to the elevator. Transformed drawn-GLB nodes; furniture is held ≥1.2 m off this
   path (world.js). Position + look are SEPARATE centripetal CatmullRoms in world.js space (X=depth
   +street/−back, Z=width; 1F eye y=1.55, 2F eye y=4.95). The smoothing/sampling machinery
   (FOLLOW_TAU, getPointAt, setProgress, START_FOV) is untouched — only these arrays change. */
function makeCameraPath() {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const pos = [
    // — 1F: enter → deep hero dolly down the RIGHT/−Z side (past 都一处 wall + reception) → cross-turn LEFT to the ELEVATOR —
    V( 8.10, 1.55,  0.00),  // W0  THRESHOLD — just inside the storefront glass, centered, facing −X
    V( 6.30, 1.55, -1.40),  // W1  drift onto the drawn aisle (RIGHT/−Z per floorplan)
    V( 2.90, 1.55, -1.75),  // W2  abeam the central column (−z side) — the column-slip / red 都一处 reveal
    V(-0.60, 1.55, -1.75),  // W3  hero dolly deep down the spine (past reception + calligraphy, −Z)
    V(-2.41, 1.55, -1.30),  // W4  path end → begin the cross-turn toward the +Z elevator
    V(-2.41, 1.55,  1.20),  // W5  sweeping across to the LEFT (+Z)
    V(-2.41, 1.55,  2.45),  // W6  at the elevator threshold (doors open, +Z)
    // — ELEVATOR RIDE: into the +Z stainless cab, ascend (vertical transition; xz fixed = no bow) —
    V(-2.57, 1.55,  3.05),  // W7  inside the cab (1F)
    V(-2.57, 3.20,  3.05),  // W8  ascending — the 1F→2F mood flip fires here (y>4.0 just above)
    V(-2.57, 4.70,  3.05),  // W9  arriving 2F, doors about to open
    // — 2F: arrival (frames the ALTAR across the hall) → tour LOOP through the hall + secondary hall → back —
    V(-2.46, 4.95,  2.10),  // W10 ARRIVAL — exit the +Z cab; the ANCESTRAL ALTAR framed across the hall (−Z)
    V(-0.50, 4.95,  0.30),  // W11 glide into the main hall
    V( 1.80, 4.95, -0.50),  // W12 toward the eave-gallery / window side
    V( 0.50, 4.95,  2.50),  // W13 turn toward the secondary-hall threshold (+Z)
    V(-1.00, 4.95,  5.50),  // W14 cross into the secondary hall (花窗 scroll wall on −X)
    V(-2.00, 4.95,  8.00),  // W15 deep secondary hall — the baoxiang beat
    V( 2.00, 4.95,  7.00),  // W16 sweep back across the secondary hall
    V( 0.00, 4.95,  4.00),  // W17 return toward the threshold / main hall
    V(-2.46, 4.95,  2.10),  // W18 back at the +Z elevator (loop closes; bookend on the altar)
  ];
  const look = [
    V(-0.40, 1.55, -0.40),  // W0  down the spine (−X), matches spawnQuat
    V( 2.44, 1.85, -0.70),  // W1  ahead toward the column, red board emerging (−z face)
    V( 2.44, 2.05, -0.44),  // W2  onto the column's red 都一处 board (−z front face)
    V(-4.00, 1.60, -1.60),  // W3  deep toward the reception + 都一处 calligraphy wall (RIGHT/−Z)
    V(-4.20, 1.60, -0.30),  // W4  the reception / back-right corner
    V(-3.40, 1.55,  2.80),  // W5  toward the elevator doors (+Z/LEFT)
    V(-2.57, 1.60,  3.55),  // W6  into the cab (doors ahead, +z)
    V(-2.57, 1.75,  3.72),  // W7  cab interior (button wall), gaze lifting
    V(-2.57, 3.60,  3.72),  // W8  up inside the cab
    V(-2.30, 4.55,  2.30),  // W9  doors parting, gaze swinging out level toward the hall/altar (matches I4 reveal)
    V( 1.30, 4.55, -3.55),  // W10 THE ALTAR (x=1.3 on the −Z wall) — held hero frame across the hall
    V( 4.50, 4.55, -1.30),  // W11 the round tables + lanterns (window side)
    V( 5.50, 4.55, -2.50),  // W12 the eave gallery / demo corner
    V(-1.00, 4.55,  6.50),  // W13 into the secondary hall
    V(-8.40, 4.80,  6.20),  // W14 the 花窗 scroll wall (−X)
    V(-1.50, 4.50, 10.20),  // W15 the baoxiang facade (secondary-hall payoff)
    V(-8.40, 4.80,  8.00),  // W16 the 花窗 scroll wall, deeper
    V(-5.00, 4.70,  1.50),  // W17 back across toward the exhibit / hall
    V( 1.30, 4.55, -3.55),  // W18 bookend on the altar
  ];
  return {
    pos: new THREE.CatmullRomCurve3(pos, false, 'centripetal'),
    look: new THREE.CatmullRomCurve3(look, false, 'centripetal'),
  };
}

const _p = new THREE.Vector3(), _l = new THREE.Vector3();
function placeCamera(camera, path, t) {
  t = clamp01(t);
  // POSITION is arc-length sampled → EVEN velocity, unchanged (getPointAt(t) ≡ getPoint(getUtoTmapping(t))).
  // The LOOK curve is sampled at the SAME native parameter as the position, so look[i] stays PAIRED with
  // pos[i]: the two curves have different arc-lengths, and independent getPointAt would desync them — a
  // held hero frame (the altar arrival) would never land on its target. Pairing fixes the framing while
  // keeping even velocity, FOLLOW_TAU, setProgress and START_FOV intact.
  const nt = path.pos.getUtoTmapping(t);
  path.pos.getPoint(nt, _p); camera.position.copy(_p);
  path.look.getPoint(nt, _l); camera.lookAt(_l);
  const fov = START_FOV + (END_FOV - START_FOV) * smooth(t);
  if (Math.abs(camera.fov - fov) > 1e-3) { camera.fov = fov; camera.updateProjectionMatrix(); }
}

// find L1's black mask; in a standalone self-test synthesize one so we exercise the lift
function ensureMask(mode) {
  let m = document.getElementById('sc-enter-mask');
  if (!m && mode === 'selftest') {
    m = document.createElement('div');
    m.id = 'sc-enter-mask';
    Object.assign(m.style, { position: 'fixed', inset: '0', background: '#000', zIndex: '100', opacity: '1' });
    document.body.appendChild(m);
  }
  return m;
}

function liftMask(mask, reduce) {
  if (!mask) return;
  if (reduce) { mask.remove(); return; }
  mask.style.transition = 'opacity 480ms ease';
  requestAnimationFrame(() => { mask.style.opacity = '0'; });
  setTimeout(() => mask.remove(), 520);
}

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
