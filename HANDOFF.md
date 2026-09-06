# 都一处 (Duyichu) Website — Handoff Brief for a New AI Agent

You are taking over development of an existing, **live** website. Read this whole file
before doing anything. It is self-contained — assume you have no other context.

---

## 1. What this project is

The **official website of 都一处 (Duyichu)** — Beijing's imperial shaomai (烧麦) restaurant,
founded **1738**, named by the **Qianlong Emperor in 1752**, and a recognised **National
Intangible Cultural Heritage**. It sits on Qianmen Street (前门大街 36 号), on Beijing's
Central Axis.

- This is an **authorised brand site** — the restaurant owner and its 非遗 master / manager
  **吴华侠** gave permission. It is **NOT** impersonation; building and deploying it is legitimate.
- It is the maintainer's entry in the **2026 北京中轴线 "科技中轴" (数字活化) competition** — already
  submitted and public.
- **GROUND RULE — never fabricate facts.** This is a real business. Do not invent dates,
  awards, honours, statistics, addresses, or history. Use only verified information; if
  unsure, hedge or ask. (A real bug we already fixed: a "1989 Golden Tripod award" that was
  conflated — the 金鼎奖 is 吴华侠's *personal* 中国面点 award, undated, not a 1989 restaurant one.)

## 2. Who you're working with

**Kevin** — a **high-school student learning to code** (interested in architecture/design).
- **Teach as you build.** Explain what you're changing and *why*, in plain language. He wants
  to understand every change, not just receive it. Don't assume deep technical knowledge.
- **Design taste (follow it for any UI work):** editorial minimalism in the spirit of
  **Miu Miu** — white space, restraint, few colours/fonts, cinematic. "Design with light,
  not colour." **Purpose over decoration** — every element should earn its place and take the
  user on a journey; cut anything that's just there to look cool. Avoid generic Bootstrap/
  Material/SaaS looks.

## 3. Stack & where things live

- **Repo:** this directory (`duyichu-heritage`). Git repo. **Production work lives on branch
  `feature/tour-tab`** (31 commits ahead of `main`); the site is deployed from a local build of
  that branch, not from `main`. Local secrets for `wrangler pages dev` go in `.dev.vars` (gitignored).
- **Stack:** **Vite** multi-page static site → **Cloudflare Pages**, with **Pages Functions**
  (the account backend at `/api/auth/*`) + a **D1** SQLite database. Motion via
  **GSAP + ScrollTrigger + Lenis**; 3D via **three.js**. **8 languages** (`src/i18n.js`).
  Static search via **Pagefind**.
- **Critical constraint — NO external CDNs.** The audience is in mainland China (Great
  Firewall). All fonts, libraries, and assets are **self-hosted**. Do not add `<script>`/
  `<link>` tags to cdnjs, unpkg, Google Fonts, etc. (The only external calls that are OK are
  Chinese-government sources like `nia.gov.cn`, and — once configured — Cloudflare's own
  Turnstile/Email.)
- **Key files:**
  - `experience-v4.html` — the homepage "film" (a 9-scene, scroll-driven experience). The
    build turns it into `dist/index.html` (served at `/`).
  - `src/site/site.js` — the main app JS: nav/mega-menu, the homepage film (`setupFilm`),
    language application (`applyLang`), the footer builder, cursor, etc.
  - `src/site/site.css` — the main styles. `src/site/legal.css` — the legal/footer pages.
    `src/site/process.css` — the Process page.
  - `src/i18n.js` — all translated strings, keyed (`nav.menu`, `ft.privacy`, …), 8 languages.
  - `scripts/prerender-i18n.mjs` — builds per-language pages + `dist/index.html`.
  - `functions/api/auth/*.js` + `src/server/auth-lib.js` — the account backend.
  - `public/_headers` — security + caching headers. `public/_redirects` — redirects.
  - `vite.config.js` — every page must be registered here as a rollup input or it isn't built.

## 4. How to build & deploy (IMPORTANT — get this right)

- **Dev server:** `npm run dev` (Vite). Note: the account API isn't available on the dev
  server; `account.js` falls back to a localhost-only demo so the UI still works.
- **Build:** `npm run build` (runs `vite build` + service-worker stamp + i18n prerender +
  `pagefind`).
- **Deploy to production** (Cloudflare Pages project **`duyichu-v3`** → https://duyichu-v3.pages.dev):
  1. `npm run build`
  2. **Strip the big unused 3D models** from `dist` or the upload stalls — but KEEP the used
     ones and `draco/`:
     `find dist -name '*.glb' ! -name duyichu-detail.glb ! -name duyichu-pbr.glb ! -name plaque-smooth.glb -delete`
  3. `npx wrangler@4.123.0 pages deploy dist --project-name=duyichu-v3 --branch=main --commit-dirty=true`
- **Deploy gotchas:**
  - **Pin `wrangler@4.123.0`.** The latest wrangler (4.125+) fails to deploy non-interactively
    ("set a CLOUDFLARE_API_TOKEN") because it wants newer OAuth scopes the stored token lacks.
    Alternatively run `wrangler login` once to refresh scopes.
  - The deploy command often **hangs ~1 minute after the upload actually finished** — don't
    wait on it; verify the live URL/asset with `curl` instead.
  - `wrangler.jsonc` is a **Pages** config (has `pages_build_output_dir`, the `DB` binding). It
    binds D1 to the Functions. Don't add secrets to it — use `wrangler pages secret put`.
  - macOS has **no `timeout`** command; don't use it in scripts.

## 5. What's already built (current state — all live)

- **Homepage** (`experience-v4.html`): a cinematic scroll-film — plaque landing, an immersive
  video, then Heritage/Craft/Visit/Reserve scenes + footer. Scroll (or arrows) moves between
  scenes; the header plaque logo always returns to the first scene.
- **Content pages:** Menu, Heritage (a cinematic pixel-art history), Process (the making-of),
  Visit, Reserve, Shop (gifts, with a cart/wishlist), a 3D **Shaomai** showcase and a WebGL
  **diorama tour**, Archives.
- **Legal / footer set (9 pages)** rebuilt to a clean **Miu-Miu treatment** (white page, Work
  Sans, centred title, single column, no sidebar): **Privacy, Cookie, Terms, Accessibility,
  FAQ, Careers, Sitemap + new Sustainability + new Legal Notice.** Each holds **all 8 languages**
  and swaps with the site language via a `data-hide-lang` mechanism. ⚠️ The non-English legal
  bodies are **machine translations** — a professional legal review is recommended before a
  real launch.
- **Account system (real backend):** D1 + Pages Functions — register / login / logout / me /
  delete, email verification + password reset, PIPL consent. Passwords are **PBKDF2-SHA256 +
  per-user salt** (never plaintext); sessions are opaque tokens in HttpOnly+Secure cookies.
- **Security hardening (recent):** fixed a **critical account-takeover bug** (demo-mode reset
  codes were returned in the API response); added **security headers** (`public/_headers`), a
  **global error boundary** (`functions/api/_middleware.js`), input caps, and **Cloudflare
  Turnstile** verified on **every** auth endpoint (`check`, `send-code`, `login`, `register`,
  `request-reset`, `reset`) — but **INERT until keys are added** (see below). Once the sitekey is
  set, the Create-account step shows the widget + a "Send verification code" button before
  requesting the code (tokens are single-use). Also: the error boundary logs to the Functions log,
  account deletion is one D1 batch, the service worker never caches `/api/*`, and password reset
  says honestly when email isn't configured instead of "code sent".

## 6. Open items / what to do next

**Needs the owner's Cloudflare dashboard / accounts (a human must do these):**
- **Turn on real email** (add a domain + Cloudflare Email) → re-enables production signup/reset
  securely. Right now, with no email configured, signup/reset **safely can't complete on prod**
  (by design — better than the old insecure demo).
- **Activate Turnstile:** create a widget in the CF dashboard → paste the **Site key** into the
  `<meta name="turnstile-sitekey">` in `account.html` → set the **Secret** as a Pages secret
  `TURNSTILE_SECRET`. (Caveat: `challenges.cloudflare.com` may be blocked in mainland China.)
- **WAF rate-limit rule** on `/api/auth/*` (Security → WAF → Rate limiting).
- **Registered entity + ICP 备案** number (placeholders in Legal Notice) and a **professional
  legal review** before a real public launch.
- **China-accessible hosting:** `*.pages.dev` is slow/blocked in mainland China — production
  needs a China-friendly host + ICP on a custom domain.

**Content / code (an agent can do):**
- Real **owner photography** — some Process/branch photos are stand-ins; some **social handles**
  in the footer are placeholders.
- **Confirm the 便宜坊 (Bianyifang) group affiliation** — it's stated as fact on Heritage/Archives;
  double-check it's accurate.
- Optional hardening: a report-only→enforced **CSP** (careful — inline scripts + WebGL + wasm),
  and bumping **PBKDF2 iterations** (test against the Functions CPU limit first; each hash stores
  its own iteration count, so old logins keep working).

## 7. How to work (conventions & gotchas)

- **Verify every change.** Build, then `curl` the live URL / check response headers / open the
  page. Don't claim something works without checking.
- **Preview caveat:** an automated/backgrounded browser **freezes GSAP/rAF animations**, so
  live motion looks frozen and scrolled screenshots can come back blank/black on the film
  pages. Verify **static** structure via computed styles or at scroll-top; hand the *live motion
  feel* to Kevin to confirm on his own browser.
- **Caching:** hashed `/assets/*` are cached forever (immutable). Unhashed files in `public/`
  use a `?v=N` query to bust the service-worker cache when they change.
- **i18n:** most of the site localises via `data-i18n="key"` (strings in `src/i18n.js`, 8
  languages; a missing key falls back to the English markup). The legal pages instead hold one
  full body per language toggled by `data-hide-lang`.
- **Don't fabricate** (repeating because it matters). And keep edits scoped — this is a live
  site; when in doubt, deploy to a preview branch (`--branch=<name>` gives a
  `https://<name>.duyichu-v3.pages.dev` preview) before touching `main`.

---

*Suggested first message to the agent: "Read HANDOFF.md, then confirm you understand the
project, the deploy recipe, and the open items — don't change anything yet."*
