# 都一处 — Design Direction (v2)

The visual + experiential brief for the heritage-site redesign. Written against the four requirements,
grounded in the building's own materials and in the heritage-design canon (genius loci; *safeguard ≠
preserve*; material honesty; "the universal is reached through the specific"). This document has veto
power over engagement-driven or trend-driven instincts downstream — read it before opening a layout tool.

> **Statement of significance (the thing we're actually protecting).** 都一处 is a Qianmen shaomai house
> **founded 1738**, its name given by the Qianlong emperor, its craft (烧麦制作技艺) registered **intangible
> cultural heritage (非遗)**. What must survive the translation to screen is not the logo or the menu — it
> is the *felt character of the place*: warm lamplight on dark wood, the patience of the hand folding a
> wrapper, the weight of 300 years. Design the atmosphere first; components inherit from it.

---

## 0. The governing idea

**Premium heritage that travels through the specific — not a louder brand.**

The previous UI reached for it the wrong way: bright colour and hard 3D shapes borrowed *appeal* from
the generic startup palette and, in doing so, spent the one thing 都一处 has that no competitor does —
**300 years of grounded, imperial, hand-made legitimacy.** The correction is not "make it dull." It is:
let the place feel **unmistakably itself, rendered with contemporary confidence.** A fine tea brand, a
museum with taste, a restored courtyard — those feel *current and desirable* without a single loud
colour. That is the target. You broaden appeal by making *this exact house and this exact craft* vivid,
warm, and beautifully made — never by sanding off what makes it particular.

Two failure modes to design against, equally:
- **Sepia scrapbook** — fake-old, nostalgic, museum-dusty. (Venice Charter: the contemporary tool keeps
  its own voice; don't disguise a 2026 site as 1738.)
- **Loud startup** — bright primaries, hard cards, neon — the thing we're moving away from.

The road between them is **warm, grounded, quietly modern.**

---

## 1. Cultural legacy → a grounded material palette (req 1)

Colour comes **from the building**, not from a mood board. Every value below is a real surface in the
house (see `refs/ground-truth-1F-photos.md`). This is the "brown, safe, reassuring" instinct, done with
precision instead of a single flat brown.

**Base / paper (the breathing ground — most of every screen is this):**
- `--cream` `#efe9dd` — warm plaster, the dominant background
- `--tan-marble` `#e0d7c6` — the dado cap band; secondary panels, cards
- `--paper-shadow` `#d8cfbf` — soft section separation without a line

**Warm heritage primaries (the "brown" family, but alive):**
- `--oxblood` `#6e2f28` — lacquer red-brown; the primary brand warm (tables, the signboard frame)
- `--honey` `#a97e4a` — varnished tabletop wood; the mid-warm, for large friendly fields
- `--rosewood` `#4a3324` — deep hardwood; strong text on light, heavy anchors

**Cool structural neutral (keeps the warmth from cloying):**
- `--qingzhuan` `#8f9091` — 青砖 grey-brick, cool blue-grey; borders, captions, quiet UI
- `--ink` `#2a231d` — near-black warm ink; body text (never pure `#000`)

**Precious accent — used as LIGHT, not as fill (this is the discipline):**
- `--gilt` `#c9a24c` — aged gold of the plaque chars + lattice. Appears as thin lines, glints, a hairline
  underline, a small glow — **never a button-sized block of gold.** One accent over a grounded base.
- `--lamp` `#e8b24e` (glow only) — the warm lantern/steamer light; used as *bloom/gradient*, the single
  emotional light source per scene. This is how we get "inviting/cozy" — with light, not colour.

**Rules:** one accent (gilt/lamp) over the grounded base. If a screen has more than ~3 hues doing work,
cut. When the reflex says "reach for a bright colour to pop" → instead add *light* (a soft glow) or
*contrast of weight* (a heavier wood tone). Dark mode is a lantern-lit night version: `--ink` grounds, cream inverts to
a warm charcoal `#211d18`, gilt and lamp do the glowing.

---

## 2. Craft + broadening appeal → show the making (req 2)

Intangible heritage is *transmitted*, not displayed (ICH Convention 2003). So the way 都一处 becomes
desirable outside Beijing is by **showing the hand and the process** with cinematic warmth — not by
adding colour.

- **The craft is the hero content.** Full-bleed, beautifully shot moments of the making: the wrapper
  pleated (the signature 18–24 folds), the steam, the dough, the master's hands. Slow, tactile, close.
- **Story as procession, not paragraph.** 1738 → Qianlong's name → the 非遗 craft → today's house. A
  scroll is a walk through the story, each beat one quiet scene (see §6 motion, §7 breathing).
- **The Tour tab is the proof.** The real-time 3D interior is the "visit from anywhere" — the strongest
  reach lever we have. It gets its own destination in the nav (see §8), framed as *an invitation to the
  room*, not a tech demo.
- **Modern signals that don't cost heritage:** confident editorial type, generous scale, real photography,
  weighted motion, a restrained bilingual voice. These read *current* to a Shanghai or overseas visitor
  while a Beijing elder still recognises the house.

---

## 3. Shape language → soft, blunt, inviting (req 3) — **the one to dial in hardest**

**Hard rule: no rectangles, no hard 90° edges, nothing boxy — but not circles either.** The target is
*blunt, cozy, hand-made* — a river stone, a worn wooden edge, the 官帽 crest curve, a moon-gate arch.
Everything below exists to make the screen feel *rounded-warm without being childish or bubbly.*

**Corner-radius scale (nothing is ever 0):**
| Token | Value | Used on |
|---|---|---|
| `--r-xs` | `10px` | tags, inline chips, small controls |
| `--r-sm` | `18px` | buttons, inputs, small cards |
| `--r-md` | `28px` | cards, panels, media tiles |
| `--r-lg` | `48px` | feature blocks, section containers |
| `--r-xl` | `96px` / asymmetric | hero frames, large imagery |
| `--r-pill` | `999px` | pills, the language switch, small CTAs |

- **Asymmetric radii for character.** Not every corner equal — e.g. a media frame with a large top-left
  and small bottom-right reads *hand-cut*, not CSS-default. Vary it; avoid the uniform-rounded-rect look.
- **Borrow the building's curves as framing devices:** the **moon-gate arch** (圆光/月洞门) for hero and
  portrait imagery; the **lantern lozenge** and **官帽 crest curve** for section tops; the **tile-eave
  upturn** as a gentle sweep on dividers. These are *quotations from the house*, not generic blobs.
- **Edges dissolve, they don't cut.** Soft shadows only (low-opacity, large-blur, warm-tinted — never a
  hard grey drop shadow); near-invisible hairlines (`--qingzhuan` at ~12% opacity); inner highlights for
  material depth. Cumulative depth, not one heavy shadow.
- **No boxy grids of equal cards.** Break the grid: overlap, offset, let images escape their frames,
  float objects on the cream. (Directly reverses the old hard-3D-card look.)

**Typography — the shape language starts here.** This is where "blunt/inviting/cozy" is won or lost.
- **Headings (Latin):** a **warm humanist serif with soft brackets/terminals** — think a *Fraunces* /
  *Cheltenham* / *Signifier* register: characterful, historic, but with rounded warmth, not a stiff Didone.
  Never a sharp geometric or condensed sans for display.
- **Body (Latin):** a **humanist sans** with open, friendly forms (a *Söhne* / *Inter*-humanist / *Mier*
  register) — quiet, legible, not grotesque-cold.
- **Chinese headings:** a warm **宋 with brush weight** (思源宋体 / a 楷-inflected display) — it carries the
  郭沫若-plaque calligraphic gravity. **Chinese body:** a clean, warm **黑体** (思源黑体) at comfortable weight.
- Type *as illustration*: few sizes, big jumps between them, one confident display moment per scene. Loose
  tracking on the big Chinese title; generous line-height on body (~1.6). Soft, never cramped.
- Buttons/labels are **pill-shaped**, sentence-case, warm — no all-caps hard-edged chips.

---

## 4. Less is more → let it breathe (req 4)

Whitespace is the luxury signal and the reverence signal (heritage is staged through negative space and
slowness). Quality over quantity, always.

- **One idea per viewport.** Each scroll beat is a single scene with a single focus. If a screen has two
  heroes, it has none.
- **Generous vertical rhythm.** Section padding `96 / 128 / 160px`; **24px between sections is a failure.**
  A base spacing scale of `4 · 8 · 12 · 16 · 24 · 40 · 64 · 96 · 128 · 160`.
- **Few elements, large.** Prefer one big beautiful photograph to a grid of six. Prefer three menu
  highlights to the whole list on the homepage (the full list lives in Menu).
- **Line length ≤ ~66ch.** Text sits in a calm column on the cream, never edge-to-edge.
- **Restraint budget:** ≤ 2 type families, the grounded palette + 1 accent-light, ≤ 1 motion idea per
  section. When in doubt, remove.

---

## 5. Light & material (the depth layer)

- **Design with light, not colour.** One warm glow per scene (`--lamp`) is the emotional anchor — the
  lantern in a dark room. Everything else is grounded neutral + wood. This is the whole mood engine.
- **Objects have material.** Surfaces read as *something*: warm wood grain, matte lacquer, cool brick,
  aged gilt glint, marble. Cumulative depth = layered warm gradient + soft inner highlight + hairline
  border + soft warm shadow. Nothing looks like flat generic UI.
- **Grain over gloss.** A faint paper/plaster grain on large cream fields keeps them from reading as dead
  digital white. Patina is heritage data — don't sand it smooth.

---

## 6. Motion → weighted, slow, reverent

- Motion is *circulation*, not decoration. Heavy things move slowly; small things quickly. Nothing
  bounces, spins, or springs playfully.
- Scroll is a **procession** through the story — gentle parallax (foreground/mid/background), scenes that
  compose as you arrive, one discovery per section. Reveal is a *settling into place*, not a pop.
- Easing is soft and material (long, gentle curves). Respect `prefers-reduced-motion` fully — the calm,
  static version must still be beautiful.
- The old auto-loading 3D entry gate is **removed** (§8): motion should *invite*, never *gate*.

---

## 7. Structure & the site map (where this all lands)

Nav (add the Tour tab; keep it few and calm):
`Home · Heritage · Menu · Gifts · Tour · Visit Us` (7 max, bilingual, pill language switch).

- **Home** — loads *directly* (no entry gate). One warm hero (the house / the craft), the 1738 line, a
  single quiet invitation into the story. Breathing, not a dashboard.
- **Tour** — the standalone 3D interior. Its own page; a lightweight poster + one clear "Enter the house"
  action, and a **non-WebGL fallback** (stills + copy) so a slow/blocked connection still gets the room.
  (This is also the China-performance safeguard — see below.)
- **Heritage** — the 1738 → Qianlong → 非遗 → today procession. The craft-showing content lives here, big.
- **Menu / Gifts** — a few beautiful highlights, generously spaced; depth on click, not a wall of cards.
- **Visit Us** — map + hours, warm and simple.

**Removed entirely:** the pre-homepage 3D model / "click the red house to enter" gate, and the
`model-tiny.glb` homepage preload wiring. The 3D moves to Tour; the homepage is HTML-fast.

---

## 8. Performance & China (ties into the deploy)

The site is heavy WebGL; the China build (Hong Kong host, no ICP) loads through the firewall. The design
choices above *are* the performance strategy:
- Killing the auto-3D intro is a real China win — homepage becomes a fast static page.
- The Tour's 3D is **opt-in and lazy** (loads only when the visitor chooses to enter), with the non-WebGL
  fallback as the default first paint.
- Grounded flat colour + type + soft shadows are near-free to render; reserve the WebGL budget for Tour.

---

## 9. Starter tokens (drop-in)

```css
:root {
  /* base */
  --cream:#efe9dd; --tan-marble:#e0d7c6; --paper-shadow:#d8cfbf;
  /* warm primaries */
  --oxblood:#6e2f28; --honey:#a97e4a; --rosewood:#4a3324;
  /* neutral + ink */
  --qingzhuan:#8f9091; --ink:#2a231d;
  /* accent = light, used sparingly */
  --gilt:#c9a24c; --lamp:#e8b24e;
  /* radii — nothing is 0 */
  --r-xs:10px; --r-sm:18px; --r-md:28px; --r-lg:48px; --r-xl:96px; --r-pill:999px;
  /* space */
  --s-1:4px; --s-2:8px; --s-3:12px; --s-4:16px; --s-5:24px; --s-6:40px;
  --s-7:64px; --s-8:96px; --s-9:128px; --s-10:160px;
  /* depth — warm, soft, never hard grey */
  --shadow-sm:0 2px 12px rgba(42,35,29,.06);
  --shadow-md:0 12px 40px rgba(42,35,29,.10);
  --hairline:rgba(143,144,145,.14);
}
```

## 10. The one-line test (before shipping any screen)
> Does it feel like the *warm lamplit room* — grounded, hand-made, breathing, unmistakably 都一处 — and
> could it sit beside a fine museum or a good tea house without embarrassment? If it feels like a bright
> app, or like a dusty scrapbook, it's wrong. Warm, grounded, quietly modern. No hard edges.
