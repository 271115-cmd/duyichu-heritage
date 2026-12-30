import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'node-html-parser';
import { keepsakes } from '../src/shop/keepsakes.js';
import { productBySlug } from '../src/shop/catalog.js';
import { terms, term } from '../src/shop/solar-terms.js';
import { pleatsCopy } from '../src/shop/pleats-copy.js';
import { CODES } from '../src/i18n.js';

assert.equal(term(''), -1);
assert.equal(term('2028-01-01'), -1);
for (const [iso, label] of [
  ['2026-01-01','冬至'], ['2026-01-05','小寒'], ['2026-02-18','雨水'],
  ['2027-02-18','立春'], ['2027-02-19','雨水'], ['2027-12-31','冬至'],
]) assert.equal(terms[term(iso)], label);
for (const year of [2026, 2027]) {
  const values = Array.from({ length: 365 }, (_, i) => term(new Date(Date.UTC(year, 0, i + 1)).toISOString().slice(0, 10)));
  assert.equal(new Set(values).size, 24);
  assert.equal(values.filter((v, i) => i && v !== values[i-1]).length, 24);
}
const read = path => readFileSync('dist/' + path, 'utf8');
assert.equal(read('shop/pleats/flower.svg').match(/class="pleat"/g).length, 24);
for (const locale of CODES) {
  const prefix = locale === 'en' ? '' : locale + '/';
  const shop = parse(read(prefix + 'shop.html'));
  for (const gift of keepsakes) {
    const tile = shop.querySelector('#shop-grid a[href="/' + prefix + 'product.html?slug=' + gift.slug + '"]');
    assert(tile, gift.slug + ' missing for ' + locale);
    assert.equal(tile.querySelector('h2').textContent, gift.name[locale]);
    assert.equal(tile.querySelector('img').getAttribute('src'), '/shop/' + gift.img + '.webp');
    assert.equal(productBySlug(gift.slug), null);
    assert.equal(gift.price, undefined);
    assert(gift.preview);
  }
  assert(!shop.querySelector('#pleats'));
  const page = parse(read(prefix + 'product.html'));
  assert(page.querySelector('#gift-template #keepsake'));
  assert(page.querySelector('#pleats a[href="/' + prefix + 'process.html"]'));
  assert.equal(page.querySelectorAll('#pleats .pleats-gallery img').length, 2);
  const info = page.querySelector('#pleats .pdp-info');
  assert.deepEqual(info.children.map(el => el.getAttribute("class").split(" ")[0]),
    ['pdp-name', 'pdp-price', 'pdp-hr', 'pdp-group', 'pdp-add', 'pdp-links']);
  assert.equal(info.querySelectorAll('.pdp-variants .vbtn img').length, 2);
  assert(info.querySelector('details:not([open]) .gift-detail'));
  assert(page.querySelector('#pleats dialog #keepsake'));
  assert(page.querySelector('#pleats .pdp-related-row .rtile'));
  for (const el of shop.querySelectorAll('.shop-hero [data-i18n]')) {
    const key = el.getAttribute('data-i18n');
    assert.equal(el.textContent, pleatsCopy[key][locale], locale + ' ' + key);
  }
  assert(parse(read(prefix + 'index.html')).querySelector('a[href="/' + prefix + 'shop.html"] img[src="/shop/pleats/case.webp"]'));
}
console.log('Gifts routes, localized content, dates and artwork passed.');
