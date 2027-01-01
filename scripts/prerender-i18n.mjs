/* ============================================================
   Post-build: generate per-LANGUAGE static HTML so crawlers index
   each language (not just English) and non-English searchers land
   on a pre-translated page.

   For every page it emits, at build time, a fully translated copy
   under /<lang>/ (e.g. dist/zh/menu.html → served at /zh/menu.html),
   with the visible [data-i18n] text, placeholders, aria-labels and
   <title> baked in, internal links rewritten to stay in-language,
   and reciprocal hreflang + canonical links. English stays at the
   root (/, /menu.html …) as x-default. The runtime i18n still drives
   the in-session chrome; the language switcher NAVIGATES between
   these URLs (see i18n.js), which is consistent with the site's
   full-page-load navigation.

   Set SITE_URL=https://your-domain to emit ABSOLUTE hreflang/canonical
   (recommended for production); unset → relative URLs.
   ============================================================ */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { parse } from 'node-html-parser';
import { T, CODES, FOUNDED } from '../src/i18n.js';
import { pleatsCopy } from '../src/shop/pleats-copy.js';
import { UI } from '../src/shop/shop-i18n.js';
Object.assign(T, pleatsCopy, { 'plp.eyebrow': UI['plp.eyebrow'], 'sort.by': UI['sort.by'] });

const SITE_URL = (process.env.SITE_URL || process.env.VITE_SITE_URL || '').replace(/\/$/, '');
const YEAR = new Date().getFullYear();
const fillTokens = (s) => (s.indexOf('{') === -1 ? s : s.replace(/\{YEARS\}/g, YEAR - FOUNDED).replace(/\{NOW\}/g, YEAR));

// the entry pages; `seg` is the path after the language prefix. `src` (when set)
// is the file to READ from — it can differ from the output `file` (the home is
// built from the redesigned experience-v4.html but served at index.html).
const PAGES = [
  { src: 'experience-v4.html', file: 'index.html', seg: '', desc: 'meta.home' },
  { file: 'heritage.html', seg: 'heritage.html', desc: 'meta.heritage' },
  { file: 'shaomai.html', seg: 'shaomai.html', desc: 'meta.shaomai' },
  { file: 'process.html', seg: 'process.html', desc: 'meta.process' },
  { file: 'master.html', seg: 'master.html', desc: 'meta.master' },
  { file: 'menu.html', seg: 'menu.html', desc: 'meta.menu' },
  { file: 'visit.html', seg: 'visit.html', desc: 'meta.contact' },
  { file: 'tour.html', seg: 'tour.html' },
  { file: 'scene.html', seg: 'scene.html', noSitemap: true },
  { file: 'shop.html', seg: 'shop.html', desc: 'meta.gifts' },
  // info / legal pages — indexed, per-language, in the sitemap (fixes the language
  // switcher 404s + missing canonical on these). Titles come from each page's
  // data-title-key; body text is either data-i18n or per-language legal-body blocks.
  { file: 'faq.html', seg: 'faq.html' },
  { file: 'reserve.html', seg: 'reserve.html' },
  { file: 'archives.html', seg: 'archives.html' },
  { file: 'sustainability.html', seg: 'sustainability.html' },
  { file: 'careers.html', seg: 'careers.html' },
  { file: 'privacy.html', seg: 'privacy.html' },
  { file: 'cookies.html', seg: 'cookies.html' },
  { file: 'terms.html', seg: 'terms.html' },
  { file: 'accessibility.html', seg: 'accessibility.html' },
  { file: 'legal-notice.html', seg: 'legal-notice.html' },
  { file: 'sitemap.html', seg: 'sitemap.html' },
  // utility / template pages — built per-language so the switcher doesn't 404, but
  // NOT listed in the sitemap (a login page, the bag/wishlist, and the PDP template).
  { file: 'bag.html', seg: 'bag.html', noSitemap: true },
  { file: 'wishlist.html', seg: 'wishlist.html', noSitemap: true },
  { file: 'account.html', seg: 'account.html', noSitemap: true },
  { file: 'product.html', seg: 'product.html', noSitemap: true },
];
const SEGS = PAGES.map((p) => p.seg);

const urlFor = (seg, lang) => SITE_URL + (lang === 'en' ? '/' + seg : '/' + lang + '/' + seg);
const htmlLangAttr = (lang) => (lang === 'zh' ? 'zh-CN' : lang);

// rewrite an internal page link to stay inside the chosen language
function rewriteHref(href, lang) {
  if (lang === 'en') return href;
  if (href === '/' || href === '/experience-v4.html') return '/' + lang + '/'; // home (both aliases) → in-language root
  for (const seg of SEGS) {
    if (!seg) continue;
    if (href === '/' + seg || href.startsWith('/' + seg + '#') || href.startsWith('/' + seg + '?')) {
      return '/' + lang + href; // '/menu.html#x' → '/zh/menu.html#x'
    }
  }
  return href;
}

let written = 0;
for (const page of PAGES) {
  const readPath = 'dist/' + (page.src || page.file); // source to translate from
  const outPath = 'dist/' + page.file;                // English output path (may differ, e.g. experience-v4 → index.html)
  if (!existsSync(readPath)) { console.error('[prerender] MISSING', readPath, '— add it to vite.config.js inputs or drop it from PAGES'); process.exitCode = 1; continue; }
  const original = readFileSync(readPath, 'utf8');
  const m = original.match(/^\s*<!doctype html>/i);
  const doctype = m ? m[0].trim() + '\n' : '<!doctype html>\n';

  for (const lang of CODES) {
    const root = parse(original, { comment: true, voidTag: { closingSlash: true } });
    const htmlEl = root.querySelector('html');
    const head = root.querySelector('head');
    const body = root.querySelector('body');
    if (!htmlEl || !head) { console.error('[prerender] cannot find <html>/<head> in', readPath, 'for', lang); process.exitCode = 1; continue; }

    htmlEl.setAttribute('lang', htmlLangAttr(lang));
    htmlEl.setAttribute('data-prelang', lang);

    root.querySelectorAll('[data-hide-lang]').forEach(el => {
      if (el.getAttribute('data-hide-lang').split(',').includes(lang)) el.setAttribute('hidden', '');
      else el.removeAttribute('hidden');
    });
    if (lang !== 'en') {
      // visible translatable text
      root.querySelectorAll('[data-i18n]').forEach((el) => {
        const tr = T[el.getAttribute('data-i18n')];
        if (tr && tr[lang] != null) {
          const source = el.innerHTML.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
          el.setAttribute('data-source-en', source);
          el.set_content(fillTokens(tr[lang]));
        }
      });
      // placeholders / aria-labels / alt
      root.querySelectorAll('[data-i18n-ph]').forEach((el) => {
        const tr = T[el.getAttribute('data-i18n-ph')]; if (tr && tr[lang] != null) el.setAttribute('placeholder', fillTokens(tr[lang]));
      });
      root.querySelectorAll('[data-i18n-aria]').forEach((el) => {
        const tr = T[el.getAttribute('data-i18n-aria')]; if (tr && tr[lang] != null) el.setAttribute('aria-label', fillTokens(tr[lang]));
      });
      root.querySelectorAll('[data-i18n-alt]').forEach((el) => {
        const tr = T[el.getAttribute('data-i18n-alt')]; if (tr && tr[lang] != null) el.setAttribute('alt', fillTokens(tr[lang]));
      });
      // <title> (+ og:title / twitter:title) from the page's data-title-key
      const tk = body && body.getAttribute('data-title-key');
      if (tk && T[tk] && T[tk][lang] != null) {
        const lt = fillTokens(T[tk][lang]);
        const titleEl = root.querySelector('title');
        if (titleEl) titleEl.set_content(lt);
        root.querySelectorAll('meta[property="og:title"], meta[name="twitter:title"]').forEach((mt) => mt.setAttribute('content', lt));
      }
      // meta description (+ og:description / twitter:description)
      if (page.desc && T[page.desc] && T[page.desc][lang] != null) {
        const ld = fillTokens(T[page.desc][lang]);
        root.querySelectorAll('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]').forEach((mt) => mt.setAttribute('content', ld));
      }
      // keep internal links in-language
      root.querySelectorAll('a[href]').forEach((a) => { a.setAttribute('href', rewriteHref(a.getAttribute('href'), lang)); });
    }

    // hreflang alternates + x-default + self canonical
    const links = [`<link rel="canonical" href="${urlFor(page.seg, lang)}">`];
    for (const c of CODES) links.push(`<link rel="alternate" hreflang="${c}" href="${urlFor(page.seg, c)}">`);
    links.push(`<link rel="alternate" hreflang="x-default" href="${urlFor(page.seg, 'en')}">`);
    head.insertAdjacentHTML('beforeend', '\n  ' + links.join('\n  ') + '\n');

    const out = doctype + root.toString();
    if (lang === 'en') {
      writeFileSync(outPath, out);                       // write/overwrite the English output (adds hreflang/canonical)
    } else {
      mkdirSync('dist/' + lang, { recursive: true });
      writeFileSync('dist/' + lang + '/' + page.file, out);
    }
    written++;
  }
}
if (process.exitCode) console.error('[prerender] FAILED — a page above did not build; fix it before deploying');
console.log(`[prerender] wrote ${written} localized page(s) across ${CODES.length} languages (SITE_URL="${SITE_URL || '(relative)'}")`);

// A proper multilingual sitemap (with per-URL hreflang alternates) requires
// ABSOLUTE same-host URLs — only emit it when SITE_URL is set; otherwise the
// public/sitemap.xml template (fill in your domain) is shipped as-is.
if (SITE_URL) {
  const lastmod = new Date().toISOString().slice(0, 10);
  const sitemapPages = PAGES.filter((page) => !page.noSitemap);
  const entries = sitemapPages.flatMap((page) => CODES.map((lang) => {
    const alts = CODES.map((c) => `    <xhtml:link rel="alternate" hreflang="${c}" href="${urlFor(page.seg, c)}"/>`).join('\n');
    return `  <url>\n    <loc>${urlFor(page.seg, lang)}</loc>\n    <lastmod>${lastmod}</lastmod>\n${alts}\n    <xhtml:link rel="alternate" hreflang="x-default" href="${urlFor(page.seg, 'en')}"/>\n  </url>`;
  })).join('\n');
  writeFileSync('dist/sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries}\n</urlset>\n`);
  console.log(`[prerender] wrote multilingual dist/sitemap.xml (${sitemapPages.length * CODES.length} URLs)`);
}
