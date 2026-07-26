/* ============================================================================
 * shop/shop.js — the PLP ("The Vitrine"): editorial hero + a calm product grid.
 * Renders from the catalogue, filters by category, and re-renders in-language
 * when the shared switcher changes <html lang>. Image leads; text is quiet.
 * ==========================================================================*/
import { PRODUCTS, CATEGORIES, t, yuan } from './catalog.js';
import { tr } from './shop-i18n.js';
import { fillMedia } from './media.js';
import { mountCart } from './cart.js';

export function initShop() {
  mountCart();
  const grid = document.getElementById('shop-grid');
  if (!grid) return;
  const filterBar = document.getElementById('shop-filter');
  let active = 'all';

  const chrome = () => {
    set('shop-eyebrow', tr('plp.eyebrow'));
    set('shop-title', tr('plp.title'));
    set('shop-intro', tr('plp.intro'));
  };

  const renderFilter = () => {
    if (!filterBar) return;
    filterBar.textContent = '';
    CATEGORIES.forEach((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (c.id === active ? ' chip--on' : '');
      b.textContent = t(c.label);
      b.addEventListener('click', () => { active = c.id; renderFilter(); renderGrid(); });
      filterBar.append(b);
    });
  };

  const renderGrid = () => {
    grid.textContent = '';
    const list = PRODUCTS.filter((p) => active === 'all' || p.category === active);
    list.forEach((p, i) => grid.append(tile(p, i)));
    revealIn(grid.querySelectorAll('.reveal-up'));
  };

  const tile = (p, i) => {
    const a = document.createElement('a');
    a.className = 'gtile reveal-up';
    a.href = `/product.html?slug=${encodeURIComponent(p.slug)}`;
    if (p.featured) a.classList.add('gtile--big');
    a.style.setProperty('--i', i);

    const media = document.createElement('div');
    media.className = 'gtile-media';
    fillMedia(media, p.img, p.mark);
    const view = document.createElement('span');
    view.className = 'gtile-view'; view.textContent = tr('ui.view');
    media.append(view);

    const body = document.createElement('div');
    body.className = 'gtile-body';
    body.append(
      txt('h3', 'gtile-name', t(p.name)),
      txt('p', 'gtile-blurb', t(p.blurb)),
      txt('div', 'gtile-price', yuan(p.price)),
    );
    a.append(media, body);
    return a;
  };

  chrome(); renderFilter(); renderGrid();

  // the shared language switch sets <html lang>; re-render the shop copy on change
  new MutationObserver(() => { chrome(); renderFilter(); renderGrid(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
}

/* reveal-on-scroll: add .in when a tile enters view (CSS does the settling) */
function revealIn(nodes) {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    nodes.forEach((n) => n.classList.add('in')); return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -12% 0px' });
  nodes.forEach((n) => io.observe(n));
}

const set = (id, s) => { const n = document.getElementById(id); if (n) n.textContent = s; };
const txt = (tag, cls, s) => { const n = document.createElement(tag); n.className = cls; n.textContent = s; return n; };
