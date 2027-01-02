/* ============================================================
   interior/tour.js — the TOUR host adapter (L5). Composes on top of the shared
   cinema player: FirstPerson walk (reused verbatim from ../walk/controls.js) +
   the FLOOR-DISC hotspot family + the CUTSCENE handoff (CUT_IN → player.playSegment
   → CUT_OUT). Cutscenes replay literal contiguous slices of the SAME film timeline
   (shared segments) or appendix mini-rails (A0–A6 closeups).

   THE camera-ownership invariant (#3): during a cutscene the FirstPerson controller
   is FULLY disabled (fp.enabled=false AND fp.controls.enabled=false — three's
   PointerLockControls writes camera.quaternion in its own mousemove while locked —
   plus keys cleared); restored by an explicit setPose/blend at CUT_OUT — never a
   partial handoff. SKIP is atomic: state tracks make the segment END STATE (doors,
   floor mood, pose) reachable in one jump.

   ENTRY MODES: enterWalk() spawns at the 1F threshold (the ritual re-walk — the
   skip-from-exterior path, which also auto-plays cs_entry ONCE); enterWalk({atPose:
   true}) = the FILM→TOUR in-place camera-driver swap (USER DECISION 4: the tour
   spawns where the film ends — the 2F altar-bookend pose, walkable by design).

   NAV GATES (plan §6): invisible colliders pushed into the SHARED world.colliders —
   the staff-stair doorway plug (both floors) and the elevator cab mouth (toggles
   with cutscene state; re-arms only when the player is OUTSIDE the cab — never
   seals anyone in). world.js untouched.
   ============================================================ */
import { FirstPerson } from '../walk/controls.js';
import { createHotspots } from './hotspots.js';
import { CUTSCENES, LOCAL_CUTSCENES, HOTSPOTS, STATIONS } from './tour-data.js';
import { assertTimeline, assertStations } from '../cinema/timeline.js';

const easeIO2 = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

// Walk-side furniture COLLISION footprints from the INSTANCED tables/chairs. world.colliders stays walls-only
// (counts intact); we read each instance's world AABB → dedupe by XZ (a chair's ~6 instanced meshes collapse to
// one column spanning its full height) → cylinder {x,z,r,y0,y1}. Tiny settings/props (radius < 0.24m) are skipped.
function computeFurniture(world, THREE) {
  const map = new Map();
  const m4 = new THREE.Matrix4(), wbb = new THREE.Box3();
  world.group.updateWorldMatrix(true, true);
  world.group.traverse((o) => {
    if (!o.isInstancedMesh || !o.geometry) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox;
    if (Math.max((b.max.x - b.min.x) / 2, (b.max.z - b.min.z) / 2) < 0.24) return;   // skip tiny props
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m4); m4.premultiply(o.matrixWorld);
      wbb.copy(b).applyMatrix4(m4);
      const cx = (wbb.min.x + wbb.max.x) / 2, cz = (wbb.min.z + wbb.max.z) / 2;
      const r = Math.max((wbb.max.x - wbb.min.x) / 2, (wbb.max.z - wbb.min.z) / 2) * 0.82;   // 0.82 → snug to the real footprint, not the widest corner
      const key = Math.round(cx / 0.15) + '|' + Math.round(cz / 0.15);
      const ex = map.get(key);
      if (!ex) map.set(key, { x: cx, z: cz, r, y0: wbb.min.y, y1: wbb.max.y });
      else { ex.r = Math.max(ex.r, r); ex.y0 = Math.min(ex.y0, wbb.min.y); ex.y1 = Math.max(ex.y1, wbb.max.y); }
    }
  });
  return [...map.values()];
}

// on-screen tour controls — heritage-minimal, matched to the caption card (dark glass, gold hairline,
// serif). A SKIP-cutscene button (mouse/touch parity with Esc) + mobile PREV/NEXT stop arrows.
const UI_CSS = `
.tour-skip{position:fixed;top:max(20px,env(safe-area-inset-top,20px));right:max(20px,env(safe-area-inset-right,20px));
  display:none;align-items:center;gap:.7em;padding:9px 16px;z-index:95;cursor:pointer;
  background:rgba(15,10,6,.82);border:1px solid rgba(212,175,55,.24);border-radius:2px;color:#efe6d2;
  font-family:'Noto Serif SC','Songti SC',serif;font-size:13px;letter-spacing:.12em;
  -webkit-tap-highlight-color:transparent;transition:opacity .3s ease,border-color .3s ease;}
.tour-skip.on{display:inline-flex;}
.tour-skip:hover{border-color:rgba(212,175,55,.5);}
.tour-skip .k{opacity:.55;font-size:11px;letter-spacing:.16em;text-transform:uppercase;
  font-family:'Space Grotesk',system-ui,sans-serif;}
.tour-nav{position:fixed;left:50%;bottom:max(30px,env(safe-area-inset-bottom,30px));transform:translateX(-50%);
  display:none;gap:14px;z-index:94;}
.tour-nav.on{display:flex;}
.tour-arrow{width:52px;height:52px;border-radius:50%;cursor:pointer;padding:0;
  background:rgba(15,10,6,.82);border:1px solid rgba(212,175,55,.24);color:#efe6d2;
  font-family:'Noto Serif SC','Songti SC',serif;font-size:26px;line-height:1;
  display:flex;align-items:center;justify-content:center;-webkit-tap-highlight-color:transparent;
  transition:border-color .3s ease,background .3s ease;}
.tour-arrow:hover,.tour-arrow:active{border-color:rgba(212,175,55,.5);background:rgba(25,17,10,.9);}
@media (prefers-reduced-motion: reduce){.tour-skip,.tour-nav,.tour-arrow{transition:none;}}`;

export function startTour(ctx) {
  const { camera, world, renderer, player, placeCamera, path, pathInfo, reduce, FLOOR_Y, THREE, captions = null, beats = [], elevSel = null } = ctx;
  const dom = renderer.domElement;

  // fail LOUDLY at boot if a cutscene references a renamed/split/missing beat (contiguity too),
  // or if a mobile station points at a missing hotspot / edge
  assertTimeline(beats, CUTSCENES);
  assertStations(STATIONS, HOTSPOTS);

  // ── FirstPerson (heritage-house tuning: unhurried, weighty gait, no hopping). Starts DISABLED. ──
  const fp = new FirstPerson(camera, dom, { colliders: world.colliders, floors: world.floors });
  fp.walk = 2.7; fp.run = 4.6; fp.noJump = true; fp.enabled = false;   // FEEL: a strolling pace (was 3.2/5.2, which read hurried once momentum eased it in)
  fp.accelTau = 0.17; fp.decelTau = 0.12;                              // FEEL: weight — ease up to speed / coast to a stop
  fp.eye = 1.62;                                                       // eye height (a touch below the old 1.65 — reads more grounded)

  // ── walk-side furniture COLLISION (counts-intact): compute cylinder footprints from the INSTANCED tables/
  //    chairs (world.colliders stays walls-only at 64) and hand them to FirstPerson to push out of. Instanced
  //    meshes share one geometry; per-instance world AABBs → deduped by XZ (the ~6 meshes per chair collapse to
  //    one column spanning its full height). Tiny settings/props (bounding radius < 0.24m) are skipped. ──
  fp.furniture = computeFurniture(world, THREE);

  // ── hotspots — the floor-disc family (glow rides the EXISTING bloom, zero new passes) ──
  const hs = createHotspots(world.group, HOTSPOTS);
  // merge LOCAL (beat-less) cutscenes into the lookup — they're kept out of CUTSCENES so assertTimeline
  // (which requires every cutscene reference a real film beat) still passes; tour.js plays them locally.
  const csById = {}; for (const cs of [...CUTSCENES, ...LOCAL_CUTSCENES]) csById[cs.id] = cs;
  const stationById = (id) => STATIONS.find((s) => s.id === id);

  // reuse the glowing discs as MOBILE tap targets (no new geometry): a tap raycasts against them
  const tapTargets = []; const discByMesh = new Map();
  for (const d of hs.discs) { tapTargets.push(d.disc, d.mesh); discByMesh.set(d.disc, d); discByMesh.set(d.mesh, d); }

  // ── nav gates: invisible-but-raycastable plugs in the shared collider array ──
  const gateMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
  const gates = { plugs: [], cab: [] };
  for (const baseY of [FLOOR_Y[0], FLOOR_Y[1]]) {
    const mk = (w, h, d, x, y, z, arr) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), gateMat);
      m.position.set(x, y, z); world.group.add(m); arr.push(m); return m; };
    mk(0.16, 2.2, 0.95, -3.57, baseY + 1.1, 1.10, gates.plugs);   // staff-stair doorway plug (z 0.7–1.5, world.js:130)
    mk(2.10, 2.4, 0.12, -2.575, baseY + 1.2, 2.52, gates.cab);    // elevator cab mouth (doors at z 2.57)
  }
  for (const g of gates.plugs) world.colliders.push(g);              // staff-stair plugs are always live
  const inCabFootprint = () => {                                     // ELEV bounds x[-3.57,-1.58] z[2.57,3.74] (+margin); both cabs share x/z
    const p = camera.position;
    return p.x > -3.62 && p.x < -1.53 && p.z > 2.52 && p.z < 3.79;
  };
  function gateCab(on) {
    for (const g of gates.cab) {
      const i = world.colliders.indexOf(g);
      // never seal the player IN the cab — test the ACTUAL cab footprint, not a z half-space (a 2F
      // origin-return at z≥2.45 must NOT leave the mouth open → fall through the carved 2F floor hole).
      if (on && i < 0 && !inCabFootprint()) world.colliders.push(g);
      if (!on && i >= 0) world.colliders.splice(i, 1);
    }
  }
  gateCab(true);                                                     // arm the cab mouth through the guard (open if a handoff lands inside)

  // module-scope temporaries — no per-frame allocation
  const _fwd = new THREE.Vector3(), _to = new THREE.Vector3();
  const _p0 = new THREE.Vector3(), _q0 = new THREE.Quaternion();
  const _p1 = new THREE.Vector3(), _q1 = new THREE.Quaternion();

  let active = false;           // walk mode engaged (enterWalk called)
  let curFloor = 0;
  let clockT = 0;               // local seconds accumulator (cooldowns + hotspot breath; rAF-independent)
  const cooldownUntil = {};     // per-cutscene cooldown
  let ePrev = false, promptId = null, playedEntry = false;

  let blend = null;             // {phase:'in'|'out'} camera pose ease (CUT_IN → segment · CUT_OUT ← origin)
  let origin = null;            // captured origin pose (for returnMode 'origin')

  // ── input hardening + keyboard/no-pointer-lock nav (slice-3 / a11y) ──
  const RELOCK_MS = 1300;                            // browser post-unlock security window — no relock inside it
  const LOOK_SPEED = 1.7, MAX_PITCH = Math.PI / 2 - 0.28;   // arrow-key look (rad/s · pitch clamp ~±74°, matched to the mouse polar clamp in controls.js)
  const POINTER_SPEED = fp.controls.pointerSpeed;   // base (1.0) — zeroed for the first frame after each lock
  const lang = document.documentElement.lang.split('-')[0];
  const labels = {
    en: ['View details', 'Skip'], zh: ['查看详情', '跳过'], ja: ['詳細を見る', 'スキップ'],
    ko: ['자세히 보기', '건너뛰기'], fr: ['Voir les détails', 'Passer'], de: ['Details ansehen', 'Überspringen'],
    es: ['Ver detalles', 'Saltar'], ru: ['Подробнее', 'Пропустить'],
  };
  const [viewLabel, skipLabel] = labels[lang] || labels.en;
  const controls = ({
    ja:'矢印キーで見渡す · WASD で移動 · Tab で選択 · Enter または E で詳細 · Esc で終了',
    ko:'방향키로 둘러보기 · WASD 이동 · Tab 선택 · Enter 또는 E 상세 보기 · Esc 종료',
    fr:'Flèches pour regarder · WASD pour se déplacer · Tab pour sélectionner · Entrée ou E pour les détails · Échap pour quitter',
    de:'Pfeile zum Umsehen · WASD zum Bewegen · Tab zur Auswahl · Eingabe oder E für Details · Esc zum Beenden',
    es:'Flechas para mirar · WASD para moverte · Tab para seleccionar · Intro o E para ver detalles · Esc para salir',
    ru:'Стрелки — обзор · WASD — движение · Tab — выбор · Enter или E — подробнее · Esc — выход'
  })[lang] || (lang === 'zh' ? '方向键环顾 · WASD 移动 · Tab 选点 · Enter 或 E 观看 · Esc 退出'
    : 'Arrow keys to look around · WASD to move · Tab to select · Enter or E for details · Esc to exit');
  const A11Y_LABEL = '都一处 · ' + controls;
  function showPrompt(disc) {
    if (!disc) return captions.prompt(null);
    captions.prompt(disc.def.title, viewLabel, () => {
      if (!active || glide || blend || localCut || player.inSegment() || elevSel?.active) return;
      if (promptId !== disc.def.id) return;
      dom.focus({ preventScroll: true });
      activateDisc(disc, { explicit: true });
    });
  }
  const _eul = new THREE.Euler(0, 0, 0, 'YXZ');
  const a11y = { prev: null };                       // canvas attrs we may set → restored on dispose
  const _rm = [];                                    // input-listener removers (dispose)
  let inputBound = false;
  let lastUnlockAt = -1e9;                            // performance.now() of last unlock / lock-error (relock cooldown)
  let lockHinted = false;                            // keyboard fallback hint shown once per mount
  let kbFocus = null, enterEdge = false, prevFloor = 0;   // Tab-selected disc · Enter one-shot · floor tracker
  // ── mobile station-glide (slice-4): tap a disc → glide to its station; touch-drag = look ──
  let glide = null;                                  // {t,dur,fromP,fromQ,toP,toQ,look} tap-to-glide ease
  const _rc = new THREE.Raycaster();
  const _touch = { id: null, x: 0, y: 0, moved: 0, t0: 0 };
  const TOUCH_LOOK = 0.0026;                          // rad / px
  // ── int-walk additions: LOCAL (beat-less) cutscenes · tour-driven captions · station parking · on-screen UI ──
  let localCut = null;                               // active local cutscene: {cs,opts,t,travel,hold,rail}
  let csCaption = null;                              // tour-driven cutscene caption id (beat carries none / local)
  let curStationId = null;                           // parked / last-glided station (mobile arrows + look-limit anchor)
  let ui = null;                                     // { style, skip, nav } on-screen controls (built on first bind)
  const PARK_RADIUS = 1.5;                           // within this of a station (horizontal) → parked there
  // ── elevator scene (int-walk): visited FLOORS (world idx 0=1F · 1=2F) + the in-flight ride ──
  const visited = new Set();                          // a floor becomes visited once you free-walk it / the film toured it
  let elevRide = null;                               // { dir:'up'|'down', destFloor, firstVisit, phase } while a ride runs

  // ── spawn / walk ──
  function spawnThreshold() {
    fp.spawn({ x: 8.10, y: FLOOR_Y[0], z: 0.0 });   // eye added inside spawn → camera.y = 1.65
    camera.lookAt(7.10, 1.65, 0.0);                  // face −X down the spine (the ritual re-walk)
    curFloor = 0;
  }

  // pointer lock is a GESTURE-gated progressive enhancement — NEVER auto-lock (headless/iframe safe).
  // This also arms the KEYBOARD/no-lock path so the tour is fully playable without a mouse (a11y).
  function bindInput() {
    if (inputBound) return; inputBound = true;
    buildUI();                                        // skip-cutscene button + mobile prev/next arrows

    // the canvas becomes a focusable APPLICATION region so Tab/arrows/Enter reach the tour and AT
    // announces the control scheme on focus. Only attributes that were absent are added (+ restored).
    a11y.prev = { tab: dom.getAttribute('tabindex'), role: dom.getAttribute('role'), label: dom.getAttribute('aria-label') };
    if (a11y.prev.tab === null) dom.tabIndex = 0;
    if (a11y.prev.role === null) dom.setAttribute('role', 'application');
    if (a11y.prev.label === null) dom.setAttribute('aria-label', A11Y_LABEL);

    // click = the pointer-lock GESTURE. Gated by the relock cooldown so we never fire a request inside
    // the browser's post-unlock delay (that ALWAYS errors); if lock is unavailable → keyboard fallback.
    const onClick = (event) => {
      // A touch already selected a station in touchend. Ignore its synthetic click.
      if (event.pointerType === 'touch' || event.sourceCapabilities?.firesTouchEvents) return;
      if (!active || player.inSegment() || blend || localCut || fp.isLocked || (elevSel && elevSel.active)) return;
      // only request a lock with genuine TRANSIENT ACTIVATION — a request without it is a guaranteed
      // pointerlockerror (which three's addon console.errors). Falls back to keyboard/tap instead.
      if (navigator.userActivation && !navigator.userActivation.isActive) { offerKeyboard(); return; }
      if (performance.now() - lastUnlockAt < RELOCK_MS) { offerKeyboard(); return; }   // browser cooldown → fallback
      if (!fp.lock()) offerKeyboard();
    };
    dom.addEventListener('click', onClick); _rm.push(() => dom.removeEventListener('click', onClick));

    // FIRST-FRAME pointer-delta discard: zero pointerSpeed for ~2 rAF after lock so the initial (often
    // huge) movementX/Y burst can't whip the camera; restore to base afterwards.
    const onLock = () => {
      fp.controls.pointerSpeed = 0;
      requestAnimationFrame(() => requestAnimationFrame(() => { fp.controls.pointerSpeed = POINTER_SPEED; }));
    };
    const onUnlock = () => { lastUnlockAt = performance.now(); };            // arm the relock cooldown
    fp.controls.addEventListener('lock', onLock);
    fp.controls.addEventListener('unlock', onUnlock);
    _rm.push(() => { fp.controls.removeEventListener('lock', onLock); fp.controls.removeEventListener('unlock', onUnlock); });

    // the REAL pointerlockerror handler (three's addon only console.errors it): cool down + fall back,
    // no throw, no retry storm.
    const onLockErr = () => { lastUnlockAt = performance.now(); fp.controls.pointerSpeed = POINTER_SPEED; offerKeyboard(); };
    document.addEventListener('pointerlockerror', onLockErr); _rm.push(() => document.removeEventListener('pointerlockerror', onLockErr));

    // discrete keyboard nav — scoped to the CANVAS (fires only when it has focus) so the page's global
    // Tab/Enter are never hijacked. Continuous look/move is polled from fp.keys in update().
    const onKeyDown = (e) => {
      // Escape works AT ALL TIMES. This MUST sit above the walking-only guard below — that guard ignores
      //   every key while a cutscene/blend/local hold owns the camera, which is exactly why a visitor was
      //   trapped mid-cutscene. Mid-cutscene Escape SKIPS; while walking it EXITS (both announced for AT).
      if (e.code === 'Escape') {
        if (player.inSegment() || blend || localCut) doSkip();
        else { kbFocus = null; if (captions) { captions.prompt(promptId = null); captions.announce('已退出導覽 · 點擊或 Tab 重新進入'); } dom.blur(); }
        return;
      }
      if (!active || player.inSegment() || blend || localCut || (elevSel && elevSel.active)) return;
      switch (e.code) {
        case 'Tab':    e.preventDefault(); if (!fp.isLocked) cycleFocus(e.shiftKey ? -1 : 1); break;
        case 'Enter':  e.preventDefault(); enterEdge = true; break;                 // activate focused (gaze or Tab)
        case 'KeyH': case 'Slash': e.preventDefault(); announceControls(); break;   // re-read the controls (hint isn't once-only)
        case 'ArrowUp': case 'ArrowDown': case 'ArrowLeft': case 'ArrowRight':
        case 'Space':  e.preventDefault(); break;                                   // suppress page scroll while driving
      }
    };
    dom.addEventListener('keydown', onKeyDown); _rm.push(() => dom.removeEventListener('keydown', onKeyDown));

    // TOUCH / no-pointer-lock (slice-4): one-finger drag = look; a tap = glide-to-station / view.
    // Bound unconditionally — touch events simply never fire on mouse-only devices, so desktop is untouched.
    const onTouchStart = (e) => {
      if (!active || player.inSegment() || blend || localCut || glide || (elevSel && elevSel.active) || e.touches.length !== 1) { _touch.id = null; return; }
      const t = e.touches[0];
      _touch.id = t.identifier; _touch.x = t.clientX; _touch.y = t.clientY; _touch.moved = 0; _touch.t0 = performance.now();
    };
    const onTouchMove = (e) => {
      if (_touch.id === null || glide) return;
      let t = null; for (const c of e.touches) if (c.identifier === _touch.id) { t = c; break; }
      if (!t) return;
      const dx = t.clientX - _touch.x, dy = t.clientY - _touch.y;
      _touch.x = t.clientX; _touch.y = t.clientY; _touch.moved += Math.abs(dx) + Math.abs(dy);
      e.preventDefault();                                          // suppress page scroll / pull-to-refresh while looking
      if (!fp.isLocked) touchLook(dx, dy);
    };
    const onTouchEnd = () => {
      if (_touch.id === null) return;
      const tap = _touch.moved < 12 && performance.now() - _touch.t0 < 400;   // small + brief = a tap, not a drag
      const r = dom.getBoundingClientRect(), tx = _touch.x, ty = _touch.y;
      _touch.id = null;
      if (tap && !glide) handleTap(tx - r.left, ty - r.top, r.width, r.height);
    };
    dom.addEventListener('touchstart', onTouchStart, { passive: true });
    dom.addEventListener('touchmove', onTouchMove, { passive: false });   // non-passive: preventDefault must take
    dom.addEventListener('touchend', onTouchEnd, { passive: true });
    _rm.push(() => { dom.removeEventListener('touchstart', onTouchStart); dom.removeEventListener('touchmove', onTouchMove); dom.removeEventListener('touchend', onTouchEnd); });
  }

  // surface the keyboard/tap alternative when pointer lock is denied/unavailable (once per mount)
  function offerKeyboard() {
    if (lockHinted || !captions) return;
    lockHinted = true;
    captions.hint(matchMedia('(pointer: coarse)').matches ? viewLabel : controls);
  }

  // re-read the control scheme on demand (a11y: the offerKeyboard hint above is once-only; H / ? re-reads
  // it any time so a visitor who missed it isn't stuck). hint() both shows the chip AND speaks it to AT.
  function announceControls() {
    if (captions) captions.hint(controls);
  }

  // ── tour-driven caption: a cutscene whose beat carries no caption (the column slip) or a LOCAL cutscene
  //    (the 1738 wall) shows its own card here, so every disc's card matches its label. Cleared at CUT_OUT. ──
  function showCsCaption(id) { if (id && captions) { csCaption = id; captions.set({ id, dwell: true }); } }
  function clearCsCaption() { if (csCaption && captions) { captions.set({ id: null }); csCaption = null; } }

  // ── on-screen controls (built once on first input bind; removed on dispose) ──
  function buildUI() {
    if (ui) return;
    const style = document.createElement('style'); style.textContent = UI_CSS; document.head.appendChild(style);
    const skip = document.createElement('button');
    skip.type = 'button'; skip.className = 'tour-skip'; skip.setAttribute('aria-label', skipLabel);
    skip.textContent = skipLabel;
    skip.addEventListener('click', (e) => { e.preventDefault(); doSkip(); });
    const nav = document.createElement('div'); nav.className = 'tour-nav';
    const prev = document.createElement('button'); prev.type = 'button'; prev.className = 'tour-arrow';
    prev.setAttribute('aria-label', '上一站 · Previous stop'); prev.textContent = '‹';
    const next = document.createElement('button'); next.type = 'button'; next.className = 'tour-arrow';
    next.setAttribute('aria-label', '下一站 · Next stop'); next.textContent = '›';
    prev.addEventListener('click', (e) => { e.preventDefault(); stepStation(-1); });
    next.addEventListener('click', (e) => { e.preventDefault(); stepStation(1); });
    nav.appendChild(prev); nav.appendChild(next);
    document.body.appendChild(skip); document.body.appendChild(nav);
    ui = { style, skip, nav };
  }
  function showSkipBtn(on) { if (ui) ui.skip.classList.toggle('on', !!on); }
  function showArrows(on) { if (ui) ui.nav.classList.toggle('on', !!on); }

  // skip whatever cutscene is running (CUT_IN blend · film segment · LOCAL hold · CUT_OUT) → announce it
  function doSkip() {
    const inCut = !!blend || !!localCut || player.inSegment();
    skip();
    if (inCut && captions) captions.announce('已跳過');
  }

  // mobile PREV/NEXT: glide through the CURRENT floor's stops (station order = the walkable tour sequence;
  //   stops connect via each station's `edges`). One step per tap; glideTo guards against re-entry mid-glide.
  function stepStation(dir) {
    if (!active || blend || localCut || glide || player.inSegment()) return;
    const list = STATIONS.filter((s) => (s.floor ? 1 : 0) === curFloor);
    if (list.length < 2) return;
    let idx = list.findIndex((s) => s.id === curStationId);
    if (idx < 0) { const st = nearestStation(); idx = st ? list.indexOf(st) : 0; }
    glideTo(list[(idx + dir + list.length) % list.length].id);
  }

  // nearest same-floor station within PARK_RADIUS (else null) — drives the look-limit + the arrows' anchor
  function nearestStation() {
    let best = null, bestD = Infinity;
    for (const st of STATIONS) {
      if ((st.floor ? 1 : 0) !== curFloor) continue;
      const dx = camera.position.x - st.pos[0], dz = camera.position.z - st.pos[2], d = Math.hypot(dx, dz);
      if (d < bestD) { bestD = d; best = st; }
    }
    return best && bestD <= PARK_RADIUS ? best : null;
  }
  // clamp pitch to the parked station's up/down look-limit (no staring into the blank ceiling/floor).
  // Runs every walking frame BEFORE render, so it catches mouse-look, arrow-look and touch-look alike.
  function applyLookLimit() {
    const st = nearestStation();
    if (st) curStationId = st.id;                                  // keep the arrows' anchor in sync while parked
    const clamp = st && st.pitchClamp;
    if (!clamp) return;
    const lo = clamp[0] * Math.PI / 180, hi = clamp[1] * Math.PI / 180;
    _eul.setFromQuaternion(camera.quaternion);
    const cx = Math.max(lo, Math.min(hi, _eul.x));
    if (Math.abs(cx - _eul.x) > 1e-4) { _eul.x = cx; _eul.z = 0; camera.quaternion.setFromEuler(_eul); camera.updateMatrix(); }
  }

  // Tab / Shift+Tab cycle the discrete keyboard focus through the CURRENT floor's hotspots
  function cycleFocus(dir) {
    const list = hs.discs.filter((d) => (d.def.floor ? 1 : 0) === curFloor);
    if (!list.length) return;
    const cur = list.indexOf(kbFocus);
    const i = cur < 0 ? (dir > 0 ? 0 : list.length - 1) : (cur + dir + list.length) % list.length;
    kbFocus = list[i];
    if (captions) { showPrompt(kbFocus); captions.announce(`${kbFocus.def.title} · ${i + 1} / ${list.length} · ${viewLabel}`); }
    promptId = kbFocus.def.id;                    // keep gateHotspots in sync (no double announce)
  }

  // arrow-key look — the no-mouse equivalent of PointerLockControls (same YXZ euler + pitch clamp)
  function keyLook(dt) {
    const yaw = (fp.keys.ArrowLeft ? 1 : 0) - (fp.keys.ArrowRight ? 1 : 0);
    const pitch = (fp.keys.ArrowUp ? 1 : 0) - (fp.keys.ArrowDown ? 1 : 0);
    if (!yaw && !pitch) return;
    _eul.setFromQuaternion(camera.quaternion);
    _eul.y += yaw * LOOK_SPEED * dt;
    _eul.x = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, _eul.x + pitch * LOOK_SPEED * dt));
    _eul.z = 0;
    camera.quaternion.setFromEuler(_eul);
    camera.updateMatrix();                        // so fp.update's moveForward/Right read the fresh facing this frame
  }

  // one-finger drag look (touch analogue of mouse-look / arrow-look; same euler + pitch clamp)
  function touchLook(dx, dy) {
    _eul.setFromQuaternion(camera.quaternion);
    _eul.y -= dx * TOUCH_LOOK;
    _eul.x = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, _eul.x - dy * TOUCH_LOOK));
    _eul.z = 0;
    camera.quaternion.setFromEuler(_eul);
    camera.updateMatrix();
  }

  // shared activation path (gaze-E · keyboard-Enter/E · mobile-tap all funnel here)
  function activateDisc(d, options) {
    if (!d || (!d.def.cutsceneId && !d.def.elevator)) return;         // elevator discs activate without a cutsceneId
    hs.markSeen(d);
    kbFocus = null;
    if (d.def.elevator) { openElevator(); return; }                  // the lift → interactive call panel, not a plain cutscene
    if (captions) captions.announce(`${viewLabel} · ${d.def.title}`);
    playCutscene(d.def.cutsceneId, options);
  }

  // glide the walker to a STATION pose (touch/no-lock): ease pos+quat like a CUT_OUT, then hand back to walk
  function glideTo(stationId) {
    if (!active || player.inSegment() || blend || localCut || glide) return api;
    const st = stationById(stationId);
    if (!st || (st.floor ? 1 : 0) !== curFloor) return api;              // never glide across floors (ride the elevator)
    curStationId = st.id;                                               // arrival station (mobile arrows step from here)
    fp.enabled = false; fp.controls.enabled = false; fp.clearKeys();     // camera ownership during the glide
    if (captions) { captions.prompt(null); promptId = null; }
    _p0.copy(camera.position); _q0.copy(camera.quaternion);              // FROM
    camera.position.set(st.pos[0], st.pos[1], st.pos[2]);               // TO (compute target quat via lookAt, then restore)
    camera.lookAt(st.look[0], st.look[1], st.look[2]); _q1.copy(camera.quaternion);
    camera.position.copy(_p0); camera.quaternion.copy(_q0);
    const dur = reduce ? 0 : Math.min(1.2, 0.45 + _p0.distanceTo(_p1.set(st.pos[0], st.pos[1], st.pos[2])) * 0.06);
    glide = { t: 0, dur, fromP: _p0.clone(), fromQ: _q0.clone(), toP: _p1.clone(), toQ: _q1.clone(), look: st.look };
    return api;
  }
  function updateGlide(dt) {
    glide.t += dt;
    const k = glide.dur <= 0 ? 1 : easeIO2(Math.min(1, glide.t / glide.dur));
    camera.position.copy(glide.fromP).lerp(glide.toP, k);
    camera.quaternion.copy(glide.fromQ).slerp(glide.toQ, k);
    if (k >= 1) {
      const g = glide; glide = null;
      fp.setPose({ pos: [g.toP.x, g.toP.y, g.toP.z], look: g.look });    // land exactly; zero velY
      if (active) { fp.enabled = true; fp.controls.enabled = true; }      // hand back to walk (gaze gates the disc → prompt)
    }
  }

  // a mobile TAP in canvas-local px: raycast the discs → glide to the tapped disc's station, or (already there) view
  function handleTap(x, y, w, h) {
    _rc.setFromCamera({ x: (x / w) * 2 - 1, y: -((y / h) * 2 - 1) }, camera);
    const hit = _rc.intersectObjects(tapTargets, false)[0];
    if (!hit) return;
    const d = discByMesh.get(hit.object);
    if (!d || (d.def.floor ? 1 : 0) !== curFloor) return;                // ignore taps on another floor's disc
    const st = stationById(d.def.station);
    if (st) {
      const near = camera.position.distanceTo(_to.set(st.pos[0], st.pos[1], st.pos[2])) < 1.5;
      if (near) activateDisc(d); else glideTo(st.id);                     // 2nd tap (arrived) = view · 1st = glide
    } else activateDisc(d);
  }

  function enterWalk(opts = {}) {
    if (!active) {
      active = true;
      if (opts.skipped) {
        // Film frames include closeups and the lift shaft. Start at the first
        // walkable stop without replaying the introductory cutscene.
        const entrance = stationById('S0');
        fp.setPose(entrance);
        curStationId = entrance.id;
        curFloor = entrance.floor;
        gateCab(true);
        playedEntry = true;
      } else if (opts.atPose) {                             // FILM→TOUR in-place swap: keep the film's final pose
        fp.velY = 0; fp.onGround = false;
        curFloor = camera.position.y > FLOOR_Y[1] + 0.6 ? 1 : 0;
        // guard: a restored film pose could leave the camera INSIDE the sealed cab shaft — snapping y there
        // traps the walker behind the cab gate (1F) or drops them through the carved 2F floor hole.
        // Redirect to the safe lobby/arrival pose (the same spots the elevator cutscenes use).
        const p = camera.position, inShaft = p.x > -3.57 && p.x < -1.58 && p.z > 2.57 && p.z < 3.74;
        if (inShaft) {
          fp.setPose(curFloor === 1
            ? { pos: [-2.46, FLOOR_Y[1] + fp.eye, 2.10], look: [1.30, FLOOR_Y[1] + 1.55, -3.55] }   // 2F arrival, altar
            : { pos: [-2.20, FLOOR_Y[0] + fp.eye, 2.10], look: [4.0, FLOOR_Y[0] + fp.eye, 2.10] }); // 1F lobby, hall
          gateCab(true);   // player is now OUTSIDE the cab → arm the mouth (construction left it open, mid-ride)
        } else {
          camera.position.y = FLOOR_Y[curFloor] + fp.eye;   // settle to eye height (decision 4)
        }
      } else {
        spawnThreshold();
        // 門內 — the entry cutscene auto-plays ONCE at first THRESHOLD entry (not for in-place swaps)
        if (!playedEntry && csById.cs_entry) { playedEntry = true; playCutscene('cs_entry'); }
      }
      // the floor you arrive walking on is VISITED. If the FILM ran to completion it toured BOTH floors, so a
      //   later elevator trip is a RETURN (walk); a mid-film SKIP only credits the floor you actually land on.
      visited.add(curFloor);
      if (opts.fromFilmEnd) { visited.add(0); visited.add(1); }
      bindInput();
    }
    if (!player.inSegment() && !blend) { fp.enabled = true; fp.controls.enabled = true; }
    return api;
  }

  // ── pose helpers ──
  function facingDot(aim) {
    camera.getWorldDirection(_fwd); _fwd.y = 0;
    _to.set(aim.x - camera.position.x, 0, aim.z - camera.position.z);
    if (_fwd.lengthSq() < 1e-6 || _to.lengthSq() < 1e-6) return 0;
    return _fwd.normalize().dot(_to.normalize());
  }
  // the camera pose at a segment's START — direction-aware (reverse rides start at the top),
  // rail-aware (appendix mini-rails start at their own first/last control point)
  function poseAtSegStart(cs) {
    if (cs.local) {                                                   // LOCAL cutscene: start at its own mini-rail head
      const r = cs._rail || (cs._rail = {
        pos: cs.rail.pos.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
        look: cs.rail.look.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
      });
      camera.position.copy(r.pos[0]); camera.lookAt(r.look[0]);
      camera.fov = cs.fov || 45; camera.updateProjectionMatrix();
      _p1.copy(camera.position); _q1.copy(camera.quaternion);
      return camera.fov;
    }
    const rev = !!(cs.rate && cs.rate < 0);
    const b = player.beatById(cs.beats[rev ? cs.beats.length - 1 : 0]);
    const sp = b && b.span;
    if (sp && sp.rail) {
      const P = sp.rail.pos[rev ? sp.rail.pos.length - 1 : 0], L = sp.rail.look[rev ? sp.rail.look.length - 1 : 0];
      camera.position.set(P[0], P[1], P[2]); camera.lookAt(L[0], L[1], L[2]);
      camera.fov = b.fov ? (rev ? (b.fov.to != null ? b.fov.to : b.fov.from) : b.fov.from) : 45;   // match the segment's start fov (CUT_IN eases to it)
      camera.updateProjectionMatrix();
    } else {
      const wp = rev ? (sp && sp.wp1) : (sp && sp.wp0);
      placeCamera(camera, path, pathInfo.tOfWaypoint(wp == null ? 0 : wp));
    }
    _p1.copy(camera.position); _q1.copy(camera.quaternion);
    return camera.fov;
  }

  // ── CUT_IN — capture pose, ease to the segment start, then run the segment ──
  //    csId may be a string (a data-defined cutscene) OR an inline cs object (the live elevator rides).
  function playCutscene(csId, opts = {}) {
    const cs = typeof csId === 'string' ? csById[csId] : csId;
    if (!cs) { console.warn('[tour] no cutscene', csId); return; }
    if (player.inSegment() || blend || localCut || glide) return;   // one cutscene at a time (never over a glide/local)
    // The visible button must work immediately after a visitor skips the entry film.
    if (!opts.explicit && (cooldownUntil[csId] || 0) > clockT) return;

    // camera ownership → exclusive (invariant #3). Gating fp.update() is NOT enough: PointerLockControls'
    // onMouseMove writes camera.quaternion directly WHILE LOCKED, so it must be disabled too (pointer stays
    // locked through cutscenes by design → the mouse would otherwise fight the player-driven camera).
    fp.enabled = false; fp.controls.enabled = false; fp.clearKeys();
    gateCab(false);                                           // the ride needs the cab mouth open
    if (captions) { captions.prompt(null); promptId = null; }  // re-arm the chip for the origin-return re-gate
    showSkipBtn(true);                                        // Skip button visible for the whole cutscene (→ restoreWalk hides it)

    _p0.copy(camera.position); _q0.copy(camera.quaternion);   // FROM = current pose
    origin = { p: _p0.clone(), q: _q0.clone(), f: camera.fov };
    const toFov = poseAtSegStart(cs);                         // TO = segment start (sets camera; we capture)
    const dist = _p0.distanceTo(_p1);
    const dur = reduce ? 0 : (dist <= 6 ? 0.9 : 0.28);        // ≤6m 0.9s blend · >6m 0.28s quick cut (never fly through walls)

    blend = { phase: 'in', cs, opts, t: 0, dur,
      fromP: _p0.clone(), fromQ: _q0.clone(), fromF: origin.f,
      toP: _p1.clone(), toQ: _q1.clone(), toF: toFov };
    camera.position.copy(blend.fromP); camera.quaternion.copy(blend.fromQ);
    camera.fov = blend.fromF; camera.updateProjectionMatrix();
  }

  function updateBlend(dt) {
    blend.t += dt;
    const k = blend.dur <= 0 ? 1 : easeIO2(Math.min(1, blend.t / blend.dur));
    camera.position.copy(blend.fromP).lerp(blend.toP, k);
    camera.quaternion.copy(blend.fromQ).slerp(blend.toQ, k);
    camera.fov = blend.fromF + (blend.toF - blend.fromF) * k; camera.updateProjectionMatrix();
    if (k >= 1) {
      const b = blend; blend = null;
      if (b.phase === 'in') runSegment(b.cs, b.opts);         // CUT_IN done → play the film segment OR the local hold
      else restoreWalk(b.cs, b.opts);                         // blend-out complete → walk restored at origin
    }
  }

  // begin the CONTENT phase after CUT_IN: a film-beat segment (shared player) or a LOCAL mini-rail hold.
  // Either way, surface the cutscene's own caption when its beat doesn't carry one (column slip · 1738 wall).
  function runSegment(cs, opts) {
    if (cs.local) startLocalHold(cs, opts);
    else player.playSegment(cs, { rate: cs.rate || 1, onDone: () => cutOut(cs, opts) });
    if (cs.caption) showCsCaption(cs.caption);
  }

  // LOCAL cutscene hold — ease the camera along the cutscene's own mini-rail (a slow push-in) for `travel`
  // seconds, hold `hold` seconds on the subject, then CUT_OUT home. Driven from update() (never inSegment).
  function startLocalHold(cs, opts) {
    localCut = { cs, opts, t: 0, travel: reduce ? 0 : (cs.travel || 3.5), hold: reduce ? 0.8 : (cs.hold || 2.5), rail: cs._rail };
  }
  function updateLocalHold(dt) {
    localCut.t += dt;
    const { travel, hold, rail } = localCut;
    const k = travel <= 0 ? 1 : easeIO2(Math.min(1, localCut.t / travel));
    camera.position.copy(rail.pos[0]).lerp(rail.pos[1], k);
    _to.copy(rail.look[0]).lerp(rail.look[1], k); camera.lookAt(_to);
    if (localCut.t >= travel + hold) { const c = localCut; localCut = null; cutOut(c.cs, c.opts); }
  }

  function restoreWalk(cs, opts) {
    fp.velY = 0; fp.onGround = false; fp.clearKeys();
    gateCab(true);
    origin = null;
    showSkipBtn(false); clearCsCaption();                            // cutscene fully over → drop its UI + any tour-driven card
    if (active) { fp.enabled = true; fp.controls.enabled = true; }   // walk + mouse-look restored
    if (opts && opts.onDone) opts.onDone(cs);
  }

  // ── CUT_OUT — restore the walker exactly; 'origin' blends back ≤6m (must-fix INPUT #6); 'end' (the elevator)
  //    GLIDES the last short hop out of the cab to the arrival pose (was a hard ~1m teleport lurch) ──
  function cutOut(cs, opts) {
    cooldownUntil[cs.id] = clockT + (cs.cooldownMs || 1500) / 1000;
    clearCsCaption();                                                // content over → fade the tour-driven card as CUT_OUT begins
    if (cs.returnMode === 'end' && cs.endSpawn) {
      curFloor = cs.endFloor || 0;
      const es = cs.endSpawn;
      _p1.set(es.pos[0], es.pos[1], es.pos[2]);
      const dist = camera.position.distanceTo(_p1);
      if (!reduce && dist <= 3.2 && dist > 0.02) {                    // GLIDE the exit (a step out of the cab), not a teleport
        _p0.copy(camera.position); _q0.copy(camera.quaternion);
        camera.position.copy(_p1); camera.lookAt(es.look[0], es.look[1], es.look[2]); _q1.copy(camera.quaternion);
        camera.position.copy(_p0); camera.quaternion.copy(_q0);
        blend = { phase: 'out', cs, opts, t: 0, dur: 0.75,
          fromP: _p0.clone(), fromQ: _q0.clone(), fromF: camera.fov,
          toP: _p1.clone(), toQ: _q1.clone(), toF: camera.fov };
      } else {
        fp.setPose({ pos: es.pos, look: es.look });                  // reduced-motion / already-there → snap
        restoreWalk(cs, opts);
      }
    } else if (origin) {
      const dist = camera.position.distanceTo(origin.p);
      if (!reduce && dist <= 6) {                                     // ease home — never fly through walls
        blend = { phase: 'out', cs, opts, t: 0, dur: 0.9,
          fromP: camera.position.clone(), fromQ: camera.quaternion.clone(), fromF: camera.fov,
          toP: origin.p.clone(), toQ: origin.q.clone(), toF: origin.f };
      } else {
        fp.setPose({ pos: [origin.p.x, origin.p.y, origin.p.z] });
        camera.quaternion.copy(origin.q);
        camera.fov = origin.f; camera.updateProjectionMatrix();
        restoreWalk(cs, opts);
      }
    } else restoreWalk(cs, opts);
  }

  // SKIP — atomic jump to the segment END STATE (doors, floor mood, pose). State tracks make this free.
  function skip() {
    if (localCut) { const c = localCut; localCut = null; cutOut(c.cs, c.opts); return; }   // local hold → straight to CUT_OUT
    if (blend) {
      const b = blend; blend = null;
      if (b.phase === 'in') {
        if (b.cs.local) { cutOut(b.cs, b.opts); return; }    // local CUT_IN → skip straight home (no segment to reach)
        runSegment(b.cs, b.opts);                            // beat CUT_IN → start the segment, then jump it to its end-state below
      }
      else { fp.setPose({ pos: [b.toP.x, b.toP.y, b.toP.z] }); camera.quaternion.copy(b.toQ); camera.fov = b.toF; camera.updateProjectionMatrix(); restoreWalk(b.cs, b.opts); return; }
    }
    if (player.inSegment()) player.skipSegment();
  }

  // ── hotspot gating — GAZE (dist<radius && looking-at-target) OR the Tab-selected disc; E/Enter activate;
  //     prompt chip + aria-live follow focus (a11y: focus + activation are ANNOUNCED, not just DWELL) ──
  function gateHotspots() {
    const eNow = !!fp.keys.KeyE, eEdge = eNow && !ePrev; ePrev = eNow;
    const enterNow = enterEdge; enterEdge = false;
    let gazeFocus = null;
    for (const d of hs.discs) {
      const def = d.def;
      const onFloor = (def.floor ? 1 : 0) === curFloor;
      const dx = camera.position.x - def.anchor.x, dz = camera.position.z - def.anchor.z;
      const dist = Math.hypot(dx, dz);                                 // horizontal only (never degenerate up close)
      const aim = def.gazeTarget || def.anchor;
      const gated = onFloor && active && fp.enabled &&
        dist < (def.radius || 2.2) && facingDot(aim) > (def.lookDot || 0.90);
      if (gated && !gazeFocus) gazeFocus = d;                          // first gated wins the gaze prompt/E
      hs.setFocus(d, (gated || d === kbFocus) ? 1 : 0);               // light gaze-gated OR the Tab-selected disc
    }
    // explicit keyboard selection wins the prompt/activation; else the gaze target
    const kbValid = kbFocus && (kbFocus.def.floor ? 1 : 0) === curFloor;
    const focused = kbValid ? kbFocus : gazeFocus;
    if (captions) {
      const id = focused ? focused.def.id : null;
      if (id !== promptId) {
        promptId = id;
        showPrompt(focused);
        if (focused) captions.announce(`${focused.def.title} · ${viewLabel}`);   // hotspot focus → SR
      }
    }
    if (focused && (eEdge || enterNow) && (focused.def.cutsceneId || focused.def.elevator)) activateDisc(focused);   // activation → SR + cutscene / the lift
  }

  // ── the per-frame update (called by interior-entry's tick when walking() && !inSegment) ──
  function update(dt) {
    clockT += dt;
    if (elevSel && elevSel.selecting) {                               // the call PANEL owns input + the camera is held (dwell/closing/wait). NOT during riding/arriving — the ride's own CUT_IN blend must still advance here.
      hs.update(clockT, reduce); showArrows(false); return;
    }
    if (glide) updateGlide(dt);
    else if (localCut) updateLocalHold(dt);                           // LOCAL cutscene (beat-less closeup) owns the camera
    else if (blend) updateBlend(dt);
    else {
      fp.kbDrive = !fp.isLocked;                                       // keyboard/no-lock fallback moves WASD+gravity
      if (!fp.isLocked) keyLook(dt);                                   // arrow-key look (mouse owns look while locked)
      fp.update(dt);
      applyLookLimit();                                               // keep the view framed while parked at a stop
      gateHotspots();
    }
    hs.update(clockT, reduce);
    curFloor = camera.position.y > FLOOR_Y[1] + 0.6 ? 1 : 0;          // 3F deferred (user decision 1)
    if (curFloor !== prevFloor) {                                     // elevator carried us → drop a now-off-floor Tab pick
      prevFloor = curFloor;
      visited.add(curFloor);                                          // arriving on a floor by walking/riding marks it seen
      curStationId = null;                                           // and forget the previous floor's parked-station anchor
      if (kbFocus && (kbFocus.def.floor ? 1 : 0) !== curFloor) { kbFocus = null; if (captions) captions.prompt(promptId = null); }
    }
    // mobile prev/next arrows: shown only when there's no pointer-lock (a phone / keyboard visitor can't
    //   walk stop-to-stop) and the camera is free. The Skip button is driven by playCutscene / restoreWalk.
    showArrows(active && !blend && !localCut && !glide && !fp.isLocked);
  }

  // ── ELEVATOR SCENE — the interactive lift. openElevator() runs on the elevator disc; it takes camera
  //    ownership, then: UP = board the cab (the film-identical inside SELECT: freeze head-on, buttons flash,
  //    pick ②) → ride; DOWN = a call-panel pick → ride down. A FIRST visit to a floor rides straight into
  //    that floor's guided flythrough (the film's own 2F beats); a RETURN drops you into free walk on arrival. ──
  const SPAWN = {
    1: () => ({ pos: [-2.46, FLOOR_Y[1] + fp.eye, 2.10], look: [1.30, FLOOR_Y[1] + 1.55, -3.55] }),   // 2F arrival, altar
    0: () => ({ pos: [-2.20, FLOOR_Y[0] + fp.eye, 2.10], look: [4.0, FLOOR_Y[0] + fp.eye, 2.10] }),    // 1F lobby, hall
  };

  function openElevator() {
    if (!elevSel || player.inSegment() || blend || localCut || glide || elevSel.active || !active) return;
    const from = curFloor, dest = from === 0 ? 1 : 0;                 // the only other built floor (3F deferred)
    fp.enabled = false; fp.controls.enabled = false; fp.clearKeys();  // camera ownership for the whole board/select/ride
    if (fp.isLocked) { try { document.exitPointerLock(); } catch (e) {} }   // release the lock so the panel/cursor works
    gateCab(false);                                                   // the ride needs the cab mouth open
    if (captions) { captions.prompt(null); promptId = null; }
    showSkipBtn(true);
    if (from === 0) rideUp(dest);                                     // board → inside-select → ride up
    else rideDown(dest);                                             // panel-select → ride down
  }

  // UP — ONE segment that boards + rides, PAUSED at the I4b boundary (beat listener below) for the inside
  //   select. A FIRST visit continues the segment into the 2F guided flythrough (I5..I10); a RETURN stops at I4b.
  function rideUp(dest) {
    const firstVisit = !visited.has(dest);
    elevRide = { dir: 'up', destFloor: dest, firstVisit, phase: 'board' };
    const beatsUp = firstVisit ? ['I3w', 'I4a', 'I4b', 'I5', 'I6', 'I7', 'I8', 'I9', 'I10'] : ['I3w', 'I4a', 'I4b'];
    playCutscene({ id: 'cs_elev_up_live', beats: beatsUp, returnMode: 'end', endSpawn: SPAWN[1](), endFloor: 1 },
      { onDone: onElevatorDone });
  }

  // DOWN — no authored 2F step-in rail → the RITUAL runs at the 2F cab (panel-select): the doors dwell open,
  //   then auto-close, and only then the descent (I4b reversed) rides down; the ritual slides the doors open at 1F.
  //   1F is always visited, so DOWN is always the efficient "ride → walk" path.
  function rideDown(dest) {
    elevRide = { dir: 'down', destFloor: dest, firstVisit: false, phase: 'ritual' };
    elevSel.open({ floors: [1], current: 2, mode: 'tour', defaultFloor: 1,
      arriveTest: (y) => y <= 1.7,                          // the cab has reached 1F → slide the doors open
      onRide: () => startRideDown(dest), onArrived: () => {} });
  }
  function startRideDown(dest) {
    if (elevRide) elevRide.phase = 'riding';
    playCutscene({ id: 'cs_elev_dn_live', beats: ['I4b'], rate: -1, returnMode: 'end', suppressCaptions: true,
      endSpawn: SPAWN[0](), endFloor: 0 }, { onDone: onElevatorDone });
  }

  // when the UP segment reaches I4b (head-on inside the cab, doors open) FREEZE it and hand the doors to the
  //   RITUAL (dwell → auto-close → ride). Guarded to OUR up ride only (never the down ride / the film — separate).
  //   resumeElevatorUp is the ritual's onRide: doors SHUT → the segment rides on (the cab rises, gated on cabLocked).
  const offBeat = player.on('beat:enter', ({ id }) => {
    if (id !== 'I4b' || !elevRide || elevRide.dir !== 'up' || elevRide.phase !== 'board' || !player.inSegment()) return;
    elevRide.phase = 'ritual';
    player.pause();
    elevSel.open({ floors: [2], current: 1, mode: 'tour', defaultFloor: 2,
      arriveTest: (y) => y >= 4.4, onRide: resumeElevatorUp, onArrived: () => {} });
  });
  _rm.push(offBeat);

  function resumeElevatorUp() {
    if (elevRide) elevRide.phase = 'riding';
    player.resume();
  }
  function onElevatorDone() {                                         // ride ended (or was skipped) → cutOut already walked us out
    const r = elevRide; elevRide = null;
    if (r) visited.add(r.destFloor);
    // arrival: un-light the pressed floor button(s) (real-lift behavior). Also clears the shared I4b ②-latch
    //   that the adapter drove during the ride — so a DOWN trip doesn't leave ② lit next to the picked ①.
    for (const f of [1, 2, 3]) { const fn = world.elevator && world.elevator['setButton' + f]; if (fn) fn(0); }
  }

  function dispose() {
    active = false; fp.enabled = false; fp.controls.enabled = false; fp.clearKeys();
    clearCsCaption();                                                // drop any tour-driven card before teardown
    if (ui) { try { ui.skip.remove(); ui.nav.remove(); ui.style.remove(); } catch (e) {} ui = null; }
    _rm.forEach((f) => { try { f(); } catch (e) {} }); _rm.length = 0; inputBound = false;
    if (a11y.prev) {                                    // restore only the canvas attrs WE added
      if (a11y.prev.tab === null) dom.removeAttribute('tabindex');
      if (a11y.prev.role === null) dom.removeAttribute('role');
      if (a11y.prev.label === null) dom.removeAttribute('aria-label');
      a11y.prev = null;
    }
    fp.controls.pointerSpeed = POINTER_SPEED;          // undo any in-flight first-frame discard
    fp.destroy();     // removes window key listeners + disposes the PointerLockControls document listeners
    for (const g of [...gates.plugs, ...gates.cab]) {
      const i = world.colliders.indexOf(g); if (i >= 0) world.colliders.splice(i, 1);
      world.group.remove(g); g.geometry.dispose();
    }
    gateMat.dispose();
    hs.dispose();
  }

  const api = {
    enterWalk, update, playCutscene, skip, dispose, glideTo, openElevator,
    walking: () => active,
    get fp() { return fp; }, get hotspots() { return hs; }, get stations() { return STATIONS; },
    get inCutIn() { return !!blend; }, get gliding() { return !!glide; },
    get visited() { return [...visited]; }, get elevRide() { return elevRide; },
  };
  return api;
}
