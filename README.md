# 都一处 Duyichu — heritage site (v2)

A redesign of the [都一处](https://duyichu.kevinwang6699.workers.dev) site — the Beijing imperial-heritage
restaurant founded **1738**, famous for 烧麦 (shaomai), whose making is registered **intangible cultural
heritage (非遗)**.

This is a fresh copy of the deployed original, taken forward in two ways:

1. **A standalone "Tour" tab** — the real-time 3D interior (a three-floor walkthrough of the Qianmen
   house, modelled against reference photography and a measured floorplan) becomes its own destination
   in the nav, so anyone can visit the room from anywhere.
2. **A grounded visual direction** — the previous UI leaned on bright colour and hard-edged 3D forms.
   This version is being re-based on cultural legacy: a grounded palette drawn from the building's own
   materials (青砖 grey brick, oxblood lacquer, honey wood, aged gilt, tan marble), a soft non-boxy
   shape language, and considerably more breathing room.

> The pre-homepage 3D entry gate ("click the red house to enter") is removed in this version — the
> homepage loads directly, and the 3D lives in the Tour tab instead.

## Stack

Vanilla **Vite** + **three.js**, no framework. Multilingual (8 languages) via a build-time prerender
(`scripts/prerender-i18n.mjs`) that emits per-language pages plus canonical/hreflang and a sitemap.
Deployed to **Cloudflare Pages** (project `duyichu-v3`, `wrangler.jsonc` → `./dist`) with **Pages Functions**
(`functions/api/auth/*`, the account backend) and a **D1** database (`db/`). See `HANDOFF.md` for the deploy recipe.

```bash
npm install
npm run dev      # local dev server
npm run build    # production build → dist/
```

### Build variables

| Variable | Purpose |
|---|---|
| `VITE_AMAP_KEY` | Amap (高德) key for the interactive Visit map. Unset → keyless drawn-SVG map fallback. |
| `SITE_URL` | e.g. `https://<worker>.workers.dev` — makes the prerender emit absolute hreflang/canonical + the full sitemap. |

⚠️ If you set `VITE_AMAP_KEY`, whitelist the live domain on the key at
`console.amap.com → 我的应用 → 域名白名单`, or the map errors `INVALID_USER_DOMAIN`.

## Pages

`/` home · `/heritage` · `/shaomai` · `/process` · `/master` · `/menu` · `/visit` · `/reserve` · `/shop` · `/tour` · `/archives` · `/account` · legal pages · 8 languages under `/<lang>/`
