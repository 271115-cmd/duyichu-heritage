# 都一处 Duyichu — "Gifts" Shop · Design Brief

An image-led e-commerce store adapting Miu Miu's design *psychology* (patterns only —
no branding/assets copied) to the 287-year-old imperial-heritage brand. Buildable as a
**separate** sibling site on the existing stack (Vite static → Cloudflare Worker,
8-language shared i18n, self-hosted deps, GSAP + Lenis).

> Research produced 2026-07-26 (background agent). Superapp reference roadmap item #2 in
> [project memory]. Supersedes the `#gifts` section currently in `experience-v4.html`.

---

## 1 · How the image leads (research synthesis)

- **Camp = luxury restraint** (Bottega/Aesop/The Row), NOT challenger-maximalism. Whitespace,
  refined type, restrained palette, one clear hierarchy.
- **Miu Miu's real lesson = editorial over conversion.** The shop is "a museum vitrine you can
  buy from," not a catalogue. Heritage (Qianlong's decree, the 匾额, 非遗 status) is the
  "fashion fantasy." Commerce folded into an editorial world.
- **Image-led PDP mechanics:** full-screen immersive galleries w/ position indicator + zoom;
  video-first at high price points (for us: steam off a fresh shaomai, the 24-fold close-up,
  the box being tied); asymmetric layout (image dominates, text in a quiet column); right-slide
  drawers for details/"shop the look"; sticky "Select option → Add to bag" bar that never covers
  the hero; elevated CTA language ("Discover", "Add to bag", "Proceed to payment" — never "Buy Now").
- **Cart drawer:** slide from right, confirm add without interrupting browsing, inline qty/remove
  (reversible), optional free-ship progress, ≤1–2 cross-sells, full cart page still exists.
- **Low-friction luxury checkout:** guest-first & prominent; ~12 fields not ~20 (single Full Name,
  collapse Address 2, billing=shipping default, labels above fields); costs transparent in cart;
  never clear data on error; inline human errors; persistent order summary w/ thumbnails.
  Luxury nuance = "preserve emotion" — calm flow, soft neutral errors (not aggressive red),
  checkout feels like an extension of the product pages.

## 2 · Design system (original to 都一处)

- **Breakpoints** sm≤480 / md 481–768 / lg 769–1024 / xl 1025–1440 / xxl≥1441; content caps 1440,
  hero stays 100vw. **Grid** 12-col used sparsely; text col ≤56ch; gutters `clamp(20px,4vw,64px)`.
  PLP density is a luxury signal — **2-up desktop, 3-up max**, never 4+.
- **Spacing** 8px base, generous: 8/16/24/40/64/96/128/160; section rhythm 96/128/160 (24 = fail).
- **Type:** CN lead = system Song/宋 serif stack (zero download, GFW-safe) for display + product names;
  add ONE self-hosted Latin variable serif (`@fontsource-variable/fraunces` or `/newsreader`) for
  Latin headings/prices; keep Space Grotesk Variable for UI/labels/meta. Few sizes, big jumps.
- **Color — one accent over neutral:** Paper `#fff`, Ink `#000`, **functional orange `#FF5A14`**
  (CTAs, active, links, sale price, cart badge, focus), **ceremonial 匾额 gold** `#B8873A→#E9C877`
  foil (brand mark + dividers + order seal ONLY — never buttons; keep gold ceremonial, orange
  functional so they don't compete), warm off-white `#F7F4EE`, hairline `rgba(0,0,0,.08)`.
  Brand mark = the gold 匾额 plaque lockup, treated as material (lacquer+gold), not a flat logo.
- **Image-led composition:** image ≥60% of every above-the-fold view; full-bleed hero PLP+PDP;
  three-plane staging (product / steamer-basket-or-lacquer-tray / kitchen-steam-or-前门); objects
  not cards (weight, shadow, material — no equal-height card grid); one light source, appetite-
  forward food; product + in-context pair per item; AVIF/WebP + srcset, preload LCP, lazy below fold.
- **Motion (GSAP+Lenis, installed):** house ease `cubic-bezier(0.16,1,0.3,1)`; Lenis site-wide;
  ScrollTrigger image reveals (clip-path wipe / scale 1.08→1.0); hover slow zoom 1.0→1.04 600ms +
  context-image swap + cursor label; cart drawer translateX 400ms; reuse `#page-transition` overlay;
  calm checkout; full `prefers-reduced-motion` path; visible orange focus ring.

## 3 · Components

- **PLP `shop.html` — "The Vitrine":** slim sticky nav (匾额 mark · categories · lang · cart badge);
  full-bleed editorial seasonal hero + "Discover"/"探索"; quiet text filter (Gift Boxes · Frozen
  Shaomai · Keepsakes · Tea); 2–3-up product rows (object-on-paper, hover→context image+cursor label,
  NO add-to-cart on tile); editorial interstitial bands (heritage / 24-fold craft); footer w/ WeChat QR.
- **PDP `product.html` (data-driven) — "The Object":** full-height immersive gallery + video slot +
  position indicator + zoom; quiet info column (eyebrow, Song name, price, poetic desc, variant
  selector, qty); sticky "Select option → Add to bag"; right-slide Details drawer (ingredients,
  allergens, storage/cold-chain, dims, heritage note); 1–3 cross-sell strip; trust row (非遗 · since
  1738 · food-safety/returns · Beijing cold-chain).
- **Cart drawer (global) — "The Tray":** right slide over dimmed page (no nav away); line items
  (thumb, name, variant, inline qty, reversible remove, price); optional free-ship line; subtotal +
  "taxes & shipping at checkout"; ≤2 cross-sells; "Proceed to checkout" (orange) + "View cart".
- **Checkout `checkout.html` — one calm page, 3 sections:** (1) Contact & shipping, guest-first,
  single Full Name, phone primary (CN), address autocomplete, email optional, labels above; (2)
  Delivery as care-framed choices (Beijing cold-chain / nationwide / in-store pickup); (3) Payment
  radios w/ logos → handoff (QR/redirect). Persistent order summary w/ thumbnails; transparent
  totals. Confirmation: 匾额 gold seal animates in, order #, ETA, WeChat support.

## 4 · Build checklist (separate site `~/Downloads/duyichu-shop/`, own Worker `duyichu-shop`)

- Copy tooling: `package.json` scripts (`vite build && node scripts/stamp-sw.mjs && node
  scripts/prerender-i18n.mjs`), `vite.config.js`, `scripts/`, `.nvmrc`, `wrangler.jsonc`.
- vite inputs: `shop`, `product`, `checkout`. Deps reusable: gsap 3.14, lenis 1.3, qrcode 1.5 (reuse
  for pay-QR), fontsource fonts; ADD a Latin display serif. **No CDNs** (GFW) — Vite-bundle all.
- New scoped theme tokens (restrained palette above), distinct from `src/style.css` editorial-pop.
- **Catalog, no CMS:** `src/catalog.js` or `/public/products.json` — `{id,slug,category,price,
  currency,images[],video?,variants[],i18n:{8 langs:{name,desc,details}}}`; content per-language here
  (not the T table). PLP/PDP render client-side; PDP reads `?slug=`.
- **i18n:** reuse `src/i18n.js` mechanism exactly; add shop UI keys to `T` (nav.shop, plp.*,
  pdp.addBag, pdp.selectOption, cart.*, checkout.*, payment labels, errors, order.*) in all 8 langs;
  extend `PAGES` in `scripts/prerender-i18n.mjs` with `shop.html` (+ checkout if indexable).
- Perf: AVIF/WebP+srcset, lazy below fold, preload LCP. **No .glb/draco** (image-led; keeps dist
  light — avoids the wrangler upload stall). Reuse `public/sw.js` + stamp-sw.

## 5 · Payment / cart architecture

- **Scope rule:** build the cart + checkout UI + provider **handoff** only. NO raw card/credential
  entry — real card fields, passwords, API secrets never touch our client. All flows use provider-
  hosted **redirect or QR** (customer authenticates inside WeChat/Alipay/UnionPay/Stripe).
- **Cart state (today):** plain-JS reactive store `src/cart.js` (tiny pub/sub, single source of
  truth), persisted to `localStorage` `duyichu_cart` (mirrors `duyichu_lang`). `{items:[{id,variant,
  qty,unitPrice}],currency}` + derived subtotal/count. No backend for the cart.
- **Handoff seam:** one async boundary `createPayment(order, method) → {kind, payload}`. Above it =
  static/client; below = a Worker `main` (provider secret stays server-side).
  - **Phase A (ships now, zero secrets):** order summary → show `public/wechat-qr.svg` + "confirm via
    WeChat / pay in-store" and/or email summary. (Elevates today's gifts behavior into a real cart.)
  - **Phase B (real payments, adds Worker fn):** `POST /api/checkout`, `GET /api/order-status?id=`,
    `POST /api/webhook/*`; secrets via `wrangler secret put`.
    - CN domestic (primary): **WeChat Pay** Native → `code_url` → render QR (installed `qrcode` pkg,
      desktop) or H5 redirect (mobile), poll status (code_url ~2h). **Alipay** PC cashier/redirect.
      **UnionPay** gateway redirect.
    - International: **Stripe** PaymentIntent/Checkout Session (cards + cross-border Alipay/WeChat).
  - Merchant reality: real processing needs merchant accounts + KYC (weeks) + PIPL/CSL/DSL for
    cross-border data. Fastest one-integration route for WeChat+Alipay+UnionPay = an aggregator/PSP
    (AlphaPay/Silkpay-type), or Stripe for the international storefront.

## 6 · Open TODOs
- Cart-drawer micro-copy (free-ship tiers, cross-sell logic) — depends on real shipping policy.
- Exact WeChat Pay Native field schema (sign/verify/webhook ack) — pull at integration time.
- PSP-vs-official-API decision — needs the merchant's account/rate info.

## Sources
Miu Miu/peers: pradagroup.com Miu Miu new site; carolynne.substack "what Miu Miu teaches";
a-fresh 2025; muffingroup elegant design. PDP: commerce-ui 21 fashion PDPs; influencermarketinghub;
seo.ai; vervaunt luxury PDP. Cart: ecommerceguide mini-cart; vervaunt cart drawers; rebuy; belvg.
Checkout: baymard; centra (5 pillars + best fashion checkouts); BoF frictionless; designstudiouiux.
Payments: stripe (global launch CN methods + Alipay guide); pay.weixin.qq.com Native docs; adyen
WeChat desktop QR; silkpay; alphapay; sesamedisk; wiredcraft cross-border.

## Twenty Four Pleats · local integration

The existing Gifts tile opens shop.html. The two keepsakes are proposals. They have no price, inventory, wishlist entry or purchase path. The original 17 food items share the grid with the two concepts. Keepsakes filters it down to those concepts. Product pages carry the category and sort selection back to the shop. With either price sort, unpriced items come last. The Menu and Process pages keep their own routes.

The kitchen sequence borrows the three close views from Process. The gallery uses the same generous image area and quiet controls as the existing shop. Songti carries the Chinese product name, Work Sans the controls, with the site orange for actions. Ivory is the box stock. Lacquer red marks the writing surface and active fold. The drawer artwork is represented by concept images. Use approved photographs before claiming a physical fold count.

Select a product, tap the image for detail, tap again to magnify, or use the arrows to compare the item and box. Escape closes the viewer. Swipe and keyboard controls move between a gift and its box. Each page links to its companion below the card. The printed and digital card begin with 立春 at the top. Names are drawn locally without storage. Dates cover Beijing civil days in 2026 and 2027. Extend the source tables and input limits before using another year. Run node scripts/check-pleats.mjs after npm run build.
