/* ============================================================
   interior/tour-data.js — cutscenes / hotspots for the TOUR (data only).
   CORRECTED post-orientation-fix positions, verified against world.js geometry:
   elevator + stairs +Z/LEFT · 都一处 board + reception + altar −Z/RIGHT ·
   secondary hall +z. All disc spots checked clear of furniture (recon pass).

   12-cutscene set per USER DECISION 4 (cs_portraits CUT; cs_kitchen deferred with 3F).
   Cutscenes reference BEAT IDS only — film beats (shared segments) or appendix
   mini-rails A0–A6 — asserted contiguous at boot (timeline.assertTimeline).
   ============================================================ */
import { FLOOR_Y } from './world.js';
import { cutscene, hotspot, station } from '../cinema/timeline.js';

const y1 = FLOOR_Y[1], EYE = 1.65;

export const CUTSCENES = [
  // 門內 — auto-plays ONCE at first THRESHOLD tour entry (skip-path); replay disc stays
  cutscene({ id: 'cs_entry', beats: ['A0'], trigger: { kind: 'auto', hotspotId: 'hs_entry' }, returnMode: 'origin' }),
  cutscene({ id: 'cs_signboard', beats: ['A1'], trigger: { kind: 'hotspot', hotspotId: 'hs_signboard' }, returnMode: 'origin' }),
  // the column slip: replays JUST the film's I2b column-slip (gaze on the red board), captioned with its
  //   OWN card. Was ['I2','I2b'] — I2 fires cap-jinzipian, so the column disc showed the *signboard* card
  //   (identical to hs_signboard's). `caption` (tour-driven, see tour.js) gives the column its own story.
  cutscene({ id: 'cs_column', beats: ['I2b'], caption: 'cap-zhongzhu', trigger: { kind: 'hotspot', hotspotId: 'hs_column' }, returnMode: 'origin' }),
  cutscene({ id: 'cs_steamers', beats: ['A2'], trigger: { kind: 'hotspot', hotspotId: 'hs_steamers' }, returnMode: 'origin' }),
  // NOTE: the elevator is NOT a plain cutscene. The elevator discs (hs_elevator / hs_elevator2, tagged
  //   `elevator:true`) route to tour.js `openElevator()` — the interactive call panel + inside select +
  //   first-visit-film / return-walk ride (which the tour composes from live inline segments of the film
  //   beats I3w/I4a/I4b/I5..I10). The old cs_elevator_up / cs_elevator_down cutscenes were removed here:
  //   nothing plays them anymore, so a future reader should NOT wire a disc back to a cs_elevator_* id.
  cutscene({ id: 'cs_altar', beats: ['A4'], trigger: { kind: 'hotspot', hotspotId: 'hs_altar' }, returnMode: 'origin' }),
  cutscene({ id: 'cs_exhibit', beats: ['A5'], trigger: { kind: 'hotspot', hotspotId: 'hs_exhibit' }, returnMode: 'origin' }),
  // 垂花門 · 院中院 — point at I8 (caption cap-baoxiang, the eave-gate facade), NOT I6 (cap-gongdeng, the
  //   palace lanterns): the disc label now matches its card, and the film's otherwise-unused I8 gets surfaced.
  cutscene({ id: 'cs_gateway', beats: ['I8'], trigger: { kind: 'hotspot', hotspotId: 'hs_gateway' }, returnMode: 'origin' }),
  cutscene({ id: 'cs_scrollwall', beats: ['I7'], trigger: { kind: 'hotspot', hotspotId: 'hs_scrollwall' }, returnMode: 'origin' }),
  cutscene({ id: 'cs_window', beats: ['A6'], trigger: { kind: 'hotspot', hotspotId: 'hs_window' }, returnMode: 'origin' }),
  // (cs_elevator_down removed — see the elevator NOTE above; the ride down is openElevator's live inline segment.)
  // cs_kitchen: DEFERRED with the 3F slice (user decision 1). cs_portraits: CUT (user decision 4).
];

// ── LOCAL cutscenes — closeups with NO film beat, played entirely by the tour host (tour.js) on a local
//    mini-rail (like the appendix A-beats, but authored HERE because film-beats.js has no beat for them).
//    Kept OUT of CUTSCENES so assertTimeline (which requires every cutscene reference a real beat) still
//    passes; tour.js merges these into its cutscene lookup. `rail` = [pos, look] centripetal-eased over
//    `travel` s, then a `hold` s dwell with `caption`, then CUT_OUT home (returnMode 'origin'). ──
export const LOCAL_CUTSCENES = [
  // 肇建 · 乾隆三年 — the 1738 founding wall: a slow push onto the uplit founding-story marble (−x −z corner),
  //   settling from the incised legend down toward its lamp-trough. The film walks right past this highlight.
  cutscene({
    id: 'cs_founding', local: true, caption: 'cap-founding', travel: 4.2, hold: 2.8,
    trigger: { kind: 'hotspot', hotspotId: 'hs_founding' }, returnMode: 'origin',
    rail: {
      pos:  [[-6.55, y1 + 1.55, -1.75], [-6.95, y1 + 1.58, -2.55]],   // dolly in toward the marble
      look: [[-7.35, y1 + 1.40, -3.55], [-7.42, y1 + 1.15, -3.60]],   // legend → settle onto the lit base
    },
  }),
  // ── R2 · the three 1F picture-surface stops. All 1F, so y is absolute (no y1 offset). Title-only cards. ──
  // 臨街玻璃 — the +X low-iron storefront glass at the threshold: the warm-interior / cool-exterior daylight
  //   gradient (bible §STOREFRONT/ENTRY GLAZING + §1F LIGHT STORY). A slow push-IN toward the pane.
  cutscene({
    id: 'cs_storefront', local: true, caption: 'cap-linjie', travel: 4.2, hold: 2.8,
    trigger: { kind: 'hotspot', hotspotId: 'hs_storefront' }, returnMode: 'origin',
    rail: {
      pos:  [[6.95, 1.64, 1.10], [7.35, 1.62, 1.35]],   // pull BACK for the facade in context (mullions/panes/header), easing in; both points ≥0.7m off any chair
      look: [[8.70, 1.48, 0.85], [8.66, 1.60, 2.45]],   // SWEEP the frosted door panes across to the BRIGHT +Z corner — cool frosted daylight beside the warm menu-lightbox glow (the warm-in / cool-out gradient); HOLDS on the bright end
    },
  }),
  // 畫牆 — the +Z LEFT picture / menu-light-well wall: framed calligraphy scrolls + ink 山水 + 团花 roundels +
  //   the 中华老字号 honor board (bible §LEFT MENU/LIGHT-WELL WALL). Pan the collection, settle on 老字号.
  cutscene({
    id: 'cs_reception', local: true, caption: 'cap-reception', travel: 4.2, hold: 2.6,
    trigger: { kind: 'hotspot', hotspotId: 'hs_reception' }, returnMode: 'origin',
    rail: {
      pos:  [[4.575, 1.60, 1.55], [4.575, 1.66, 1.80]],   // a small contemplative push, kept in the +Z corridor (≥0.9m off the z≈2.63 chairs)
      look: [[3.95, 1.90, 3.56], [4.35, 1.92, 3.56]],     // framed-collection centre → the 中华老字号 honor board
    },
  }),
  // 烏石金匾 — the whole −Z RIGHT feature wall as the ground-floor jewel-box: black-gloss tile + gilt board +
  //   gold ice-ray pilasters + crest-disc cluster (bible §RENDER PRIORITY). The LOOK sweeps the full width.
  cutscene({
    id: 'cs_featurewall', local: true, caption: 'cap-featurewall', travel: 4.2, hold: 2.6,
    trigger: { kind: 'hotspot', hotspotId: 'hs_featurewall' }, returnMode: 'origin',
    rail: {
      pos:  [[4.60, 1.60, -1.90], [4.60, 1.55, -2.05]],   // minimal in-corridor creep (x dead-centre in the −z table gap)
      look: [[3.60, 2.00, -3.56], [6.10, 1.95, -3.56]],   // board / left-pilaster → the gold crest-disc cluster (vitrine glowing beyond)
    },
  }),
];

export const HOTSPOTS = [
  hotspot({ id: 'hs_entry', floor: 0, anchor: { x: 7.80, y: 0, z: 0.30 },
    gazeTarget: { x: 2.44, y: 1.9, z: -0.47 },
    title: '門內 · 一條脊線', cutsceneId: 'cs_entry', station: 'S0' }),
  hotspot({ id: 'hs_signboard', floor: 0, anchor: { x: 1.20, y: 0, z: -2.10 },   // kept-clear aisle, 1.35m from hs_column (no ring overlap);
    gazeTarget: { x: 2.20, y: 2.0, z: -3.60 },                                    // the −z facing-gate disambiguates from hs_column (+z aim)
    title: '金字匾 · 郭沫若題', cutsceneId: 'cs_signboard', station: 'S1' }),
  hotspot({ id: 'hs_column', floor: 0, anchor: { x: 2.44, y: 0, z: -1.55 },
    gazeTarget: { x: 2.44, y: 2.1, z: -0.47 },
    title: '中柱 · 紅匾', cutsceneId: 'cs_column', station: 'S1' }),
  hotspot({ id: 'hs_steamers', floor: 0, anchor: { x: -4.55, y: 0, z: -1.20 },
    gazeTarget: { x: -5.30, y: 1.25, z: -1.20 },
    title: '明檔 · 蒸汽與燈', cutsceneId: 'cs_steamers', station: 'S2' }),
  hotspot({ id: 'hs_elevator', floor: 0, anchor: { x: -2.20, y: 0, z: 2.15 },
    gazeTarget: { x: -2.57, y: 1.40, z: 2.57 }, elevator: true,   // → the interactive call panel (tour.js); no cutsceneId (openElevator is the live path)
    title: '電梯 · 上二層', station: 'S3' }),
  // ── R2 · three 1F picture-surface stops (bible-grounded; placements adversarially verified vs world.js —
  //    each ≥1.3m from every existing 1F disc, gaze on the real surface, rails clear of the dining chairs) ──
  hotspot({ id: 'hs_storefront', floor: 0, anchor: { x: 7.30, y: 0, z: 1.55 },      // just inside the +X door on the +Z main pane; 1.35m from hs_entry
    gazeTarget: { x: 8.72, y: 1.75, z: 1.55 },                                       // head-on at the low-iron storefront glass (the warm-in / cool-out threshold gradient)
    title: '臨街玻璃 · 內暖外涼', cutsceneId: 'cs_storefront', station: 'S11' }),
  hotspot({ id: 'hs_reception', floor: 0, anchor: { x: 4.575, y: 0, z: 1.75 },       // +Z corridor between the flank tables (nearest chair 0.96m)
    gazeTarget: { x: 4.35, y: 1.92, z: 3.56 },                                       // the 中华老字号 honor board on the +Z picture / menu-light-well wall
    title: '花鳥四屏 · 字畫牆', cutsceneId: 'cs_reception', station: 'S12' }),
  hotspot({ id: 'hs_featurewall', floor: 0, anchor: { x: 4.60, y: 0, z: -2.05 },     // deep −Z aisle end (spaced from hs_signboard, which frames only the BOARD)
    gazeTarget: { x: 4.60, y: 2.05, z: -3.56 },                                      // the black-gloss + gilt-lattice jewel-box wall (straight −Z aim disambiguates it from hs_signboard's +x aim)
    title: '烏石金匾 · 珠玉之壁', cutsceneId: 'cs_featurewall', station: 'S13' }),
  hotspot({ id: 'hs_altar', floor: 1, anchor: { x: 0.60, y: 0, z: -2.55 },
    gazeTarget: { x: 1.30, y: y1 + 1.85, z: -3.66 },
    title: '祖龕 · 乾隆御影', cutsceneId: 'cs_altar', station: 'S5' }),
  hotspot({ id: 'hs_exhibit', floor: 1, anchor: { x: -6.50, y: 0, z: -1.20 },
    gazeTarget: { x: -6.55, y: y1 + 1.0, z: 0.15 },
    title: '虎頭匾 · 真跡', cutsceneId: 'cs_exhibit', station: 'S6' }),
  hotspot({ id: 'hs_gateway', floor: 1, anchor: { x: 3.40, y: 0, z: 4.15 },
    gazeTarget: { x: 1.50, y: y1 + 2.1, z: 1.50 },                                 // through the gap to the lantern hall
    title: '垂花門 · 院中院', cutsceneId: 'cs_gateway', station: 'S7' }),
  hotspot({ id: 'hs_scrollwall', floor: 1, anchor: { x: -7.10, y: 0, z: 6.60 },
    gazeTarget: { x: -8.60, y: y1 + 1.8, z: 6.60 },
    title: '花窗 · 字畫', cutsceneId: 'cs_scrollwall', station: 'S8' }),
  hotspot({ id: 'hs_window', floor: 1, anchor: { x: 6.60, y: 0, z: -1.70 },
    gazeTarget: { x: 7.60, y: y1 + 0.7, z: -2.60 },
    title: '臨窗一席 · 老宋', cutsceneId: 'cs_window', station: 'S9' }),
  hotspot({ id: 'hs_elevator2', floor: 1, anchor: { x: -2.55, y: 0, z: 1.95 },     // clear of the 青花 vases (x −1.2)
    gazeTarget: { x: -2.57, y: y1 + 1.4, z: 2.57 }, elevator: true,                 // → the interactive call panel (tour.js); no cutsceneId
    title: '電梯 · 回一層', station: 'S4' }),
  // 1738 FOUNDING WALL — the −x −z corner (uplit founding-story marble + gilt niches); clear of the −z wall
  //   (inner face z≈−3.62) and disambiguated from hs_exhibit (x −6.5, which gazes the OPPOSITE way, +z).
  hotspot({ id: 'hs_founding', floor: 1, anchor: { x: -6.60, y: 0, z: -2.40 },
    gazeTarget: { x: -7.40, y: y1 + 1.4, z: -3.60 },
    title: '肇建 · 乾隆三年', cutsceneId: 'cs_founding', station: 'S10' }),
];

// ── STATIONS (slice-4) — discrete tap-to-glide vantages for TOUCH / no-pointer-lock devices.
//    Each is a walkable standing pose (eye height 1F=EYE · 2F=y1+EYE) placed AT its hotspot anchor,
//    already looking at the hero (so on arrival the disc gates and the prompt/announce appears).
//    edges = same-floor neighbours for a next/prev glide UI (never cross floors — the 1F↔2F hop is the
//    elevator cutscene, which teleports you and resumes station-nav at S4). hotspotIds = the discs a
//    tap here activates. Positions verified against world.js geometry (same recon as the HOTSPOTS). ──
export const STATIONS = [
  // ── 1F ──
  station({ id: 'S0', floor: 0, pos: [ 7.80, EYE,  0.30], look: [ 2.44, 1.90, -0.47], hotspotIds: ['hs_entry'],                edges: ['S1', 'S11', 'S12', 'S13'] }),
  station({ id: 'S1', floor: 0, pos: [ 1.82, EYE, -1.82], look: [ 2.20, 2.00, -3.60], hotspotIds: ['hs_signboard', 'hs_column'], edges: ['S0', 'S2', 'S3', 'S12', 'S13'] }),
  station({ id: 'S2', floor: 0, pos: [-4.55, EYE, -1.20], look: [-5.30, 1.25, -1.20], hotspotIds: ['hs_steamers'],             edges: ['S1', 'S3'] }),
  station({ id: 'S3', floor: 0, pos: [-2.20, EYE,  2.15], look: [-2.57, 1.40,  2.57], hotspotIds: ['hs_elevator'],             edges: ['S1', 'S2', 'S12'] }),
  // R2 · the three new 1F picture-surface stops (bible-grounded, world.js-verified placements)
  station({ id: 'S11', floor: 0, pos: [ 7.30,  EYE,  1.55], look: [ 8.72, 1.75,  1.55], hotspotIds: ['hs_storefront'],   edges: ['S0', 'S12'] }),
  station({ id: 'S12', floor: 0, pos: [ 4.575, EYE,  1.75], look: [ 4.35, 1.92,  3.56], hotspotIds: ['hs_reception'],    edges: ['S0', 'S1', 'S3', 'S11', 'S13'] }),
  station({ id: 'S13', floor: 0, pos: [ 4.60,  EYE, -2.05], look: [ 4.60, 2.05, -3.56], hotspotIds: ['hs_featurewall'],  edges: ['S0', 'S1', 'S12'] }),
  // ── 2F (reached by riding the elevator cutscene; edges stay on-floor) ──
  station({ id: 'S4', floor: 1, pos: [-2.46, y1 + EYE,  2.10], look: [ 1.30, y1 + 1.55, -3.55], hotspotIds: ['hs_elevator2'],  edges: ['S5', 'S7'] }),
  station({ id: 'S5', floor: 1, pos: [ 0.60, y1 + EYE, -2.55], look: [ 1.30, y1 + 1.85, -3.66], hotspotIds: ['hs_altar'],      edges: ['S4', 'S6', 'S9'] }),
  station({ id: 'S6', floor: 1, pos: [-6.50, y1 + EYE, -1.20], look: [-6.55, y1 + 1.00,  0.15], hotspotIds: ['hs_exhibit'],    edges: ['S5', 'S8', 'S10'] }),
  station({ id: 'S7', floor: 1, pos: [ 3.40, y1 + EYE,  4.15], look: [ 1.50, y1 + 2.10,  1.50], hotspotIds: ['hs_gateway'],    edges: ['S4', 'S8'] }),
  station({ id: 'S8', floor: 1, pos: [-7.10, y1 + EYE,  6.60], look: [-8.60, y1 + 1.80,  6.60], hotspotIds: ['hs_scrollwall'], edges: ['S6', 'S7'] }),
  station({ id: 'S9', floor: 1, pos: [ 6.60, y1 + EYE, -1.70], look: [ 7.60, y1 + 0.70, -2.60], hotspotIds: ['hs_window'],     edges: ['S5'] }),
  station({ id: 'S10', floor: 1, pos: [-6.60, y1 + EYE, -2.40], look: [-7.40, y1 + 1.40, -3.60], hotspotIds: ['hs_founding'],  edges: ['S6'] }),
];
