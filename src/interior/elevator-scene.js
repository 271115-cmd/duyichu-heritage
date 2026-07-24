/* ============================================================
   interior/elevator-scene.js — the elevator RITUAL controller (int-walk).

   The visitor is inside the cab, doors open. This module runs the real-lift TIMING
   (user-directed) and owns the doors over time:
     DWELL (~2s, doors open, buttons flashing — you may pick a floor)
       → CLOSING (~1.8s, doors slide to fully shut, on their OWN timer regardless of any pick)
       → [cab may now move] RIDING (doors held shut; the HOST drives the camera + setCabY)
       → ARRIVING (~1.3s, doors slide open at the destination) → done.
   A floor pick ONLY sets the destination: picked during the dwell → the cab rides right
   after the doors shut; not yet picked → the cab WAITS (doors shut) until a pick, then rides.

   Door TIMING is ours (we call world.elevator.setDoors(open01) over time; rooms drives the
   cab+landing leaves in sync). Cab MOVEMENT is the host's, GATED on cabLocked() so setCabY
   never runs until the doors have reached 0. The host provides `arriveTest(cameraY)` (when
   the ride has reached the destination) + `onRide(dest)` (start the camera ride) + `onArrived()`.

   Every rooms button extension is FEATURE-DETECTED (setButton1/3 / buttons map / setButtonGlow)
   with a self-drawn fallback ring — see refs/interior-elevator-seam.md.
   ============================================================ */

const PANEL_CSS = `
.elev-panel{position:fixed;left:50%;bottom:max(28px,env(safe-area-inset-bottom,28px));transform:translateX(-50%);
  z-index:96;display:flex;flex-direction:column;align-items:center;gap:10px;padding:16px 20px 14px;
  background:rgba(15,10,6,.86);border:1px solid rgba(212,175,55,.26);border-radius:3px;color:#efe6d2;
  font-family:'Noto Serif SC','Songti SC',serif;-webkit-tap-highlight-color:transparent;
  box-shadow:0 10px 40px rgba(0,0,0,.5);opacity:0;transition:opacity .34s ease;}
.elev-panel.on{opacity:1;}
.elev-panel .t{font-size:12.5px;letter-spacing:.22em;opacity:.72;}
.elev-panel .t .k{font-family:'Space Grotesk',system-ui,sans-serif;font-size:10.5px;opacity:.6;letter-spacing:.14em;}
.elev-row{display:flex;gap:12px;}
.elev-btn{min-width:58px;padding:11px 8px 8px;cursor:pointer;background:rgba(28,19,11,.7);
  border:1px solid rgba(212,175,55,.28);border-radius:2px;color:#efe6d2;display:flex;flex-direction:column;
  align-items:center;gap:3px;font-family:inherit;transition:border-color .25s ease,background .25s ease,box-shadow .25s ease;}
.elev-btn .n{font-size:22px;line-height:1;}
.elev-btn .l{font-size:10.5px;letter-spacing:.14em;opacity:.7;}
.elev-btn:hover,.elev-btn:focus-visible{border-color:rgba(212,175,55,.62);background:rgba(40,27,15,.86);outline:none;}
.elev-btn.go{border-color:rgba(212,175,55,.6);animation:elevPulse 1.5s ease-in-out infinite;}
.elev-btn.picked{border-color:rgba(212,175,55,.85);background:rgba(60,42,18,.92);animation:none;box-shadow:0 0 14px 1px rgba(212,175,55,.5);}
.elev-btn.here{opacity:.5;cursor:default;}
.elev-btn.soon{opacity:.32;cursor:not-allowed;}
@keyframes elevPulse{0%,100%{box-shadow:0 0 0 0 rgba(212,175,55,0);}50%{box-shadow:0 0 16px 1px rgba(212,175,55,.4);}}
@media (prefers-reduced-motion: reduce){.elev-panel{transition:none;}.elev-btn.go{animation:none;border-color:rgba(212,175,55,.7);}}`;

const FLOOR_LABEL = { 1: '一層 · 大堂', 2: '二層 · 祖龕', 3: '三層' };
const FLOOR_GLYPH = { 1: '①', 2: '②', 3: '③' };

export function createElevatorSelect(ctx) {
  const { world, THREE, dom, camera, captions = null, reduce = false } = ctx;
  const el = () => world.elevator;

  // ── ritual timing (seconds) — the user-directed dwell / auto-close / arrival-open ──
  const DWELL = reduce ? 0.6 : 2.0;    // doors held open, buttons flashing (pick anytime)
  const CLOSE = reduce ? 0.5 : 1.8;    // doors slide fully shut (on their own timer)
  const OPEN = reduce ? 0.5 : 1.3;     // doors slide open at the destination

  let state = 'idle';                  // idle | dwell | closing | wait | riding | arriving
  let cfg = null;                      // { floors, current, mode, defaultFloor, arriveTest, onRide, onArrived, onCancel }
  let destFloor = null;
  let phaseT = 0;                      // seconds inside the current timed phase
  let ui = null;
  const rings = [];                    // self-drawn flash halos (child of cab)
  let flashT = 0;
  const _rc = new THREE.Raycaster();

  const setDoors = (o) => { const e = el(); if (e && e.setDoors) e.setDoors(Math.max(0, Math.min(1, o))); };

  // ── which meshes are the buttons? rooms `buttons` map → userData.floor → geometry scan (by cab-local Y) ──
  function buttonMeshFor(floor) {
    const e = el(); if (!e) return null;
    if (e.buttons && e.buttons[floor]) return e.buttons[floor];
    if (!e.cab) return null;
    const cyls = e.cab.children.filter((o) => o.geometry && o.geometry.type === 'CylinderGeometry' &&
      o.geometry.parameters && Math.abs((o.geometry.parameters.radiusTop || 0) - 0.078) < 0.02);
    for (const c of cyls) if (c.userData && c.userData.floor === floor) return c;
    const yFor = { 1: 0.96, 2: 1.20, 3: 1.44 };           // world.js buildElevator panel layout: ①@0.96 · ②@1.20 · ③@1.44 (bottom→top)
    if (yFor[floor] == null) return null;
    let best = null, bestD = 0.12;
    for (const c of cyls) { const d = Math.abs(c.position.y - yFor[floor]); if (d < bestD) { bestD = d; best = c; } }
    return best;
  }
  function setButtonLit(floor, on) { const e = el(); if (!e) return; const fn = e['setButton' + floor]; if (fn) fn(on ? 1 : 0); }

  // FLASH — a self-drawn additive halo ring per selectable button (child of the cab so it rides with it);
  //   prefers a rooms emissive pulse if present. Cleared on close.
  function armFlash(floors) {
    const e = el(); if (!e || !e.cab) return;
    for (const f of floors) {
      const btn = buttonMeshFor(f); if (!btn) continue;
      const geo = new THREE.RingGeometry(0.085, 0.14, 30);
      const mat = new THREE.MeshBasicMaterial({ color: 0xffd68a, transparent: true, opacity: 0, side: THREE.DoubleSide,
        depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false });
      const ring = new THREE.Mesh(geo, mat);
      ring.position.copy(btn.position); ring.position.z += 0.015; ring.renderOrder = 7; ring.frustumCulled = false;
      e.cab.add(ring); rings.push({ ring, floor: f, useRooms: !!e.setButtonGlow });
    }
  }
  function disarmFlash() {
    const e = el();
    for (const r of rings) {
      if (r.useRooms && e && e.setButtonGlow) e.setButtonGlow(r.floor, 0);
      if (r.ring.parent) r.ring.parent.remove(r.ring);
      r.ring.geometry.dispose(); r.ring.material.dispose();
    }
    rings.length = 0;
  }
  function driveFlash(dt) {
    flashT += dt; const e = el();
    const glow = reduce ? 0.6 : 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(flashT * 3.2));
    for (const r of rings) {
      const on = r.floor !== destFloor ? glow : 0.9;       // the picked button holds steady-bright; the rest pulse
      if (r.useRooms && e && e.setButtonGlow) e.setButtonGlow(r.floor, on);
      else r.ring.material.opacity = on;
    }
  }

  // ── on-screen floor panel (accessible + mobile primary; also the desktop click target) ──
  function buildPanel() {
    const style = document.createElement('style'); style.textContent = PANEL_CSS; document.head.appendChild(style);
    const panel = document.createElement('div'); panel.className = 'elev-panel';
    panel.setAttribute('role', 'group'); panel.setAttribute('aria-label', '電梯 · 選擇樓層');
    const title = document.createElement('div'); title.className = 't';
    const pickable = cfg.floors.map((f) => f).join(' · ');
    title.innerHTML = `選擇樓層 <span class="k">${pickable}</span>`;
    const row = document.createElement('div'); row.className = 'elev-row';
    const btns = {};
    for (const f of [1, 2, 3]) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'elev-btn';
      const selectable = cfg.floors.includes(f), isHere = f === cfg.current, soon = !selectable && !isHere;
      if (isHere) b.classList.add('here'); else if (soon) b.classList.add('soon'); else b.classList.add('go');
      b.innerHTML = `<span class="n">${FLOOR_GLYPH[f]}</span><span class="l">${FLOOR_LABEL[f]}</span>`;
      b.setAttribute('aria-label', `${FLOOR_LABEL[f]}${isHere ? ' · 目前所在' : soon ? ' · 待開放' : ''}`);
      if (soon || isHere) b.disabled = true;
      else b.addEventListener('click', (e) => { e.preventDefault(); pick(f); });
      row.appendChild(b); btns[f] = b;
    }
    panel.appendChild(title); panel.appendChild(row); document.body.appendChild(panel);
    requestAnimationFrame(() => panel.classList.add('on'));
    ui = { style, panel, btns };
  }
  function teardownPanel() { if (!ui) return; try { ui.panel.remove(); ui.style.remove(); } catch (e) {} ui = null; }
  function panelActive() { return state === 'dwell' || state === 'closing' || state === 'wait'; }

  // ── input: number keys + a raycast click/tap on the 3D buttons ──
  const _rm = [];
  function bindInput() {
    const onKey = (e) => {
      if (!panelActive()) return;
      if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); cancel(); return; }
      const m = /^(?:Digit|Numpad)([123])$/.exec(e.code);
      if (m) { e.preventDefault(); e.stopImmediatePropagation(); const f = +m[1]; if (cfg.floors.includes(f)) pick(f); else nudge(f); }
    };
    document.addEventListener('keydown', onKey, true);
    _rm.push(() => document.removeEventListener('keydown', onKey, true));
    const castPick = (clientX, clientY) => {
      const r = dom.getBoundingClientRect();
      _rc.setFromCamera({ x: ((clientX - r.left) / r.width) * 2 - 1, y: -(((clientY - r.top) / r.height) * 2 - 1) }, camera);
      for (const f of cfg.floors) { const btn = buttonMeshFor(f); if (btn && _rc.intersectObject(btn, false).length) { pick(f); return true; } }
      return false;
    };
    const onClick = (e) => { if (panelActive()) castPick(e.clientX, e.clientY); };
    dom.addEventListener('click', onClick); _rm.push(() => dom.removeEventListener('click', onClick));
    const onTouch = (e) => { if (panelActive() && e.changedTouches[0]) { const t0 = e.changedTouches[0]; if (castPick(t0.clientX, t0.clientY)) e.preventDefault(); } };
    dom.addEventListener('touchend', onTouch, { passive: false }); _rm.push(() => dom.removeEventListener('touchend', onTouch));
  }
  function unbindInput() { _rm.forEach((f) => { try { f(); } catch (e) {} }); _rm.length = 0; }

  function nudge(floor) { if (captions) captions.announce(floor === cfg.current ? '您已在此樓層' : '該樓層暫未開放'); }

  // A floor pick ONLY sets the destination + lights that button. It NEVER closes the doors or moves the cab.
  //   The cab rides after the doors auto-close (if picked during the dwell) OR the instant you pick while the
  //   doors are already shut (state 'wait').
  function pick(floor) {
    if (!panelActive() || !cfg.floors.includes(floor)) return;
    destFloor = floor;
    setButtonLit(floor, true);
    if (ui && ui.btns[floor]) { ui.btns[floor].classList.remove('go'); ui.btns[floor].classList.add('picked'); }
    if (captions) captions.announce(`前往 ${FLOOR_LABEL[floor]}`);
    if (state === 'wait') beginRide();                    // doors already shut → ride now
  }
  // Esc: commit the default floor (proceed) without waiting for a manual pick — but the doors still run their
  //   own timing (a skip is via the tour's own skip, not here).
  function cancel() {
    if (!panelActive()) return;
    if (destFloor == null && cfg.defaultFloor != null) pick(cfg.defaultFloor);
    if (cfg.onCancel) cfg.onCancel();
  }

  // ── public: begin the ritual (doors open, dwell) ──
  //   { floors, current, mode, defaultFloor, arriveTest(cameraY)->bool, onRide(dest), onArrived(), onCancel? } ──
  function openSelect(o) {
    if (state !== 'idle') return;
    cfg = Object.assign({ floors: [], current: 1, mode: 'tour', defaultFloor: null, arriveTest: () => true,
      onRide: () => {}, onArrived: () => {}, onCancel: null }, o);
    if (cfg.defaultFloor == null) cfg.defaultFloor = cfg.floors[0];
    destFloor = null; state = 'dwell'; phaseT = 0; flashT = 0;
    for (const f of cfg.floors) setButtonLit(f, false);   // start UNLIT (the flash invites the press)
    setDoors(1);                                          // doors OPEN for the dwell
    armFlash(cfg.floors); buildPanel(); bindInput();
    if (captions) captions.hint('選擇樓層 · 點按樓層鍵或按數字 · 門將自動關閉');
  }

  function beginRide() {                                  // doors are fully shut + a floor is chosen → hand the camera ride to the host
    state = 'riding'; phaseT = 0;
    teardownPanel(); disarmFlash(); unbindInput();
    if (captions) captions.prompt(null);
    cfg.onRide(destFloor);                                // host resumes the film / plays the descent
  }

  // We OWN the doors while active: setDoors EXPLICITLY every tick (the adapter yields door control to us — see
  //   interior-entry — so the beats' leftover open keyframe can't re-open the leaves mid-ride).
  function update(dt) {
    if (state === 'idle') return;
    if (panelActive()) driveFlash(dt);
    if (state === 'dwell') {
      setDoors(1);                                                   // held OPEN, buttons flashing (pick anytime)
      phaseT += dt;
      if (phaseT >= DWELL) { state = 'closing'; phaseT = 0; }        // AUTO-close on the timer, pick or not
    } else if (state === 'closing') {
      phaseT += dt;
      setDoors(1 - Math.min(1, phaseT / CLOSE));                     // slide shut
      if (phaseT >= CLOSE) { setDoors(0); if (destFloor != null) beginRide(); else state = 'wait'; }   // shut → ride (if picked) else WAIT
    } else if (state === 'wait') {
      setDoors(0);                                                   // doors SHUT, cab held; waiting for a pick (pick() → beginRide)
    } else if (state === 'riding') {
      setDoors(0);                                                   // held SHUT through the ride (the cab tracks the camera; the doors do not)
      if (cfg.arriveTest(camera.position.y)) { state = 'arriving'; phaseT = 0; }   // reached the destination floor
    } else if (state === 'arriving') {
      phaseT += dt;
      setDoors(Math.min(1, phaseT / OPEN));                         // slide open at the destination
      if (phaseT >= OPEN) { setDoors(1); const done = cfg.onArrived; state = 'idle'; cfg = null; destFloor = null; if (done) done(); }
    }
  }

  function close() {                                     // hard teardown (dispose / interrupt)
    if (state === 'idle') return;
    state = 'idle'; destFloor = null; cfg = null;
    disarmFlash(); teardownPanel(); unbindInput();
    if (captions) captions.prompt(null);
  }
  function dispose() { close(); }

  return {
    open: openSelect, update, close, dispose,
    pick,                                                // host may force a destination (e.g. a keyboard fallback)
    get active() { return state !== 'idle'; },           // the ritual owns input/camera-gating while not idle
    get selecting() { return panelActive(); },           // the PANEL is up (dwell/closing/wait) — tour freezes walk
    cabLocked: () => panelActive(),                      // setCabY must NOT run until the doors are shut + the ride begins
    get state() { return state; },
    get mode() { return cfg && cfg.mode; },
  };
}
