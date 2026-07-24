/**
 * LanternRoom — the living world, as a pure canvas renderer.
 * ---------------------------------------------------------------------------
 * This is the aged-cinnabar hall lit by one breathing lantern, ported from the
 * v3 prototype (docs/style-tile.html) into a clean, reusable engine.
 *
 * The one idea that governs the whole file:  there are TWO clocks.
 *
 *   1.  SCROLL  →  the camera / light STATE.  These live in `this.scene`
 *       (depth, warmth, lantern position, zoom, pool, vignette). The outside
 *       world — a GSAP scroll timeline — tweens these values. The room knows
 *       nothing about scrolling; it just reads whatever `scene` currently says.
 *
 *   2.  TIME   →  the LIFE.  Flicker, sway, and breath are computed here every
 *       frame from elapsed seconds, so the lantern stays alive even when the
 *       page is perfectly still. A rendered object is dead; a living object
 *       never stops moving (experience-direction.md §2).
 *
 * draw() fuses the two: it positions and lights the scene from `scene`, then
 * modulates that light with the time-based life. Keeping them separate is what
 * lets scroll feel like a slow camera while the flame keeps flickering on its
 * own, faster, incommensurate rhythm.
 *
 * The renderer holds NO GSAP import on purpose — it stays a dumb, testable
 * paint function. src/lantern/experience.js is the brain that drives it.
 */

// A tiny deterministic PRNG (a linear congruential generator). We seed it with
// a fixed number so the mineral patina texture is IDENTICAL every reload —
// "the dust of centuries" should be a fixed fact of the room, not random noise
// that shimmers differently each visit.
function seededRandom(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

// clamp01 + smoothstep + linear-interpolate — the three little math helpers the
// whole draw leans on. smoothstep gives an S-curve (ease-in-out) between a and
// b; we use it so light ramps have soft shoulders instead of hard linear edges.
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smoothstep = (a, b, x) => { x = clamp01((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;

export class LanternRoom {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{reduce?:boolean}} opts  reduce = honour prefers-reduced-motion:
   *        freeze the life (no flicker/sway/breath) but still light the room.
   */
  constructor(canvas, opts = {}) {
    this.cv = canvas;
    this.g = canvas.getContext('2d', { alpha: false });   // opaque → cheaper compositing
    this.reduce = !!opts.reduce;

    // --- scene: the state the scroll timeline animates -------------------
    // Defaults describe the THRESHOLD (chapter 1): far, cool, near-dark. As the
    // visitor scrolls deeper, GSAP tweens these toward the "within" values.
    this.scene = {
      depth: 0,        // 0 = at the threshold · 1 = deep within the house
      warmth: 0,       // 0 = cold distant wall · 1 = full lamplight on the walls
      lx: 0.5,         // lantern centre X, as a fraction of viewport width
      ly: 0.42,        // lantern centre Y, as a fraction of viewport height
      zoom: 1,         // camera push toward the lantern (scales object + halo)
      pool: 0,         // floor light-pool growth (0 → 1)
      vignette: 0.52,  // how hard the room falls to shadow at the edges
      halo: 1,         // diffusion / bloom gain (dimmed by "gusts")
    };

    // --- cursor whisper --------------------------------------------------
    // The lantern leans a hair toward the pointer — a barely-there parallax so
    // the room feels aware of you. Normalised 0..1; starts at rest.
    this.mx = 0.5; this.my = 0.42;

    // A slow-drifting "draft" value (a random walk) that occasionally steadies
    // or gusts the flame beyond the periodic flicker — this is what stops the
    // loop ever visibly repeating.
    this._draft = 0; this._draftVel = 0;
    this._lastT = 0;

    this._patina = this._makePatina();
    this.resize();
  }

  // Pre-render the mineral-pigment grain ONCE to an offscreen tile, then stamp
  // it across the wall each frame. Generating turbulence per-frame would be
  // ruinous; a 240px tile drawn a handful of times is nearly free.
  _makePatina() {
    const o = document.createElement('canvas');
    o.width = o.height = 240;
    const c = o.getContext('2d');
    const img = c.createImageData(240, 240), d = img.data;
    const rnd = seededRandom(8123);
    for (let i = 0; i < d.length; i += 4) {
      const n = rnd();
      // asymmetric: darks dig a little deeper than lights lift → reads as dust
      // settling into a warm wall rather than sparkle sitting on top of it.
      const v = n < 0.5 ? -18 * (0.5 - n) : 22 * (n - 0.5);
      d[i] = 18 + v;              // R — warm
      d[i + 1] = 6 + v * 0.5;     // G
      d[i + 2] = 4 + v * 0.4;     // B
      d[i + 3] = Math.abs(v) * 3.2; // A — only where the grain deviates
    }
    c.putImageData(img, 0, 0);
    return o;
  }

  // Size the backing store to device pixels (crisp on retina) but cap the
  // device-pixel-ratio at 2 — beyond that the gain is invisible and the fill
  // cost quadruples (a real mobile/China win).
  resize() {
    this.DPR = Math.min(2, window.devicePixelRatio || 1);
    this.W = window.innerWidth;
    this.H = window.innerHeight;
    this.cv.width = this.W * this.DPR;
    this.cv.height = this.H * this.DPR;
    this.cv.style.width = this.W + 'px';
    this.cv.style.height = this.H + 'px';
    this.g.setTransform(this.DPR, 0, 0, this.DPR, 0, 0);
  }

  setCursor(nx, ny) { this.mx = nx; this.my = ny; }

  // --- the LIFE (time-driven) -------------------------------------------
  // Organic flame flicker: four sine waves at NON-harmonic frequencies summed
  // together. Because the frequencies share no common multiple, the combined
  // wave never repeats on any human timescale — the ear/eye can't find the
  // loop. The last two terms are a slow "draft swell" and an occasional dip.
  _flicker(t) {
    return 1
      + 0.045 * Math.sin(t * 7.3)
      + 0.032 * Math.sin(t * 11.9 + 1.3)
      + 0.022 * Math.sin(t * 17.7 + 2.1)
      + 0.050 * Math.sin(t * 1.10 + 0.4)                 // slow draft swell
      - 0.020 * Math.max(0, Math.sin(t * 0.60 - 1.8));    // occasional gentle dip
  }
  // Breath: the lantern paper expands/contracts a whisker with the warm air.
  _breath(t) { return 1 + 0.045 * Math.sin(t * 0.55); }
  // Sway: a hanging pendulum, two slow sines so the arc is never a clean circle.
  _sway(t) { return 7 * Math.sin(t * 0.33) + 3.4 * Math.sin(t * 0.19 + 1); }

  /**
   * Paint one frame.
   * @param {number} t  elapsed seconds (from gsap.ticker). Ignored when reduce.
   */
  draw(t) {
    if (this.reduce) t = 0;                 // frozen life, but the room stays lit
    const g = this.g, W = this.W, H = this.H, s = this.scene;

    // life values for this instant
    const fl = this.reduce ? 1 : this._flicker(t);
    const br = this.reduce ? 1 : this._breath(t);
    const swayX = this.reduce ? 0 : this._sway(t);

    // lantern position: scene anchor + organic sway + a hair of cursor lean
    const lx = W * s.lx + swayX + (this.mx - 0.5) * W * 0.03;
    const ly = H * s.ly;
    const warm = s.warmth;
    const lit = (0.60 + warm * 0.42) * fl * s.halo;   // overall luminance for the frame

    // ---- 1 · the aged-cinnabar room ------------------------------------
    // A radial gradient centred on the lantern: a warm lit core near the flame,
    // falling through the weathered cinnabar mid, to dusty brown-red shadow at
    // the edges. The lit core's colour is itself a function of warmth, so the
    // wall literally warms as we move deeper in.
    const bg = g.createRadialGradient(lx, ly, 0, lx, ly, Math.max(W, H) * 0.95);
    bg.addColorStop(0, `rgba(${Math.round(mix(120, 168, warm))},${Math.round(mix(48, 74, warm))},34,1)`);
    bg.addColorStop(0.34, '#6b2112');   // --cin  · the weathered wall mid
    bg.addColorStop(0.72, '#4a160d');   // --lacquer-ish · deeper
    bg.addColorStop(1, '#320f07');      // --cin-deep · the dusty shadow edge
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // ---- 2 · mineral patina (the dust of centuries) --------------------
    g.globalAlpha = 0.5;
    const tile = 240;
    for (let yy = 0; yy < H; yy += tile)
      for (let xx = 0; xx < W; xx += tile) g.drawImage(this._patina, xx, yy);
    g.globalAlpha = 1;

    // ---- 3 · the lantern body ------------------------------------------
    // A soft glowing hex-lozenge (two cubic béziers), warm at the middle where
    // the paper is thinnest, transparent at the caps. Scaled by breath × zoom
    // (zoom is the camera pushing toward it in the deeper chapters).
    const scale = br * s.zoom;
    const lw = 54 * scale, lh = 92 * scale;
    const body = g.createLinearGradient(lx, ly - lh, lx, ly + lh);
    body.addColorStop(0, `rgba(255,${Math.round(228 * fl)},${Math.round(150 * fl)},0)`);
    body.addColorStop(0.5, `rgba(255,${Math.round(224 * fl)},${Math.round(150 * fl)},${0.85 * lit})`);
    body.addColorStop(1, `rgba(210,${Math.round(120 * fl)},60,0)`);
    g.save();
    g.translate(lx, ly);
    g.beginPath();
    g.moveTo(0, -lh);
    g.bezierCurveTo(lw, -lh * 0.6, lw, lh * 0.6, 0, lh);
    g.bezierCurveTo(-lw, lh * 0.6, -lw, -lh * 0.6, 0, -lh);
    g.closePath();
    g.fillStyle = body;
    g.fill();
    g.restore();

    // ---- 4 · diffusion: wide halo + tight hot core ---------------------
    // Additive ('lighter') so overlapping light SUMS, the way real glow does.
    // A broad soft halo gives the room its warmth; a small intense core gives
    // the flame its believable centre. Both scale with zoom.
    g.globalCompositeOperation = 'lighter';
    const halo = g.createRadialGradient(lx, ly, 0, lx, ly, Math.min(W, H) * 0.66 * scale);
    halo.addColorStop(0, `rgba(232,190,110,${0.20 * lit})`);
    halo.addColorStop(0.26, `rgba(210,140,72,${0.12 * lit})`);
    halo.addColorStop(0.62, `rgba(150,66,36,${0.045 * lit})`);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, W, H);
    const core = g.createRadialGradient(lx, ly, 0, lx, ly, Math.min(W, H) * 0.15 * scale);
    core.addColorStop(0, `rgba(255,${Math.round(230 * fl)},170,${0.18 * lit})`);
    core.addColorStop(1, 'rgba(255,230,170,0)');
    g.fillStyle = core;
    g.fillRect(0, 0, W, H);

    // ---- 5 · the light pools on the floor ------------------------------
    // An ellipse of warm light cast down onto the floor, squashed vertically to
    // read as ground plane in perspective. Grows and brightens with depth — the
    // strongest "we have come inside" signal.
    const fy = H * (0.90 - s.depth * 0.04);
    const pr = W * (0.24 + s.pool * 0.14);
    const pool = g.createRadialGradient(lx, fy, 0, lx, fy, pr);
    pool.addColorStop(0, `rgba(220,150,80,${0.14 * lit * (0.4 + s.pool)})`);
    pool.addColorStop(1, 'rgba(0,0,0,0)');
    g.save();
    g.translate(lx, fy);
    g.scale(1, 0.34);
    g.translate(-lx, -fy);
    g.fillStyle = pool;
    g.fillRect(0, 0, W, H);
    g.restore();

    // ---- 6 · vignette: the room falls to shadow at the edges -----------
    g.globalCompositeOperation = 'source-over';
    const vg = g.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.3, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, `rgba(20,6,3,${s.vignette})`);
    g.fillStyle = vg;
    g.fillRect(0, 0, W, H);
  }
}
