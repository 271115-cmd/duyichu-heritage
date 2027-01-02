/* ============================================================================
 * shop/catalog.js — the 都一处 shop, built from the house's OWN menu.
 *
 * One flat array of products drawn from the official Duyichu menu (names +
 * prices verified from the printed menu; the menu's own machine-English is NOT
 * used — English here is written properly). The signature shaomai lead, then
 * the Beijing snacks and the must-order dishes. Content is bilingual (en · zh).
 *
 * `price` is whole RMB (¥) as printed on the menu (shaomai by the 屉/steamer,
 * snacks & dishes by the 例/plate — the serving is noted in each description).
 * `img` base name = the slug; `gallery[]` are the PDP images (main + detail).
 * `mark` is the single 汉字 shown on the placeholder until a photo decodes.
 * Photos are cropped from the house menu into /public/shop/<slug>.webp.
 * ==========================================================================*/

/* the shelves of the shop — labels render by language */
export const CATEGORIES = [
  { id: 'all',     label: { en: 'All',       zh: '全部' } },
  { id: 'shaomai', label: { en: 'Shaomai',   zh: '烧麦' } },
  { id: 'snacks',  label: { en: 'Snacks',    zh: '小吃' } },
  { id: 'dishes',  label: { en: 'Dishes',    zh: '招牌菜' } },
];

const gal = (slug) => [slug, slug + '-2'];

export const PRODUCTS = [
  /* ---- 烧麦 SHAOMAI — the signature, twenty-four folds by hand ---- */
  {
    id: 'shaomai-pork', slug: 'shaomai-pork', category: 'shaomai', price: 48, mark: '麦',
    img: 'shaomai-pork', gallery: gal('shaomai-pork'), featured: true,
    name:  { en: 'Pork and Scallion Shaomai', zh: '传统猪肉大葱烧麦' },
    blurb: { en: 'The house classic, pork and Beijing scallion.', zh: '老店本味——猪肉配京葱。' },
    desc:  { en: 'The shaomai the house has folded since 1738, pork and fragrant Beijing scallion in a wheat wrapper pleated 24 times, one fold for each solar term, steamed until the crown opens like a flower.',
             zh: '自 1738 年起便包制的本味烧麦——猪肉与京葱入馅，烫面皮打二十四褶，一褶一节气，上锅蒸至顶开如花。' },
    details: { en: 'Steamed to order, by the basket. Allergens include wheat, pork.', zh: '现包现蒸，以屉计。致敏原：小麦、猪肉。' },
  },
  {
    id: 'shaomai-vegetable', slug: 'shaomai-vegetable', category: 'shaomai', price: 48, mark: '素',
    img: 'shaomai-vegetable', gallery: gal('shaomai-vegetable'),
    name:  { en: 'Vegetable Shaomai', zh: '素馅烧麦' },
    blurb: { en: 'A garden filling, the same 24 folds.', zh: '素馅入馅，褶褶如常。' },
    desc:  { en: 'A vegetarian filling of seasonal greens in the hand pleated wrapper, light, clean, and made the same way as every shaomai on the board.',
             zh: '时令蔬馅，包入手打褶皮——清素爽口，与诸味烧麦同法而制。' },
    details: { en: 'Steamed to order, by the basket. Allergens include wheat.', zh: '现包现蒸，以屉计。致敏原：小麦。' },
  },
  {
    id: 'shaomai-lamb', slug: 'shaomai-lamb', category: 'shaomai', price: 52, mark: '羊',
    img: 'shaomai-lamb', gallery: gal('shaomai-lamb'),
    name:  { en: 'Lamb and Scallion Shaomai', zh: '羊肉大葱烧麦' },
    blurb: { en: 'Lamb and scallion, warming, old Beijing.', zh: '羊肉京葱，暖香老北京。' },
    desc:  { en: 'Tender lamb and Beijing scallion folded into the wheat crown, a warming northern filling for the cold months.',
             zh: '鲜嫩羊肉与京葱入馅，包成麦冠——北地暖味，最宜寒时。' },
    details: { en: 'Steamed to order, by the basket. Allergens include wheat.', zh: '现包现蒸，以屉计。致敏原：小麦。' },
  },
  {
    id: 'shaomai-assorted', slug: 'shaomai-assorted', category: 'shaomai', price: 55, mark: '什',
    img: 'shaomai-assorted', gallery: gal('shaomai-assorted'),
    name:  { en: 'Assorted Shaomai', zh: '什锦烧麦' },
    blurb: { en: 'Two each of three delicacies, pork, lamb and vegetable.', zh: '三鲜、猪肉、羊肉、素馅各两只。' },
    desc:  { en: 'One steamer, four fillings, three delicacies, pork, lamb, and vegetable, two of each, for the table that cannot choose.',
             zh: '一屉四味——三鲜、猪肉、羊肉、素馅各两只，为难以取舍的一桌而备。' },
    details: { en: `Steamed to order, by the basket. Allergens include wheat, pork, ${crustaceans.en.toLowerCase()}.`, zh: `现包现蒸，以屉计。致敏原：小麦、猪肉、${crustaceans.zh}。` },
  },
  {
    id: 'shaomai-sanxian', slug: 'shaomai-sanxian', category: 'shaomai', price: 58, mark: '鲜',
    img: 'shaomai-sanxian', gallery: gal('shaomai-sanxian'),
    name:  { en: 'Three Delicacies Shaomai', zh: '传统三鲜烧麦' },
    blurb: { en: 'The classic three delicacies filling.', zh: '经典三鲜馅。' },
    desc:  { en: 'The traditional 三鲜 filling, a balance of meat, shrimp, and seasonal ingredients in the 24 fold wrapper.',
             zh: '传统三鲜馅——肉、虾与时鲜相和，裹于二十四褶皮中。' },
    details: { en: `Steamed to order, by the basket. Allergens include wheat, ${crustaceans.en.toLowerCase()}, pork.`, zh: `现包现蒸，以屉计。致敏原：小麦、${crustaceans.zh}、猪肉。` },
  },
  {
    id: 'shaomai-shrimp', slug: 'shaomai-shrimp', category: 'shaomai', price: 58, mark: '虾',
    img: 'shaomai-shrimp', gallery: gal('shaomai-shrimp'),
    name:  { en: 'Shrimp and Chive Shaomai', zh: '韭菜鲜虾烧麦' },
    blurb: { en: 'Whole shrimp and fresh chive.', zh: '整只鲜虾，青韭同包。' },
    desc:  { en: 'Fresh chive and whole shrimp in the hand pleated crown, a lighter, greener filling with a clean snap.',
             zh: '青韭与整只鲜虾入馅，包成手打麦冠——清鲜爽脆。' },
    details: { en: `Steamed to order, by the basket. Allergens include wheat, ${crustaceans.en.toLowerCase()}.`, zh: `现包现蒸，以屉计。致敏原：小麦、${crustaceans.zh}。` },
  },
  {
    id: 'shaomai-seafood', slug: 'shaomai-seafood', category: 'shaomai', price: 88, mark: '海', featured: true,
    img: 'shaomai-seafood', gallery: gal('shaomai-seafood'),
    name:  { en: 'Rainbow Seafood Shaomai', zh: '彩炫海鲜烧麦' },
    blurb: { en: 'The signature, seafood in wrappers tinted by the season.', zh: '招牌——海鲜入馅，皮色随季而彩。' },
    desc:  { en: 'The house signboard shaomai, a seafood filling in wrappers naturally tinted green, gold, and violet, folded into a basket that arrives like a bouquet.',
             zh: '招牌烧麦——海鲜为馅，皮以天然之色染作青、金、紫，满屉如花束奉上。' },
    details: { en: 'Steamed to order, by the basket. Allergens include wheat, shellfish.', zh: '现包现蒸，以屉计。致敏原包括小麦和海鲜，甲壳类和贝类请向门店确认。' },
  },
  {
    id: 'shaomai-crab', slug: 'shaomai-crab', category: 'shaomai', price: 128, mark: '蟹', featured: true,
    img: 'shaomai-crab', gallery: gal('shaomai-crab'),
    name:  { en: 'Crab Roe Shaomai', zh: '蟹黄烧麦' },
    blurb: { en: 'Golden crab roe, the top of the board.', zh: '蟹黄鎏金——席上之冠。' },
    desc:  { en: 'The richest shaomai on the board, golden crab roe crowning each dumpling, steamed until glossy.',
             zh: '席上最丰之味——蟹黄鎏金，点于每一只手包烧麦之顶，蒸至油亮。' },
    details: { en: `Steamed to order, by the basket. Allergens include wheat, ${crustaceans.en.toLowerCase()}, crab.`, zh: `现包现蒸，以屉计。致敏原：小麦、${crustaceans.zh}、蟹。` },
  },

  /* ---- 京味小吃 SNACKS & SWEETS ---- */
  {
    id: 'fried-triangle', slug: 'fried-triangle', category: 'snacks', price: 12, mark: '角', featured: true,
    img: 'fried-triangle', gallery: gal('fried-triangle'),
    name:  { en: 'Fried Triangle', zh: '炸三角' },
    blurb: { en: 'The lost and found classic, crisp, then a rush of broth.', zh: '失而复得的老味——酥皮咬开，汤汁盈口。' },
    desc:  { en: 'A revived old Beijing classic, a crisp fried triangle that gives way to a curtain of hot broth and filling when you bite through. Sold by the piece.',
             zh: '复得的地道京味——炸至金酥的三角，咬开之后是一帘汤汁与馅料。以个计。' },
    details: { en: 'Fried to order, by the piece. Allergens include wheat, pork.', zh: '现炸供应，以个计。致敏原：小麦、猪肉。' },
  },
  {
    id: 'aiwowo', slug: 'aiwowo', category: 'snacks', price: 28, mark: '艾',
    img: 'aiwowo', gallery: gal('aiwowo'),
    name:  { en: 'Aiwowo Rice Cakes', zh: '艾窝窝' },
    blurb: { en: 'Steamed glutinous rice, sweet stuffed.', zh: '江米蒸制，甜馅其中。' },
    desc:  { en: 'A classic Beijing sweet, soft steamed glutinous rice rounds with a sweet filling, each dressed with a dot of hawthorn.',
             zh: '老北京甜食——江米蒸成软糯小团，内裹甜馅，点以山楂。' },
    details: { en: 'Served as a plate. Made with glutinous rice.', zh: '一例装。糯米制。' },
  },
  {
    id: 'ludagun', slug: 'ludagun', category: 'snacks', price: 28, mark: '驴',
    img: 'ludagun', gallery: gal('ludagun'),
    name:  { en: 'Lüdagun Rolls', zh: '驴打滚' },
    blurb: { en: 'Rolled glutinous rice with red bean.', zh: '江米卷豆沙，滚黄豆面。' },
    desc:  { en: 'Rolling donkey, glutinous rice rolled around sweet red bean paste and dusted in toasted soybean flour, a Beijing teahouse staple.',
             zh: '“驴打滚”——江米裹豆沙，滚上炒黄豆面，京城茶点旧物。' },
    details: { en: 'Served as a plate. Allergens include soy, glutinous rice.', zh: '一例装。致敏原：大豆、糯米。' },
  },
  {
    id: 'butter-cake', slug: 'butter-cake', category: 'snacks', price: 32, mark: '糕',
    img: 'butter-cake', gallery: gal('butter-cake'),
    name:  { en: 'Fried Butter Cake', zh: '奶油炸糕' },
    blurb: { en: 'Crisp outside, soft and warm within.', zh: '外酥内软，热气腾腾。' },
    desc:  { en: 'Golden fried cakes, crisp at the edge, soft and light inside, dusted with sugar and eaten warm.',
             zh: '金黄炸糕——边缘酥脆，内里松软，撒糖趁热而食。' },
    details: { en: 'Served as a plate. Allergens include wheat, egg, dairy.', zh: '一例装。致敏原：小麦、蛋、乳。' },
  },
  {
    id: 'beijing-cheese', slug: 'beijing-cheese', category: 'snacks', price: 10, mark: '酪',
    img: 'beijing-cheese', gallery: gal('beijing-cheese'),
    name:  { en: 'Beijing Milk Cheese', zh: '京味奶酪' },
    blurb: { en: 'Set milk cheese, cool and delicate.', zh: '凝乳成酪，清凉细腻。' },
    desc:  { en: 'Old Beijing set milk cheese, a cool, softly set sweet of fermented milk, served by the cup.',
             zh: '老北京奶酪——乳酿轻凝，清凉甜润，以碗计。' },
    details: { en: 'Served chilled, by the cup. Allergens include dairy.', zh: '冷食，以碗计。致敏原：乳。' },
  },

  /* ---- 招牌菜 SIGNATURE DISHES ---- */
  {
    id: 'qianlong-cabbage', slug: 'qianlong-cabbage', category: 'dishes', price: 32, mark: '白', featured: true,
    img: 'qianlong-cabbage', gallery: gal('qianlong-cabbage'),
    name:  { en: 'Qianlong Cabbage', zh: '乾隆白菜' },
    blurb: { en: 'A must order cold dish, cabbage heart in sesame.', zh: '必点凉菜——白菜心拌麻酱。' },
    desc:  { en: 'A cool starter said to have pleased the Qianlong Emperor, crisp cabbage heart dressed in a sweet savoury sesame sauce and sesame seed.',
             zh: '相传得乾隆帝喜爱的凉碟——脆嫩白菜心，拌以甜咸麻酱，撒白芝麻。' },
    details: { en: 'Served cold, as a plate. Allergens include sesame.', zh: '凉食一例。致敏原：芝麻。' },
  },
  {
    id: 'malian-pork', slug: 'malian-pork', category: 'dishes', price: 48, mark: '马',
    img: 'malian-pork', gallery: gal('malian-pork'),
    name:  { en: 'Malian Braised Pork', zh: '马莲肉' },
    blurb: { en: 'A must order, pork belly, tied and braised the old way.', zh: '必点——五花捆扎，古法酱制。' },
    desc:  { en: 'An old Beijing preparation, pork belly bound with 马莲 grass, braised and pressed, then sliced thin and served cool.',
             zh: '老北京做法——五花以马莲草捆扎，酱制压实，切薄片凉食。' },
    details: { en: 'Served cold, sliced. Allergens include pork, soy.', zh: '凉切一例。致敏原：猪肉、大豆。' },
  },
  {
    id: 'braised-sea-cucumber', slug: 'braised-sea-cucumber', category: 'dishes', price: 108, mark: '参',
    img: 'braised-sea-cucumber', gallery: gal('braised-sea-cucumber'),
    name:  { en: 'Braised Sea Cucumber', zh: '葱烧海参' },
    blurb: { en: 'Sea cucumber braised with scallion.', zh: '葱段烧海参。' },
    desc:  { en: 'A banquet classic, whole sea cucumber braised slowly with scallion until dark, glossy, and tender.',
             zh: '宴席名馔——整只海参与葱段慢烧，至色浓油亮、软糯入味。' },
    details: { en: 'Served hot, as a plate. Allergens include seafood, soy.', zh: '热食一例。致敏原：海鲜、大豆。' },
  },
  {
    id: 'braised-tendon', slug: 'braised-tendon', category: 'dishes', price: 88, mark: '筋',
    img: 'braised-tendon', gallery: gal('braised-tendon'),
    name:  { en: 'Scallion Braised Tendon', zh: '葱烧蹄筋' },
    blurb: { en: 'Tendon braised soft with scallion.', zh: '葱烧蹄筋，软糯入味。' },
    desc:  { en: 'Tendon braised with scallion until springy and richly glazed, a warm, gelatinous banquet dish.',
             zh: '蹄筋与葱同烧，至弹糯挂汁——温润胶香的席上热菜。' },
    details: { en: 'Served hot, as a plate. Allergens include soy.', zh: '热食一例。致敏原：大豆。' },
  },
];

import { crustaceans, translateCatalog } from './food-copy.js';
translateCatalog(CATEGORIES, PRODUCTS);

/* look up one product by its slug (used by the PDP via ?slug=) */
export const productBySlug = (slug) => PRODUCTS.find((p) => p.slug === slug) || null;

/* pick the string for the active language, falling back to English. `document.
   documentElement.lang` is set by the shared i18n applyLang(), so the shop
   re-renders in-language when the switcher changes it (see shop.js observer). */
// The active 2-letter UI language (en·zh·ja·ko·fr·de·es·ru; zh-CN → 'zh').
// Both consumers fall back to English when a field lacks the code:
//   · tr()  — shop UI chrome, now fully 8-language (see shop-i18n.js)
//   · t()   — localized catalogue copy
export const lang = () => (document.documentElement.lang || 'en').slice(0, 2);
export const t = (field) => (field && (field[lang()] ?? field.en)) || '';

/* ¥ price formatting — whole yuan, grouped */
export const yuan = (n) => '¥' + Number(n).toLocaleString('en-US');
