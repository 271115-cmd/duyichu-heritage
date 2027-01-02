import { unitLabel } from './servings.js';
/* ============================================================================
 * shop/shop.js — the PLP ("The Vitrine"): editorial hero + a calm product grid.
 * Renders from the catalogue, filters by category, and re-renders in-language
 * when the shared switcher changes <html lang>. Image leads; text is quiet.
 * ==========================================================================*/
import { PRODUCTS, CATEGORIES, t, yuan } from './catalog.js';
import { tr } from './shop-i18n.js';
import { fillMedia } from './media.js';
import { mountCart } from './cart.js';
import { mountSaved, heartFor } from './saved.js';

import { keepsakes, shopRoute } from './keepsakes.js';
import { pleatsCopy as copy } from './pleats-copy.js';
import { T } from '../i18n.js';

Object.assign(T, copy);
const filters = [CATEGORIES[0], { id: 'keepsakes', label: copy['pleats.filter'] }, ...CATEGORIES.slice(1)];

export function initShop() {
  mountCart();
  mountSaved();
  const grid = document.getElementById('shop-grid');
  if (!grid) return;
  const filterBar = document.getElementById('shop-filter');
  const sortSel = document.getElementById('shop-sort-sel');
  const sortLbl = document.getElementById('shop-sort-label');
  const url = new URL(location.href);
  let active = filters.find(c => c.id === url.searchParams.get('category'))?.id || 'all';
  let sortBy = 'suggested';
  function remember() {
    if (active === 'all') url.searchParams.delete('category');
    else url.searchParams.set('category', active);
    if (sortBy === 'suggested') url.searchParams.delete('sort');
    else url.searchParams.set('sort', sortBy);
    history.replaceState(null, '', url);
  }

  const SORTS = [
    { id: 'suggested', key: 'sort.suggested' },
    { id: 'price-asc', key: 'sort.priceAsc' },
    { id: 'price-desc', key: 'sort.priceDesc' },
  ];

  sortBy = SORTS.find(s => s.id === url.searchParams.get('sort'))?.id || 'suggested';

  const chrome = () => {
    set('shop-eyebrow', tr('plp.eyebrow'));
    set('shop-title', t(T['nav.gifts']));
    set('shop-intro', t(copy['pleats.shop']));
  };

  const renderSort = () => {
    if (sortLbl) sortLbl.textContent = tr('sort.by');
    if (!sortSel) return;
    sortSel.textContent = '';
    SORTS.forEach((s) => {
      const o = document.createElement('option');
      o.value = s.id; o.textContent = tr(s.key);
      if (s.id === sortBy) o.selected = true;
      sortSel.append(o);
    });
  };
  if (sortSel) sortSel.addEventListener('change', () => { sortBy = sortSel.value; remember(); renderGrid(); });

  const renderFilter = () => {
    if (!filterBar) return;
    filterBar.textContent = '';
    filters.forEach((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (c.id === active ? ' chip--on' : '');
      b.textContent = t(c.label);
      b.setAttribute('aria-pressed', String(c.id === active));
      b.dataset.category = c.id;
      b.addEventListener('click', () => {
        active = c.id;
        remember();
        renderFilter();
        filterBar.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
        renderGrid();
      });
      filterBar.append(b);
    });
  };

  const renderGrid = () => {
    grid.textContent = '';
    grid.classList.toggle('is-keepsakes', active === 'keepsakes');
    const list = PRODUCTS.filter((p) => active === 'all' || p.category === active);
    if (sortBy === 'price-asc') list.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price-desc') list.sort((a, b) => b.price - a.price);
    // Unpriced concepts stay together, after priced goods when sorting by price.
    const gifts = active === 'all' || active === 'keepsakes' ? keepsakes : [];
    sortSel.closest('.shop-sort').hidden = active === 'keepsakes';
    const visible = sortBy === 'suggested' ? [...gifts, ...list] : [...list, ...gifts];
    visible.forEach((p, i) => grid.append(tile(p, i)));
    revealIn(grid.querySelectorAll('.reveal-up'));
  };

  const tile = (p, i) => {
    const a = document.createElement('a');
    a.className = 'gtile reveal-up';
    const params = new URLSearchParams({ slug: p.slug });
    if (active !== 'all') params.set('category', active);
    if (sortBy !== 'suggested') params.set('sort', sortBy);
    a.href = shopRoute('product.html?' + params);
    if (p.featured) a.classList.add('gtile--big');
    a.style.setProperty('--i', i);

    const media = document.createElement('div');
    media.className = 'gtile-media';
    fillMedia(media, p.img, p.mark, t(p.name));
    const view = document.createElement('span');
    view.className = 'gtile-view'; view.textContent = tr('ui.view');
    media.append(view);
    if (!p.preview) media.append(heartFor(p.slug, 'gtile-heart'));
    else a.classList.add('gtile-keepsake');

    const body = document.createElement('div');
    body.className = 'gtile-body';
    body.append(
      txt('h2', 'gtile-name', t(p.name)),
      txt('div', 'gtile-price', p.preview ? t(copy['pleats.preview']) : unitLabel(p)),
    );
    a.append(media, body);
    return a;
  };

  chrome(); renderFilter(); renderSort(); renderGrid();

  // the shared language switch sets <html lang>; re-render the shop copy on change
  new MutationObserver(() => { chrome(); renderFilter(); renderSort(); renderGrid(); })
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
