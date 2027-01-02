import { L, route } from './customer-copy.js';
/* shop/wishlist-page.js — the full Wishlist page (after Miu Miu's wish-list):
 * a product grid of the saved items, or an empty state. Reads the same
 * `saved` state (localStorage duyichu_saved), so the header ♡ badge stays in
 * sync; each tile can be removed or added straight to the bag. */
import { saved } from './saved.js';
import { cart } from './cart.js';
import { productBySlug, t, yuan } from './catalog.js';
import { fillMedia } from './media.js';

const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };

export function mountWishlistPage() {
  const root = document.getElementById('wish-root');
  if (!root) return;

  const render = () => {
    root.textContent = '';
    const slugs = saved.list();

    const head = el('div', 'wish-head');
    const h1 = el('h1', 'ap-title'); h1.append(L('Wishlist', '心愿单') + ' ');
    h1.append(el('span', 'ap-count', document.documentElement.lang === 'en' ? String(slugs.length) : '(' + slugs.length + ')'));
    head.append(h1);
    root.append(head);

    if (!slugs.length) {
      const empty = el('div', 'ap-empty');
      empty.append(el('p', null, L('Your wishlist is empty. Explore the gifts, save your favourites, and collect them here.',
        '您的心愿单是空的。逛逛礼品，收藏喜欢的，都会留在这里。')));
      const a = el('a', 'ap-btn'); a.href = route('/shop.html'); a.textContent = L('Continue shopping', '继续选购');
      empty.append(a); root.append(empty);
      return;
    }

    const grid = el('div', 'wish-grid');
    slugs.forEach((slug) => { const tile = wishTile(slug); if (tile) grid.append(tile); });
    root.append(grid);
  };

  const wishTile = (slug) => {
    const p = productBySlug(slug); if (!p) return null;
    const wrap = el('div', 'wish-tile');
    const media = el('a', 'wish-media'); media.href = route(`/product.html?slug=${encodeURIComponent(slug)}`);
    fillMedia(media, p.img, p.mark, t(p.name));
    const mk = media.querySelector('.ph-mark'); if (mk) mk.classList.add('wish-mark');

    // filled heart (top-right) — the item is saved; clicking un-saves it (miumiu)
    const rm = el('button', 'wish-heart'); rm.type = 'button'; rm.setAttribute('aria-label', L('Remove from wishlist', '从心愿单移除'));
    rm.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 20.5C7 16 4 13.3 4 9.9 4 7.6 5.8 5.8 8 5.8c1.4 0 2.8.7 3.6 1.9l.4.6.4-.6C13.2 6.5 14.6 5.8 16 5.8c2.2 0 4 1.8 4 4.1 0 3.4-3 6.1-8 10.6z"/></svg>';
    rm.addEventListener('click', () => saved.remove(slug));

    const link = el('a', 'wish-body'); link.href = route(`/product.html?slug=${encodeURIComponent(slug)}`);
    link.style.textDecoration = 'none'; link.style.color = 'inherit'; link.style.display = 'block';
    link.append(el('div', 'wish-name', t(p.name)));
    link.append(el('div', 'wish-price', yuan(p.price)));

    const add = el('button', 'wish-add'); add.type = 'button'; add.textContent = L('Add to bag', '加入购物袋');
    add.addEventListener('click', () => {
      const vid = (p.variants && p.variants[0]) ? p.variants[0].id : null;
      cart.add(p.slug, vid, 1);
      add.textContent = L('Added', '已加入 ✓');
      setTimeout(() => { add.textContent = L('Add to bag', '加入购物袋'); }, 1500);
    });

    wrap.append(media, rm, link, add);
    return wrap;
  };

  new MutationObserver(render).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
  saved.subscribe ? saved.subscribe(render) : render();
  // saved.js may not expose subscribe; re-render on storage + our own changes
  window.addEventListener('storage', (e) => { if (e.key === 'duyichu_saved') render(); });
  if (!saved.subscribe) render();
}
