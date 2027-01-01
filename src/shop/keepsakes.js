// Concept gifts belong in the display catalogue only. They have no order ID or price.
import { pleatsCopy as copy } from './pleats-copy.js';

export const keepsakes = [
  { slug: 'shaomai-felt-charm', item: 'charm', image: 'felt', box: 'case', colour: 'red', description: 'feltCopy' },
  { slug: 'shaomai-squishy', item: 'toy', image: 'press', box: 'honey', colour: 'gold', description: 'toyCopy' },
].map(gift => ({
  ...gift, name: copy['pleats.' + gift.item], category: 'keepsakes',
  img: 'pleats/' + gift.image, preview: true,
}));

export const shopRoute = (path) => {
  const code = document.documentElement.dataset.activeLocale || document.documentElement.dataset.prelang;
  return (code && code !== 'en' ? '/' + code : '') + '/' + path;
};

export function backToShop() {
  const query = new URLSearchParams(location.search);
  const filters = new URLSearchParams();
  for (const key of ['category', 'sort']) {
    if (query.has(key)) filters.set(key, query.get(key));
  }
  return shopRoute('shop.html' + (filters.size ? '?' + filters : ''));
}
