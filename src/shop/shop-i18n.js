/* shop/shop-i18n.js — chrome strings for the JS-rendered shop UI (PLP, PDP,
 * cart drawer, wishlist). Kept here (with `en` included) because these strings
 * are injected by JS after the shared applyLang() has run, so they can't rely on
 * the markup-based [data-i18n] table. Fully 8-language, matching the rest of the
 * site (en · zh · ja · ko · fr · de · es · ru); tr() falls back to English for
 * any gap. Rendered in the active language and re-rendered on switch (see shop.js).
 *
 * The cart fine-print concatenates as: fine1 + [Terms link] + fine2 + [Privacy
 * link] + "." — so each language's fine1/fine2 are written to read naturally once
 * the two links are slotted in (SOV languages lead with the governing verb). */
import { lang } from './catalog.js';

export const UI = {
  'plp.eyebrow':  { en: 'From the Qianmen kitchen', zh: '前门后厨',
    ja: '前門の厨房より', ko: '첸먼 주방에서', fr: 'De la cuisine de Qianmen', de: 'Aus der Küche von Qianmen', es: 'De la cocina de Qianmen', ru: 'С кухни Цяньмэнь' },
  'plp.title':    { en: 'The signature table', zh: '招牌一桌',
    ja: '看板の一卓', ko: '대표 상차림', fr: 'La table signature', de: 'Die Signature-Tafel', es: 'La mesa insignia', ru: 'Фирменный стол' },
  'plp.intro':    { en: 'Shaomai folded 24 times by hand, the old Beijing snacks, and the must order dishes, the house menu, to your table or packed to carry home.',
                    zh: '手打二十四褶的烧麦、地道京味小吃，与必点招牌——本店菜谱，堂食或打包带走。',
    ja: '手で二十四のひだを寄せた焼売、昔ながらの北京の点心、そして外せない名物料理——当店のお品書きを、お席へ、またはお持ち帰りに。',
    ko: '손으로 스물네 번 접은 사오마이, 옛 베이징의 간식, 그리고 꼭 맛봐야 할 대표 요리 — 본점의 메뉴를 자리로, 또는 포장하여 댁으로.',
    fr: "Des shaomai plissés vingt-quatre fois à la main, les en-cas du vieux Pékin et les plats incontournables — la carte de la maison, à votre table ou à emporter.",
    de: 'Von Hand vierundzwanzigmal gefaltete Shaomai, die Snacks des alten Peking und die Muss-Gerichte — die Hauskarte, an Ihren Tisch oder zum Mitnehmen.',
    es: 'Shaomai plegados veinticuatro veces a mano, los aperitivos del viejo Pekín y los platos imprescindibles: la carta de la casa, a su mesa o para llevar.',
    ru: 'Шаомай с двадцатью четырьмя складками, слепленными вручную, закуски старого Пекина и блюда, которые нельзя не заказать, — меню заведения, к вашему столу или с собой.' },
  'ui.view':      { en: 'View', zh: '查看',
    ja: '見る', ko: '보기', fr: 'Voir', de: 'Ansehen', es: 'Ver', ru: 'Смотреть' },

  'sort.by':       { en: 'Sort by', zh: '排序',
    ja: '並び替え', ko: '정렬', fr: 'Trier par', de: 'Sortieren nach', es: 'Ordenar por', ru: 'Сортировка' },
  'sort.suggested':{ en: 'Suggested', zh: '推荐',
    ja: 'おすすめ', ko: '추천순', fr: 'Suggéré', de: 'Empfohlen', es: 'Sugerido', ru: 'Рекомендуемые' },
  'sort.priceAsc': { en: 'Lowest price first', zh: '价格：从低到高',
    ja: '価格：安い順', ko: '가격: 낮은 순', fr: 'Prix : croissant', de: 'Preis: aufsteigend', es: 'Precio: de menor a mayor', ru: 'Цена: по возрастанию' },
  'sort.priceDesc':{ en: 'Highest price first', zh: '价格：从高到低',
    ja: '価格：高い順', ko: '가격: 높은 순', fr: 'Prix : décroissant', de: 'Preis: absteigend', es: 'Precio: de mayor a menor', ru: 'Цена: по убыванию' },

  'pdp.back': { en: 'Back to gifts', zh: '返回礼品店', ja: 'ギフト一覧に戻る', ko: '선물 목록으로 돌아가기',
    fr: 'Retour aux cadeaux', de: 'Zurück zu den Geschenken', es: 'Volver a los regalos', ru: 'Вернуться к подаркам' },
  'pdp.add':      { en: 'Add to bag', zh: '加入购物袋',
    ja: 'バッグに追加', ko: '장바구니에 담기', fr: 'Ajouter au panier', de: 'In den Warenkorb', es: 'Añadir a la bolsa', ru: 'Добавить в корзину' },
  'pdp.added':    { en: 'Added', zh: '已加入 ✓',
    ja: '追加しました ✓', ko: '담겼습니다 ✓', fr: 'Ajouté ✓', de: 'Hinzugefügt ✓', es: 'Añadido ✓', ru: 'Добавлено ✓' },
  'pdp.qty':      { en: 'Quantity', zh: '数量',
    ja: '数量', ko: '수량', fr: 'Quantité', de: 'Menge', es: 'Cantidad', ru: 'Количество' },
  'pdp.option':   { en: 'Option', zh: '规格',
    ja: 'オプション', ko: '옵션', fr: 'Option', de: 'Option', es: 'Opción', ru: 'Вариант' },
  'pdp.details':  { en: 'Product details', zh: '商品详情',
    ja: '商品詳細', ko: '상품 상세', fr: 'Détails du produit', de: 'Produktdetails', es: 'Detalles del producto', ru: 'Описание товара' },
  'pdp.findStore':{ en: 'Find in store', zh: '到店购买',
    ja: '店舗で購入', ko: '매장에서 구매', fr: 'Trouver en boutique', de: 'Im Geschäft finden', es: 'Comprar en tienda', ru: 'Купить в магазине' },
  'pdp.shipping': { en: 'Shipping and Returns', zh: '配送与退换',
    ja: '配送と返品', ko: '배송 및 반품', fr: 'Livraison et retours', de: 'Versand & Rückgabe', es: 'Envío y devoluciones', ru: 'Доставка и возврат' },
  'pdp.related':  { en: 'The house, boxed', zh: '一并带上',
    ja: 'あわせて、箱詰めで', ko: '함께, 상자에 담아', fr: 'La maison, en coffret', de: 'Das Haus, verpackt', es: 'La casa, en caja', ru: 'Дом — в коробке' },
  'pdp.missing':  { en: 'That gift could not be found.', zh: '未找到该商品。',
    ja: 'その商品が見つかりませんでした。', ko: '해당 상품을 찾을 수 없습니다.', fr: 'Cet article est introuvable.', de: 'Dieser Artikel wurde nicht gefunden.', es: 'No se encontró ese artículo.', ru: 'Этот товар не найден.' },

  'cart.open':    { en: 'Open cart', zh: '打开购物袋',
    ja: 'バッグを開く', ko: '장바구니 열기', fr: 'Ouvrir le panier', de: 'Warenkorb öffnen', es: 'Abrir la bolsa', ru: 'Открыть корзину' },
  'cart.title':   { en: 'Your selection', zh: '您的选择',
    ja: 'あなたの選択', ko: '선택하신 상품', fr: 'Votre sélection', de: 'Ihre Auswahl', es: 'Su selección', ru: 'Ваш выбор' },
  'cart.empty':   { en: 'Your bag is empty.', zh: '购物袋是空的。',
    ja: 'バッグは空です。', ko: '장바구니가 비어 있습니다.', fr: 'Votre panier est vide.', de: 'Ihr Warenkorb ist leer.', es: 'Su bolsa está vacía.', ru: 'Ваша корзина пуста.' },
  'cart.browse':  { en: 'Browse the gifts', zh: '去逛逛礼品 →',
    ja: 'ギフトを見る →', ko: '선물 둘러보기 →', fr: 'Parcourir les cadeaux →', de: 'Geschenke entdecken →', es: 'Ver los regalos →', ru: 'Смотреть подарки →' },
  'cart.qty':     { en: 'Qty', zh: '数量',
    ja: '数量', ko: '수량', fr: 'Qté', de: 'Menge', es: 'Cant.', ru: 'Кол-во' },
  'cart.gotobag': { en: 'Go to shopping bag', zh: '前往购物袋',
    ja: 'ショッピングバッグへ', ko: '장바구니로 이동', fr: 'Voir le panier', de: 'Zum Warenkorb', es: 'Ir a la bolsa', ru: 'Перейти в корзину' },
  'cart.fine1':   { en: 'By continuing you accept our ', zh: '继续即表示您接受我们的',
    ja: '続行すると、以下に同意したものとみなされます：', ko: '계속하면 다음에 동의하는 것으로 간주됩니다: ',
    fr: 'En continuant, vous acceptez nos ', de: 'Mit dem Fortfahren akzeptieren Sie unsere ', es: 'Al continuar, acepta nuestros ', ru: 'Продолжая, вы принимаете наши ' },
  'cart.terms':   { en: 'Terms and Conditions', zh: '销售条款',
    ja: '販売条件', ko: '이용약관', fr: 'Conditions générales', de: 'AGB', es: 'Términos y condiciones', ru: 'Условия продажи' },
  'cart.fine2':   { en: ' and confirm you have read our ', zh: '，并确认已阅读我们的',
    ja: 'および', ko: ' 및 ', fr: ' et notre ', de: ' und unsere ', es: ' y nuestra ', ru: ' и нашу ' },
  'cart.privacy': { en: 'Privacy Policy', zh: '隐私政策',
    ja: 'プライバシーポリシー', ko: '개인정보 처리방침', fr: 'Politique de confidentialité', de: 'Datenschutzerklärung', es: 'Política de privacidad', ru: 'Политику конфиденциальности' },
  'cart.remove':  { en: 'Remove', zh: '移除',
    ja: '削除', ko: '삭제', fr: 'Retirer', de: 'Entfernen', es: 'Quitar', ru: 'Убрать' },
  'cart.subtotal':{ en: 'Subtotal', zh: '小计',
    ja: '小計', ko: '소계', fr: 'Sous-total', de: 'Zwischensumme', es: 'Subtotal', ru: 'Промежуточный итог' },
  'cart.checkout':{ en: 'Checkout', zh: '去结算',
    ja: 'レジへ進む', ko: '결제하기', fr: 'Commander', de: 'Zur Kasse', es: 'Finalizar compra', ru: 'Оформить заказ' },

  'saved.title':  { en: 'Saved', zh: '收藏',
    ja: 'お気に入り', ko: '찜한 상품', fr: 'Favoris', de: 'Merkliste', es: 'Guardados', ru: 'Избранное' },
  'saved.empty':  { en: 'Tap the heart on a gift to save it here.', zh: '还没有收藏——点礼品上的 ♡ 即可留存。',
    ja: 'まだ何もありません——ギフトの ♡ を押すとここに保存されます。', ko: '아직 찜한 상품이 없습니다 — 선물의 ♡ 를 눌러 여기에 보관하세요.',
    fr: "Rien pour l'instant — touchez le ♡ d'un cadeau pour le garder ici.", de: 'Noch nichts gemerkt — tippen Sie auf das ♡ eines Geschenks, um es hier zu behalten.',
    es: 'Nada guardado aún: toque el ♡ de un regalo para guardarlo aquí.', ru: 'Пока пусто — нажмите ♡ на подарке, чтобы сохранить его здесь.' },
  'saved.save':   { en: 'Save', zh: '收藏',
    ja: '保存', ko: '찜하기', fr: 'Enregistrer', de: 'Merken', es: 'Guardar', ru: 'Сохранить' },
  'saved.remove': { en: 'Remove', zh: '移除',
    ja: '削除', ko: '삭제', fr: 'Retirer', de: 'Entfernen', es: 'Quitar', ru: 'Убрать' },
  'saved.add2bag':{ en: 'Add to bag', zh: '加入购物袋',
    ja: 'バッグに追加', ko: '장바구니에 담기', fr: 'Ajouter au panier', de: 'In den Warenkorb', es: 'Añadir a la bolsa', ru: 'Добавить в корзину' },
};

UI['cart.title'] = {"en": "Shopping bag", "zh": "购物袋", "ja": "ショッピングバッグ", "ko": "쇼핑백", "fr": "Panier", "de": "Warenkorb", "es": "Bolsa", "ru": "Корзина"};
UI['saved.title'] = {"en": "Wishlist", "zh": "心愿单", "ja": "ウィッシュリスト", "ko": "위시리스트", "fr": "Favoris", "de": "Wunschliste", "es": "Favoritos", "ru": "Избранное"};
UI['pdp.related'] = {"en": "Related gifts", "zh": "相关礼品", "ja": "関連ギフト", "ko": "관련 선물", "fr": "Cadeaux similaires", "de": "Ähnliche Geschenke", "es": "Regalos relacionados", "ru": "Похожие подарки"};
UI['cart.open'].ko = '쇼핑백 열기';
UI['pdp.add'] = UI['saved.add2bag'] = {"en": "Add to bag", "zh": "加入购物袋", "ja": "バッグに追加", "ko": "쇼핑백에 담기", "fr": "Ajouter au panier", "de": "In den Warenkorb", "es": "Añadir a la bolsa", "ru": "В корзину"};
export const tr = (key) => (UI[key] && (UI[key][lang()] ?? UI[key].en)) || key;
