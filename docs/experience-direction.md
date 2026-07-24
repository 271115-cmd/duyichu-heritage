# 都一处 — Experience Direction (the living world)

The layer above `design-direction.md`. That doc sets palette, type, shape; this one governs **how the
world behaves** — its material, its living objects, and the seamless way one space becomes the next.
The governing standard is **quiet luxury**: from a distance, plain; on close looking, obsessively made.
Nothing exists because it is "cool." Every detail must feel *inevitable*, and almost none should announce
itself. The prototype in `style-tile.html` (v3) is the first proof: the living lantern in an aged room.

---

## 1. Colour — aged cinnabar, and why it must be *lit*, not filled

Raw cinnabar/vermilion is `#E34234` — bright, decorative, wrong. **Aged** cinnabar darkens and de-glosses
as centuries of sun oxidise it (documented pigment behaviour), leaving a **deep, warm, matte oxblood‑
crimson with a brown‑dust undertone.** That is the palace wall — noble, timeless, weathered.

The critical principle: **the richness lives in the material being lit and textured, never in a flat hex.**
A single `#6b2112` fill reads dull; the *same* value, given a lantern‑lit centre, dusty shadowed edges, and
a mineral‑pigment grain, reads rich and alive. So colour is always a *range under light*, not a swatch.

| Token | Value | Role |
|---|---|---|
| `--cin` | `#6b2112` | the wall — weathered cinnabar mid |
| `--cin-lit` | `#8f3618` | where lamplight strikes it |
| `--cin-deep` | `#38130a` | dusty brown‑red shadow (the "sun & dust") |
| `--lacquer` | `#48160c` | old‑lacquer surfaces |
| `--bone` `#f2e9d5` · `--bone-dim` `#d7c39d` · `--bone-faint` `#b98d5f` | warm reversed type |
| `--gilt` `#d8b869` · `--gilt-hot` `#f6d78e` | accent = light only |

## 2. Living objects — everything breathes

An object must have an **internal behavioural system**, not a static render. The lantern is the template;
every future object (a hanging sign, a steamer's rising vapour, a candle, a curtain, the daylight from a
window) inherits the same discipline. A living object combines, at minimum:

- **Micro‑fluctuation** — brightness/position never constant. Use *layered incommensurate oscillators*
  (3–4 sines at non‑harmonic frequencies) + a slow random‑walk "draft," so it never visibly repeats.
- **Believable diffusion** — a tight hot core + a wide soft halo, additive; light falls off physically.
- **Material response** — the object *casts onto its surroundings*: the wall warms near it, a pool forms on
  the floor, nearby type catches a little of its glow. Light is never sealed inside the object.
- **Nearly imperceptible movement** — a gentle non‑repeating sway (a pendulum from two slow sines).
- **Atmospheric response** — occasional soft "gusts" dim/steady it; responds subtly to cursor and to scroll
  depth (deeper in → warmer, closer).
- **Seasonal / temporal variation** (roadmap) — the whole world's light key shifts with real Beijing
  time‑of‑day and the 24 solar terms (we already model this for the 3D scene — reuse it here).

Rule: **most visitors will never consciously notice any of this. They must *feel* it.** The world should
read *inhabited*, not rendered.

## 3. The transition grammar — a sequence of spaces, not a page

We are not building a long scroll of sections. We are building **interconnected spaces that flow into one
another** so precisely the visitor never feels they navigated — only that they moved *deeper in*.

**The principles (non‑negotiable):**
- **No hard dividers, no section edges.** Ever. Separation is done by light, framing, and space.
- **Cross‑transform, never cut.** One space *becomes* the next — content cross‑dissolves while the light,
  framing, and atmosphere transform continuously through the boundary. The user should be unable to name
  the moment one chapter ended.
- **Continuity of the medium.** A single persistent element carries across every boundary (in v3, the
  lantern + the room). It is the through‑line that makes separate chapters feel like one world.
- **Scroll is a camera, not a scrollbar.** Scroll drives a continuous 0→1 "depth," eased (never 1:1), that
  moves a camera/light through the space. Nothing snaps.

**The transition vocabulary** (mix per boundary so it never feels mechanical):
light & atmosphere shift · framing/architecture change (a moon‑gate we pass through) · spatial compression
or expansion (the room tightens toward a detail, or opens out) · a held object we move *past* or *into* ·
a slow focus pull from wide room to close craft. Each chapter keeps its own identity (its light key, its
subject) while the *seams* between them stay invisible.

**The chapters (working sequence — "moving into the house"):**
1. **Threshold** — arrival in near‑dark; the name, one distant lantern. (v3 state A)
2. **Within** — the room opens and warms; the palette *is* the walls and wood. (v3 state B)
3. **The craft** — the frame tightens to the hand and the fold (烧麦 · 非遗); the deepest, most intimate light.
4. **The house across time** — light shifts through day→dusk→night (TOD/solar‑term system).
5. **The invitation** — the room widens back out to *visit / tour / menu* — the only place navigation surfaces.

Chapters ≈ the old nav (Heritage / Menu / Gifts / Tour / Visit) but re‑authored as *rooms you arrive in*,
not tabs you click.

## 4. Concealed‑detail manifest — quality everywhere, announced nowhere

Every component owes something on each axis. The test for any detail: *would its absence be felt even if
its presence is never noticed?* If yes, it belongs; if it only impresses, cut it.

- **Lighting** — everything reads as lit by the lantern; nothing is flatly filled.
- **Material** — grain, patina, weight, patina‑catch; surfaces are *something* (lacquer, wood, brick, gilt).
- **Typography** — self‑hosted 思源宋体 + 思源黑体 (OFL, China‑safe); optical sizing, true small‑caps feel,
  hand‑tuned tracking, the italic gilt numeral. Never a blocked CDN.
- **Spacing** — a strict rhythm; generous, precise, never crammed (the earlier failure).
- **Motion** — weighted and physical; heavy things slow. Eased scroll, no snap.
- **Timing** — stagger and delay are composed, not default; arrivals *settle*.
- **Sound** (roadmap) — a barely‑there room tone + a faint lantern crackle, **opt‑in, off by default**,
  spatialised to the lantern. Never autoplay.
- **Texture** — the mineral grain / dust of centuries, felt not seen.
- **Depth** — cumulative: warm gradient + soft inner light + hairline + soft warm shadow; never one hard shadow.
- **Interaction** — micro‑states that are barely there and perfect (a pill's border warming toward gilt).
- **Environment** — the whole world responds to time, cursor, and depth.

## 5. How we build it — staged, so the delicate parts are *earned*, not gambled

The seams are the hardest thing to get right, and they must be iterated with eyes on the screen — not
shipped blind. So we build in verifiable increments, confirming feel at each step:

1. **The living object** ✅ (lantern, v3) — done as the proof of the behavioural model.
2. **One seam, perfected** — nail a single Threshold→Within transition until it is genuinely imperceptible,
   with review at each pass. This calibrates the transition engine for all others.
3. **The room's materials** — the walls/wood/gilt as lit surfaces (not swatches), reacting to the lantern.
4. **The chapter sequence** — add chapters one at a time, each reusing the proven seam engine.
5. **Environment layer** — wire the TOD/solar‑term light; add the opt‑in sound.
6. **Performance & China** — budget the canvas/WebGL, lazy‑load the deep chapters, keep a fast static first
   paint; ship self‑hosted fonts; deploy Cloudflare (global) + Hong Kong (China, no ICP).

> Non‑negotiable throughout: it is a *baby‑cashmere sweater*. It should never look like it is trying.
