import { unitLabel, portionCheck } from './servings.js';
import { route } from './customer-copy.js';
/* ============================================================================
 * shop/product.js — the PDP ("The Object"): image-led detail, read from ?slug=.
 * Big quiet gallery on the left, a calm info column on the right; variant + qty
 * + add-to-bag; a details disclosure, a trust row, and a small cross-sell.
 * ==========================================================================*/
import { PRODUCTS, CATEGORIES, productBySlug, t, yuan } from './catalog.js';
import { backToShop } from './keepsakes.js';
import { tr } from './shop-i18n.js';
import { fillMedia } from './media.js';
import { cart, mountCart, openCart } from './cart.js';
import { mountSaved, heartFor } from './saved.js';

export function initProduct() {
  mountCart();
  mountSaved();
  const root = document.getElementById('pdp');
  if (!root) return;

  const slug = new URLSearchParams(location.search).get('slug');
  const p = productBySlug(slug);
  let variantId = p && p.variants && p.variants[0] && p.variants[0].id;
  let qty = 1;

  const price = () => {
    const v = p.variants && p.variants.find((x) => x.id === variantId);
    return (v && v.price != null) ? v.price : p.price;
  };
  const catLabel = (id) => { const c = CATEGORIES.find((c) => c.id === id); return c ? t(c.label) : ''; };

  function render() {
    root.textContent = '';

    if (!p) {
      root.append(txt('p', 'pdp-missing', tr('pdp.missing')));
      root.append(link(backToShop(), 'link-hot', tr('pdp.back')));
      return;
    }
    document.title = `${t(p.name)}${document.documentElement.lang === "en" ? ", " : " | "}${document.documentElement.lang.startsWith('zh') ? '都一处' : 'Duyichu'}`;
    root.append(link(backToShop(), 'pdp-back', tr('pdp.back')));

    const wrap = el('div', 'pdp-wrap');

    /* left — the tall image column: every gallery image stacked (miumiu) */
    const gallery = el('div', 'pdp-gallery');
    const shots = (p.gallery && p.gallery.length) ? p.gallery : [p.img];
    shots.forEach((base, i) => {
      const media = el('div', 'pdp-media'); fillMedia(media, base, p.mark, t(p.name));
      if (i === 0) media.append(heartFor(p.slug, 'pdp-heart'));
      gallery.append(media);
    });

    /* right — the quiet info column, centred against the image */
    const info = el('div', 'pdp-info');
    info.append(txt('h1', 'pdp-name', t(p.name)));
    info.append(txt('div', 'pdp-price', unitLabel(p, price())));
    info.append(el('div', 'pdp-hr'));

    // option cards (only when there's a real choice) — miumiu size-picker register
    if (p.variants && p.variants.length > 1) {
      const g = el('div', 'pdp-group');
      g.append(txt('div', 'pdp-label', tr('pdp.option')));
      const row = el('div', 'pdp-variants');
      p.variants.forEach((v) => {
        const b = el('button', 'vbtn' + (v.id === variantId ? ' vbtn--on' : ''));
        b.type = 'button'; b.textContent = t(v.label);
        b.addEventListener('click', () => { variantId = v.id; render(); });
        row.append(b);
      });
      g.append(row); info.append(g);
    }

    // quantity — a square stepper in the same register
    const gq = el('div', 'pdp-group');
    gq.append(txt('div', 'pdp-label', tr('pdp.qty')));
    const qrow = el('div', 'pdp-qty');
    const count = txt('span', 'qty-n', String(qty));
    count.setAttribute('aria-live', 'polite');
    const step = delta => {
      qty = Math.max(1, qty + delta);
      count.textContent = String(qty);
    };
    qrow.append(qbtn('−', () => step(-1)), count, qbtn('+', () => step(1)));
    gq.append(qrow); info.append(gq);

    // add to bag — the full-width dark button
    const add = el('button', 'pdp-add'); add.type = 'button'; add.textContent = tr('pdp.add');
    add.addEventListener('click', () => {
      cart.add(p.id, variantId, qty);
      add.textContent = tr('pdp.added');
      setTimeout(() => { add.textContent = tr('pdp.add'); }, 1400);
      openCart();
    });
    info.append(add);

    // three quiet links: Find in store · Product details (accordion) · Shipping & Returns
    const links = el('div', 'pdp-links');
    links.append(link('/visit.html', 'pdp-link', tr('pdp.findStore')));

    const det = el('details', 'pdp-acc');
    const sum = document.createElement('summary'); sum.textContent = tr('pdp.details');
    const body = el('div', 'pdp-acc-body');
    body.append(txt('p', null, t(p.desc)), txt('p', null, t(p.details)));
    if (p.slug === 'shaomai-crab') body.append(txt('p', null, t(portionCheck)));
    det.append(sum, body);
    links.append(det);

    links.append(link('/faq.html#returns', 'pdp-link', tr('pdp.shipping')));
    info.append(links);

    const photos = el('div', 'pdp-photos');
    photos.append(gallery);
    if (shots.length > 1) {
      const thumbs = el('div', 'pdp-thumbs');
      shots.forEach((base, index) => {
        const button = el('button', 'pdp-thumb');
        button.type = 'button';
        button.setAttribute('aria-label', t(p.name) + ', ' + (index + 1));
        button.setAttribute('aria-pressed', String(index === 0));
        fillMedia(button, base, p.mark, '');
        button.onclick = () => gallery.scrollLeft = gallery.children[index].offsetLeft;
        thumbs.append(button);
      });
      gallery.addEventListener('scroll', () => {
        const current = Math.round(gallery.scrollLeft / gallery.clientWidth);
        [...thumbs.children].forEach((button, i) => button.setAttribute('aria-pressed', String(current === i)));
      }, { passive:true });
      photos.append(thumbs);
    }
    wrap.append(photos, info);
    root.append(wrap);
    root.append(related());
  }

  function related() {
    const others = PRODUCTS.filter((x) => x.slug !== p.slug && (x.category === p.category || x.featured)).slice(0, 3);
    const sec = el('section', 'pdp-related');
    sec.append(txt('h2', 'pdp-related-h', tr('pdp.related')));
    const row = el('div', 'pdp-related-row');
    others.forEach((o) => {
      const a = link(`/product.html?slug=${encodeURIComponent(o.slug)}`, 'rtile');
      const m = el('div', 'rtile-media'); fillMedia(m, o.img, o.mark, t(o.name));
      a.append(m, txt('div', 'rtile-name', t(o.name)), txt('div', 'rtile-price', unitLabel(o)));
      row.append(a);
    });
    sec.append(row);
    return sec;
  }

  render();
  new MutationObserver(() => render())
    .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
}

const el = (tag, cls) => { const n = document.createElement(tag); if (cls) n.className = cls; return n; };
const txt = (tag, cls, s) => { const n = el(tag, cls); n.textContent = s; return n; };
const link = (href, cls, s) => { const a = el('a', cls); a.href = route(href); if (s) a.textContent = s; return a; };
const qbtn = (sym, fn) => { const b = el('button', 'qty-btn'); b.type = 'button'; b.textContent = sym; b.addEventListener('click', fn); return b; };
