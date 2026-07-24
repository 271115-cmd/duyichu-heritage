import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

// First-person controller: PointerLock look, WASD move, gravity + floor follow with
// step-up (so stairs are climbable), and per-axis raycast collision against walls.
export class FirstPerson {
  constructor(camera, domElement, world) {
    this.controls = new PointerLockControls(camera, domElement);
    // ── LOOK: slightly deliberate mouse sensitivity + a PITCH CLAMP so you can't roll the view fully
    //    vertical (disorienting). polarAngle: 0=up · π/2=horizon · π=down → clamp to ~±74° off the horizon. ──
    this.controls.pointerSpeed = 0.9;
    this.controls.minPolarAngle = 0.28;   // ~74° above the horizon
    this.controls.maxPolarAngle = Math.PI - 0.28;   // ~74° below
    this.camera = camera;
    this.domElement = domElement;
    this.world = world; // { colliders, floors }
    this.keys = Object.create(null);

    this.eye = 1.65;
    this.radius = 0.45;
    this.walk = 4.2;
    this.run = 7.5;
    this.gravity = 24;
    this.jump = 7.2;
    this.stepUp = 0.5;     // max height the player auto-climbs (stairs)
    this.velY = 0;
    this.onGround = false;

    // ── FEEL: momentum (weight) — horizontal velocity EASES toward the input target instead of snapping.
    //    accel = ramp up to speed / change direction; decel = coast to a stop when you release. Heavier =
    //    larger τ. Kills the stiff instant-on/off. (setPose/spawn zero these so a teleport never drifts.) ──
    this.accelTau = 0.15;  // s — ease-in time constant while a key is held
    this.decelTau = 0.11;  // s — coast-down time constant when input released (a touch snappier than accel)
    this.velX = 0; this.velZ = 0;   // world-space horizontal velocity
    // ── FEEL: subtle vertical head-bob, tied to the gait (distance × speed); grounded + moving only. Applied
    //    as a per-frame OFFSET on top of the floor-follow eye height (never accumulates). Tasteful, no bounce. ──
    this.bobAmp = 0.021;   // m — peak vertical travel (subtle; a gentle rise/fall, not a bounce)
    this.bobRate = 0.34;   // gait cycles per metre → footfall ≈ 2·walk·bobRate ≈ 1.85 Hz at a 2.7 m/s stroll
                           //   (a real walking cadence; the old 1.85 buzzed at ~10 Hz — a tremble, not a gait)
    this._bobPhase = 0; this._bobBlend = 0;   // blend 0..1 eases the bob in/out with movement

    this.enabled = true;   // tour disables this during cutscenes — camera ownership is exclusive
    this.noJump = false;   // heritage house: no hopping when set (tour mode)
    this.kbDrive = false;  // keyboard/no-pointer-lock fallback: run WASD move + gravity even when unlocked
                           // (mouse-look still needs lock; the tour drives arrow-key look separately)

    this._down = new THREE.Raycaster(); this._down.far = this.eye + 1.2;
    this._side = new THREE.Raycaster();
    this._dir = new THREE.Vector3();
    this._tmp = new THREE.Vector3();
    this._fwd = new THREE.Vector3();
    this._rgt = new THREE.Vector3();

    // ── walk-side furniture collision (counts-intact): a list of {x,z,r,y0,y1} cylinder footprints the
    //    tour computes from the INSTANCED tables/chairs (world.colliders stays walls-only) — the walker
    //    is pushed out of any whose column it enters. Empty until the tour supplies them. ──
    this.furniture = [];
    this.furnRadius = 0.30;   // body half-width added to each furniture footprint radius (smaller than the 0.45 wall radius so you can brush past)

    // store bound handlers so destroy() can remove them (else they leak on every remount)
    this._onKeyDown = (e) => { this.keys[e.code] = true; };
    this._onKeyUp = (e) => { this.keys[e.code] = false; };
    addEventListener('keydown', this._onKeyDown);
    addEventListener('keyup', this._onKeyUp);
  }

  // full teardown — remove the global key listeners AND the PointerLockControls document listeners
  destroy() {
    removeEventListener('keydown', this._onKeyDown);
    removeEventListener('keyup', this._onKeyUp);
    if (this.controls.isLocked) { try { this.controls.unlock(); } catch (e) {} }
    this.controls.dispose?.();   // three r183: dispose() → disconnect() removes mousemove/pointerlock listeners
  }

  // Request pointer lock DEFENSIVELY. PointerLockControls.lock() fires an UNCAUGHT
  // element.requestPointerLock() promise (three r183) — on failure (e.g. a relock issued
  // inside the browser's post-unlock security delay) that promise REJECTS and would surface
  // as an unhandled rejection, and the addon's own onPointerlockerror only console.errors.
  // We call requestPointerLock ourselves and swallow the rejection; the caller listens to the
  // document 'pointerlockerror' event to drive the keyboard/station fallback. Returns whether a
  // request was actually issued (false = API absent → caller falls back immediately, no error).
  lock() {
    const el = this.domElement;
    if (!el || typeof el.requestPointerLock !== 'function') return false;
    let p;
    try { p = el.requestPointerLock({ unadjustedMovement: false }); }
    catch (e) { return false; }                       // sync throw (very old engines)
    if (p && typeof p.catch === 'function') p.catch(() => {});   // async reject → handled via the error event
    return true;
  }
  get isLocked() { return this.controls.isLocked; }
  spawn(v) { this.camera.position.set(v.x, v.y + this.eye, v.z); this.velY = 0; this.velX = 0; this.velZ = 0; }

  // ── tour additive API (camera-ownership handoff for cutscenes) ──
  clearKeys() { for (const k in this.keys) this.keys[k] = false; }
  getPose() { return { pos: this.camera.position.clone(), quat: this.camera.quaternion.clone() }; }
  // setPose — place the player EXACTLY (pos is already at eye height, e.g. a cutscene endSpawn);
  // look is a world-space point. Zeroes vertical velocity so the floor-follow settles cleanly.
  setPose({ pos, look }) {
    if (pos) this.camera.position.set(pos[0], pos[1], pos[2]);
    if (look) this.camera.lookAt(look[0], look[1], look[2]);
    this.velY = 0; this.velX = 0; this.velZ = 0; this.onGround = false; this.clearKeys();
  }

  // clamp a single-axis horizontal move against colliders; allows wall sliding
  _clampAxis(pos, ax, dist) {
    if (dist === 0) return 0;
    this._dir.set(0, 0, 0); this._dir[ax] = Math.sign(dist);
    // cast from chest height (above stair steps so low steps don't read as walls)
    this._side.set(this._tmp.set(pos.x, pos.y - 0.6, pos.z), this._dir);
    this._side.far = Math.abs(dist) + this.radius;
    const hit = this._side.intersectObjects(this.world.colliders, false)[0];
    if (hit && hit.distance < Math.abs(dist) + this.radius) {
      return Math.max(0, hit.distance - this.radius) * Math.sign(dist);
    }
    return dist;
  }

  update(dt) {
    // move when locked (mouse-look FPS) OR when the keyboard/no-lock fallback is armed.
    if (!this.enabled || (!this.isLocked && !this.kbDrive)) return;
    dt = Math.min(dt, 0.05);
    const pos = this.camera.position;

    // input → DESIRED world-space horizontal velocity (camera-relative basis; PointerLockControls handles yaw)
    const f = (this.keys.KeyW ? 1 : 0) - (this.keys.KeyS ? 1 : 0);
    const r = (this.keys.KeyD ? 1 : 0) - (this.keys.KeyA ? 1 : 0);
    const speed = (this.keys.ShiftLeft || this.keys.ShiftRight) ? this.run : this.walk;
    let desX = 0, desZ = 0;
    if (f || r) {
      this._fwd.set(0, 0, -1).applyQuaternion(this.camera.quaternion); this._fwd.y = 0; this._fwd.normalize();
      this._rgt.set(1, 0, 0).applyQuaternion(this.camera.quaternion); this._rgt.y = 0; this._rgt.normalize();
      desX = this._fwd.x * f + this._rgt.x * r; desZ = this._fwd.z * f + this._rgt.z * r;
      const len = Math.hypot(desX, desZ) || 1; desX = desX / len * speed; desZ = desZ / len * speed;
    }
    // MOMENTUM — ease velocity toward the target (accel while driving, decel when coasting to a stop)
    const k = 1 - Math.exp(-dt / ((desX || desZ) ? this.accelTau : this.decelTau));
    this.velX += (desX - this.velX) * k;
    this.velZ += (desZ - this.velZ) * k;
    if (Math.abs(this.velX) < 1e-3) this.velX = 0;
    if (Math.abs(this.velZ) < 1e-3) this.velZ = 0;
    if (this.velX || this.velZ) {
      const mx = this._clampAxis(pos, 'x', this.velX * dt); pos.x += mx;
      const mz = this._clampAxis(pos, 'z', this.velZ * dt); pos.z += mz;
      if (Math.abs(mx) < Math.abs(this.velX * dt) - 1e-4) this.velX *= 0.25;   // hit a wall → bleed the into-wall velocity (no "sticking")
      if (Math.abs(mz) < Math.abs(this.velZ * dt) - 1e-4) this.velZ *= 0.25;
      this._pushFurniture(pos);                                                // walk-side push-out of table/chair footprints
    }

    // gravity + vertical integration
    this.velY -= this.gravity * dt;
    if (this.onGround && this.keys.Space && !this.noJump) { this.velY = this.jump; this.onGround = false; }
    pos.y += this.velY * dt;

    // floor follow / step-up: ray down to nearest floor below the head
    this._down.set(this._tmp.set(pos.x, pos.y + 0.2, pos.z), DOWN);
    const g = this._down.intersectObjects(this.world.floors, false)[0];
    if (g) {
      const targetY = g.point.y + this.eye;
      if (pos.y <= targetY + this.stepUp) {     // grounded (or a climbable step)
        pos.y = targetY;
        this.velY = 0;
        this.onGround = true;
      } else {
        this.onGround = false;                   // in the air above the floor
      }
    } else {
      this.onGround = false;                     // over a void (e.g. stairwell) → fall
    }

    // ── head-bob — a subtle vertical rise/fall tied to the gait, applied as an OFFSET on top of the
    //    floor-follow eye height (the next floor-follow resets pos.y to the base, so it never accumulates).
    //    Blends in/out with movement + scales with speed; grounded only. Tasteful — no bounce. ──
    const spd = Math.hypot(this.velX, this.velZ);
    const wantBob = this.onGround && spd > 0.25 ? 1 : 0;
    this._bobBlend += (wantBob - this._bobBlend) * (1 - Math.exp(-dt / 0.12));
    if (spd > 0.05) this._bobPhase += spd * dt * this.bobRate;                  // phase advances with distance travelled
    const amt = this._bobBlend * Math.min(1, spd / this.walk);
    if (amt > 0.001) pos.y += Math.sin(this._bobPhase * Math.PI * 4) * this.bobAmp * amt;   // ×4 → two footfalls per gait cycle
  }

  // push the walker OUT of any furniture footprint column it has entered (walk-side collision; world.colliders
  //   stays walls-only). Each footprint is a cylinder {x,z,r,y0,y1}; we only collide when the eye is within its
  //   vertical band (so 2F furniture never blocks a 1F walker). Shallowest-overlap push keeps it from jittering.
  _pushFurniture(pos) {
    const F = this.furniture;
    if (!F || !F.length) return;
    const footY = pos.y - this.eye;                            // the walker occupies the column [footY, eye]
    for (let i = 0; i < F.length; i++) {
      const c = F[i];
      if (footY >= c.y1 || pos.y <= c.y0) continue;            // the body column doesn't overlap this piece's [y0,y1] (e.g. 2F furniture, a 1F walker)
      const dx = pos.x - c.x, dz = pos.z - c.z;
      const d2 = dx * dx + dz * dz, R = c.r + this.furnRadius;
      if (d2 >= R * R || d2 < 1e-6) continue;
      const d = Math.sqrt(d2), push = R - d;
      pos.x += (dx / d) * push; pos.z += (dz / d) * push;      // shove radially out to the footprint edge
      this.velX = 0; this.velZ = 0;                            // kill the into-furniture velocity
    }
  }
}

const DOWN = new THREE.Vector3(0, -1, 0);
