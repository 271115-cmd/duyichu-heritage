import { serving } from './servings.js';
import { T } from '../i18n.js';
import { validContact } from '../contact.js';
const msg = key => T[key][document.documentElement.lang.split('-')[0]] || T[key].en;
import { L, route } from './customer-copy.js';
/* shop/bag-page.js — the full Shopping Bag page (after Miu Miu's shopping-bag):
 * a two-column layout — line items on the left, an order summary + secure-payments
 * and help accordions on the right — with an empty state and a Phase-A confirm
 * (no real payment gateway yet; the house confirms via WeChat / in-store, mirroring
 * the cart drawer). Reads the same cart.js state, so the header badge stays in sync. */
import { cart } from './cart.js';
import { productBySlug, t, yuan } from './catalog.js';
import { fillMedia } from './media.js';

const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
const variantOf = (p, vid) => (p && p.variants) ? p.variants.find((v) => v.id === vid) : null;
const unitPrice = (i) => { const p = productBySlug(i.id); const v = variantOf(p, i.variantId); return (v && v.price != null) ? v.price : (p ? p.price : 0); };

export function mountBagPage() {
  const root = document.getElementById('bag-root');
  if (!root) return;
  let confirming = false;

  const render = () => {
    const current = root.querySelector('.bag-confirm__list');
    if (confirming && current && cart.count()) {
      current.replaceWith(orderList());
      root.querySelector('.ap-count').textContent = document.documentElement.lang === 'en' ? String(cart.count()) : '(' + cart.count() + ')';
      return;
    }
    const active = document.activeElement;
    const row = active.closest('.bag-line');
    const index = [...root.querySelectorAll('.bag-line')].indexOf(row);
    const action = active.matches('.bag-line-rm') ? '.bag-line-rm' :
      active.matches('.bag-qty button:last-child') ? '.bag-qty button:last-child' : '.bag-qty button:first-child';
    root.textContent = '';
    const items = cart.items();
    const count = cart.count();

    const head = el('div', 'bag-head');
    const h1 = el('h1', 'ap-title'); h1.append(L('Shopping bag', '购物袋') + ' ');
    h1.append(el('span', 'ap-count', document.documentElement.lang === 'en' ? String(count) : '(' + count + ')'));
    head.append(h1);
    root.append(head);

    if (!items.length) confirming = false;
    if (confirming) { root.append(confirmPanel()); return; }

    if (!items.length) {
      const empty = el('div', 'ap-empty bag-col-empty');
      empty.append(el('p', null, L('Your shopping bag is empty. Explore the gifts and carry the tradition home.',
        '您的购物袋是空的。逛逛礼品，把这份传统带回家。')));
      const a = el('a', 'ap-btn'); a.href = route('/shop.html'); a.textContent = L('Continue shopping', '继续选购');
      empty.append(a); root.append(empty);
      if (row || current) a.focus();
      return;
    }

    // LEFT — line items
    const list = el('div', 'bag-items');
    items.forEach((i) => list.append(lineItem(i)));
    root.append(list);

    // RIGHT — order summary
    root.append(summary());
    if (index >= 0) {
      const lines = root.querySelectorAll('.bag-line');
      lines[Math.min(index, lines.length-1)].querySelector(action)?.focus({preventScroll:true});
    }
  };

  const lineItem = (i) => {
    const p = productBySlug(i.id);
    const row = el('div', 'bag-line');
    const media = el('a', 'bag-line-media'); media.href = p ? route(`/product.html?slug=${encodeURIComponent(p.slug)}`) : '#';
    fillMedia(media, p ? p.img : '', p ? p.mark : '', p ? t(p.name) : '');
    // fillMedia sets .ph-mark; give it the bag-specific class too
    const mk = media.querySelector('.ph-mark'); if (mk) mk.classList.add('bag-line-mark');

    const mid = el('div', 'bag-line-mid');
    mid.append(el('div', 'bag-line-name', p ? t(p.name) : i.id));
    const v = variantOf(p, i.variantId);
    if (v) mid.append(el('div', 'bag-line-var', t(v.label)));
    if (serving(p)) mid.append(el('div', 'bag-line-var', serving(p)));
    const rm = el('button', 'bag-line-rm', L('Remove', '移除')); rm.type = 'button';
    rm.addEventListener('click', () => cart.remove(i.id, i.variantId));
    mid.append(rm);

    const right = el('div', 'bag-line-right');
    right.append(el('div', 'bag-line-price', yuan(unitPrice(i) * i.qty)));
    const qty = el('div', 'bag-qty');
    const minus = el('button', null, '−'); minus.type = 'button'; minus.setAttribute('aria-label', L('Decrease', '减少'));
    minus.addEventListener('click', () => cart.setQty(i.id, i.variantId, i.qty - 1));
    const plus = el('button', null, '+'); plus.type = 'button'; plus.setAttribute('aria-label', L('Increase', '增加'));
    plus.addEventListener('click', () => cart.setQty(i.id, i.variantId, i.qty + 1));
    qty.append(minus, el('span', null, String(i.qty)), plus);
    right.append(qty);

    row.append(media, mid, right);
    return row;
  };

  const summary = () => {
    const box = el('aside', 'bag-summary');
    const sub = el('div', 'bag-sub');
    sub.append(el('span', 'bag-sub__k', L('Subtotal', '小计')), el('span', 'bag-sub__v', yuan(cart.subtotal())));
    box.append(sub);

    const go = el('button', 'ap-btn bag-checkout'); go.type = 'button'; go.textContent = L('Go to checkout', '去结算');
    go.addEventListener('click', () => { cart.sync(); if (!cart.count()) return; confirming = true; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    box.append(go);

    const fine = el('p', 'bag-fineprint');
    fine.append(L('By continuing you accept our ', '继续即表示您接受我们的 '));
    const tl = el('a', null, L('Terms', '条款')); tl.href = route('/terms.html'); fine.append(tl);
    fine.append(L(' and ', ' 与 '));
    const pl = el('a', null, L('Privacy Policy', '隐私政策')); pl.href = route('/privacy.html'); fine.append(pl, ({ja:'に同意したものとみなされます。', ko:'에 동의하게 됩니다.'})[document.documentElement.lang.slice(0,2)] || '.');
    box.append(fine);

    // accordions
    box.append(accordion(L('How payment works', '付款方式'), true, (inner) => {
      inner.append(el('p', null, L('No payment is taken on this website. When we confirm your order, you pay the house directly, the methods below are what the house accepts in person or on WeChat.',
        '本网站不收取任何款项。订单确认后，您直接向门店付款——以下为门店当面或微信支持的付款方式。')));
      const pays = el('div', 'bag-pays');
      [L('WeChat Pay', '微信支付'), L('Alipay', '支付宝'), L('UnionPay', '银联'), L('Cash', '现金')].forEach((m) => pays.append(el('span', 'bag-pay', m)));
      inner.append(pays);
    }));
    box.append(accordion(L('Contact us for help', '需要帮助？联系我们'), false, (inner) => {
      const p = el('p', null, L('Call ', '致电 ')); const a = el('a', null, '+86 10 6702 1671'); a.href = 'tel:+861067021671';
      p.append(a, L(' or email ', ' 或邮件 ')); const m = el('a', null, 'reservations@duyichu.com'); m.href = 'mailto:reservations@duyichu.com';
      p.append(m, '.'); inner.append(p);
    }));
    box.append(accordion(L('Delivery and returns', '配送与退换'), false, (inner) => {
      inner.append(el('p', null, msg('faq.delivery')), el('p', null, msg('faq.returns')));
    }));
    return box;
  };

  const accordion = (title, open, fill) => {
    const acc = el('div', 'bag-acc'); if (open) acc.classList.add('open');
    const h = el('button', 'bag-acc__h'); h.type = 'button'; h.setAttribute('aria-expanded', open ? 'true' : 'false');
    h.append(el('span', null, title)); h.append(el('span', 'bag-acc__chev'));
    const body = el('div', 'bag-acc__body'); const inner = el('div', 'bag-acc__inner'); fill(inner); body.append(inner);
    h.addEventListener('click', () => { const o = acc.classList.toggle('open'); h.setAttribute('aria-expanded', o ? 'true' : 'false'); });
    acc.append(h, body);
    return acc;
  };

  const orderList = () => {
    const listBox = el('div', 'bag-confirm__list');
    listBox.setAttribute('aria-live', 'polite');
    cart.items().forEach((i) => {
      const p = productBySlug(i.id); const v = variantOf(p, i.variantId);
      const r = el('div', 'bag-confirm__row');
      r.append(el('span', null, ([p ? t(p.name) : i.id, serving(p)].filter(Boolean).join(', ')) + (v ? (document.documentElement.lang === 'en' ? ', ' : ' · ') + t(v.label) : '') + (document.documentElement.lang === 'en' ? ', quantity ' : ' × ') + i.qty));
      r.append(el('span', null, yuan(unitPrice(i) * i.qty)));
      listBox.append(r);
    });
    const total = el('div', 'bag-confirm__row'); total.style.borderTop = '1px solid var(--line)'; total.style.marginTop = '10px'; total.style.paddingTop = '12px';
    total.append(el('strong', null, L('Total', '合计')), el('strong', null, yuan(cart.subtotal())));
    listBox.append(total);
    return listBox;
  };
  const confirmPanel = () => {
    const box = el('form', 'bag-confirm');
    box.append(el('h2', null, L('Confirm your order', '确认订单')));
    box.append(el('p', null, msg('orderDraft')));
    box.append(orderList());

    const acts = el('div'); acts.style.cssText = 'display:flex;gap:12px;flex-wrap:wrap;margin-top:22px';
    const field = (key, tag = 'input') => {
      const wrap = el('div', 'rfield');
      wrap.style.marginTop = '16px';
      const label = el('label', null, msg(key));
      const control = el(tag);
      control.id = label.htmlFor = 'order-' + key.replaceAll('.', '-');
      control.required = true;
      wrap.append(label, control);
      box.append(wrap);
      return control;
    };
    const contact = field('ct.f.phone');
    contact.addEventListener('input', () => contact.setCustomValidity(''));
    const method = field('method', 'select');
    for (const key of ['pickup', 'delivery']) method.add(new Option(msg(key), key));
    const area = field('area');
    const toggle = () => {
      area.disabled = method.value !== 'delivery';
      area.parentElement.style.display = area.disabled ? 'none' : '';
    };
    method.addEventListener('change', toggle);
    toggle();
    const mailto = el('button', 'ap-btn');
    mailto.type = 'submit';
    mailto.style.cssText = 'width:auto;padding:15px 30px';
    box.addEventListener('submit', event => {
      event.preventDefault();
      contact.setCustomValidity(validContact(contact.value) ? '' : msg('contactError'));
      area.value = area.value.trim();
      if (!box.reportValidity()) return;
      const body = cart.items().map((i) => { const p = productBySlug(i.id); const v = variantOf(p, i.variantId); if (document.documentElement.lang === 'en') return [p ? t(p.name) : i.id, serving(p), v && t(v.label), 'quantity ' + i.qty, yuan(unitPrice(i) * i.qty)].filter(Boolean).join(', '); return `${p ? t(p.name) : i.id}${serving(p) ? ', ' + serving(p) : ''}${v ? ' · ' + t(v.label) : ''} × ${i.qty} — ${yuan(unitPrice(i) * i.qty)}`; }).join('\n');
      const draft = [
        body, L('Total', '合计') + ' ' + yuan(cart.subtotal()),
        'Qianmen 前门店', 'Contact 联系方式, ' + contact.value.trim(),
        method.value === 'pickup' ? 'Pickup 自取' : 'Delivery request 配送咨询, ' + area.value,
      ].join('\n');
      location.href = 'mailto:reservations@duyichu.com?subject=' + encodeURIComponent('Duyichu order, 都一处订单') + '&body=' + encodeURIComponent(draft);
    });
    mailto.textContent = L('Email the house to confirm', '邮件确认订单');
    const back = el('button', 'ap-btn ap-btn--ghost'); back.type = 'button'; back.style.width = 'auto'; back.style.padding = '15px 30px';
    back.textContent = L('Back to bag', '返回购物袋');
    back.addEventListener('click', () => { confirming = false; render(); });
    acts.append(mailto, back);
    box.append(acts);
    return box;
  };

  new MutationObserver(render).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
  cart.subscribe(render);   // renders now + on any change
}
