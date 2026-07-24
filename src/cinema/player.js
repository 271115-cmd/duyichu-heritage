/* ============================================================
   cinema/player.js — the ONE data-only timeline PLAYER (pure: no THREE, no DOM).
   A clamped-dt master clock that evaluates authored BEATS into per-tick snapshots
   (host · beat · eased progress · dwell · gaze · caption · LAST-WRITE-WINS state).
   Host adapters (exterior scroll-t curves · interior W0–W18 path) consume the
   snapshot. Cutscenes replay literal contiguous beat segments through the SAME code.

   THE one discipline: world triggers are LAST-WRITE-WINS STATE TRACKS evaluated at
   player.now every tick — never one-shot events. That single rule makes skip, seek
   and cutscene segments correct with zero special-casing.
   ============================================================ */

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const easeIO2 = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

export function createPlayer() {
  const hosts = {};                 // { ext:{beats,adapter}, int:{beats,adapter} }
  const beatById = {};
  let filmBeats = [];               // full ordered timeline (ext beats, then int beats at register)
  let schedule = [];                // compiled [{beat,start,travelEnd,end}]
  let duration = 0;
  let now = 0, rate = 1, playing = false, reduce = false;
  let segment = null;               // active cutscene segment (own local clock)
  let lastState = {}, lastBeatId = null, lastCaption = null;

  const L = {};
  const on = (evt, cb) => ((L[evt] = L[evt] || []).push(cb), () => { L[evt] = L[evt].filter(f => f !== cb); });
  const emit = (evt, data) => (L[evt] || []).forEach((cb) => { try { cb(data); } catch (e) { console.warn('[player]', evt, e); } });

  function compile() {
    schedule = []; let t = 0;
    for (const b of filmBeats) {
      const trav = b.travel || 0, hold = (b.dwell && b.dwell.hold) || 0;
      schedule.push({ beat: b, start: t, travelEnd: t + trav, end: t + trav + hold });
      t += trav + hold;
    }
    duration = t;
  }
  function register(host, beats, adapter) {
    hosts[host] = { beats, adapter };
    for (const b of beats) beatById[b.id] = b;
    // appendix beats (tour-only closeups) live in beatById for cutscene segments
    // but are NEVER scheduled into the film timeline
    filmBeats = filmBeats.concat(beats.filter((b) => b.act !== 'appendix'));
    compile();
  }

  // ── compile a contiguous cutscene beat list into a local sub-schedule ──
  function buildSegSchedule(beats, rateSign) {
    const list = []; let t = 0;
    for (const b of beats) { const trav = b.travel || 0, hold = (b.dwell && b.dwell.hold) || 0;
      list.push({ beat: b, start: t, travelEnd: t + trav, end: t + trav + hold }); t += trav + hold; }
    return { list, dur: t };
  }

  // ── per-beat evaluation ──
  function beatProgress(sch, time) {
    if (time <= sch.start) return { p: 0, dwellAmt: 0 };
    if (time >= sch.end) return { p: 1, dwellAmt: 1 };
    if (time <= sch.travelEnd) {
      const raw = (time - sch.start) / Math.max(1e-6, sch.travelEnd - sch.start);
      return { p: sch.beat.ease === 'linear' ? raw : easeIO2(raw), dwellAmt: 0 };
    }
    const draw = (time - sch.travelEnd) / Math.max(1e-6, sch.end - sch.travelEnd);
    return { p: 1, dwellAmt: easeIO2(clamp(draw * 1.4, 0, 1)) };
  }
  function computeGaze(sch, time) {   // saccade τ0.12 → lock (±drift) → release τ0.8
    const g0 = sch.beat.gaze; if (!g0 || !g0.length) return { anchor: null, amt: 0 };
    const trav = Math.max(1e-6, sch.travelEnd - sch.start);
    // pick the LATEST-STARTED active keyframe: a saccade that has begun takes precedence over an earlier
    // keyframe still fading out its release tail — else two closely-spaced keyframes (< prev.lock + 1.2s)
    // suppress the second saccade, then pop to it at full amount when the first's tail finally ends.
    let best = null, bestStart = -Infinity;
    for (const g of g0) {
      const gStart = sch.start + (g.at || 0) * trav, gEnd = gStart + (g.lock || 1);
      if (time >= gStart && time < gEnd + 1.2 && gStart >= bestStart) {
        const amt = time < gEnd ? 1 - Math.exp(-(time - gStart) / 0.12) : Math.exp(-(time - gEnd) / 0.8);
        best = { anchor: g.anchor, amt: clamp(amt, 0, 1) }; bestStart = gStart;
      }
    }
    return best || { anchor: null, amt: 0 };
  }
  // DOOR keyframe track — interpolated open01 (so the slide is smooth AND skip=end-state is atomic:
  // evaluating at the segment end yields the final keyframe directly). Floors snap at the midpoint;
  // the adapter closes the non-active floor, so the 1F→2F handoff crossfades cleanly at open01=0.
  function computeDoors(list, activeIdx, time) {
    const kf = [];
    for (let i = 0; i <= activeIdx; i++) { const sch = list[i], d = sch.beat.doors; if (!d) continue;
      const trav = Math.max(1e-6, sch.travelEnd - sch.start);
      for (const k of d) kf.push({ t: sch.start + (k.at || 0) * trav, floor: k.floor, open01: k.open01 }); }
    if (!kf.length) return null;
    kf.sort((a, b) => a.t - b.t);
    if (time <= kf[0].t) return { floor: kf[0].floor, open01: kf[0].open01 };
    const last = kf[kf.length - 1]; if (time >= last.t) return { floor: last.floor, open01: last.open01 };
    for (let i = 1; i < kf.length; i++) if (time < kf[i].t) {
      const a = kf[i - 1], b = kf[i], f = (time - a.t) / Math.max(1e-6, b.t - a.t);
      return { floor: f < 0.5 ? a.floor : b.floor, open01: a.open01 + (b.open01 - a.open01) * f };
    }
    return { floor: last.floor, open01: last.open01 };
  }
  // LAST-WRITE-WINS state: merge every state entry whose global time ≤ now, in order
  function computeState(list, activeIdx, time) {
    const state = {};
    for (let i = 0; i <= activeIdx; i++) {
      const sch = list[i], b = sch.beat; if (!b.state) continue;
      const trav = Math.max(1e-6, sch.travelEnd - sch.start);
      for (const s of b.state) if (sch.start + (s.at || 0) * trav <= time + 1e-6) Object.assign(state, s.set);
    }
    return state;
  }
  function snapshotAt(list, time) {
    let idx = 0;
    for (let i = 0; i < list.length; i++) { if (time >= list[i].start) idx = i; else break; }
    const sch = list[idx];
    const { p, dwellAmt } = beatProgress(sch, time);
    const gaze = computeGaze(sch, time);
    const state = computeState(list, idx, time);
    const doorState = computeDoors(list, idx, time);
    if (doorState) state.elevatorDoors = doorState;   // interpolated door track folds into the state channel
    let captionId = null;
    if (sch.beat.caption) { const c = sch.beat.caption, trav = Math.max(1e-6, sch.travelEnd - sch.start);
      if (time >= sch.start + (c.at || 0) * trav) captionId = c.id; }
    const pushIn = sch.beat.dwell ? (sch.beat.dwell.pushIn || 0) : 0;
    return { host: sch.beat.host, beat: sch.beat, p, dwellAmt, fovBias: -dwellAmt * pushIn * 45,
             captionId, state, gazeAnchor: gaze.anchor, gazeAmt: gaze.amt, quiet: !!sch.beat.quiet };
  }

  function applySnapshot(snap) {
    const h = hosts[snap.host];
    if (h && h.adapter) h.adapter(snap);                  // adapter applies world-state (tracks) + camera + life
    if (snap.beat.id !== lastBeatId) { emit('beat:enter', { id: snap.beat.id }); lastBeatId = snap.beat.id; }
    if (JSON.stringify(snap.state.elevatorDoors) !== JSON.stringify(lastState.elevatorDoors))
      emit('elevator:doors', snap.state.elevatorDoors || null);
    if (snap.state.floorMood != null && snap.state.floorMood !== lastState.floorMood)
      emit('floor:changed', snap.state.floorMood);
    if (snap.captionId !== lastCaption) {
      emit('caption', { id: snap.captionId, dwell: !!snap.beat.dwell });   // dwell flag = aria-live announce rule
      lastCaption = snap.captionId;
    }
    lastState = snap.state;
  }

  function segSnapshot(t) {   // segment snapshot honoring suppressCaptions (e.g. the ride back down)
    const snap = snapshotAt(segment.list, t);
    if (segment.suppress) snap.captionId = null;
    return snap;
  }

  // ── update: advance whichever clock owns time (segment > film) ──
  function update(dt) {
    dt = Math.min(dt, 0.05);
    if (segment) {
      if (segment.playing) segment.localNow += dt * segment.rate;
      const t = clamp(segment.localNow, 0, segment.dur);
      applySnapshot(segSnapshot(t));
      if ((segment.rate > 0 && segment.localNow >= segment.dur) || (segment.rate < 0 && segment.localNow <= 0)) finishSegment();
    } else if (playing) {
      now = clamp(now + dt * rate, 0, duration);
      applySnapshot(snapshotAt(schedule, now));
      if (now >= duration) { playing = false; emit('film:ended'); }
    }
  }

  function finishSegment() {
    const seg = segment; segment = null;
    // a segment that ends inside a captioned span would otherwise leave its card up forever
    if (lastCaption !== null) { emit('caption', { id: null, dwell: false }); lastCaption = null; }
    emit('cutscene:end', { id: seg.id, endFloor: seg.endFloor });
    if (seg.onDone) seg.onDone();
  }

  return {
    register, update, on,
    play() { playing = true; emit('film:start'); emit('season:lock'); },
    pause() { playing = false; if (segment) segment.playing = false; },
    resume() { playing = true; if (segment) segment.playing = true; },
    setReduce(b) { reduce = !!b; }, get reduce() { return reduce; },
    seek(t) { now = clamp(t, 0, duration); applySnapshot(snapshotAt(schedule, now)); },        // hard cut (harness/seekChapter)
    seekChapter(beatId) { const sch = schedule.find(s => s.beat.id === beatId); if (sch) this.seek(sch.start); },
    // playSegment — replay a contiguous cutscene beat list on its own clock
    playSegment(cs, { rate = 1, onDone } = {}) {
      const beats = cs.beats.map((id) => beatById[id]).filter(Boolean);
      const { list, dur } = buildSegSchedule(beats, rate);
      segment = { id: cs.id, list, dur, localNow: rate < 0 ? dur : 0, rate, playing: true, onDone,
                  endFloor: cs.endFloor, suppress: !!cs.suppressCaptions };
      emit('cutscene:start', { id: cs.id });
      applySnapshot(segSnapshot(segment.localNow));
    },
    skipSegment() {   // atomic jump to the segment END STATE (state tracks make this correct)
      if (!segment) return;
      segment.localNow = segment.rate < 0 ? 0 : segment.dur;
      applySnapshot(segSnapshot(segment.localNow));   // end state (doors, mood, pose)
      finishSegment();
    },
    // silent cancel — drop an in-flight segment with NO onDone / NO end event (teardown only, so a
    // SHARED player is not left inSegment() forever; never runs the disposed tour's onDone)
    cancelSegment() { if (segment) { segment = null; if (lastCaption !== null) { emit('caption', { id: null, dwell: false }); lastCaption = null; } } },
    inSegment() { return !!segment; },
    get now() { return now; }, get duration() { return duration; },
    beatById(id) { return beatById[id]; },
  };
}
