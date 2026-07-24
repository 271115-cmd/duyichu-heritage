/* ============================================================
   interior/film-beats.js — INTERIOR_BEATS I1–I10 (waypoint spans over the corrected,
   post-orientation-fix drawn path W0–W18) + HERO gaze ANCHORS + the tour-only
   APPENDIX beats A0–A6 (local mini-rails; act:'appendix' → excluded from the film
   schedule, playable only as cutscene segments). The camera is driven by the shared
   player (cinema/player.js); this file is pure DATA.

   DWELL DISCIPLINE (the "first-time visitor" feel): every hero dwell holds 3–5s
   with its gaze LOCK extended to cover the whole dwell (lock ≈ (1−at)·travel + hold),
   so the camera stays ON the hero while the caption card is up — no early release.
   Elevator doors ride the I4 keyframe track; floor mood derives from camera.y.
   ============================================================ */
import { FLOOR_Y } from './world.js';
import { beat } from '../cinema/timeline.js';

const V = (x, y, z) => ({ x, y, z });
const y1 = FLOOR_Y[1];   // 2F floor base 3.4

// HERO world-space gaze anchors (corrected sides: 都一处 calligraphy + altar are −Z/RIGHT; elevator +Z/LEFT)
export const ANCHORS = {
  signboard:  V(2.20, 2.00, -3.55),   // 1F hero 都一处 gilt signboard (−Z right feature wall)
  column:     V(2.44, 2.10, -0.47),   // 1F central column red board (−z front face, world.js:276)
  cabDoors:   V(-2.57, y1 + 1.40, 2.57),  // elevator door center, hall-facing (+Z)
  altarScroll: V(1.30, y1 + 1.85, -3.62), // 2F emperor ancestral scroll — the emotional peak (−Z)
  lanterns:   V(1.50, y1 + 2.10, 1.50),   // 2F hero lantern cluster
  scrollWall: V(-8.40, y1 + 1.60, 6.50),  // 2F 花窗 scroll wall (secondary hall, −X)
  baoxiang:   V(-1.50, y1 + 1.10, 10.20), // 2F 包厢 facade (far +z wall)
  vitrines:   V(-6.55, y1 + 1.00, 0.15),  // 2F exhibit vitrines before the shaft-facade lattice
  windowBay:  V(7.60, y1 + 0.60, -2.60),  // 2F 临窗 bay table + 老宋 backsplash
};

// waypoint-span beats (wp0→wp1 resolved to arc-length t by the interior adapter's pathInfo).
// A FACTORY: the elevator's starting floor (1/2/3, chosen randomly at mount) sets the wait duration
// (fixed seconds per floor the cab must travel to reach you), so INTERIOR_BEATS is built per session.
export function buildInteriorBeats(startFloor = 2) {
  const FLOOR_TIME = 1.6, DOOR_OPEN = 1.3;                                        // fixed sec/floor of travel · then the door-open slide
  const waitTravel = Math.abs(startFloor - 1) * FLOOR_TIME + DOOR_OPEN + 0.5;     // countdown + open + a beat to settle
  return [
  beat({ id: 'I1', span: { wp0: 0, wp1: 1 }, travel: 5.0, quiet: true,
    state: [{ at: 0, set: { button2Lit: 0, landingFloor: 1 } }] }),   // reset the elevator latch channels at t0 → idempotent under any seek (button lights only after I4's press)
  // ── I2 THE BOARD — the first-time visitor turns to the gilt 都一处 and STAYS (3.5s locked dwell) ──
  beat({ id: 'I2', span: { wp0: 1, wp1: 2 }, travel: 5.0, dwell: { hold: 3.5, pushIn: 0.04 },
    gaze: [{ at: 0.5, anchor: ANCHORS.signboard, lock: 6.0 }],           // locked through the whole dwell
    caption: { id: 'cap-jinzipian', at: 0.55, hold: 0.6 } }),
  beat({ id: 'I2b', span: { wp0: 2, wp1: 3 }, travel: 4.5, quiet: true,  // column slip — a glance at the red board
    gaze: [{ at: 0.15, anchor: ANCHORS.column, lock: 2.0 }] }),
  beat({ id: 'I3', span: { wp0: 3, wp1: 5 }, travel: 6.0, quiet: true }),   // ends in the HALL facing the elevator (not nose-to-the-doors)
  // ── I3w WAIT — you reach the elevator and WAIT in the hall: the camera faces the whole facade (closed doors +
  //    the hall-side LANDING indicator), which counts the arriving cab down startFloor→1 (FLOOR_TIME each), then
  //    the doors OPEN. QUIET. Duration is dynamic (the farther the cab, the longer the wait). ──
  beat({ id: 'I3w', quiet: true, travel: waitTravel, fov: { from: 55, to: 55 }, landing: { from: startFloor },
    state: [{ at: 1.0, set: { landingFloor: 1 } }],                               // LAST-WRITE-WINS latch: the cab has reached 1 (skip/seek past the wait stays correct)
    span: { rail: {
      pos: [[-2.41, 1.55, 1.25], [-2.50, 1.55, 1.70]],                            // waiting in the hall, a small step toward the elevator
      look: [[-2.575, 1.82, 2.70], [-2.575, 1.88, 2.78]],                         // the elevator facade — closed doors + the landing indicator above
    } },
    doors: [
      { at: 0.00, floor: 0, open01: 0 },   // CLOSED — the cab is still on another floor, arriving
      { at: 0.72, floor: 0, open01: 0 },   // still closed through the countdown
      { at: 1.00, floor: 0, open01: 1 },   // OPEN — the cab has arrived (the last ~1.3s door slide)
    ] }),
  // ── I4 ELEVATOR — SPLIT into I4a (step in, doors open, buttons UNLIT) + I4b (close · ride · open) so the
  //    guided film can PAUSE at the boundary and hand the floor CHOICE to the visitor (int-walk elevator scene,
  //    user decision B: the film freezes here, the buttons flash, you press ② — then the ride resumes to the
  //    altar). Together they reproduce the original 9.0s I4 arc; walk pauses the player on `beat:enter I4b`. ──
  // I4a — STEP IN → pull back to the cab BACK WALL, HEAD-ON to the door/button wall. Doors OPEN throughout,
  //   button ② UNLIT (the visitor hasn't chosen yet). fov held WIDE (82) so the whole panel frames for the pick.
  beat({ id: 'I4a', travel: 3.2, quiet: true, fov: { from: 82, to: 82 },
    span: { rail: {
      pos: [
        [-2.50, 1.55, 1.70],   // in the hall, doors open (matches I3w end)
        [-2.575, 1.55, 2.95],  // walk in through the doorway
        [-2.575, 1.55, 3.60],  // pulled back to the BACK WALL — HEAD-ON (the pause/select frame)
      ],
      look: [
        [-2.575, 1.82, 2.75],  // toward the elevator doors — walking in (continuous with I3w's look)
        [-2.15, 1.55, 2.35],   // quick pivot to the DOORS + buttons (right-forward, not the back corner)
        [-2.575, 1.78, 2.00],  // STRAIGHT −z at the door-wall CENTRE (a hair up so the indicator is in frame)
      ],
    } },
    doors: [
      { at: 0.00, floor: 0, open01: 1 },   // open — stepping in
      { at: 1.00, floor: 0, open01: 1 },   // still OPEN — held for the pause/select (you choose from here)
    ] }),
  // I4b — the RIDE (rise only). Begins at the same head-on back-wall pose (continuous with I4a); button ② LATCHES
  //   lit at p0 (the picked floor stays lit through the ride). NO doors track: the elevator-scene RITUAL owns the
  //   doors over time (dwell → auto-close BEFORE this beat resumes → held shut through the rise → arrival-open
  //   when the camera reaches 2F). The cab tracks the camera, GATED so it can't rise until the doors are shut.
  beat({ id: 'I4b', travel: 5.8, quiet: true, fov: { from: 82, to: 47.6 },
    state: [{ at: 0.0, set: { button2Lit: 1 } }],   // LAST-WRITE-WINS latch: floor-② stays lit through the ride (skip/seek safe)
    span: { rail: {
      pos: [
        [-2.575, 1.55, 3.60],  // BACK WALL, 1F (matches I4a end)
        [-2.575, 2.75, 3.60],  // rising — held at the back
        [-2.575, 3.95, 3.60],  // rising — held at the back
        [-2.57, 4.70, 3.05],   // arrival — ease forward toward the exit (matches I5 start / W9)
      ],
      look: [
        [-2.575, 1.78, 2.00],  // STRAIGHT −z at the door-wall CENTRE (matches I4a end)
        [-2.575, 2.98, 2.00],  // held straight −z, rising
        [-2.575, 4.18, 2.00],  // held straight −z, rising
        [-2.30, 4.55, 2.30],   // level lean toward the altar hall (the reveal; matches I5 start look)
      ],
    } } }),
  // ── I5 ALTAR — the emotional peak: 4.5s hold + push-in, locked on the emperor scroll ──
  beat({ id: 'I5', span: { wp0: 9, wp1: 10 }, travel: 6.0, dwell: { hold: 4.5, pushIn: 0.05 },
    gaze: [{ at: 0.3, anchor: ANCHORS.altarScroll, lock: 8.8 }],   // lock ≥ (1−at)·travel + hold = 8.7 → covers the dwell
    caption: { id: 'cap-zuxianxiang', at: 0.4, hold: 0.6 } }),   // doors left OPEN by the elevator RITUAL's arrival-open (no beat track — the ritual owns the doors)
  beat({ id: 'I6', span: { wp0: 10, wp1: 12 }, travel: 9.0, dwell: { hold: 3.0, pushIn: 0.03 },
    gaze: [{ at: 0.5, anchor: ANCHORS.lanterns, lock: 7.6 }], caption: { id: 'cap-gongdeng', at: 0.55, hold: 0.5 } }),   // 7.5 needed (else aim whips to the eave gallery mid-dwell)
  beat({ id: 'I7', span: { wp0: 12, wp1: 14 }, travel: 8.0, dwell: { hold: 2.5, pushIn: 0.03 },
    gaze: [{ at: 0.5, anchor: ANCHORS.scrollWall, lock: 6.6 }], caption: { id: 'cap-zihua', at: 0.55, hold: 0.5 } }),   // 6.5 needed
  beat({ id: 'I8', span: { wp0: 14, wp1: 15 }, travel: 7.0, dwell: { hold: 3.5, pushIn: 0.04 },
    gaze: [{ at: 0.4, anchor: ANCHORS.baoxiang, lock: 7.8 }], caption: { id: 'cap-baoxiang', at: 0.45, hold: 0.6 } }),   // 7.7 needed
  beat({ id: 'I9', span: { wp0: 15, wp1: 18 }, travel: 8.0, dwell: { hold: 3.0, pushIn: 0.04 }, quiet: true,
    gaze: [{ at: 0.6, anchor: ANCHORS.altarScroll, lock: 6.4 }] }),   // 6.2 needed — return, altar bookend
  // I10 finale = ALTAR BOOKEND hold (USER DECISION 1: 3F deferred; the schema keeps the marked splice)
  beat({ id: 'I10', span: { wp0: 18, wp1: 18 }, travel: 0.1, dwell: { hold: 3.0, pushIn: 0.05 },
    gaze: [{ at: 0.0, anchor: ANCHORS.altarScroll, lock: 3.2 }] }),

  // ── APPENDIX A0–A6 — tour-only closeups on LOCAL MINI-RAILS ({rail:{pos,look}} spans).
  //    act:'appendix' → the player never schedules them in the film; cutscenes replay them.
  //    Positions from world.js recon (corrected space); eye 1.55 (1F) / ~4.95 (2F). ──
  beat({ id: 'A0', act: 'appendix', travel: 4.5, dwell: { hold: 1.5, pushIn: 0.02 },   // 門內 entry push
    span: { rail: { pos: [[8.10, 1.55, 0.0], [6.50, 1.55, -0.80]], look: [[-0.40, 1.55, -0.40], [-0.50, 1.60, -1.20]] } },
    caption: { id: 'cap-mennei', at: 0.3, hold: 0.7 } }),
  beat({ id: 'A1', act: 'appendix', travel: 5.5, dwell: { hold: 2.5, pushIn: 0.04 },   // signboard push-in
    span: { rail: { pos: [[4.30, 1.60, -1.90], [3.10, 1.75, -2.60]], look: [[2.20, 2.00, -3.55], [2.20, 2.00, -3.60]] } },
    gaze: [{ at: 0.4, anchor: ANCHORS.signboard, lock: 6.0 }],
    caption: { id: 'cap-jinzipian', at: 0.5, hold: 0.6 } }),
  beat({ id: 'A2', act: 'appendix', travel: 6.0, dwell: { hold: 2.0, pushIn: 0.03 },   // steamer-pass lateral
    span: { rail: { pos: [[-4.00, 1.50, -0.60], [-4.50, 1.45, -1.35]], look: [[-5.34, 1.25, -1.00], [-5.20, 1.20, -1.30]] } },
    caption: { id: 'cap-mingdang', at: 0.4, hold: 0.7 } }),
  beat({ id: 'A4', act: 'appendix', travel: 6.0, dwell: { hold: 3.0, pushIn: 0.05 },   // altar aureole push
    span: { rail: { pos: [[0.80, 4.95, -2.20], [1.30, 5.00, -2.85]], look: [[1.30, 5.20, -3.66], [1.30, 5.25, -3.66]] } },
    gaze: [{ at: 0.3, anchor: ANCHORS.altarScroll, lock: 8.0 }],
    caption: { id: 'cap-zuxianxiang', at: 0.4, hold: 0.6 } }),
  beat({ id: 'A5', act: 'appendix', travel: 6.5, dwell: { hold: 2.0, pushIn: 0.03 },   // exhibit vitrine pan
    span: { rail: { pos: [[-5.60, 4.90, -1.30], [-7.40, 4.90, -1.10]], look: [[-5.90, 4.50, 0.20], [-7.60, 4.55, 0.30]] } },
    gaze: [{ at: 0.45, anchor: ANCHORS.vitrines, lock: 5.5 }],
    caption: { id: 'cap-hutou', at: 0.5, hold: 0.6 } }),
  beat({ id: 'A6', act: 'appendix', travel: 5.5, dwell: { hold: 2.5, pushIn: 0.03 },   // window-bay settle
    span: { rail: { pos: [[5.90, 5.00, -0.90], [6.60, 4.95, -1.85]], look: [[7.60, 4.20, -2.50], [7.70, 4.05, -2.60]] } },
    gaze: [{ at: 0.4, anchor: ANCHORS.windowBay, lock: 6.0 }],
    caption: { id: 'cap-linchuang', at: 0.45, hold: 0.6 } }),
  ];
}
