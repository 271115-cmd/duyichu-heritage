/* ============================================================
   cinema/timeline.js — the shared schemas + startup ASSERTS. Beats are the one
   authored artifact (durations, not absolute times); cutscenes/hotspots/stations
   reference beat IDS only. The asserts make a renamed/split/dropped beat fail
   LOUDLY at boot instead of silently mis-playing a cutscene.
   ============================================================ */

// factory helpers (documentation + defaults) ---------------------------------
export const beat = (o) => ({ act: 'interior', host: 'int', ease: 'io2', dwell: null, fov: null,
  gaze: [], caption: null, state: [], quiet: false, ...o });
export const cutscene = (o) => ({ rate: 1, returnMode: 'origin', skippable: true, replayable: true,
  cooldownMs: 1500, ...o });
export const hotspot = (o) => ({ radius: 2.2, lookDot: 0.90, variant: 'disc', ...o });
export const station = (o) => ({ pitchClamp: [-55, 55], edges: [], hotspotIds: [], ...o });

// startup validation ---------------------------------------------------------
export function assertTimeline(beats, cutscenes) {
  const byId = {}; beats.forEach((b, i) => { byId[b.id] = i; });
  for (const cs of cutscenes) {
    if (!cs.beats || !cs.beats.length) throw new Error(`[timeline] cutscene ${cs.id} has no beats`);
    for (const id of cs.beats)
      if (byId[id] === undefined) throw new Error(`[timeline] cutscene ${cs.id} → missing beat "${id}" (renamed/dropped?)`);
    // contiguity: consecutive beat ids must be adjacent in the master timeline order
    for (let k = 1; k < cs.beats.length; k++)
      if (byId[cs.beats[k]] !== byId[cs.beats[k - 1]] + 1)
        throw new Error(`[timeline] cutscene ${cs.id} beats not contiguous: "${cs.beats[k - 1]}"→"${cs.beats[k]}"`);
  }
  return true;
}

// station-graph validation (slice-4): every station's hotspotIds + edges must resolve, so a stale
// tap-to-glide target fails LOUDLY at boot instead of silently gliding to nowhere.
export function assertStations(stations, hotspots) {
  const hs = new Set(hotspots.map((h) => h.id));
  const ids = new Set(stations.map((s) => s.id));
  for (const s of stations) {
    for (const hid of s.hotspotIds || [])
      if (!hs.has(hid)) throw new Error(`[timeline] station ${s.id} → missing hotspot "${hid}"`);
    for (const e of s.edges || [])
      if (!ids.has(e)) throw new Error(`[timeline] station ${s.id} → missing edge station "${e}"`);
  }
  return true;
}
