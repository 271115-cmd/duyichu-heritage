/* ============================================================================
 * shop/product.js — the PDP ("The Object"): image-led detail, read from ?slug=.
 * Big quiet gallery on the left, a calm info column on the right; variant + qty
 * + add-to-bag; a details disclosure, a trust row, and a small cross-sell.
 * ==========================================================================*/
import { PRODUCTS, CATEGORIES, productBySlug, t, yuan } from './catalog.js';
import { tr } from './shop-i18n.js';
import { fillMedia } from './media.js';
import { cart, mountCart, openCart } from './cart.js';

export function initProduct() {
  mountCart();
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
      root.append(link('/shop.html', 'link-hot', tr('pdp.back')));
      return;
    }
    document.title = `都一处 · ${t(p.name)}`;
    root.append(link('/shop.html', 'pdp-back', tr('pdp.back')));

    const wrap = el('div', 'pdp-wrap');

    const gallery = el('div', 'pdp-gallery');
    const media = el('div', 'pdp-media'); fillMedia(media, p.img, p.mark);
    gallery.append(media);

    const info = el('div', 'pdp-info');
    info.append(txt('div', 'pdp-eyebrow', catLabel(p.category)));
    info.append(txt('h1', 'pdp-name', t(p.name)));
    info.append(txt('div', 'pdp-price', yuan(price())));
    info.append(txt('p', 'pdp-desc', t(p.desc)));

    if (p.variants && p.variants.length > 1) {
      info.append(txt('div', 'pdp-label', tr('pdp.option')));
      const row = el('div', 'pdp-variants');
      p.variants.forEach((v) => {
        const b = el('button', 'vbtn' + (v.id === variantId ? ' vbtn--on' : ''));
        b.type = 'button'; b.textContent = t(v.label);
        b.addEventListener('click', () => { variantId = v.id; render(); });
        row.append(b);
      });
      info.append(row);
    }

    info.append(txt('div', 'pdp-label', tr('pdp.qty')));
    const qrow = el('div', 'qty qty--lg');
    qrow.append(qbtn('−', () => { qty = Math.max(1, qty - 1); render(); }),
                txt('span', 'qty-n', String(qty)),
                qbtn('+', () => { qty += 1; render(); }));
    info.append(qrow);

    const add = el('button', 'blockbtn-hot pdp-add'); add.type = 'button'; add.textContent = tr('pdp.add');
    add.addEventListener('click', () => {
      cart.add(p.id, variantId, qty);
      add.textContent = tr('pdp.added');
      setTimeout(() => { add.textContent = tr('pdp.add'); }, 1400);
      openCart();
    });
    info.append(add);

    const det = el('details', 'pdp-details');
    const sum = document.createElement('summary'); sum.textContent = tr('pdp.details');
    det.append(sum, txt('p', 'pdp-details-body', t(p.details)));
    info.append(det);

    const trust = el('div', 'pdp-trust');
    [tr('trust.since'), tr('trust.ich'), tr('trust.delivery')]
      .forEach((s) => trust.append(txt('span', 'pdp-trust-item', s)));
    info.append(trust);

    wrap.append(gallery, info);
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
      const m = el('div', 'rtile-media'); fillMedia(m, o.img, o.mark);
      a.append(m, txt('div', 'rtile-name', t(o.name)), txt('div', 'rtile-price', yuan(o.price)));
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
const link = (href, cls, s) => { const a = el('a', cls); a.href = href; if (s) a.textContent = s; return a; };
const qbtn = (sym, fn) => { const b = el('button', 'qty-btn'); b.type = 'button'; b.textContent = sym; b.addEventListener('click', fn); return b; };
