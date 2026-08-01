/* shop/shop-i18n.js — chrome strings for the JS-rendered shop UI (PLP, PDP,
 * cart drawer, checkout note). Kept here (with `en` included) because these
 * strings are injected by JS after the shared applyLang() has run, so they
 * can't rely on the markup-based [data-i18n] table. en·zh for now (the owner-
 * demo audiences); the shared site nav stays fully 8-language via i18n.js.
 * Rendered in the active language and re-rendered on switch (see shop.js). */
import { lang } from './catalog.js';

export const UI = {
  'plp.eyebrow':  { en: 'Take a piece home',            zh: '带一份回家' },
  'plp.title':    { en: 'Carry the tradition home',     zh: '把老味道带回家' },
  'plp.intro':    { en: 'Hand-folded shaomai, keepsakes, and the house tea — packed to travel from the Qianmen kitchen to your table.',
                    zh: '手工烧麦、文创雅物与本店茶方——自前门后厨启程，送抵您的餐桌。' },
  'ui.view':      { en: 'View',   zh: '查看' },
  'ui.from':      { en: 'From',   zh: '起' },

  'pdp.back':     { en: '← All gifts',        zh: '← 返回礼品' },
  'pdp.add':      { en: 'Add to bag',         zh: '加入购物袋' },
  'pdp.added':    { en: 'Added ✓',            zh: '已加入 ✓' },
  'pdp.qty':      { en: 'Quantity',           zh: '数量' },
  'pdp.option':   { en: 'Option',             zh: '规格' },
  'pdp.details':  { en: 'Details',            zh: '商品详情' },
  'pdp.related':  { en: 'The house, boxed',   zh: '一并带上' },
  'pdp.missing':  { en: 'That gift could not be found.', zh: '未找到该商品。' },

  'cart.open':    { en: 'Open cart',          zh: '打开购物袋' },
  'cart.title':   { en: 'Your bag',           zh: '购物袋' },
  'cart.empty':   { en: 'Your bag is empty.', zh: '购物袋是空的。' },
  'cart.browse':  { en: 'Browse the gifts →', zh: '去逛逛礼品 →' },
  'cart.remove':  { en: 'Remove',             zh: '移除' },
  'cart.subtotal':{ en: 'Subtotal',           zh: '小计' },
  'cart.note':    { en: 'Taxes & delivery calculated at checkout.', zh: '税费与运费于结算时计算。' },
  'cart.checkout':{ en: 'Proceed to checkout',zh: '去结算' },

  // Phase A checkout — real online payment (WeChat Pay · Alipay · UnionPay) is a fast follow.
  'co.title':     { en: 'Confirm your order', zh: '确认订单' },
  'co.note':      { en: 'To complete your order, confirm these items with us on WeChat, or pay in-store. Full online payment (WeChat Pay · Alipay · UnionPay) is coming soon.',
                    zh: '如需完成订单，请通过微信与我们确认，或到店支付。在线支付（微信支付 · 支付宝 · 云闪付）即将上线。' },
  'co.wechat':    { en: 'WeChat · duyichu1738', zh: '微信 · duyichu1738' },
  'co.close':     { en: 'Back to bag',        zh: '返回购物袋' },

  'gift.toggle':  { en: 'This is a gift 🎁',  zh: '作为礼物赠送 🎁' },
  'gift.to':      { en: 'To',                 zh: '赠予' },
  'gift.toPh':    { en: "Recipient's name",   zh: '收礼人姓名' },
  'gift.from':    { en: 'From',               zh: '赠自' },
  'gift.fromPh':  { en: 'Your name',          zh: '您的姓名' },
  'gift.msg':     { en: 'Gift message',       zh: '赠言' },
  'gift.msgPh':   { en: 'A note for the recipient…', zh: '写给收礼人的话…' },
  'gift.label':   { en: 'Gift',               zh: '礼物' },

  'trust.since':  { en: 'Since 1738',         zh: '始于 1738' },
  'trust.ich':    { en: 'National Intangible Cultural Heritage', zh: '国家级非物质文化遗产' },
  'trust.delivery':{ en: 'Beijing cold-chain delivery', zh: '北京冷链配送' },
};

export const tr = (key) => (UI[key] && (UI[key][lang()] ?? UI[key].en)) || key;
