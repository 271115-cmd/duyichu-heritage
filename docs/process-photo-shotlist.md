# 都一处 · The Process — photography shot list

The Process page (`process.html`) is a six-beat cinematic scroll of *how one shaomai is
made*. Right now five beats use interim placeholder photos — two of them are low-res crops
of Duyichu's own social posts, and the licensed stand-ins are Cantonese dim sum, not our
frilly-crown Beijing shaomai. To make the page authentic **and** fully clean, we want six
real Duyichu photographs.

The **fastest wins**: beats 01 and 03 are already Duyichu's own photos (a steamer with the
走槌 behind; two masters at the 工作室 bench). If the shop has the **original hi-res files**
of those two posts, send those first — they slot straight in.

## What each beat needs

| # | 汉字 | The move | Shoot this |
|---|------|----------|-----------|
| 01 | 烫面皮 | The scalded wrapper | The dough stage: a wrapper rolled thin enough that light passes through the rim; or the flour bench with the 走槌 and a stack of pale wrappers. |
| 02 | 荷叶边 | The lace rim (走槌) | **The hero tool shot** — the 走槌 (many-headed pin) rolling a whole stack of rims into the ruffled 荷叶边 in one pass. Hands + tool, in motion. |
| 03 | 二十四褶 | Twenty-four folds | Hands gathering the crown into pleats, mid-fold — one shaomai taking shape in the fingers. |
| 04 | 石榴嘴 | The open mouth | A **tight macro** of one finished open crown, the filling showing at the seam (石榴嘴). |
| 05 | 时令馅 | The filling, in season | *(Optional — this beat currently uses our own pixel art.)* A flat-lay of the six fillings, or the seasonal ingredients. |
| 06 | 一屉蒸 | The steaming basket | The finished tray in the bamboo steamer, rising steam, open crowns catching the light. |

## How to compose them (so they drop in cleanly)

- **Orientation:** landscape, **≥ 2400 px wide** (these are full-screen backgrounds). Portrait
  works but composes worse.
- **Leave a quiet third for the text.** Each beat overlays a block of text on one side, so keep
  that side darker/simpler and put the subject on the other:
  - **01 · subject RIGHT** (text sits left) · **02 · subject LEFT** · **03 · subject RIGHT** ·
    **04 · subject LEFT** · **06 · subject RIGHT**
- **Light:** warm and low-key — the page is a dark lacquer ground, so moody/dim beats a bright
  studio white. Steam, gold, wood, lantern light all read beautifully.
- **Deliver** the untouched originals (JPG/PNG/HEIC all fine). I convert to web-sized `.webp`
  and place them — no editing needed on your side.

## Where they go (I wire these in)

Drop files anywhere and tell me the mapping; I'll place them at:

```
01 → public/images/mosaic-craft.webp
02 → public/images/proc-rim.webp          (authentic Duyichu menu/process photography)
03 → public/images/mosaic-folding.png
04 → public/images/mosaic-closeup.webp
06 → public/images/mosaic-steamer.webp
```

Replacing a file auto-updates the Process page **and** the home filmstrip + the "See how it's
made" on-ramp, which reuse the same images.

## Rights

Confirm the restaurant owns or licenses each photo for its website. Once real photos are in,
the interim entries in `public/image-credits.txt` come out.
