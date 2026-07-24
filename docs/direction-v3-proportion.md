# 都一处 — Direction v3: Beijing proportion + full-house completeness

Two corrections to the condensed v4 build, written against the same governing docs
(`design-direction.md`, `experience-direction.md`) and your spatial canon
(`~/.claude/design/CULTURAL_SPATIAL.md`, `CULTURE.md`).

The **soul stays**: the aged-cinnabar, lantern-lit house is your own documented 都一处
system (`CULTURAL_SPATIAL.md`: memory→depth, the 1752 decree as a seal, the founding
myth as navigation, cinnabar+gold as material identity). What went wrong in v4 was not
the soul — it was **(1) the proportions weren't grounded in anything specific to Beijing,
and (2) the experience condensed away vital restaurant information.** This doc fixes both.

---

## Part A — Proportion grounded in Beijing's own building system

The old file reached for `clamp()` everywhere and trend-default left-alignment. Beijing
architecture is the opposite of arbitrary: it is **modular and axial**. We borrow its two
deepest rules — the *module* and the *axis* — as the literal basis of the type and layout.

### A1. One module sizes everything — the 材份 (cai-fen) system

The *Yingzao Fashi* (營造法式, Li Jie, 1103) standardised Chinese timber building around a
single unit: **材 (cai)**, subdivided into **份 (fen)**. A whole hall — columns, brackets,
bays, roof — is dimensioned as multiples of that one module.
([Yingzao Fashi](https://en.wikipedia.org/wiki/Yingzao_Fashi) ·
[ArchDaily: Modular Construction in Chinese Timber Architecture](https://www.archdaily.com/949479/from-ancient-to-modern-modular-construction-in-chinese-timber-architecture))

- **材 (cai) = 15 fen tall × 10 fen wide → a 3 : 2 ratio.** This is the single most useful
  number in the system. We take **3:2 (1.5) as the type-scale ratio.**
- **契 (zhi) = 6 fen**; **足材 (zucai) = 材 + 契 = 21 fen** (the "full" member). These give
  secondary steps.
- There were **8 discrete grades of cai** — not a continuum. So our type scale is a set of
  **fixed steps with big jumps**, never fluid clamps for headlines. (This is also exactly
  "type as illustration: few sizes, big jumps" from `design-direction.md §3`.)

**→ The type scale (base module = 1rem = 16px, ratio 3:2):**

| token | px | derivation | use |
|---|---|---|---|
| `--t-fen`   | 11 | 16 ÷ 1.5   | captions, tags, eyebrows (tracked) |
| `--t-body`  | 16–18 | the module | body, lede |
| `--t-cai`   | 27 | 18 × 1.5   | sub-headings, dish names |
| `--t-zucai` | 40 | 27 × 1.5   | section titles |
| `--t-hall`  | 61 | 40 × 1.5   | chapter titles |
| `--t-gate`  | 91 | 61 × 1.5   | the hero couplet |
| `--t-axis`  | 137 | 91 × 1.5  | the 都一处 wordmark (fluid cap only here) |

### A2. Spacing is fen-counted, not eyeballed

Let **1 fen = 8px** (the fine unit). Then spacing is *counted in fen*, the way a bay is:

`--s-fen 8` · `--s-zhi 48 (6fen)` · `--s-cai 120 (15fen)` · `--s-zucai 168 (21fen)` ·
`--s-bay 240 (2 cai)` · `--s-court 384`.

Section rhythm uses **cai / zucai / bay** (120 / 168 / 240px) — ceremonial, generous, and
now *derived* rather than guessed. (24px between sections stays a failure.)

### A3. The axis — 中轴线 — is the composition

Beijing's 7.8 km Central Axis is **strict bilateral symmetry** and a **hierarchy that
undulates in scale**, moving through a rhythm of **compression → release** (a tight gate,
then a vast courtyard), public → sacred.
([Beijing Central Axis, Qiushi](https://en.qstheory.cn/2024-11/12/c_1043396.htm) ·
[Forbidden City layout](https://www.travelchinaguide.com/forbidden-city-layout.htm))

- **Center the hero and every ceremonial title on a true vertical axis.** The v4 page was
  left-aligned (a Western editorial default). For an *imperial* subject, the axis is the
  point — 都一处 sat on the Qianlong plaque dead-centre. Bilingual lockups (宋体 + Latin)
  stack or flank **on the axis**.
- **Bays: odd counts (3 / 5 / 7)** with a **central bay** — the timber frame's 面阔. Card
  rows (menu, houses, gifts) read as symmetric bays about the centre, not a left-flushed grid.
- **Scroll = the axial procession**, with **compression/release as the pacing**: a tight,
  near-dark *threshold* → the *release* into a wide warm hall → tighten to the *craft* →
  open again to the *house*. This is the seam rhythm we already built, now named and dialed.
- **Three-part vertical division** (台基 platform · 屋身 body · 屋顶 roof): every major
  section gets a base (eyebrow/label), a body (the content), and a crown (a resolving line
  or the eave-curve divider). The **eave upturn / moon-gate arch** stays the soft-radius
  language (`design-direction.md §3`).

### A4. Bilingual type on the axis

- **Chinese display = 宋体 with brush weight** (the 郭沫若-plaque gravity); **body = 黑体**.
  **Latin display = warm humanist serif**; **body = humanist sans.** (Self-hosting deferred
  per your call — system stack for now.)
- Big 宋体 titles: **loose tracking** (`.06–.14em`), centred on the axis. Latin body:
  line-length ≤ 66ch, sitting in a calm central column. Chinese and Latin **never mix within
  a line**; they stack on the axis or flank it.

---

## Part B — The full house: restore every piece of information

v4 condensed the site into a poem and **dropped the operational truth a restaurant site
owes its guests** — the exact thing the reference (a lean Milano taqueria that leads with
booking · menu · allergens · hours · location) gets right. The experiential soul is kept,
but it now **carries the complete house**, not a fragment. Nothing below may be missing.

**Must be present (the completeness bar):**

- **Menu** — all six fillings (鲜虾/蟹黄/三鲜/素/羊肉/猪肉), each with **allergen + dietary
  tags** and the **allergen note + legend**; the price range (¥80–150). *Safety info, in all
  8 languages.*
- **Heritage** — the full timeline (1738 founding + 王瑞福, 1752 乾隆 naming, 1956 move,
  2008 非遗) and the founder story; the imperial "first review" quote as recognition.
- **Craft** — 24 folds / 蜻蜓翼 / the 二十四节气 link / showing the hand.
- **Credentials** — 中华老字号 · 乾隆御赐 1752 · 国家级非遗 2008.
- **Visit** — **all three houses** (前门 / 永定门 / 方庄) with addresses + coordinates +
  nearest subway; **hours 10:00–21:00, last seating 20:15**; a **taxi-driver card**.
- **Good-to-know** — tax (included), tipping (none), payment (cash/UnionPay/Alipay/WeChat;
  foreign-card caveat), language help, diet/allergen.
- **Reserve / contact** — phone +86 10 6301 2841, email, **WeChat QR**, booking note for
  overseas guests, groups 10+.
- **Gifts** — 御礼礼盒 · 速冻烧麦 · 匾额复刻 · 老店茶 + ordering note.
- **8 languages** (en · 中文 · 日本語 · 한국어 · Français · Deutsch · Español · Русский),
  driven by the existing `data-i18n` / `T` table — every line above switches.
- **SEO** — per-page title/description + Restaurant structured data.

**Presentation principle (from the reference):** lead with the **practical essentials made
obvious** (book · menu · hours · find us · allergens), *then* let the experiential descent
wrap them — the atmosphere frames the information, it never replaces it. The invitation
chapter is where booking/visit/menu **surface as clear calls to action**, not just poetry.

---

## The test (before shipping)

1. **Proportion:** is every size and gap a multiple of the module (fen/cai), and is the
   composition on the axis? If a number was eyeballed, re-derive it.
2. **Completeness:** can a foreign visitor, in their language, find the menu, the allergens,
   the hours, all three addresses, how to pay, and how to book — without leaving the page?
3. **Soul:** does it still feel like the warm lamplit house — grounded, hand-made, breathing?
   Atmosphere frames the facts; it never buries them.
