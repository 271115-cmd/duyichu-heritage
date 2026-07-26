/* ============================================================================
 * shop/catalog.js — the gift-shop product catalogue (no CMS, no backend).
 *
 * One flat array of products. The PLP (shop.js) and PDP (product.js) render
 * straight from this. Content is bilingual for now (en · zh — the two core
 * audiences); the site chrome stays fully 8-language via the shared i18n table.
 * When real photography + copy arrive, drop images into /public/shop/<slug>.*
 * (they auto-replace the woven 汉字 placeholder) and extend each `name/blurb/
 * desc` with the other six languages.
 *
 * `price` is whole RMB (¥). `variants[]` are the buyable options (box size,
 * flavour…); the first is the default. `mark` is the single 汉字 shown on the
 * placeholder tile until a photo exists. `img` base name = the slug.
 * ==========================================================================*/

/* The four shelves of the vitrine. `id` is stable; labels render by language. */
export const CATEGORIES = [
  { id: 'all',     label: { en: 'All',         zh: '全部' } },
  { id: 'boxes',   label: { en: 'Gift Boxes',  zh: '礼盒' } },
  { id: 'frozen',  label: { en: 'Frozen',      zh: '速冻' } },
  { id: 'keepsakes', label: { en: 'Keepsakes', zh: '文创' } },
  { id: 'tea',     label: { en: 'Tea',         zh: '茶' } },
];

export const PRODUCTS = [
  {
    id: 'imperial-gift-box', slug: 'imperial-gift-box', category: 'boxes',
    price: 288, mark: '礼', img: 'imperial-gift-box', featured: true,
    name:  { en: 'Imperial Gift Box',  zh: '御礼盒' },
    blurb: { en: 'Hand-folded shaomai, festival packaging.',
             zh: '手工烧麦，节令礼装。' },
    desc:  { en: 'The house gift, dressed for the season — hand-folded shaomai in lacquer-red packaging carrying the 匾额 named by the Qianlong Emperor. Made for the Mid-Autumn and Spring Festivals, or any table that deserves the good name.',
             zh: '都一处的招牌礼盒，为节令而制——手工烧麦，配以乾隆御赐匾额的朱漆礼装。中秋、春节皆宜，亦是待客上礼。' },
    details: { en: 'Contains hand-folded shaomai (see box size). Keep refrigerated; best within 3 days. Allergens: wheat; fillings vary.',
               zh: '内含手工烧麦（份量见规格）。冷藏保存，三日内食用为佳。致敏原：小麦；馅料各异。' },
    variants: [
      { id: 'b8',  label: { en: '8 pieces',  zh: '8 只' },  price: 288 },
      { id: 'b16', label: { en: '16 pieces', zh: '16 只' }, price: 488 },
      { id: 'b24', label: { en: '24 pieces', zh: '24 只' }, price: 688 },
    ],
  },
  {
    id: 'mid-autumn-box', slug: 'mid-autumn-box', category: 'boxes',
    price: 368, mark: '月', img: 'mid-autumn-box', featured: true,
    name:  { en: 'Mid-Autumn Box',  zh: '中秋礼盒' },
    blurb: { en: 'A seasonal box for the harvest moon.',
             zh: '为团圆月而备的节令礼盒。' },
    desc:  { en: 'A limited box for the Mid-Autumn Festival — the season of reunion. Shaomai and sweet osmanthus notes, boxed to be carried to the family table under the harvest moon.',
             zh: '中秋限定礼盒——团圆之季。烧麦佐以桂花清甜，礼装以奉团圆之席，共赏月圆。' },
    details: { en: 'Seasonal — available around the Mid-Autumn Festival. Keep refrigerated. Allergens: wheat.',
               zh: '节令限定——中秋前后供应。冷藏保存。致敏原：小麦。' },
    variants: [ { id: 'std', label: { en: 'Standard box', zh: '标准装' }, price: 368 } ],
  },
  {
    id: 'frozen-shaomai-classic', slug: 'frozen-shaomai-classic', category: 'frozen',
    price: 98, mark: '冻', img: 'frozen-shaomai-classic', featured: true,
    name:  { en: 'Frozen Shaomai · Classic Pork',  zh: '速冻烧麦 · 猪肉' },
    blurb: { en: 'All 24 folds intact — steam at home in 8 minutes.',
             zh: '二十四褶完整——在家蒸制，八分钟即成。' },
    desc:  { en: 'The classic pork shaomai, flash-frozen the moment it is folded so all twenty-four pleats survive the journey. Steam from frozen for eight minutes and the house arrives at your table.',
             zh: '经典猪肉烧麦，包制即刻速冻，二十四褶完整如初。无需解冻，上锅蒸八分钟，老店的味道即到桌上。' },
    details: { en: 'Keep frozen (-18°C). Steam from frozen 8 min. Allergens: wheat, pork.',
               zh: '冷冻保存（-18°C）。无需解冻，蒸 8 分钟。致敏原：小麦、猪肉。' },
    variants: [
      { id: 'p12', label: { en: '12 pieces', zh: '12 只' }, price: 98 },
      { id: 'p24', label: { en: '24 pieces', zh: '24 只' }, price: 178 },
    ],
  },
  {
    id: 'frozen-shaomai-assorted', slug: 'frozen-shaomai-assorted', category: 'frozen',
    price: 128, mark: '什', img: 'frozen-shaomai-assorted',
    name:  { en: 'Frozen Shaomai · Assorted',  zh: '速冻烧麦 · 什锦' },
    blurb: { en: 'Shrimp, crab roe, three delicacies & pork.',
             zh: '鲜虾、蟹黄、三鲜、猪肉四味。' },
    desc:  { en: 'Four house fillings in one box — fresh shrimp, crab roe, three delicacies, and classic pork — flash-frozen with every fold kept. A tasting of the whole menu, at home.',
             zh: '一盒四味——鲜虾、蟹黄、三鲜、猪肉，包制即冻，褶褶完整。在家便可尝遍老店诸味。' },
    details: { en: 'Keep frozen (-18°C). Steam from frozen 8 min. Allergens: wheat, shellfish, pork.',
               zh: '冷冻保存（-18°C）。无需解冻，蒸 8 分钟。致敏原：小麦、贝类、猪肉。' },
    variants: [ { id: 'a16', label: { en: '16 pieces', zh: '16 只' }, price: 128 } ],
  },
  {
    id: 'plaque-replica', slug: 'plaque-replica', category: 'keepsakes',
    price: 520, mark: '匾', img: 'plaque-replica', featured: true,
    name:  { en: 'Plaque Replica',  zh: '匾额复刻' },
    blurb: { en: 'The name decreed by Qianlong, in carved lacquered wood.',
             zh: '乾隆御赐店名，朱漆木雕复刻。' },
    desc:  { en: 'A faithful replica of the 匾额 — the name "都一处" given by the Qianlong Emperor on a New Year\'s Eve in 1752 — carved and lacquered in wood, gilded by hand, to hang in your own hall.',
             zh: '匾额复刻——乾隆帝于 1752 年除夕御赐店名「都一处」，以木雕朱漆、手工描金忠实还原，可悬于厅堂。' },
    details: { en: 'Carved lacquered wood, hand-gilded. Approx. 42 × 18 cm. Made to order; allow 2–3 weeks.',
               zh: '木雕朱漆，手工描金。约 42 × 18 厘米。定制之物，需 2–3 周。' },
    variants: [ { id: 'std', label: { en: 'Wall plaque', zh: '挂匾' }, price: 520 } ],
  },
  {
    id: 'bamboo-steamer', slug: 'bamboo-steamer', category: 'keepsakes',
    price: 168, mark: '蒸', img: 'bamboo-steamer',
    name:  { en: 'Bamboo Steamer Set',  zh: '竹蒸笼套装' },
    blurb: { en: 'Two-tier steamer for the shaomai at home.',
             zh: '双层竹蒸笼，在家蒸制烧麦。' },
    desc:  { en: 'A two-tier woven bamboo steamer, the vessel the craft has used for three centuries. Pairs with the frozen shaomai — the rising steam is half of the pleasure.',
             zh: '双层手编竹蒸笼，三百年来烧麦所用之器。与速冻烧麦相配——那一缕升腾的热气，本身便是滋味的一半。' },
    details: { en: 'Woven bamboo, two tiers + lid. 20 cm diameter. Rinse and air-dry; do not soak.',
               zh: '手编竹制，双层加盖。直径 20 厘米。冲洗后风干，勿浸泡。' },
    variants: [ { id: 'std', label: { en: '20 cm · 2 tiers', zh: '20 厘米 · 双层' }, price: 168 } ],
  },
  {
    id: 'house-tea', slug: 'house-tea', category: 'tea',
    price: 88, mark: '茶', img: 'house-tea',
    name:  { en: 'House Tea',  zh: '都一处茶' },
    blurb: { en: 'The house blend, to pour beside the steam.',
             zh: '本店茶方，佐蒸气而饮。' },
    desc:  { en: 'The house blend served in the dining room since the old days — a warm, rounded tea meant to sit beside a steamer of shaomai. Loose leaf, in a resealable tin.',
             zh: '堂中旧时所奉的本店茶方——温润回甘，正宜佐一笼烧麦。散茶，配可封茶罐。' },
    details: { en: 'Loose-leaf tea, 100 g resealable tin. Store cool and dry.',
               zh: '散茶，100 克可封罐装。阴凉干燥处保存。' },
    variants: [ { id: 'tin', label: { en: '100 g tin', zh: '100 克罐装' }, price: 88 } ],
  },
  {
    id: 'osmanthus-tea', slug: 'osmanthus-tea', category: 'tea',
    price: 98, mark: '桂', img: 'osmanthus-tea',
    name:  { en: 'Osmanthus Tea',  zh: '桂花茶' },
    blurb: { en: 'Sweet osmanthus, for the autumn table.',
             zh: '桂花清甜，宜秋日之席。' },
    desc:  { en: 'Fragrant osmanthus blossoms blended for the autumn season — the scent of the harvest-moon table, to pour warm beside sweet shaomai.',
             zh: '秋日所调的桂花香茗——正是团圆之席的气息，温热而饮，佐甜口烧麦相宜。' },
    details: { en: 'Osmanthus blend, 80 g resealable tin. Store cool and dry.',
               zh: '桂花调方，80 克可封罐装。阴凉干燥处保存。' },
    variants: [ { id: 'tin', label: { en: '80 g tin', zh: '80 克罐装' }, price: 98 } ],
  },
];

/* look up one product by its slug (used by the PDP via ?slug=) */
export const productBySlug = (slug) => PRODUCTS.find((p) => p.slug === slug) || null;

/* pick the string for the active language, falling back to English. `document.
   documentElement.lang` is set by the shared i18n applyLang(), so the shop
   re-renders in-language when the switcher changes it (see shop.js observer). */
export const lang = () => {
  const l = (document.documentElement.lang || 'en').slice(0, 2);
  return l === 'zh' ? 'zh' : 'en';    // catalogue copy is en·zh for now
};
export const t = (field) => (field && (field[lang()] ?? field.en)) || '';

/* ¥ price formatting — whole yuan, grouped */
export const yuan = (n) => '¥' + Number(n).toLocaleString('en-US');
