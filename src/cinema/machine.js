/* ============================================================
   cinema/machine.js — the MODE state machine (DOM-light, no THREE).
   BOOT → FILM_EXT → SEAM_WAIT → FILM_INT → FILM_END → TOUR ⇄ CUTSCENE  (+ FALLBACK)
   Substates: paused (visibility/Space — freezes the film clock, not the state).

   The machine owns LEGALITY (which transitions exist) and PERSISTENCE
   (localStorage dyc.scene.v1 {seenFilm,lastMode} · sessionStorage xp-checkpoint
   every 2s + on boundaries). It never touches the camera — hosts subscribe to
   'change' and do the work (e.g. FILM_*→TOUR = the in-place camera-driver swap;
   USER DECISION 4: the tour spawns where the film ends).
   webglcontextlost soft-restore wires up in L1's scene.js (it owns the canvas events).
   ============================================================ */

const EDGES = {
  BOOT:      ['FILM_EXT', 'FILM_INT', 'TOUR', 'FALLBACK'],
  FILM_EXT:  ['SEAM_WAIT', 'TOUR', 'FALLBACK'],
  SEAM_WAIT: ['FILM_INT', 'TOUR', 'FALLBACK'],
  FILM_INT:  ['FILM_END', 'TOUR', 'FALLBACK'],
  FILM_END:  ['TOUR'],
  TOUR:      ['CUTSCENE', 'FALLBACK'],
  CUTSCENE:  ['TOUR'],
  FALLBACK:  [],
};

const LS_KEY = 'dyc.scene.v1';
const CK_KEY = 'xp-checkpoint';

export function createMachine({ initial = 'BOOT', persist = true } = {}) {
  let state = EDGES[initial] ? initial : 'BOOT';
  let paused = false;
  let ckProvider = null, ckTimer = 0;

  const L = {};
  const on = (evt, cb) => ((L[evt] = L[evt] || []).push(cb), () => { L[evt] = L[evt].filter(f => f !== cb); });
  const emit = (evt, data) => (L[evt] || []).forEach((cb) => { try { cb(data); } catch (e) { console.warn('[machine]', evt, e); } });

  const readLS = () => { try { return JSON.parse(localStorage.getItem(LS_KEY)) || {}; } catch (e) { return {}; } };
  const writeLS = (patch) => { try { localStorage.setItem(LS_KEY, JSON.stringify({ ...readLS(), ...patch })); } catch (e) {} };

  function checkpoint() {
    if (!persist || !ckProvider) return;
    try { sessionStorage.setItem(CK_KEY, JSON.stringify({ mode: state, ...ckProvider(), ts: 0 })); } catch (e) {}
  }

  function to(next) {
    if (state === next) return true;
    if (!(EDGES[state] || []).includes(next)) { console.warn(`[machine] illegal ${state} → ${next}`); return false; }
    const from = state; state = next;
    if (next === 'FILM_END' || (next === 'TOUR' && from.startsWith('FILM'))) writeLS({ seenFilm: true });
    if (persist) writeLS({ lastMode: next });
    checkpoint();
    emit('change', { from, to: next });
    emit(next.toLowerCase(), { from });                       // convenience: on('tour'), on('film_end') …
    return true;
  }

  if (persist) { ckTimer = setInterval(checkpoint, 2000); }

  return {
    get state() { return state; },
    is: (s) => state === s,
    to, on,
    // pause is a SUBSTATE: freezes the film clock (host pauses the player), not the graph
    pause() { if (!paused) { paused = true; emit('pause'); } },
    resume() { if (paused) { paused = false; emit('resume'); } },
    get paused() { return paused; },
    get seenFilm() { return !!readLS().seenFilm; },
    readCheckpoint() { try { return JSON.parse(sessionStorage.getItem(CK_KEY)); } catch (e) { return null; } },
    setCheckpointProvider(fn) { ckProvider = fn; },
    dispose() { clearInterval(ckTimer); },
  };
}
