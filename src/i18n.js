import { crustaceans } from './shop/food-copy.js';
/* ============================================================
   i18n.js — multi-language system (8 languages)
   ------------------------------------------------------------
   • A small CENTERED modal (auralee.jp-style) lets the visitor
     pick their language; the site stays visible behind a
     semi-transparent overlay. Not a full-screen takeover.
   • Translatable text is marked  data-i18n="key" ; the markup
     already in the page is the ENGLISH original. Other languages
     come from the T table below. Placeholders use data-i18n-ph.
   • Essential brand Chinese (都一处, the giant 都/一/处 wordmark,
     the 都 seal, 艺 marks) is decorative identity and is never
     translated. Everything else reflects the chosen language —
     no language mixing.
   ============================================================ */

import { playSwish } from './sound.js';
import { trapFocus, releaseTrap } from './focus-trap.js';

const STORE = 'duyichu_lang';

/* Anniversary maths so dates never go stale: {YEARS} = age since founding,
   {NOW} = current year. Replaced in every translated string at apply time. */
export const FOUNDED = 1738;
const YEARS = new Date().getFullYear() - FOUNDED;
const NOW = new Date().getFullYear();
const fillTokens = (s) => s.indexOf('{') === -1 ? s : s.replace(/\{YEARS\}/g, YEARS).replace(/\{NOW\}/g, NOW);

/* Native name + flag for the chooser. `en` is the in-page markup. */
export const LANGS = [
  { code: 'en', native: 'English',  label: 'English',              flag: '🇬🇧' },
  { code: 'zh', native: '中文',      label: 'Chinese · 简体',        flag: '🇨🇳' },
  { code: 'ja', native: '日本語',    label: 'Japanese',             flag: '🇯🇵' },
  { code: 'ko', native: '한국어',    label: 'Korean',               flag: '🇰🇷' },
  { code: 'fr', native: 'Français',  label: 'French',               flag: '🇫🇷' },
  { code: 'de', native: 'Deutsch',   native2: '', label: 'German',  flag: '🇩🇪' },
  { code: 'es', native: 'Español',   label: 'Spanish',              flag: '🇪🇸' },
  { code: 'ru', native: 'Русский',   label: 'Russian',              flag: '🇷🇺' },
];
export const CODES = LANGS.map((l) => l.code);

/* Per-key translations. `en` is omitted — it is the page markup.
   <br> and <em> are preserved; <em> wraps the emphasised phrase. */
export const T = {
  'account.start': {"en": "Use your account to open your bag, wishlist and reservation form.", "zh": "登录后可打开购物袋、心愿单和订位表单。", "ja": "アカウントからバッグ、お気に入り、予約フォームを開けます。", "ko": "계정에서 장바구니, 위시리스트, 예약 신청서를 열 수 있습니다.", "fr": "Accédez à votre panier, à vos favoris et au formulaire de réservation.", "de": "Öffnen Sie Warenkorb, Wunschliste und Reservierungsformular über Ihr Konto.", "es": "Accede a tu bolsa, tu lista de deseos y el formulario de reserva.", "ru": "Из аккаунта можно перейти к корзине, избранному и форме бронирования."},
  'account.bag': {"en": "Review items in your bag.", "zh": "查看购物袋中的商品。", "ja": "バッグの中身を確認できます。", "ko": "장바구니를 확인하세요.", "fr": "Consultez votre panier.", "de": "Sehen Sie Ihren Warenkorb ein.", "es": "Consulta tu bolsa.", "ru": "Проверяйте содержимое корзины."},
  'account.saved': {"en": "Keep a wishlist in this browser.", "zh": "心愿单保存在此浏览器。", "ja": "お気に入りはこのブラウザに保存されます。", "ko": "위시리스트는 이 브라우저에 저장됩니다.", "fr": "Vos favoris sont enregistrés dans ce navigateur.", "de": "Ihre Wunschliste bleibt in diesem Browser gespeichert.", "es": "Tu lista de deseos se guarda en este navegador.", "ru": "Избранное сохраняется в этом браузере."},
  'account.reserve': {"en": "Prepare a table request to send by email.", "zh": "填写订位申请后用邮件发送。", "ja": "予約希望を入力してメールで送信できます。", "ko": "예약 신청서를 작성해 이메일로 보내세요.", "fr": "Préparez une demande de réservation à envoyer par courriel.", "de": "Bereiten Sie eine Reservierungsanfrage per E-Mail vor.", "es": "Prepara una solicitud de reserva para enviarla por correo.", "ru": "Подготовьте заявку на бронирование для отправки по электронной почте."},
  'faq.delivery': {"en": "Ask Qianmen to confirm delivery and fees before paying. Items marked Preview are not available to order.", "zh": "付款前请向前门店确认配送范围和费用。标注预览的商品暂不接受订购。", "ja": "配達の可否と料金はお支払い前に前門店にご確認ください。プレビュー商品はご注文いただけません。", "ko": "결제 전 첸먼점에 배송 가능 여부와 요금을 확인하세요. 미리보기 상품은 주문할 수 없습니다.", "fr": "Avant de payer, vérifiez la livraison et les frais auprès de Qianmen. Les articles en aperçu ne sont pas disponibles à la commande.", "de": "Fragen Sie vor der Zahlung in Qianmen nach Lieferung und Kosten. Artikel in der Vorschau sind nicht bestellbar.", "es": "Confirma el envío y el coste con Qianmen antes de pagar. Los artículos en vista previa no se pueden pedir.", "ru": "До оплаты уточните возможность и стоимость доставки в Цяньмэнь. Товары в режиме предпросмотра заказать нельзя."},
  'faq.returnsTitle': {"en": "Shipping and returns", "zh": "配送与退换", "ja": "配送と返品", "ko": "배송 및 반품", "fr": "Livraison et retours", "de": "Versand und Rückgabe", "es": "Envío y devoluciones", "ru": "Доставка и возврат"},
  'faq.returns': {"en": "If a keepsake arrives damaged or wrong, tell the house within 7 days and we will replace or refund it. For food safety, fresh and frozen items cannot be returned once opened or thawed, unless they were faulty.", "zh": "如收到的礼品有破损或错发，请于 7 日内联系门店，我们将予以换货或退款。出于食品安全，鲜食与速冻商品一经开封或解冻恕不退换，质量问题除外。", "ja": "破損や誤配送の記念品は7日以内にご連絡ください。交換または返金します。生鮮・冷凍食品は不良品を除き、開封・解凍後の返品はできません。", "ko": "기념품 파손이나 오배송은 7일 이내에 알려 주시면 교환 또는 환불합니다. 신선·냉동식품은 하자가 없는 한 개봉 또는 해동 후 반품할 수 없습니다.", "fr": "Signalez sous 7 jours tout souvenir endommagé ou incorrect pour échange ou remboursement. Sauf défaut, les produits frais ou surgelés ouverts ou décongelés ne sont pas repris.", "de": "Melden Sie falsche oder beschädigte Souvenirs binnen 7 Tagen für Ersatz oder Erstattung. Geöffnete oder aufgetaute Frisch- und Tiefkühlware ist außer bei Mängeln von der Rückgabe ausgeschlossen.", "es": "Si el recuerdo llega dañado o equivocado, avísanos en 7 días para cambiarlo o reembolsarlo. Salvo defecto, no se admiten alimentos frescos o congelados abiertos o descongelados.", "ru": "О повреждении или ошибке сообщите в течение 7 дней для замены сувенира или возврата денег. Свежие и замороженные продукты после вскрытия или разморозки принимаются только при наличии дефекта."},
  'hours.branch': {"en": "Qianmen hours", "zh": "前门店营业时间", "ja": "前門店の営業時間", "ko": "첸먼점 영업시간", "fr": "Horaires de Qianmen", "de": "Öffnungszeiten in Qianmen", "es": "Horario de Qianmen", "ru": "Часы работы в Цяньмэнь"},
  'contactError': {"en": "Enter a valid phone number or email address.", "zh": "请填写有效的电话号码或邮箱。", "ja": "正しい電話番号かメールアドレスを入力してください。", "ko": "올바른 전화번호나 이메일 주소를 입력해 주세요.", "fr": "Saisissez un numéro de téléphone ou une adresse courriel valide.", "de": "Bitte eine gültige Telefonnummer oder E-Mail-Adresse eingeben.", "es": "Introduce un teléfono o correo válido.", "ru": "Укажите действующий номер телефона или адрес электронной почты."},
  'orderDraft': {"en": "Your request is unsent. Send the email draft to the Qianmen restaurant. Staff will confirm availability and payment details. No payment is taken online.", "zh": "申请尚未发送。请将邮件草稿发送给前门店，门店将确认库存和付款方式。网站不收款。", "ja": "まだ送信されていません。下書きを前門店にメールでお送りください。在庫とお支払い方法を店舗からご連絡します。オンライン決済はありません。", "ko": "아직 전송되지 않았습니다. 이메일 초안을 첸먼점에 보내 주세요. 매장에서 재고와 결제 방법을 안내합니다. 온라인 결제는 없습니다.", "fr": "Demande non envoyée. Envoyez le courriel au restaurant de Qianmen. Le restaurant confirmera la disponibilité et le mode de paiement. Aucun paiement en ligne.", "de": "Noch nicht gesendet. Senden Sie den E-Mail-Entwurf an das Restaurant in Qianmen. Das Team bestätigt Verfügbarkeit und Zahlungsweise. Keine Onlinezahlung.", "es": "Solicitud sin enviar. Envía el correo al restaurante de Qianmen. El equipo confirmará la disponibilidad y la forma de pago. No se cobra en línea.", "ru": "Заявка ещё не отправлена. Отправьте письмо в ресторан на Цяньмэнь. Сотрудники подтвердят наличие и способ оплаты. Оплаты на сайте нет."},
  'pickup': {"en": "Pickup at Qianmen", "zh": "前门店自取", "ja": "前門店で受け取り", "ko": "첸먼점 픽업", "fr": "Retrait à Qianmen", "de": "Abholung in Qianmen", "es": "Recogida en Qianmen", "ru": "Самовывоз с Цяньмэнь"},
  'delivery': {"en": "Request delivery", "zh": "咨询配送", "ja": "配達を希望", "ko": "배송 문의", "fr": "Demander une livraison", "de": "Lieferung anfragen", "es": "Solicitar envío", "ru": "Запросить доставку"},
  'area': {"en": "Delivery area", "zh": "配送区域", "ja": "お届け先の地域", "ko": "배송 지역", "fr": "Zone de livraison", "de": "Liefergebiet", "es": "Zona de entrega", "ru": "Район доставки"},
  'method': {"en": "Order preference", "zh": "取货方式", "ja": "受け取り方法", "ko": "수령 방법", "fr": "Mode de réception", "de": "Erhalt der Bestellung", "es": "Forma de entrega", "ru": "Способ получения"},
  'news': {"en": "Newsletter signups are currently closed.", "zh": "邮件订阅暂未开放。", "ja": "ニュースレターの登録は現在休止中です。", "ko": "현재 뉴스레터 구독 신청을 받지 않습니다.", "fr": "Les inscriptions à la newsletter sont fermées.", "de": "Derzeit ist keine Newsletteranmeldung möglich.", "es": "La suscripción al boletín está cerrada.", "ru": "Подписка на рассылку пока закрыта."},
  // ── navigation ──
  'nav.home':    { zh:`首页`, ja:`ホーム`, ko:`홈`, fr:`Accueil`, de:`Start`, es:`Inicio`, ru:`Главная` },
  'nav.origin':  { zh:`起源`, ja:`起源`, ko:`기원`, fr:`Origine`, de:`Ursprung`, es:`Origen`, ru:`Истоки` },
  'nav.legacy':  { zh:`传承`, ja:`伝承`, ko:`전통`, fr:`Héritage`, de:`Erbe`, es:`Legado`, ru:`Наследие` },
  'nav.craft':   { zh:`工艺`, ja:`技`, ko:`기예`, fr:`Savoir-faire`, de:`Handwerk`, es:`Oficio`, ru:`Ремесло` },
  'nav.menu':     { zh:`菜单`, ja:`メニュー`, ko:`메뉴`, fr:`Menu`, de:`Speisekarte`, es:`Menú`, ru:`Меню` },
  'nav.heritage': { zh:`传承`, ja:`伝承`, ko:`전통`, fr:`Héritage`, de:`Erbe`, es:`Legado`, ru:`Наследие` },
  'nav.gifts':    { zh:`礼盒`, ja:`ギフト`, ko:`선물`, fr:`Boutique`, de:`Geschenke`, es:`Regalos`, ru:`Подарки` },
  'nav.reserve':  { zh:`预订`, ja:`予約`, ko:`예약`, fr:`Réserver`, de:`Reservieren`, es:`Reservar`, ru:`Бронь` },
  'nav.faq':      { en:`FAQ`, zh:`常见问题`, ja:`よくある質問`, ko:`자주 묻는 질문`, fr:`FAQ`, de:`FAQ`, es:`Preguntas`, ru:`Вопросы` },
  'nav.story':    { en:`The Story`, zh:`故事`, ja:`物語`, ko:`이야기`, fr:`L'histoire`, de:`Geschichte`, es:`La historia`, ru:`История` },
  'nav.shaomai':  { en:`The Shaomai`, zh:`烧麦`, ja:`焼売`, ko:`사오마이`, fr:`Le Shaomai`, de:`Shaomai`, es:`El Shaomai`, ru:`Шаомай` },
  'nav.process':  { en:`The Process`, zh:`工序`, ja:`工程`, ko:`공정`, fr:`Le Procédé`, de:`Herstellung`, es:`El Proceso`, ru:`Процесс` },
  'nav.master':   { en:`The Master`, zh:`传承人`, ja:`継承者`, ko:`전승자`, fr:`La Maîtresse`, de:`Die Meisterin`, es:`La Maestra`, ru:`Мастер` },
  'nav.craftLib': { en:`Craft Library`, zh:`手艺`, ja:`手仕事`, ko:`장인`, fr:`Savoir-faire`, de:`Handwerk`, es:`El oficio`, ru:`Ремесло` },
  'nav.archive':  { en:`Archive`, zh:`档案`, ja:`アーカイブ`, ko:`아카이브`, fr:`Archives`, de:`Archiv`, es:`Archivo`, ru:`Архив` },
  'nav.back':     { en:`Back`, zh:`返回`, ja:`戻る`, ko:`뒤로`, fr:`Retour`, de:`Zurück`, es:`Volver`, ru:`Назад` },
  'nav.viewall':  { en:`View all`, zh:`查看全部`, ja:`すべて見る`, ko:`전체 보기`, fr:`Voir tout`, de:`Alle ansehen`, es:`Ver todo`, ru:`Показать всё` },
  'nav.findus':   { en:`Store locator`, zh:`门店位置`, ja:`店舗案内`, ko:`매장 안내`, fr:`Nos boutiques`, de:`Standorte`, es:`Tiendas`, ru:`Магазины` },
  // mega-menu picture captions (en·zh; other languages fall back to English)
  'mm.menu':      { en:`The six fillings`, zh:`六种馅料` },
  'mm.heritage':  { en:`Since 1738`, zh:`始于 1738` },
  'mm.tour':      { en:`Step inside the house`, zh:`走进院落` },
  'mm.visit':     { en:`Three houses in Beijing`, zh:`京城三处` },
  'mm.gifts':     { en:`Boxed to travel`, zh:`礼盒 · 便于携带` },
  'mm.feature':   { en:`The only place, since 1738`, zh:`独此一处 · 始于 1738` },
  // mega-menu slide-dec + mosaic labels (Miu Miu style)
  'mm.making':    { en:`The making`, zh:`后厨手作` },
  'mm.keeper':    { en:`The keeper`, zh:`守味传人` },
  'mm.explore':   { en:`Explore`, zh:`探索` },
  'mm.houses':    { en:`Our houses`, zh:`京城门店` },
  // slide-dec carousel control aria-labels
  'nav.deckPlay':  { en:`Play`, zh:`播放`, ja:`再生`, ko:`재생`, fr:`Lecture`, de:`Abspielen`, es:`Reproducir`, ru:`Воспроизвести` },
  'nav.deckPause': { en:`Pause`, zh:`暂停`, ja:`一時停止`, ko:`일시정지`, fr:`Pause`, de:`Pause`, es:`Pausar`, ru:`Пауза` },
  'nav.deckPrev':  { en:`Previous slide`, zh:`上一张`, ja:`前へ`, ko:`이전`, fr:`Précédent`, de:`Zurück`, es:`Anterior`, ru:`Назад` },
  'nav.deckNext':  { en:`Next slide`, zh:`下一张`, ja:`次へ`, ko:`다음`, fr:`Suivant`, de:`Weiter`, es:`Siguiente`, ru:`Вперёд` },
  // immersive intro-video controls
  'nav.videoPlay':   { en:`Play`, zh:`播放`, ja:`再生`, ko:`재생`, fr:`Lecture`, de:`Abspielen`, es:`Reproducir`, ru:`Воспроизвести` },
  'nav.videoPause':  { en:`Pause`, zh:`暂停`, ja:`一時停止`, ko:`일시정지`, fr:`Pause`, de:`Pause`, es:`Pausar`, ru:`Пауза` },
  'nav.videoMute':   { en:`Mute`, zh:`静音`, ja:`ミュート`, ko:`음소거`, fr:`Couper le son`, de:`Stumm`, es:`Silenciar`, ru:`Без звука` },
  'nav.videoUnmute': { en:`Unmute`, zh:`取消静音`, ja:`ミュート解除`, ko:`음소거 해제`, fr:`Activer le son`, de:`Ton an`, es:`Activar sonido`, ru:`Включить звук` },
  'nav.search':   { en:`Search`, zh:`搜索`, ja:`検索`, ko:`검색`, fr:`Rechercher`, de:`Suchen`, es:`Buscar`, ru:`Поиск` },
  'nav.contactUs':{ en:`Contact us`, zh:`联系我们`, ja:`お問い合わせ`, ko:`문의하기`, fr:`Nous contacter`, de:`Kontakt`, es:`Contacto`, ru:`Контакты` },
  'nav.menuToggle':{ en:`Menu`, zh:`菜单`, ja:`メニュー`, ko:`메뉴`, fr:`Menu`, de:`Menü`, es:`Menú`, ru:`Меню` },
  // Contact-us / Customer-service drawer
  'cs.title':     { en:`Customer Service`, zh:`客户服务`, ja:`カスタマーサービス`, ko:`고객 서비스`, fr:`Service client`, de:`Kundenservice`, es:`Atención al cliente`, ru:`Служба поддержки` },
  'cs.call':      { en:`Call us`, zh:`致电我们`, ja:`お電話`, ko:`전화하기`, fr:`Appelez-nous`, de:`Rufen Sie uns an`, es:`Llámanos`, ru:`Позвонить нам` },
  'cs.email':     { en:`Send us an email`, zh:`发送邮件`, ja:`メールを送る`, ko:`이메일 보내기`, fr:`Écrivez-nous`, de:`E-Mail senden`, es:`Envíanos un correo`, ru:`Написать нам` },
  'cs.store':     { en:`Find a store`, zh:`查找门店`, ja:`店舗を探す`, ko:`매장 찾기`, fr:`Trouver une maison`, de:`Haus finden`, es:`Encontrar una casa`, ru:`Найти дом` },
  'cs.reserve':   { en:`Reserve a table`, zh:`预订餐位`, ja:`席を予約`, ko:`자리 예약`, fr:`Réserver une table`, de:`Tisch reservieren`, es:`Reservar mesa`, ru:`Забронировать столик` },
  'cs.hoursL':    { en:`Service hours`, zh:`服务时间`, ja:`受付時間`, ko:`운영 시간`, fr:`Heures de service`, de:`Servicezeiten`, es:`Horario de atención`, ru:`Часы работы` },
  'cs.hours':     { en:`Daily 10 am to 9 pm, Beijing, CST`, zh:`每日 10:00 – 21:00 · 北京`, ja:`毎日 10:00 – 21:00 · 北京`, ko:`매일 10:00 – 21:00 · 베이징`, fr:`Tous les jours 10h – 21h · Pékin`, de:`Täglich 10:00 – 21:00 · Peking`, es:`A diario 10:00 – 21:00 · Pekín`, ru:`Ежедневно 10:00 – 21:00 · Пекин` },
  // ── footer (Miu Miu-style) ──
  'ft.contacts':  { en:`Contacts`, zh:`联系`, ja:`お問い合わせ`, ko:`연락처`, fr:`Contacts`, de:`Kontakt`, es:`Contacto`, ru:`Контакты` },
  'ft.support':   { en:`Support`, zh:`帮助`, ja:`サポート`, ko:`고객지원`, fr:`Assistance`, de:`Hilfe`, es:`Ayuda`, ru:`Поддержка` },
  'ft.company':   { en:`Company`, zh:`关于我们`, ja:`会社情報`, ko:`회사 소개`, fr:`Société`, de:`Unternehmen`, es:`Empresa`, ru:`Компания` },
  'ft.legal':     { en:`Legal`, zh:`法律`, ja:`法的事項`, ko:`법적 고지`, fr:`Mentions légales`, de:`Rechtliches`, es:`Legal`, ru:`Правовая информация` },
  'ft.email':     { en:`Email us`, zh:`邮件联系`, ja:`メール`, ko:`이메일`, fr:`Écrivez-nous`, de:`E-Mail`, es:`Correo`, ru:`Эл. почта` },
  'ft.region':    { en:`China, English`, zh:`中国 · 简体中文`, ja:`中国 · 日本語`, ko:`중국 · 한국어`, fr:`Chine · Français`, de:`China · Deutsch`, es:`China · Español`, ru:`Китай · Русский` },
  'ft.sitemap':   { en:`Sitemap`, zh:`网站地图`, ja:`サイトマップ`, ko:`사이트맵`, fr:`Plan du site`, de:`Sitemap`, es:`Mapa del sitio`, ru:`Карта сайта` },
  'ft.careers':   { en:`Careers`, zh:`加入我们`, ja:`採用情報`, ko:`채용`, fr:`Carrières`, de:`Karriere`, es:`Empleo`, ru:`Карьера` },
  'ft.privacy':   { en:`Privacy Policy`, zh:`隐私政策`, ja:`プライバシーポリシー`, ko:`개인정보 처리방침`, fr:`Politique de confidentialité`, de:`Datenschutz`, es:`Política de privacidad`, ru:`Политика конфиденциальности` },
  'ft.cookies':   { en:`Cookie Policy`, zh:`Cookie 政策`, ja:`Cookie ポリシー`, ko:`쿠키 정책`, fr:`Politique cookies`, de:`Cookie-Richtlinie`, es:`Política de cookies`, ru:`Политика cookie` },
  'ft.cookieSet': { en:`Cookie settings`, zh:`Cookie 设置`, ja:`Cookie 設定`, ko:`쿠키 설정`, fr:`Paramètres cookies`, de:`Cookie-Einstellungen`, es:`Configuración de cookies`, ru:`Настройки cookie` },
  'ft.terms':     { en:`Terms`, zh:`使用条款`, ja:`利用規約`, ko:`이용약관`, fr:`Conditions`, de:`AGB`, es:`Términos`, ru:`Условия` },
  'ft.accessibility': { en:`Accessibility`, zh:`无障碍`, ja:`アクセシビリティ`, ko:`접근성`, fr:`Accessibilité`, de:`Barrierefreiheit`, es:`Accesibilidad`, ru:`Доступность` },
  'ft.sustainability':{ en:`Sustainability`, zh:`可持续发展`, ja:`サステナビリティ`, ko:`지속가능성`, fr:`Durabilité`, de:`Nachhaltigkeit`, es:`Sostenibilidad`, ru:`Устойчивость` },
  'ft.legalNotice':   { en:`Legal Notice`, zh:`法律声明`, ja:`法的通知`, ko:`법적 고지`, fr:`Mentions légales`, de:`Impressum`, es:`Aviso legal`, ru:`Правовая информация` },
  'ft.newsletter':{ en:`Subscribe to our newsletter`, zh:`订阅我们的通讯`, ja:`ニュースレターを購読`, ko:`뉴스레터 구독`, fr:`Abonnez-vous à notre newsletter`, de:`Newsletter abonnieren`, es:`Suscríbete a nuestro boletín`, ru:`Подпишитесь на рассылку` },
  'ft.emailPh':   { en:`Email address`, zh:`电子邮箱`, ja:`メールアドレス`, ko:`이메일 주소`, fr:`Adresse e-mail`, de:`E-Mail-Adresse`, es:`Correo electrónico`, ru:`Адрес эл. почты` },
  'ft.subscribe': { en:`Subscribe`, zh:`订阅`, ja:`購読`, ko:`구독`, fr:`S'abonner`, de:`Abonnieren`, es:`Suscribirse`, ru:`Подписаться` },
  'ft.newsNote':  { en:`By subscribing you agree to receive our news and confirm you have read our Privacy Policy. You can unsubscribe at any time.`, zh:`订阅即表示您同意接收我们的资讯，并确认已阅读隐私政策。您可随时取消订阅。`, ja:`購読することで、当店からのお知らせの受信に同意し、プライバシーポリシーを読んだことを確認したものとみなされます。いつでも配信を停止できます。`, ko:`구독하시면 소식 수신에 동의하고 개인정보 처리방침을 읽은 것으로 간주됩니다. 언제든 구독을 해지할 수 있습니다.`, fr:`En vous abonnant, vous acceptez de recevoir nos actualités et confirmez avoir lu notre politique de confidentialité. Vous pouvez vous désabonner à tout moment.`, de:`Mit dem Abonnement stimmen Sie dem Empfang unserer Neuigkeiten zu und bestätigen, unsere Datenschutzerklärung gelesen zu haben. Sie können sich jederzeit abmelden.`, es:`Al suscribirte, aceptas recibir nuestras novedades y confirmas haber leído nuestra Política de privacidad. Puedes darte de baja en cualquier momento.`, ru:`Подписываясь, вы соглашаетесь получать наши новости и подтверждаете, что прочитали Политику конфиденциальности. Вы можете отписаться в любое время.` },
  'ft.thanks':    { en:`Thank you. Our newsletter is not open yet, please check back soon.`, zh:`感谢您的关注。通讯尚未开通，敬请期待。`, ja:`ありがとうございます。ニュースレターは準備中です。今しばらくお待ちください。`, ko:`감사합니다. 뉴스레터는 아직 준비 중입니다. 곧 다시 확인해 주세요.`, fr:`Merci. Notre newsletter n'est pas encore lancée — revenez bientôt.`, de:`Vielen Dank. Unser Newsletter startet bald – schauen Sie bald wieder vorbei.`, es:`Gracias. Nuestro boletín aún no está activo; vuelve pronto.`, ru:`Спасибо. Рассылка пока не запущена — загляните позже.` },
  'ft.follow':    { en:`Follow us`, zh:`关注我们`, ja:`フォローする`, ko:`팔로우하기`, fr:`Suivez-nous`, de:`Folgen Sie uns`, es:`Síguenos`, ru:`Мы в соцсетях` },
  'ft.rights':    { en:`Copyright 1738 to {NOW} 都一处 Duyichu. All rights reserved.`, zh:`© 1738 – {NOW} 都一处 · 版权所有`, ja:`© 1738 – {NOW} 都一処 Duyichu · 無断転載を禁じます`, ko:`© 1738 – {NOW} 두이추 Duyichu · 모든 권리 보유`, fr:`© 1738 – {NOW} 都一处 Duyichu · Tous droits réservés`, de:`© 1738 – {NOW} 都一处 Duyichu · Alle Rechte vorbehalten`, es:`© 1738 – {NOW} 都一处 Duyichu · Todos los derechos reservados`, ru:`© 1738 – {NOW} 都一处 Duyichu · Все права защищены` },
  // ── footer sub-pages (en markup + zh; other langs fall back to en, as with the other utility pages) ──
  'title.privacy':       { zh:`隐私政策 · 都一处`, ja:`プライバシーポリシー · 都一处`, ko:`개인정보 처리방침 · 都一处`, fr:`Confidentialité · 都一处 Duyichu`, de:`Datenschutz · 都一处 Duyichu`, es:`Privacidad · 都一处 Duyichu`, ru:`Конфиденциальность · 都一处 Duyichu` },
  'title.terms':         { zh:`使用条款 · 都一处`, ja:`利用規約 · 都一处`, ko:`이용약관 · 都一处`, fr:`Conditions · 都一处 Duyichu`, de:`Nutzungsbedingungen · 都一处 Duyichu`, es:`Términos · 都一处 Duyichu`, ru:`Условия · 都一处 Duyichu` },
  'title.accessibility': { zh:`无障碍 · 都一处`, ja:`アクセシビリティ · 都一处`, ko:`접근성 · 都一处`, fr:`Accessibilité · 都一处 Duyichu`, de:`Barrierefreiheit · 都一处 Duyichu`, es:`Accesibilidad · 都一处 Duyichu`, ru:`Доступность · 都一处 Duyichu` },
  'title.careers':       { zh:`加入我们 · 都一处`, ja:`採用情報 · 都一处`, ko:`채용 · 都一处`, fr:`Carrières · 都一处 Duyichu`, de:`Karriere · 都一处 Duyichu`, es:`Empleo · 都一处 Duyichu`, ru:`Карьера · 都一处 Duyichu` },
  'title.sitemap':       { zh:`网站地图 · 都一处`, ja:`サイトマップ · 都一处`, ko:`사이트맵 · 都一处`, fr:`Plan du site · 都一处 Duyichu`, de:`Sitemap · 都一处 Duyichu`, es:`Mapa del sitio · 都一处 Duyichu`, ru:`Карта сайта · 都一处 Duyichu` },
  'title.cookies':       { zh:`Cookie 政策 · 都一处`, ja:`Cookie ポリシー · 都一处`, ko:`쿠키 정책 · 都一处`, fr:`Politique cookies · 都一处 Duyichu`, de:`Cookie-Richtlinie · 都一处 Duyichu`, es:`Política de cookies · 都一处 Duyichu`, ru:`Политика cookie · 都一处 Duyichu` },
  'title.faq':           { zh:`常见问题 · 都一处`, ja:`よくある質問 · 都一处`, ko:`자주 묻는 질문 · 都一处`, fr:`FAQ · 都一处 Duyichu`, de:`FAQ · 都一处 Duyichu`, es:`Preguntas frecuentes · 都一处 Duyichu`, ru:`Вопросы · 都一处 Duyichu` },
  'title.sustainability':{ zh:`可持续发展 · 都一处`, ja:`サステナビリティ · 都一处`, ko:`지속가능성 · 都一处`, fr:`Durabilité · 都一处 Duyichu`, de:`Nachhaltigkeit · 都一处 Duyichu`, es:`Sostenibilidad · 都一处 Duyichu`, ru:`Устойчивость · 都一处 Duyichu` },
  'title.legalNotice':   { zh:`法律声明 · 都一处`, ja:`法的通知 · 都一处`, ko:`법적 고지 · 都一处`, fr:`Mentions légales · 都一处 Duyichu`, de:`Impressum · 都一处 Duyichu`, es:`Aviso legal · 都一处 Duyichu`, ru:`Правовая информация · 都一处 Duyichu` },
  'lg.eyebrow':   { en:`Legal, 都一处`, zh:`法律 · 都一处` },
  'tm.title':     { en:`Terms of Use`, zh:`使用条款` },
  'pv.h.store':   { en:`What is stored, and where`, zh:`我们保存什么，存在何处` },
  'pv.h.rights':  { en:`Your choices`, zh:`您的选择` },
  'ac.h.build':   { en:`What we build in`, zh:`我们的无障碍设计` },
  'ac.h.tell':    { en:`Tell us what is in your way`, zh:`告诉我们遇到的障碍` },
  'cr.eyebrow':   { en:`都一处, Work with us`, zh:`都一处 · 加入我们` },
  'cr.title':     { en:`Join the house`, zh:`加入这家老店` },
  'cr.h.where':   { en:`Where you might join us`, zh:`可加入的岗位` },
  'cr.h.look':    { en:`Who we look for`, zh:`我们寻找的人` },
  'sm.eyebrow':   { en:`都一处, Index`, zh:`都一处 · 索引` },
  'sm.explore':   { en:`Explore`, zh:`探索` },
  'sm.visit':     { en:`Visit`, zh:`到访` },
  'sm.shop':      { en:`Shop`, zh:`选购` },
  // shop account pages (bag / wishlist / account) — titles; page bodies are en·zh inline
  'title.bag':      { zh:`购物袋 · 都一处`, ja:`ショッピングバッグ · 都一处`, ko:`쇼핑백 · 都一处`, fr:`Panier · 都一处 Duyichu`, de:`Warenkorb · 都一处 Duyichu`, es:`Bolsa · 都一处 Duyichu`, ru:`Корзина · 都一处 Duyichu` },
  'title.wishlist': { zh:`心愿单 · 都一处`, ja:`ウィッシュリスト · 都一处`, ko:`위시리스트 · 都一处`, fr:`Favoris · 都一处 Duyichu`, de:`Wunschliste · 都一处 Duyichu`, es:`Favoritos · 都一处 Duyichu`, ru:`Избранное · 都一处 Duyichu` },
  'title.account':  { zh:`账户 · 都一处`, ja:`アカウント · 都一处`, ko:`계정 · 都一处`, fr:`Compte · 都一处 Duyichu`, de:`Konto · 都一处 Duyichu`, es:`Cuenta · 都一处 Duyichu`, ru:`Аккаунт · 都一处 Duyichu` },
  'ck.title':     { en:`Cookies`, zh:`关于 Cookie`, ja:`Cookie について`, ko:`쿠키 안내`, fr:`Cookies`, de:`Cookies`, es:`Cookies`, ru:`Cookie` },
  'ck.text':      { en:`We keep a few essential cookies to remember your language and your gift bag. None are used for advertising, and nothing is shared with third parties for tracking.`, zh:`我们仅保留少量必要的 Cookie，用于记住您的语言与购物袋。不用于广告，也不会与第三方共享用于追踪。`, ja:`言語とギフトバッグを記憶するための必要最小限の Cookie のみを使用します。広告には使用せず、追跡のために第三者と共有することもありません。`, ko:`언어와 장바구니를 기억하기 위한 필수 쿠키만 사용합니다. 광고에 사용하거나 추적을 위해 제3자와 공유하지 않습니다.`, fr:`Nous conservons quelques cookies essentiels pour mémoriser votre langue et votre panier. Aucun n'est utilisé à des fins publicitaires ni partagé avec des tiers à des fins de suivi.`, de:`Wir verwenden nur einige wenige notwendige Cookies, um Ihre Sprache und Ihre Geschenktüte zu speichern. Keine dienen der Werbung, und nichts wird zu Tracking-Zwecken an Dritte weitergegeben.`, es:`Solo conservamos algunas cookies esenciales para recordar su idioma y su bolsa. Ninguna se usa para publicidad ni se comparte con terceros para seguimiento.`, ru:`Мы храним лишь несколько необходимых файлов cookie, чтобы запомнить язык и вашу корзину. Они не используются для рекламы и не передаются третьим лицам для отслеживания.` },
  'ck.more':      { en:`Cookie policy`, zh:`Cookie 政策 →`, ja:`Cookie ポリシー →`, ko:`쿠키 정책 →`, fr:`Politique cookies →`, de:`Cookie-Richtlinie →`, es:`Política de cookies →`, ru:`Политика cookie →` },
  'ck.essential': { en:`Essential only`, zh:`仅必要`, ja:`必要なもののみ`, ko:`필수만`, fr:`Essentiels seuls`, de:`Nur notwendige`, es:`Solo esenciales`, ru:`Только необходимые` },
  'ck.accept':    { en:`Accept all`, zh:`全部接受`, ja:`すべて許可`, ko:`모두 허용`, fr:`Tout accepter`, de:`Alle akzeptieren`, es:`Aceptar todas`, ru:`Принять все` },
  'nav.tour':     { zh:`游览`, ja:`ツアー`, ko:`투어`, fr:`Visite`, de:`Rundgang`, es:`Recorrido`, ru:`Тур` },
  // — the standalone 3D Tour landing (tour.html) —
  'title.tour':   { zh:`都一处 · 游览 — 步入店内`, ja:`都一処 · ツアー — 店内へ`, ko:`두이추 · 투어 — 매장 속으로`, fr:`Duyichu · Visite — Entrez dans la maison`, de:`Duyichu · Rundgang — Treten Sie ein`, es:`Duyichu · Visita — Entra en la casa`, ru:`Дуйичу · Тур — Войдите в дом` },
  'tour.eyebrow': { zh:`三维实景 · 前门老店`, ja:`3Dツアー · 前門本店`, ko:`3D 투어 · 첸먼 본점`, fr:`Une visite 3D · la maison de Qianmen`, de:`Ein 3D-Rundgang · das Haus am Qianmen`, es:`Una visita 3D · la casa de Qianmen`, ru:`3D-визит · дом у Цяньмэнь` },
  'tour.lede':    { zh:`步入前门老店——从灯火通明的店面，一路走到亲手包制烧麦的后厨，实时呈现。`, ja:`前門の本店へ足を踏み入れる——提灯のともる店先から、焼売を手で包む厨房まで、リアルタイムで。`, ko:`첸먼 본점 안으로——등불 밝힌 점포에서 사오마이를 손으로 빚는 주방까지, 실시간으로 걷습니다.`, fr:`Entrez dans la maison de Qianmen — une marche en temps réel, de la devanture éclairée aux lanternes jusqu'à la cuisine où l'on plie les shaomai.`, de:`Treten Sie in das Haus am Qianmen — ein Echtzeit-Rundgang, vom laternenerleuchteten Eingang bis in die Küche, in der die Shaomai gefaltet werden.`, es:`Entra en la casa de Qianmen: un paseo en tiempo real, desde la fachada iluminada por farolillos hasta la cocina donde se pliegan los shaomai.`, ru:`Войдите в дом у Цяньмэнь — прогулка в реальном времени: от освещённой фонарями витрины до кухни, где вручную лепят шаомай.` },
  'tour.enter':   { zh:`步入店内 →`, ja:`中へ入る →`, ko:`안으로 들어가기 →`, fr:`Entrer dans la maison →`, de:`Das Haus betreten →`, es:`Entrar en la casa →`, ru:`Войти в дом →` },
  'tour.note':    { zh:`建议使用电脑 · 将载入实时三维场景`, ja:`PC推奨 · リアルタイム3Dシーンを読み込みます`, ko:`데스크톱 권장 · 실시간 3D 장면을 불러옵니다`, fr:`Idéalement sur ordinateur · charge une scène 3D en temps réel`, de:`Am besten am Desktop · lädt eine Echtzeit-3D-Szene`, es:`Mejor en ordenador · carga una escena 3D en tiempo real`, ru:`Лучше на компьютере · загрузит 3D-сцену в реальном времени` },
  'a11y.skip':    { zh:`跳到主要内容`, ja:`本文へスキップ`, ko:`본문으로 건너뛰기`, fr:`Aller au contenu principal`, de:`Zum Hauptinhalt springen`, es:`Saltar al contenido principal`, ru:`Перейти к основному содержанию` },

  /* Structural aria-labels / alt text. The HTML-driven ones (loading, timeline,
     the maps, the wechat QR) get their English from the markup — no 'en' needed.
     The JS-injected ones (changeLang/selectLang/close/menu) are set via t(),
     which needs an explicit 'en'. */
  'aria.changeLang': { en:`Change language`, zh:`切换语言`, ja:`言語を変更`, ko:`언어 변경`, fr:`Changer de langue`, de:`Sprache ändern`, es:`Cambiar idioma`, ru:`Сменить язык` },
  'aria.selectLang': { en:`Select language`, zh:`选择语言`, ja:`言語を選択`, ko:`언어 선택`, fr:`Choisir la langue`, de:`Sprache wählen`, es:`Seleccionar idioma`, ru:`Выбрать язык` },
  'aria.close':      { en:`Close`, zh:`关闭`, ja:`閉じる`, ko:`닫기`, fr:`Fermer`, de:`Schließen`, es:`Cerrar`, ru:`Закрыть` },
  'aria.menu':       { en:`Menu`, zh:`菜单`, ja:`メニュー`, ko:`메뉴`, fr:`Menu`, de:`Menü`, es:`Menú`, ru:`Меню` },
  'aria.account':    { en:`Account`, zh:`账户`, ja:`アカウント`, ko:`계정`, fr:`Compte`, de:`Konto`, es:`Cuenta`, ru:`Аккаунт` },
  'aria.saved':      { en:`Wishlist`, zh:`心愿单`, ja:`ウィッシュリスト`, ko:`위시리스트`, fr:`Favoris`, de:`Wunschliste`, es:`Favoritos`, ru:`Избранное` },
  'aria.loading':    { zh:`加载中`, ja:`読み込み中`, ko:`로딩 중`, fr:`Chargement`, de:`Wird geladen`, es:`Cargando`, ru:`Загрузка` },
  'aria.timeline':   { zh:`时间轴`, ja:`年表`, ko:`연표`, fr:`Chronologie`, de:`Zeitleiste`, es:`Cronología`, ru:`Хронология` },
  'aria.mapHome':    { zh:`北京都一处三家门店地图`, ja:`北京の都一处3店舗の地図`, ko:`베이징 두이추 세 매장 지도`, fr:`Carte des trois maisons Duyichu à Pékin`, de:`Karte der drei Duyichu-Häuser in Peking`, es:`Mapa de las tres casas Duyichu en Pekín`, ru:`Карта трёх ресторанов Дуйичу в Пекине` },
  'aria.mapVisit':   { zh:`北京三维地图，标注都一处三家门店`, ja:`都一处3店舗を示す北京の3Dマップ`, ko:`두이추 세 매장을 표시한 베이징 3D 지도`, fr:`Carte 3D de Pékin avec les trois maisons Duyichu`, de:`3D-Karte von Peking mit den drei Duyichu-Häusern`, es:`Mapa 3D de Pekín con las tres casas Duyichu`, ru:`3D-карта Пекина с тремя ресторанами Дуйичу` },
  'aria.wechatQr':   { zh:`微信预订二维码`, ja:`WeChat予約用QRコード`, ko:`위챗 예약 QR 코드`, fr:`QR code de réservation WeChat`, de:`WeChat-Reservierungs-QR-Code`, es:`Código QR de reserva de WeChat`, ru:`QR-код для бронирования в WeChat` },
  'aria.wechatScan': { zh:`扫码用微信预订`, ja:`スキャンしてWeChatで予約`, ko:`스캔하여 위챗으로 예약`, fr:`Scannez pour réserver sur WeChat`, de:`Scannen, um über WeChat zu reservieren`, es:`Escanee para reservar en WeChat`, ru:`Отсканируйте, чтобы забронировать в WeChat` },

  // home hero positioning + credential bar (the most important signals, elevated)
  'home.eyebrow': { zh:`御赐烧麦 · 京城前门 · 始于 1738`, ja:`勅賜の焼売 · 北京前門 · 創業 1738`, ko:`황실이 명명한 사오마이 · 베이징 첸먼 · 1738`, fr:`Shaomai impérial · Qianmen, Pékin · depuis 1738`, de:`Kaiserliches Shaomai · Qianmen, Peking · seit 1738`, es:`Shaomai imperial · Qianmen, Pekín · desde 1738`, ru:`Императорский шаомай · Цяньмэнь, Пекин · с 1738` },
  'home.scroll':  { zh:`向下滚动探索`, ja:`スクロールして見る`, ko:`스크롤하여 둘러보기`, fr:`Faites défiler`, de:`Nach unten scrollen`, es:`Desliza para explorar`, ru:`Прокрутите вниз` },
  // ── restructured home: the four doorways + the editorial scenes ──
  'home.disc.eyebrow': { en:`Since 1738`, zh:`始于 1738`, ja:`創業 1738`, ko:`1738년부터`, fr:`Depuis 1738`, de:`Seit 1738`, es:`Desde 1738`, ru:`С 1738` },
  'home.disc.title':   { en:`Step inside the house`, zh:`走进都一处`, ja:`都一処へ`, ko:`두이추 들어서기`, fr:`Entrez dans la maison`, de:`Treten Sie ein`, es:`Entre en la casa`, ru:`Войдите в дом` },
  'home.her.lede':     { en:`One night on the eve of the Lunar New Year, an emperor gave a little wine shop its name. He wrote it himself on a plaque.`, zh:`某年除夕，一位皇帝为无名酒馆赐名，并亲手题匾。一碗烧麦，从此成了京城独此一处。` },
  'home.readstory':    { en:`Read the story`, zh:`阅读故事 →`, ja:`物語を読む →`, ko:`이야기 보기 →`, fr:`Lire l'histoire →`, de:`Die Geschichte →`, es:`Leer la historia →`, ru:`Читать историю →` },
  'home.craft.eyebrow':{ en:`The craft`, zh:`手艺`, ja:`手仕事`, ko:`장인`, fr:`Le savoir-faire`, de:`Das Handwerk`, es:`El oficio`, ru:`Ремесло` },
  'home.craft.title':  { en:`24 folds, by hand`, zh:`二十四褶 · 皆手工` },
  'home.craft.lede':   { en:`A rolling hammer presses the dough until light passes through it. The cook gathers the edge into 24 folds, one for each solar term of the year. The top opens like a flower.`, zh:`以走槌将皮擀至透薄，再收成二十四褶——每褶对应一个节气——如花绽放。自御赐之时，从未更改。` },
  'home.craft.cta':    { en:`See how we make it`, zh:`看它如何做成 →`, ja:`作り方を見る →`, ko:`만드는 법 보기 →`, fr:`Voir la fabrication →`, de:`Wie es gemacht wird →`, es:`Ver cómo se hace →`, ru:`Как это делается →` },
  'home.findus':       { en:`Find us`, zh:`查看门店 →`, ja:`店舗を見る →`, ko:`매장 안내 →`, fr:`Nous trouver →`, de:`Standorte →`, es:`Encuéntranos →`, ru:`Найти нас →` },
  // ── Credentials chapter (home, right after the hero) ──
  'h.cred.idx':   { zh:`信誉`, ja:`信頼の証`, ko:`신뢰의 증표`, fr:`Distinctions`, de:`Auszeichnungen`, es:`Credenciales`, ru:`Регалии` },
  'h.cred.tag':   { zh:`实至名归`, ja:`積み重ねた信頼`, ko:`쌓아온 신뢰`, fr:`Mérité, non revendiqué`, de:`Verdient, nicht behauptet`, es:`Merecido, no proclamado`, ru:`Заслужено, не заявлено` },
  'h.cred.title': { zh:`三个世纪的<br><em>声誉</em>`, ja:`三世紀の<br><em>信用</em>`, ko:`세 세기의<br><em>명성</em>`, fr:`Trois siècles<br>de <em>renom</em>`, de:`Drei Jahrhunderte<br><em>Ansehen</em>`, es:`Tres siglos<br>de <em>prestigio</em>`, ru:`Три века<br><em>репутации</em>` },
  'cb.founded':  { zh:`始创`, ja:`創業`, ko:`창업`, fr:`Fondé`, de:`Gegründet`, es:`Fundado`, ru:`Основан` },
  'cb.steps':    { en:`Steps`, zh:`工序`, ja:`工程`, ko:`공정`, fr:`Étapes`, de:`Schritte`, es:`Pasos`, ru:`Этапы` },
  'cb.houses':   { en:`Houses, Beijing`, zh:`门店 · 北京`, ja:`店舗 · 北京`, ko:`매장 · 베이징`, fr:`Maisons · Pékin`, de:`Häuser · Peking`, es:`Casas · Pekín`, ru:`Дома · Пекин` },
  'cb.imperial': { zh:`乾隆御赐 · 1752`, ja:`乾隆帝より命名 · 1752`, ko:`건륭제 명명 · 1752`, fr:`Décret impérial · 1752`, de:`Kaiserlicher Erlass · 1752`, es:`Decreto imperial · 1752`, ru:`Императорский указ · 1752` },
  'cb.heritage': { zh:`国家级非物质文化遗产`, ja:`国家級無形文化遺産`, ko:`국가급 무형문화유산`, fr:`Patrimoine national`, de:`Nationales Kulturerbe`, es:`Patrimonio nacional`, ru:`Нац. наследие` },
  'cb.brand':    { zh:`中华老字号`, ja:`中華の老舗`, ko:`중화 노포`, fr:`Marque historique`, de:`Traditionsmarke`, es:`Marca histórica`, ru:`Историческая марка` },
  'nav.contact': { zh:`到访`, ja:`アクセス`, ko:`오시는 길`, fr:`Nous trouver`, de:`Anfahrt`, es:`Visítanos`, ru:`Как добраться` },

  // ── landing (the 3D model gate) ──
  'ld.title': { zh:`都一处`, ja:`都一処`, ko:`두이추`, fr:`DUYICHU`, de:`DUYICHU`, es:`DUYICHU`, ru:`ДУЙИЧУ` },
  'ld.sub':   { zh:`始于 1738`, ja:`創業 1738`, ko:`1738년 창업`, fr:`Depuis 1738`, de:`Seit 1738`, es:`Desde 1738`, ru:`С 1738 года` },
  'ld.prompt':{ zh:`点击红色小楼，步入其中`, ja:`赤い建物をクリックして入る`, ko:`붉은 건물을 클릭해 입장`, fr:`Cliquez sur la maison rouge pour entrer`, de:`Auf das rote Haus klicken, um einzutreten`, es:`Haz clic en la casa roja para entrar`, ru:`Нажмите на красный дом, чтобы войти` },
  'ld.enter': { en:`Click to enter`, zh:`点此进入`, ja:`ここをクリック`, ko:`클릭하여 입장`, fr:`Cliquez pour entrer`, de:`Klicken zum Eintreten`, es:`Clic para entrar`, ru:`Нажмите, чтобы войти` },

  // ── home · history ──
  'h.hist.idx':   { zh:`01 / 历史`, ja:`01 / 歴史`, ko:`01 / 역사`, fr:`01 / Histoire`, de:`01 / Geschichte`, es:`01 / Historia`, ru:`01 / История` },
  'h.hist.tag':   { zh:`起源 · 1738`, ja:`起源 · 1738`, ko:`기원 · 1738`, fr:`Origines · 1738`, de:`Ursprung · 1738`, es:`Orígenes · 1738`, ru:`Истоки · 1738` },
  'h.hist.label': { zh:`第一章 — 创始`, ja:`第一章 — 創業`, ko:`제1장 — 창업`, fr:`Chapitre 01 — La fondation`, de:`Kapitel 01 — Die Gründung`, es:`Capítulo 01 — La fundación`, ru:`Глава 01 — Основание` },
  'h.hist.title': { zh:`一盏灯，<br>仍在<em>燃烧</em>`, ja:`闇の中で<br>なお<em>燃える</em>灯`, ko:`어둠 속에서<br>여전히 <em>타오르는</em> 등불`, fr:`Une lanterne<br><em>brûle</em> encore`, de:`Eine Laterne<br><em>brennt</em> noch`, es:`Un farol que aún<br><em>arde</em>`, ru:`Фонарь, что всё ещё<br><em>горит</em>` },
  'h.hist.body':  { zh:`1738 年除夕，北京城家家闭户、抵御严寒——唯有前门一间小馆，仍亮着一盏孤灯。一位旅人自冰冷的街头走入，落座用膳。`, ja:`1738年の大晦日、厳しい寒さに北京じゅうの店が固く扉を閉ざしていた——前門の小さな店をのぞいて。ただ一つの灯りがともるその店へ、凍てつく通りから一人の旅人が入り、席に着いた。`, ko:`1738년 섣달 그믐, 매서운 추위에 베이징의 모든 가게가 문을 닫았다 — 첸먼의 작은 주막 하나만은 예외였다. 등불 하나가 여전히 밝혀진 그곳으로, 얼어붙은 거리에서 한 나그네가 들어와 자리에 앉았다.`, fr:`La veille du Nouvel An 1738, toutes les boutiques de Pékin s'étaient closes contre le froid — sauf une petite taverne de Qianmen, dont l'unique lanterne brillait encore. Un voyageur entra de la rue glacée pour se restaurer.`, de:`Am Silvesterabend 1738 hatte ganz Peking gegen die Kälte die Läden geschlossen — bis auf eine kleine Schänke in Qianmen, deren einzige Laterne noch brannte. Ein Reisender trat aus der eisigen Straße ein, um zu speisen.`, es:`En la víspera de Año Nuevo de 1738, todas las tiendas de Pekín habían cerrado contra el frío — salvo una pequeña taberna en Qianmen, cuyo único farol seguía encendido. Un viajero entró desde la calle helada para comer.`, ru:`В канун Нового года 1738-го весь Пекин запер двери от стужи — кроме маленькой харчевни в Цяньмэне, где всё ещё горел одинокий фонарь. С морозной улицы вошёл путник и сел за стол.` },
  'h.hist.cta':   { zh:`进入时间线 →`, ja:`年表へ →`, ko:`연대기로 →`, fr:`Entrer dans la chronologie →`, de:`Zur Zeitleiste →`, es:`Entrar en la cronología →`, ru:`К хронике →` },

  // ── home · story ──
  'h.story.idx':   { zh:`02 / 御赐`, ja:`02 / 勅命`, ko:`02 / 어명`, fr:`02 / Le décret`, de:`02 / Der Erlass`, es:`02 / El decreto`, ru:`02 / Указ` },
  'h.story.tag':   { zh:`乾隆御赐`, ja:`乾隆帝`, ko:`건륭제`, fr:`L'empereur Qianlong`, de:`Kaiser Qianlong`, es:`El emperador Qianlong`, ru:`Император Цяньлун` },
  'h.story.label': { zh:`第二章 — 皇帝`, ja:`第二章 — 皇帝`, ko:`제2장 — 황제`, fr:`Chapitre 02 — L'empereur`, de:`Kapitel 02 — Der Kaiser`, es:`Capítulo 02 — El emperador`, ru:`Глава 02 — Император` },
  'h.story.title': { zh:`那位旅人，<br>正是<em>皇帝</em>`, ja:`その旅人こそ<br><em>皇帝</em>であった`, ko:`그 나그네는<br>바로 <em>황제</em>였다`, fr:`Le voyageur était<br>l'<em>Empereur</em>`, de:`Der Reisende war<br>der <em>Kaiser</em>`, es:`El viajero era<br>el <em>Emperador</em>`, ru:`Путником был<br><em>император</em>` },
  'h.story.body':  { zh:`他正是微服返京的乾隆皇帝。为这份温暖与烧卖的滋味所动，他御赐其名，令其流芳数代——称其为京城独一无二之处。`, ja:`それは、お忍びで都へ戻る途中の乾隆帝であった。その温もりと焼売の味に心を打たれ、帝はこの店に名を授けた——都にただ一つの場所、と。その名は王朝を越えて今に伝わる。`, ko:`그는 미복 차림으로 도성으로 돌아오던 건륭제였다. 그 온기와 사오마이의 맛에 감동한 황제는 이곳에 이름을 내렸다 — 도성에 둘도 없는 곳이라 하여. 그 이름은 왕조를 넘어 오늘까지 이어진다.`, fr:`C'était Qianlong, regagnant la Cité interdite en secret. Touché par la chaleur du lieu et la saveur des raviolis, il lui accorda un nom qui survivrait aux dynasties — le déclarant le seul endroit de son espèce dans toute la capitale.`, de:`Es war Qianlong, der heimlich in die Verbotene Stadt zurückkehrte. Gerührt von der Wärme und dem Geschmack der Teigtaschen verlieh er dem Haus einen Namen, der Dynastien überdauern sollte — den einzigen Ort seiner Art in der ganzen Hauptstadt.`, es:`Era Qianlong, que regresaba en secreto a la Ciudad Prohibida. Conmovido por la calidez y el sabor de los dumplings, le concedió un nombre que sobreviviría a las dinastías — declarándolo el único lugar de su clase en toda la capital.`, ru:`Это был Цяньлун, тайно возвращавшийся в Запретный город. Тронутый теплом и вкусом пельменей, он даровал заведению имя, пережившее династии, — назвав его единственным местом своего рода во всей столице.` },
  'h.story.cta':   { zh:`阅读传奇 →`, ja:`伝説を読む →`, ko:`전설 읽기 →`, fr:`Lire la légende →`, de:`Die Legende lesen →`, es:`Leer la leyenda →`, ru:`Читать легенду →` },

  // ── home · craft ──
  'h.craft.idx':   { zh:`03 / 工艺`, ja:`03 / 技`, ko:`03 / 기예`, fr:`03 / Le savoir-faire`, de:`03 / Das Handwerk`, es:`03 / El oficio`, ru:`03 / Ремесло` },
  'h.craft.tag':   { zh:`手工 · 二十四折`, ja:`手仕事 · 二十四のひだ`, ko:`수작업 · 스물네 주름`, fr:`À la main · 24 plis`, de:`Von Hand · 24 Falten`, es:`A mano · 24 pliegues`, ru:`Вручную · 24 складки` },
  'h.craft.label': { zh:`第三章 — 蜻蜓之翼`, ja:`第三章 — 蜻蛉の翅`, ko:`제3장 — 잠자리 날개`, fr:`Chapitre 03 — Ailes de libellule`, de:`Kapitel 03 — Libellenflügel`, es:`Capítulo 03 — Alas de libélula`, ru:`Глава 03 — Крылья стрекозы` },
  'h.craft.title': { zh:`手工捏制<br><em>二十四</em>道褶`, ja:`手で折る<br><em>二十四</em>のひだ`, ko:`손으로 빚은<br><em>스물네</em> 주름`, fr:`Plié 24 fois<br>à la <em>main</em>`, de:`24-mal gefaltet<br>von <em>Hand</em>`, es:`Plegado 24 veces<br>a <em>mano</em>`, ru:`Двадцать четыре складки<br><em>вручную</em>` },
  'h.craft.cta':   { zh:`查看完整菜单 →`, ja:`メニューを見る →`, ko:`전체 메뉴 보기 →`, fr:`Voir le menu complet →`, de:`Zur ganzen Speisekarte →`, es:`Ver el menú completo →`, ru:`Всё меню →` },

  // ── dishes (home chips + craft page) ──
  'dish.shrimp': { zh:`鲜虾`, ja:`海老`, ko:`새우`, fr:`Crevette`, de:`Garnele`, es:`Gamba`, ru:`Креветка` },
  'dish.crab':   { zh:`蟹黄`, ja:`蟹味噌`, ko:`게알`, fr:`Corail de crabe`, de:`Krabbenrogen`, es:`Hueva de cangrejo`, ru:`Крабовая икра` },
  'dish.three':  { zh:`三鲜`, ja:`三鮮`, ko:`삼선`, fr:`Trois délices`, de:`Drei Köstlichkeiten`, es:`Tres delicias`, ru:`Три деликатеса` },
  'dish.veg':    { zh:`素菜`, ja:`野菜`, ko:`채소`, fr:`Légumes`, de:`Gemüse`, es:`Verduras`, ru:`Овощи` },
  'dish.lamb':   { zh:`羊肉`, ja:`羊肉`, ko:`양고기`, fr:`Agneau`, de:`Lamm`, es:`Cordero`, ru:`Баранина` },
  'dish.pork':   { zh:`猪肉`, ja:`豚肉`, ko:`돼지고기`, fr:`Porc`, de:`Schweinefleisch`, es:`Cerdo`, ru:`Свинина` },

  // ── home · the houses (map) ──
  'h.map.idx':   { zh:`04 / 门店`, ja:`04 / 店舗`, ko:`04 / 매장`, fr:`04 / Les maisons`, de:`04 / Die Häuser`, es:`04 / Las casas`, ru:`04 / Дома` },
  'h.map.tag':   { zh:`三店 · 北京`, ja:`三店舗 · 北京`, ko:`세 매장 · 베이징`, fr:`Trois maisons · Pékin`, de:`Drei Häuser · Peking`, es:`Tres casas · Pekín`, ru:`Три дома · Пекин` },
  'h.map.label': { zh:`第四章 — 门店`, ja:`第四章 — 店舗`, ko:`제4장 — 매장`, fr:`Chapitre 04 — Les maisons`, de:`Kapitel 04 — Die Häuser`, es:`Capítulo 04 — Las casas`, ru:`Глава 04 — Дома` },
  'h.map.title': { zh:`一个名号，<br>三处<em>餐桌</em>`, ja:`一つの名に<br>三つの<em>食卓</em>`, ko:`하나의 이름,<br>세 곳의 <em>식탁</em>`, fr:`Un seul nom,<br>trois <em>tables</em>`, de:`Ein Name,<br>drei <em>Tische</em>`, es:`Un nombre,<br>tres <em>mesas</em>`, ru:`Одно имя,<br>три <em>стола</em>` },

  // ── location cards (en included: the SVG map markers read these via t()) ──
  'loc.1.name': { en:`Qianmen`, zh:`前门店`, ja:`前門店`, ko:`첸먼점`, fr:`Qianmen`, de:`Qianmen`, es:`Qianmen`, ru:`Цяньмэнь` },
  'loc.1.desc': { en:`38 Qianmen St, Since 1738`, zh:`前门大街 38 号 · 始于 1738`, ja:`前門大街 38 号 · 創業 1738`, ko:`첸먼다제 38호 · 1738년`, fr:`38 rue Qianmen · Depuis 1738`, de:`Qianmen-Str. 38 · Seit 1738`, es:`Calle Qianmen 38 · Desde 1738`, ru:`ул. Цяньмэнь, 38 · с 1738` },
  'loc.2.name': { en:`Yongdingmen`, zh:`永定门店`, ja:`永定門店`, ko:`융딩먼점`, fr:`Yongdingmen`, de:`Yongdingmen`, es:`Yongdingmen`, ru:`Юндинмэнь` },
  'loc.2.desc': { en:`Yongdingmen Inner East St`, zh:`永定门内东街`, ja:`永定門内東街`, ko:`융딩먼 내 동街`, fr:`Rue Est intérieure de Yongdingmen`, de:`Yongdingmen Innere Oststr.`, es:`Calle Este interior de Yongdingmen`, ru:`Юндинмэнь, Внутр. Восточная ул.` },
  'loc.3.name': { en:`Fangzhuang`, zh:`方庄店`, ja:`方荘店`, ko:`팡좡점`, fr:`Fangzhuang`, de:`Fangzhuang`, es:`Fangzhuang`, ru:`Фанчжуан` },
  'loc.3.desc': { en:`Fangzhuang, Pufang Rd`, zh:`方庄 · 蒲芳路`, ja:`方荘 · 蒲芳路`, ko:`팡좡 · 푸팡로`, fr:`Fangzhuang · route Pufang`, de:`Fangzhuang · Pufang-Str.`, es:`Fangzhuang · carretera Pufang`, ru:`Фанчжуан · ул. Пуфан` },

  // ── home · visit / footer ──
  'h.visit.idx':   { zh:`05 / 到访`, ja:`05 / 来店`, ko:`05 / 방문`, fr:`05 / La visite`, de:`05 / Der Besuch`, es:`05 / La visita`, ru:`05 / Визит` },
  'h.visit.tag':   { zh:`前门 · 北京`, ja:`前門 · 北京`, ko:`첸먼 · 베이징`, fr:`Qianmen · Pékin`, de:`Qianmen · Peking`, es:`Qianmen · Pekín`, ru:`Цяньмэнь · Пекин` },
  'h.visit.brand': { zh:`都一处 —<br>京城<br><span style="color:var(--accent);">别无二处。</span>`, ja:`都一处 —<br>ただ<br><span style="color:var(--accent);">一つの場所。</span>`, ko:`都一处 —<br>오직<br><span style="color:var(--accent);">이곳뿐.</span>`, fr:`都一处 —<br>le lieu<br><span style="color:var(--accent);">unique.</span>`, de:`都一处 —<br>der einzige<br><span style="color:var(--accent);">Ort.</span>`, es:`都一处 —<br>el único<br><span style="color:var(--accent);">lugar.</span>`, ru:`都一处 —<br>единственное<br><span style="color:var(--accent);">место.</span>` },
  'h.visit.col1':  { zh:`到访`, ja:`来店`, ko:`방문`, fr:`Visite`, de:`Besuch`, es:`Visita`, ru:`Визит` },
  'h.visit.col2':  { zh:`目录`, ja:`目次`, ko:`목차`, fr:`Index`, de:`Index`, es:`Índice`, ru:`Разделы` },
  'h.visit.addr1': { zh:`前门大街 38 号`, ja:`前門大街 38 号`, ko:`첸먼다제 38호`, fr:`38 rue Qianmen`, de:`Qianmen-Straße 38`, es:`Calle Qianmen, 38`, ru:`ул. Цяньмэнь, 38` },
  'h.visit.addr2': { zh:`北京市东城区`, ja:`北京市東城区`, ko:`베이징 둥청구`, fr:`Dongcheng, Pékin`, de:`Dongcheng, Peking`, es:`Dongcheng, Pekín`, ru:`Дунчэн, Пекин` },
  'h.visit.copy':  { zh:`都一处烧卖馆 · 版权所有`, ja:`都一处 焼売館 · 版権所有`, ko:`都一处 사오마이관 · 판권 소유`, fr:`都一处 Shaomai · Tous droits réservés`, de:`都一处 Shaomai · Alle Rechte vorbehalten`, es:`都一处 Shaomai · Todos los derechos reservados`, ru:`都一处 Шаомай · Все права защищены` },

  // ── origin (about) ──
  'o.idx':   { zh:`起源`, ja:`起源`, ko:`기원`, fr:`Origine`, de:`Ursprung`, es:`Origen`, ru:`Истоки` },
  'o.tag':   { zh:`乾隆 · 1752`, ja:`乾隆 · 1752`, ko:`건륭 · 1752`, fr:`Qianlong · 1752`, de:`Qianlong · 1752`, es:`Qianlong · 1752`, ru:`Цяньлун · 1752` },
  'o.imgcap':{ zh:`前门旧影`, ja:`前門の古写真`, ko:`첸먼 옛 모습`, fr:`Qianmen autrefois`, de:`Qianmen einst`, es:`Qianmen antaño`, ru:`Старый Цяньмэнь` },
  'o.label': { zh:`创始 · 1738 年除夕`, ja:`創業 · 1738年 大晦日`, ko:`창업 · 1738년 섣달 그믐`, fr:`La fondation · veille du Nouvel An 1738`, de:`Die Gründung · Silvester 1738`, es:`La fundación · víspera de Año Nuevo de 1738`, ru:`Основание · канун Нового года 1738` },
  'o.title': { zh:`皇帝御赐<br>之<em>名</em>`, ja:`皇帝が授けし<br>その<em>名</em>`, ko:`황제가 내린<br><em>이름</em>`, fr:`Un nom donné<br>par un <em>Empereur</em>`, de:`Ein Name, verliehen<br>von einem <em>Kaiser</em>`, es:`Un nombre dado<br>por un <em>Emperador</em>`, ru:`Имя, дарованное<br><em>императором</em>` },
  'o.body':  { zh:`北京城家家闭户，抵御除夕的严寒。唯有一家例外——前门一间简朴小馆，一盏孤灯仍在黑暗中燃烧。`, ja:`大晦日の厳しい寒さに、北京の店はみな扉を閉ざしていた。ただ一軒をのぞいて——前門の質素な小店、その一灯だけが闇の中で燃え続けていた。`, ko:`섣달 그믐의 추위에 베이징의 모든 가게가 문을 닫았다. 단 한 곳만은 예외였다 — 첸먼의 소박한 작은 가게, 그 등불 하나가 어둠 속에서 여전히 타고 있었다.`, fr:`Toutes les boutiques de Pékin s'étaient closes contre le froid mordant du Nouvel An. Toutes sauf une — une humble taverne de Qianmen, dont l'unique lanterne brûlait encore dans la nuit.`, de:`Ganz Peking hatte gegen die beißende Silvesterkälte die Läden geschlossen. Bis auf einen — eine bescheidene kleine Schänke in Qianmen, deren einzige Laterne noch im Dunkeln brannte.`, es:`Todas las tiendas de Pekín habían cerrado contra el frío cortante de Año Nuevo. Todas menos una — una humilde taberna de Qianmen, cuyo único farol aún ardía en la oscuridad.`, ru:`Весь Пекин запер двери от лютого новогоднего холода. Кроме одной — скромной харчевни в Цяньмэне, чей одинокий фонарь всё ещё горел во тьме.` },
  'o.cta1':  { zh:`进入时间线 →`, ja:`年表へ →`, ko:`연대기로 →`, fr:`Vers la chronologie →`, de:`Zur Zeitleiste →`, es:`A la cronología →`, ru:`К хронике →` },
  // origin · the founder (new chapter)
  'o.founder.idx':   { zh:`创始人`, ja:`創業者`, ko:`창업자`, fr:`Le fondateur`, de:`Der Gründer`, es:`El fundador`, ru:`Основатель` },
  'o.founder.tag':   { zh:`1738 · 鲜鱼口`, ja:`1738 · 鮮魚口`, ko:`1738 · 셴위커우`, fr:`1738 · Xianyukou`, de:`1738 · Xianyukou`, es:`1738 · Xianyukou`, ru:`1738 · Сяньюйкоу` },
  'o.founder.label': { zh:`自山西，骑驴而来`, ja:`山西から、ロバに乗って`, ko:`산시에서, 나귀를 타고`, fr:`Du Shanxi, à dos d'âne`, de:`Aus Shanxi, auf einem Esel`, es:`Desde Shanxi, en burro`, ru:`Из Шаньси, на осле` },
  'o.founder.title': { zh:`一间酒铺，<br>一个<em>名号</em>未至`, ja:`一軒の酒舗、<br>まだ見ぬ<em>名</em>`, ko:`한 칸 술집,<br>아직 오지 않은 <em>이름</em>`, fr:`Une taverne,<br>un <em>nom</em> à venir`, de:`Eine Schenke,<br>ein <em>Name</em>, der kommen wird`, es:`Una taberna,<br>un <em>nombre</em> por llegar`, ru:`Кабачок<br>и <em>имя</em>, что ещё впереди` },
  'o.founder.body':  { zh:`乾隆三年，王瑞福自山西老家骑着毛驴东行入京，在前门外鲜鱼口开起一间简朴的"王记酒铺"。彼时无人料到——十余年后，一位皇帝会亲手为它题名。`, ja:`乾隆三年、王瑞福は山西の故郷からロバに乗って都へ上り、前門外・鮮魚口に質素な「王記酒舗」を開いた。その十数年後、一人の皇帝が自らこの店に名を授けることになるとは、誰も知らなかった。`, ko:`건륭 3년, 왕루이푸는 산시 고향에서 나귀를 타고 도성으로 올라와 첸먼 밖 셴위커우에 소박한 '왕기주포'를 열었다. 십수 년 뒤 한 황제가 친히 이 가게에 이름을 내릴 줄은 아무도 몰랐다.`, fr:`En 1738, Wang Ruifu quitte son Shanxi natal et gagne la capitale à dos d'âne ; près de la porte de Qianmen, à Xianyukou, il ouvre une humble taverne, « Wang Ji ». Nul ne se doute alors qu'une dizaine d'années plus tard, un empereur lui donnera son nom de sa propre main.`, de:`1738 reitet Wang Ruifu aus seiner Heimat Shanxi auf einem Esel in die Hauptstadt und eröffnet bei Xianyukou, vor dem Qianmen-Tor, die bescheidene Schenke „Wang Ji". Niemand ahnt, dass gut zehn Jahre später ein Kaiser ihr eigenhändig einen Namen geben wird.`, es:`En 1738, Wang Ruifu deja su Shanxi natal y llega a la capital en burro; junto a la puerta de Qianmen, en Xianyukou, abre una humilde taberna, «Wang Ji». Nadie imagina entonces que, una década después, un emperador le dará nombre de su puño y letra.`, ru:`В 1738 году Ван Жуйфу выезжает из родной Шаньси в столицу на осле и у ворот Цяньмэнь, в Сяньюйкоу, открывает скромный кабачок «Ван Цзи». Никто и не подозревает, что лет через десять сам император своей рукой даст ему имя.` },

  'o.legend.idx':   { zh:`传奇`, ja:`伝説`, ko:`전설`, fr:`La légende`, de:`Die Legende`, es:`La leyenda`, ru:`Легенда` },
  'o.legend.tag':   { zh:`紫禁城`, ja:`紫禁城`, ko:`자금성`, fr:`La Cité interdite`, de:`Die Verbotene Stadt`, es:`La Ciudad Prohibida`, ru:`Запретный город` },
  'o.legend.label': { zh:`旅人`, ja:`旅人`, ko:`나그네`, fr:`Le voyageur`, de:`Der Reisende`, es:`El viajero`, ru:`Путник` },
  'o.legend.title': { zh:`那正是乾隆，<br><em>微服</em>而行`, ja:`それは乾隆帝、<br><em>お忍び</em>の旅`, ko:`그가 바로 건륭제,<br><em>미복</em> 차림이었다`, fr:`C'était Qianlong,<br>voyageant <em>incognito</em>`, de:`Es war Qianlong,<br><em>inkognito</em> unterwegs`, es:`Era Qianlong,<br>viajando de <em>incógnito</em>`, ru:`Это был Цяньлун,<br><em>инкогнито</em> в пути` },
  'o.legend.body':  { zh:`在那静谧的节日之夜，他为这份温暖与呈上的烧卖所深深打动，宣告此乃京城独一无二之处——自此名垂至今。`, ja:`その静かな祝祭の夜、供された焼売とその温もりに深く心を動かされ、帝はここを都にただ一つの場所と宣した——以来、その名は今に至る。`, ko:`그 고요한 명절 밤, 차려진 사오마이와 그 온기에 깊이 감동한 황제는 이곳을 도성에 둘도 없는 곳이라 선언했다 — 그 이름은 오늘까지 이어진다.`, fr:`En cette nuit de fête silencieuse, touché par la chaleur du lieu et les raviolis qu'on lui servit, l'Empereur le déclara le seul endroit de son espèce dans la capitale — et il l'est resté depuis.`, de:`In jener stillen Festnacht, gerührt von der Wärme und den ihm gereichten Teigtaschen, erklärte der Kaiser es zum einzigen Ort seiner Art in der Hauptstadt — und so ist es geblieben.`, es:`En aquella silenciosa noche de fiesta, conmovido por la calidez y los dumplings que le sirvieron, el Emperador lo declaró el único lugar de su clase en la capital — y así ha permanecido.`, ru:`В ту тихую праздничную ночь, тронутый теплом и поданными пельменями, император провозгласил его единственным местом своего рода в столице — и таким оно осталось.` },
  'o.cta2':  { zh:`探寻工艺 →`, ja:`技を見る →`, ko:`기예를 보다 →`, fr:`Voir le savoir-faire →`, de:`Zum Handwerk →`, es:`Ver el oficio →`, ru:`К ремеслу →` },

  // ── legacy ──
  'l.idx':   { zh:`传承`, ja:`伝承`, ko:`전통`, fr:`Héritage`, de:`Erbe`, es:`Legado`, ru:`Наследие` },
  'l.tag':   { zh:`{YEARS} 年`, ja:`{YEARS} 年`, ko:`{YEARS}년`, fr:`{YEARS} ans`, de:`{YEARS} Jahre`, es:`{YEARS} años`, ru:`{YEARS} лет` },
  'l.label': { zh:`卓越的时间线`, ja:`卓越の年表`, ko:`탁월함의 연대기`, fr:`La chronologie de l'excellence`, de:`Die Zeitleiste der Vortrefflichkeit`, es:`La cronología de la excelencia`, ru:`Хроника совершенства` },
  'l.title': { zh:`三百年，<br>一<em>味</em>`, ja:`三世紀、<br>一つの<em>味</em>`, ko:`세 세기,<br>하나의 <em>맛</em>`, fr:`Trois siècles,<br>une seule <em>recette</em>`, de:`Drei Jahrhunderte,<br>ein <em>Rezept</em>`, es:`Tres siglos,<br>una <em>receta</em>`, ru:`Три века,<br>один <em>рецепт</em>` },
  'l.y1738': { zh:`王瑞福自山西骑驴入京，在前门鲜鱼口开起"王记酒铺"。`, ja:`王瑞福が山西からロバに乗って上京し、前門・鮮魚口に「王記酒舗」を開く。`, ko:`왕루이푸가 산시에서 나귀를 타고 상경해 첸먼 셴위커우에 '왕기주포'를 연다.`, fr:`Wang Ruifu arrive du Shanxi à dos d'âne et ouvre la taverne « Wang Ji » à Xianyukou, près de Qianmen.`, de:`Wang Ruifu reitet aus Shanxi auf einem Esel nach Peking und eröffnet die Schenke „Wang Ji" in Xianyukou bei Qianmen.`, es:`Wang Ruifu llega de Shanxi en burro y abre la taberna «Wang Ji» en Xianyukou, junto a Qianmen.`, ru:`Ван Жуйфу приезжает из Шаньси на осле и открывает кабачок «Ван Цзи» в Сяньюйкоу у Цяньмэня.` },
  'l.y1752': { zh:`乾隆微服至此，赞"京都只此一处"，亲题"都一处"匾额相赐。`, ja:`乾隆帝がお忍びで訪れ、「都にただ一処」と称え、自ら「都一处」の扁額を授ける。`, ko:`건륭제가 미복으로 찾아 "도성에 오직 이곳뿐"이라 칭하며 친필 '都一处' 편액을 내린다.`, fr:`Qianlong, incognito, le proclame « le seul endroit de la capitale » et lui offre un panneau de sa main : 都一处.`, de:`Qianlong preist es inkognito als „den einzigen Ort der Hauptstadt" und schenkt ihm eine eigenhändige Tafel: 都一处.`, es:`Qianlong, de incógnito, lo proclama «el único lugar de la capital» y le regala una placa de su puño: 都一处.`, ru:`Цяньлун, инкогнито, называет его «единственным местом в столице» и дарует табличку своей рукой: 都一处.` },
  'l.y1956': { zh:`公私合营，自鲜鱼口南迁至北侧宽敞新址，重张迎客。`, ja:`公私合営により、鮮魚口の南からより広い北側の新店舗へ移り、再び店を開く。`, ko:`공사합영으로 셴위커우 남쪽에서 더 넓은 북쪽 새 자리로 옮겨 다시 문을 연다.`, fr:`Sous le partenariat public-privé, l'enseigne s'installe dans des locaux plus vastes au nord de Xianyukou.`, de:`Im Zuge der öffentlich-privaten Partnerschaft zieht das Haus in größere Räume nördlich von Xianyukou.`, es:`Con la sociedad mixta, la casa se traslada a un local más amplio al norte de Xianyukou.`, ru:`В рамках государственно-частного партнёрства заведение переезжает в более просторное помещение к северу от Сяньюйкоу.` },
  'l.y2008': { zh:`都一处烧麦制作技艺，列入国家级非物质文化遗产。`, ja:`都一处の焼売製作技術が、国家級無形文化遺産に登録される。`, ko:`두이추 사오마이 제작 기예가 국가급 무형문화유산으로 등재된다.`, fr:`L'art du shaomai de Duyichu est inscrit au patrimoine culturel immatériel national.`, de:`Die Shaomai-Kunst von Duyichu wird ins nationale immaterielle Kulturerbe aufgenommen.`, es:`El arte del shaomai de Duyichu se inscribe en el patrimonio cultural inmaterial nacional.`, ru:`Искусство шаомай Дуйичу вносится в национальное нематериальное культурное наследие.` },
  // ── heritage story (heritage.html) · en is the page markup; zh supplied, other langs fall back to en ──
  'hz.intro':       { zh:`近三百年前，前门外的一条巷子里，开了一家无名的小酒铺。某年除夕，一位皇帝赐了它一个名字，还有一方亲笔匾额——一屉烧麦，就此成了"京城只此一处"。` },
  'hz.scrollcue':   { zh:`读这段故事` },
  'hz.c1.kicker':   { zh:`第一章 · 鲜鱼口` },
  'hz.c1.title':    { zh:`鲜鱼口的一盏灯` },
  'hz.c1.body':     { zh:`乾隆三年，山西人王瑞福南下入京，在前门鲜鱼口的巷子里开了一家小酒铺。铺子小得连块像样的招牌都没有——只有自酿的烧酒、几样冷盘，和一盏比街坊亮得更晚的灯。` },
  'hz.c1.cap':      { zh:`王瑞福的小酒铺，鲜鱼口巷——插画绘制中。` },
  'hz.c1.cap2':     { zh:`王记酒铺——王家的酒铺，门前一只葫芦，便是招幌。` },
  'hz.slot.tag':    { zh:`插画` },
  'hz.c2.kicker':   { zh:`第二章 · 乾隆十七年 · 除夕` },
  'hz.c2.title':    { zh:`京城只此一处` },
  'hz.c2.body':     { zh:`十四个寒冬之后，除夕之夜，全城为过年闭门歇业。一位微服返宫的客人，见巷中唯有一处门前灯火未熄，便进门讨杯热酒。宾主尽欢，客人问起字号，铺子竟无名。客人笑道："这样的夜里，偌大京城，也只此一处了。"——那位客人，正是乾隆皇帝。不久，宫中送来一方御笔匾额，三字亲题：都一处。` },
  'hz.c2.plaqueCap':{ zh:`都一处——"京城只此一处"，乾隆皇帝御笔亲题，1752年。` },
  'hz.c3.kicker':   { zh:`第三章 · 一门手艺` },
  'hz.c3.title':    { zh:`二十四道褶` },
  'hz.c3.body':     { zh:`御匾许下的名声，灶上以手艺守住。都一处的烧麦全凭手工：以走槌把皮儿擀出荷叶般的花边，再于顶端攒起二十四道褶——相传一褶对应一个节气——顶口不封，如石榴初绽。馅料随时令而变，褶数却始终如一。` },
  'hz.c3.lede':     { zh:`御匾许下的名声，灶上以手艺守住——每一枚烧麦，仍全凭手工，分毫不差：` },
  'hz.d.pleats':    { zh:`二十四道褶，攒于顶端` },
  'hz.d.mouth':     { zh:`顶口不封——如石榴初绽` },
  'hz.d.edge':      { zh:`荷叶花边，走槌擀就` },
  'hz.d.filling':   { zh:`馅料应季而变` },
  'hz.d.note':      { zh:`——一褶，对应一年里的一个节气。` },
  // ── shaomai.html · "The Shaomai" 3D showcase page ──
  'sm.eyebrow':   { en:`National Intangible Cultural Heritage`, zh:`国家级非物质文化遗产`, ja:`国家級無形文化遺産`, ko:`국가급 무형문화유산`, fr:`Patrimoine culturel immatériel national`, de:`Nationales immaterielles Kulturerbe`, es:`Patrimonio Cultural Inmaterial Nacional`, ru:`Национальное нематериальное культурное наследие` },
  'sm.title':     { en:`The Shaomai`, zh:`烧麦`, ja:`焼売`, ko:`사오마이`, fr:`Le Shaomai`, de:`Das Shaomai`, es:`El Shaomai`, ru:`Шаомай` },
  'sm.lede':      { en:`Each dumpling has 24 pleats, all folded by hand.`, zh:`一枚烧麦，全凭手工收成二十四褶——一方御匾，正为它而题。`, ja:`ひとつの焼売、手で二十四のひだに——御額を賜った一品。`, ko:`손으로 스물네 겹을 빚은 사오마이 하나——황제의 편액이 걸린 그 음식.`, fr:`Une bouchée pliée vingt-quatre fois à la main — le plat qui valut à la maison la plaque d'un empereur.`, de:`Ein Teigtäschchen, von Hand in vierundzwanzig Falten gelegt — das Gericht, für das ein Kaiser seine Tafel schenkte.`, es:`Un bocado plegado veinticuatro veces a mano — el plato con el que se ganó la placa de un emperador.`, ru:`Один пельмень, собранный вручную в двадцать четыре складки, — блюдо, за которое дому пожаловали императорскую доску.` },
  'sm.hint':      { en:`Drag to turn, scroll to read`, zh:`拖动旋转 · 向下阅读`, ja:`ドラッグで回転 · スクロールで読む`, ko:`드래그하여 돌리기 · 스크롤하여 읽기`, fr:`Faites tourner · défilez pour lire`, de:`Ziehen zum Drehen · scrollen zum Lesen`, es:`Arrastra para girar · desplázate para leer`, ru:`Тяните, чтобы повернуть · листайте, чтобы читать` },
  'sm.read.title':{ en:`Read the shape`, zh:`读懂这枚烧麦`, ja:`かたちを読む`, ko:`형태를 읽다`, fr:`Lire la forme`, de:`Die Form lesen`, es:`Leer la forma`, ru:`Прочитать форму` },
  'sm.cta.kick':  { en:`From the model to the table`, zh:`从模型到餐桌`, ja:`模型から食卓へ`, ko:`모형에서 식탁으로`, fr:`Du modèle à la table`, de:`Vom Modell auf den Tisch`, es:`Del modelo a la mesa`, ru:`От модели — к столу` },
  'sm.cta.title': { en:`Six fillings. 24 folds each.`, zh:`六种馅料，每枚二十四褶。`, ja:`六種の餡。いずれも二十四のひだ。`, ko:`여섯 가지 소, 저마다 스물네 겹.`, fr:`Six garnitures. Vingt-quatre plis chacune.`, de:`Sechs Füllungen. Je vierundzwanzig Falten.`, es:`Seis rellenos. Veinticuatro pliegues cada uno.`, ru:`Шесть начинок. По двадцать четыре складки в каждой.` },
  'sm.cta.menu':  { en:`See the six fillings`, zh:`查看六种馅料`, ja:`六種の餡を見る`, ko:`여섯 가지 소 보기`, fr:`Voir les six garnitures`, de:`Die sechs Füllungen ansehen`, es:`Ver los seis rellenos`, ru:`Посмотреть шесть начинок` },
  'sm.nav':       { en:`The Shaomai, 3D`, zh:`烧麦 · 三维`, ja:`焼売 · 3D`, ko:`사오마이 · 3D`, fr:`Le Shaomai · 3D`, de:`Das Shaomai · 3D`, es:`El Shaomai · 3D`, ru:`Шаомай · 3D` },
  'sm.enter':     { en:`Turn one in 3D`, zh:`在三维中转动一枚 →`, ja:`3D で回してみる →`, ko:`3D로 돌려 보기 →`, fr:`En tourner un en 3D →`, de:`Eines in 3D drehen →`, es:`Gíralo en 3D →`, ru:`Повернуть в 3D →` },
  'sm.cta.story': { en:`Read the full story`, zh:`阅读完整故事 →`, ja:`物語を読む →`, ko:`전체 이야기 읽기 →`, fr:`Lire toute l'histoire →`, de:`Die ganze Geschichte →`, es:`Leer la historia completa →`, ru:`Прочитать всю историю →` },
  'hz.c4.kicker':   { zh:`第四章 · 活着的传统` },
  'hz.c4.title':    { zh:`薪火相传` },
  'hz.c4.body':     { zh:`王朝倾覆，民国来去，这家小酒铺却成了老字号。1956年公私合营，迁入街北更宽敞的店面；2008年，烧麦制作技艺列入国家级非物质文化遗产。今天，在便宜坊集团旗下，师傅们依旧把每一只烧麦捏足二十四道褶——就在前门那条老街上，当年那盏灯曾亮过午夜的地方。` },
  'hz.close':       { zh:`依然只此一处——前门，自 1738 年。` },

  // ── EXPANDED HERITAGE STORY (2026-08-16): ~20 scene-bands across six chapters.
  //    English lives in heritage.html markup; these are the zh renderings (other langs
  //    fall back to the English markup, matching the site's en·zh convention). The big
  //    Chinese chapter-names show in every language straight from the markup. ──
  'hz.act1.en':      { zh:`前门的一家小酒铺` },
  'hz.act2.en':      { zh:`皇帝的那一夜` },
  'hz.act2.yr':      { zh:`乾隆十七年 · 除夕` },
  'hz.act3.en':      { zh:`藏着宝贝的铺子` },
  'hz.act4.en':      { zh:`招牌` },
  'hz.act4.yr':      { zh:`同治年间 · 1862–1874` },
  'hz.act5.en':      { zh:`字号长存` },
  'hz.act6.en':      { zh:`活着的传统` },

  'hz.road.kicker':  { zh:`第一章 · 1738` },
  'hz.road.title':   { zh:`山西来的客人` },
  'hz.road.body':    { zh:`乾隆三年，一个叫王瑞福的山西人离开家乡的山峦，南下进京。凭着同乡会馆的照应，他在前门外支起一间小小的酒铺——一家老字号就此起步，日后竟比那即将为它命名的王朝，还要长久。` },
  'hz.road.cap':     { zh:`王瑞福 · 山西人，创号于 1738 年。` },

  'hz.c1.body2':     { zh:`铺子开在前门大街路东、鲜鱼口南。起初是一座芦席棚，不久便有了自家的门面招牌——王记酒铺——卖自酿的烧酒、芝麻烧饼和几样冷盘。那盏灯，总比街坊亮得更晚。` },

  'hz.gourd.kicker': { zh:`第一章 · 幌子` },
  'hz.gourd.title':  { zh:`醉葫芦` },
  'hz.gourd.body':   { zh:`铺子没有一块像样的招牌。过往的人只认得门前那只酒葫芦，便亲昵地唤它"醉葫芦"。整整十四年，它不过是热闹巷口的又一家小店——好酒、热络，还有一盏比谁都亮得更久的灯。` },
  'hz.gourd.cap':    { zh:`酒葫芦 · 一只葫芦，权当了字号。` },

  'hz.firstdoor.kicker': { zh:`第一章 · 1742` },
  'hz.firstdoor.title':  { zh:`有了自家的门面` },
  'hz.firstdoor.body':   { zh:`到乾隆七年，生意稳当，席棚换成了一座带门面的小楼——有正经的门，楼上还有一间屋子。那盏灯，依旧亮到深夜。可在过往人眼里，它仍是一家没有名字的铺子。` },
  'hz.firstdoor.cap':    { zh:`1742 年 · 有了自家门面——却仍无字号。` },

  'hz.shut.kicker':  { zh:`第二章 · 乾隆十七年 · 除夕` },
  'hz.shut.title':   { zh:`满城闭户` },
  'hz.shut.body':    { zh:`一年的最后一夜，全城为过年闭门歇业。门闩上了，窗板合了，长街只剩风雪。距王瑞福点亮头一盏灯，已过了十四个寒冬。巷子里家家熄了灯——只有一处例外。` },
  'hz.shut.cap':     { zh:`除夕 · 京城闭户，一片寂静。` },

  'hz.lamp.kicker':  { zh:`第二章 · 唯一的灯火` },
  'hz.lamp.title':   { zh:`唯有一灯未熄` },
  'hz.lamp.body':    { zh:`前门旁的巷子里，只有一扇门还透着暖光。那一夜，一位客人微服返宫——又冷又饿，家家却都闭了门。他望见那点灯火，便循光而去。` },
  'hz.lamp.cap':     { zh:`偌大京城，唯一还开着的门。` },

  'hz.thr.kicker':   { zh:`第二章 · 进门避寒` },
  'hz.thr.title':    { zh:`三人踏雪而入` },
  'hz.thr.body':     { zh:`三个人踏着积雪的台阶，进门讨杯热酒、暖一暖身子。掌柜有什么斟什么，并不多问这几位晚来的客人——像任何一个冬夜那样。他要到后来，才知道谁曾坐在自己的桌前。` },
  'hz.thr.cap':      { zh:`有暖，有酒，不多问一句。` },

  'hz.name.kicker':  { zh:`第二章 · 赐名` },
  'hz.name.title':   { zh:`"只此一处"` },
  'hz.name.body':    { zh:`宾主尽欢，为首的客人问起字号。掌柜答道，小本买卖，没有名字。客人便说："这样的夜里，偌大京城，还开着门的，也只你们这一处了。"——世代相传，那位客人，正是乾隆皇帝。` },
  'hz.name.cap':     { zh:`都一处 · "京城只此一处"。` },

  'hz.arr.kicker':   { zh:`第二章 · 御赐` },
  'hz.arr.title':    { zh:`宫里送来的匾` },
  'hz.arr.body':     { zh:`相传，年关刚过，宫中官差便沿巷而来，抬着一方裹着黄绸的匾额。匾上是御笔亲题的三个字——都一处。这家无名的小酒铺，得了一位皇帝亲赐的名号。` },
  'hz.arr.cap':      { zh:`御笔亲题 · 三字皆出自皇帝之手。` },

  'hz.plq.kicker':   { zh:`都一处` },
  'hz.plq.title':    { zh:`只此一处` },
  'hz.plq.body':     { zh:`匾额高悬门上，一夜之间让这家小酒铺名动京城。此后近三百年，它一直是这家铺子的名字——也是它的一句承诺。` },
  'hz.plq.cap':      { zh:`御匾，1752 年——至今仍是这家的字号。` },

  'hz.dragon.kicker':{ zh:`第三章 · 镇店之宝` },
  'hz.dragon.title': { zh:`土龙` },
  'hz.dragon.body':  { zh:`王瑞福珍视这位贵客。他用黄绸罩起皇帝坐过的那把椅子，又不许人打扫皇帝走过的那段路。年深日久，尘土积成一道低低的土埂——人称"土龙"。旧时京城的游记，把它记作一处景致。` },
  'hz.dragon.cap':   { zh:`土龙 · "在柜前，长三丈，背如剑脊。"——《都门纪略》` },

  'hz.renown.kicker':{ zh:`第三章 · 声名` },
  'hz.renown.title': { zh:`名震京城` },
  'hz.renown.body':  { zh:`有了御匾高悬，铺子的运道就此打开。南来北往的文人把它写进京城见闻；它的酒、它的热络，招来如织的客——当年席棚立着的地方，如今门庭若市。京城"只此一处"，自己也成了京城的一处景。` },
  'hz.renown.cap':   { zh:`从无名小摊，到名满京城的字号。` },

  'hz.food.kicker':  { zh:`第四章 · 同治年间` },
  'hz.food.title':   { zh:`烧麦馆` },
  'hz.food.body':    { zh:`同治年间，灶上的花样多了起来：数十种炒菜、酥脆的炸三角，尤其是那顶端开口的蒸食——烧麦，日后成了这家的招牌。全凭手捏，现点现蒸，让都一处第二次名声大噪——这一回，靠的是这张桌，而非那方匾。` },
  'hz.food.cap':     { zh:`同治年间 · 烧麦与炸三角入了菜单——也成了它的招牌。` },

  'hz.rep.kicker':   { zh:`第五章 · 民国` },
  'hz.rep.title':    { zh:`世道艰难，味道不改` },
  'hz.rep.body':     { zh:`1912 年王朝倾覆，民国带来了艰难无定的几十年。铺子却撑了过来。账上紧的时候，伙计们宁可对不住账本，也不肯亏了这口吃食——馅儿只多搁肉，不少放——烧麦仍旧一如往昔。老北京记着它的马莲肉，记着它的晾肉。` },
  'hz.rep.cap':      { zh:`世道再难，那口馅儿从没缩过水。` },

  'hz.endure.kicker':{ zh:`第五章 · 新的时代` },
  'hz.endure.title': { zh:`字号长存` },
  'hz.endure.body':  { zh:`1949 年后，铺子成了公私合营的字号；常来吃饭的郭沫若，为它题了一方新匾。1964 年，它迁至前门大街新址。老字号曾一度被搁下——1981 年，"都一处"三个字，重新挂回了门楣之上。` },
  'hz.endure.cap':   { zh:`公私合营 · 郭沫若题匾 · 1964 迁前门大街 · 1981 复名。` },

  'hz.craft.kicker': { zh:`第六章 · 一门手艺` },

  'hz.seasons.kicker':{ zh:`第六章 · 二十四节气` },
  'hz.seasons.title': { zh:`一褶，对应一个节气` },
  'hz.seasons.pleats':{ zh:`每一枚烧麦，顶端都攒着二十四道褶——相传，一褶对应一年里的一个节气。褶数从不更改，变的只是随时令流转的馅料。` },
  'hz.seasons.pin':   { zh:`那圈荷叶般的薄边，是用走槌擀出来的——这把多头的擀杖，别家厨房里再寻不见。从一把面到一屉蒸食，中间隔着十六道工序，道道皆是手工。` },

  'hz.master.kicker':{ zh:`第六章 · 第八代` },
  'hz.master.title': { zh:`手上的传承` },
  'hz.master.body':  { zh:`手艺，师徒相传。如今，吴华侠——都一处烧麦制作技艺的第八代传人、全国劳动模范、全国人大代表——仍旧把每一张皮擀出二十四道褶。她曾荣获中国面点<b>金鼎奖</b>；2008 年，她所承续的这门技艺，列入了国家级非物质文化遗产名录。` },
  'hz.master.cap':   { zh:`吴华侠 · 第八代传承人 · 全国人大代表 · 国家级非遗，2008 年。` },
  // ── the 吴华侠 profile page (master.html); en lives in the markup, zh here ──
  'ms.eyebrow':      { zh:`第八代传承人 · 手上的传承` },
  'ms.role':         { zh:`都一处烧麦制作技艺的守护者——二十四道褶背后的一双手。` },
  'ms.lede':         { zh:`一门守了近三百年的手艺，守住它的不是一座房子，而是一双手——而每一代，这双手都属于一个人。` },
  'ms.body1':        { zh:`今天，这双手属于<b>吴华侠</b>。作为都一处烧麦的<b>第八代传承人</b>，她每天清晨仍旧烫面开皮、以走槌擀出荷叶边，再把它捏出<b>二十四道褶</b>——一褶应一个节气——这正是自 1738 年以来，一枚都一处烧麦的定式。1752 年除夕乾隆所尝的那一口，与她今日所捏的，褶褶相同。` },
  'ms.body2':        { zh:`因这门手艺的传续，她当选<b>全国人大代表</b>、获评全国劳动模范，并曾荣获中国面点<b>金鼎奖</b>。2008 年，她所承续的技艺列入国家级<b>非物质文化遗产</b>名录——一纸配方，成了一国的传承，交在她的手上。` },
  'ms.body3':        { zh:`她只用一种方式把它教下去：师徒相传，手把着手，就在前门老店的案前——好让这双手放下的那天，另一双手早已把二十四道褶记在了心里。` },
  'ms.honors.h':     { zh:`荣誉` },
  'ms.f1':           { zh:`都一处烧麦技艺 第八代传承人` },
  'ms.f2':           { zh:`全国人民代表大会代表` },
  'ms.f3':           { zh:`中国面点 金鼎奖` },
  'ms.f4':           { zh:`国家级非物质文化遗产` },
  'ms.cta.process':  { zh:`看她如何做 →` },
  'ms.cta.shaomai':  { zh:`三维中翻看一枚烧麦 →` },
  'ms.cta.heritage': { zh:`完整的故事，自 1738 →` },
  'pr.master.role':  { zh:`都一处烧麦制作技艺第八代传承人——全国人大代表、全国劳动模范，曾荣获中国面点金鼎奖。`, ja:`都一処焼売づくりの技、第八代継承者——全国人民代表大会代表、全国模範労働者であり、中国点心「金鼎賞」受賞者。`, ko:`두이추 사오마이 제조 기예 제8대 전승자——전국인민대표대회 대표이자 전국 노동 모범이며, 중국 면점 '금정상' 수상자.`, fr:`Gardienne de huitième génération de l'art du shaomai de 都一处 — députée à l'Assemblée populaire nationale, Travailleuse modèle nationale et lauréate du Prix national du Trépied d'or de la pâtisserie chinoise.`, de:`Hüterin des Shaomai-Handwerks von 都一处 in achter Generation — Abgeordnete im Nationalen Volkskongress, nationale Modellarbeiterin und Trägerin des nationalen „Goldenen Dreifuß"-Preises der chinesischen Feinbäckerei.`, es:`Guardiana de octava generación del arte del shaomai de 都一处 — diputada de la Asamblea Popular Nacional, Trabajadora Modelo Nacional y ganadora del Premio Nacional del Trípode de Oro de la repostería china.`, ru:`Хранительница мастерства приготовления шаомай 都一处 в восьмом поколении — депутат Всекитайского собрания народных представителей, Национальный образцовый работник и лауреат национальной премии «Золотой треножник» в области китайской выпечки.` },

  'hz.now.kicker':   { zh:`第六章 · 依然在此` },
  'hz.now.title':    { zh:`依然只此一处` },
  'hz.now.body':     { zh:`近三百年过去，都一处仍立在前门大街上——如今隶属便宜坊集团——入夜后，匾额泛着金光，蒸笼升腾着热气，还是那一枚烧麦，还是那样的手法。当年那盏亮过午夜的灯，其实从未真正熄灭。` },

  'hz.tl.kicker':    { zh:`大事记` },
  'hz.tl.title':     { zh:`近三百年，八个年份` },
  'hz.tl.1738':      { zh:`<b>创号。</b>王瑞福在前门旁开起一间小酒铺。` },
  'hz.tl.1752':      { zh:`<b>乾隆帝赐名"都一处"</b>，并御笔亲题一方匾额。` },
  'hz.tl.tongzhi.yr':{ zh:`同治年间` },
  'hz.tl.tongzhi':   { zh:`<b>烧麦</b>与炸三角，成了这家的招牌。` },
  'hz.tl.1956':      { zh:`转为<b>公私合营</b>；郭沫若为其题写新匾。` },
  'hz.tl.1964':      { zh:`迁入<b>前门大街新址</b>。` },
  'hz.tl.1981':      { zh:`<b>"都一处"</b>之名，重挂门楣。` },
  'hz.tl.2008':      { zh:`烧麦制作技艺列入<b>国家级非物质文化遗产</b>名录。` },
  'hz.tl.now.yr':    { zh:`今天` },
  'hz.tl.now':       { zh:`依然在前门大街——依然二十四道褶，全凭手工。` },
  'hz.tl.note':      { zh:`资料来源：北京首都之窗 · 中国非物质文化遗产网 · 商务部中华老字号数字博物馆。1752 年乾隆赐名，为这家世代相传的开业传说，谨依旧说记述。` },

  // ── story-reel: scroll hint + scene headlines (1956 / 2008); en from markup ──
  'reel.scroll': { zh:`滚动，穿越时光`, ja:`スクロールして時を旅する`, ko:`스크롤하여 시간을 여행하세요`, fr:`Faites défiler pour voyager dans le temps`, de:`Scrollen Sie durch die Zeit`, es:`Desplázate para viajar en el tiempo`, ru:`Прокрутите сквозь время` },
  'o.y1956.tag':   { zh:`1956 · 公私合营`, ja:`1956 · 公私合営`, ko:`1956 · 공사합영`, fr:`1956 · Une ère nouvelle`, de:`1956 · Eine neue Ära`, es:`1956 · Una nueva era`, ru:`1956 · Новая эпоха` },
  'o.y1956.title': { zh:`馆迁新址，<br><em>手艺如旧</em>`, ja:`店は移れど、<br><em>技は変わらず</em>`, ko:`가게는 옮겨도,<br><em>솜씨는 그대로</em>`, fr:`La maison déménage,<br>le <em>savoir-faire demeure</em>`, de:`Das Haus zieht um,<br>das <em>Handwerk bleibt</em>`, es:`La casa se muda,<br>el <em>oficio permanece</em>`, ru:`Дом переезжает,<br><em>ремесло остаётся</em>` },
  'o.y2008.tag':   { zh:`2008 · 国家级非遗`, ja:`2008 · 国家級無形文化遺産`, ko:`2008 · 국가급 무형문화유산`, fr:`2008 · Patrimoine immatériel`, de:`2008 · Immaterielles Erbe`, es:`2008 · Patrimonio inmaterial`, ru:`2008 · Нематериальное наследие` },
  'o.y2008.title': { zh:`一门技艺，<br>自此<em>由国家守护</em>`, ja:`その技は今、<br><em>国に守られる</em>`, ko:`이제 그 기예를<br><em>나라가 지킨다</em>`, fr:`Un savoir-faire<br>que la nation <em>protège</em>`, de:`Ein Handwerk, das die Nation<br>nun <em>bewahrt</em>`, es:`Un oficio que la nación<br>ahora <em>protege</em>`, ru:`Ремесло, которое теперь<br><em>хранит страна</em>` },
  'l.living.label': { zh:`活的传统`, ja:`生きた伝統`, ko:`살아있는 전통`, fr:`Tradition vivante`, de:`Lebendige Tradition`, es:`Tradición viva`, ru:`Живая традиция` },
  'l.living.tag':   { zh:`非物质文化遗产`, ja:`無形文化遺産`, ko:`무형문화유산`, fr:`Patrimoine immatériel`, de:`Immaterielles Erbe`, es:`Patrimonio inmaterial`, ru:`Нематериальное наследие` },
  'l.living.title': { zh:`每一只，<br>都手工<em>捏成</em>`, ja:`一つひとつ<br>手で<em>包む</em>`, ko:`하나하나<br>손으로 <em>빚다</em>`, fr:`Chacun,<br>plié à la <em>main</em>`, de:`Jedes Stück,<br>von <em>Hand</em> geformt`, es:`Cada uno,<br>plegado a <em>mano</em>`, ru:`Каждый —<br>слеплен <em>вручную</em>` },
  'l.living.body':  { zh:`新一代在老师傅门下习艺，承袭将面皮擀至薄如蝉翼的功夫——蜻蜓之翼，一门需经年磨炼、用一生守护的技艺。`, ja:`新しい世代が老練の師のもとで学び、皮を蝉の翅ほどに薄く延ばす技を受け継ぐ——蜻蛉の翅と呼ばれる、年月をかけて磨き、一生をかけて守る技。`, ko:`새로운 세대가 노련한 장인 아래서 배우며, 반죽을 매미 날개처럼 얇게 미는 기술을 이어받는다 — 잠자리 날개라 불리는, 여러 해를 갈고닦아 평생 지켜야 하는 기예다.`, fr:`Une nouvelle génération se forme auprès des maîtres, héritant de l'art d'étaler la pâte si fine qu'elle en devient translucide — ailes de libellule, un savoir qui demande des années à parfaire et une vie à préserver.`, de:`Eine neue Generation lernt bei den Meistern und erbt die Kunst, den Teig hauchdünn auszurollen, bis er durchscheint — Libellenflügel, ein Können, das Jahre zum Vollenden und ein Leben zum Bewahren braucht.`, es:`Una nueva generación se forma con los maestros, heredando el arte de estirar la masa tan fina que se vuelve translúcida — alas de libélula, un saber que exige años de perfeccionar y una vida de preservar.`, ru:`Новое поколение учится у старых мастеров, перенимая умение раскатывать тесто до прозрачности крыла стрекозы — мастерство, которое оттачивают годами и хранят всю жизнь.` },
  'l.cta':   { zh:`进入工艺 →`, ja:`技へ →`, ko:`기예로 →`, fr:`Vers le savoir-faire →`, de:`Zum Handwerk →`, es:`Al oficio →`, ru:`К ремеслу →` },
  'l.imgcap':{ zh:`制作工艺`, ja:`製法の様子`, ko:`만드는 과정`, fr:`L'art du pliage`, de:`Die Faltkunst`, es:`El arte del plegado`, ru:`Искусство лепки` },

  // ── craft ──
  'c.idx':   { zh:`工艺`, ja:`技`, ko:`기예`, fr:`Savoir-faire`, de:`Handwerk`, es:`Oficio`, ru:`Ремесло` },
  'c.what':  { en:`Shaomai, open topped steamed dumplings. A wheat wrapper rolled thin and gathered around a savoury filling.`, zh:`烧麦——皮薄、顶端开口的蒸点，薄面皮擀至通透，收拢包住鲜馅。`, ja:`焼売（シューマイ）——薄い小麦の皮を透けるまで延ばし、上を開いたまま餡を包んで蒸した点心。`, ko:`사오마이(슈마이)——얇게 민 밀 피로 소를 감싸 윗부분을 열어 둔 채 찐 딤섬.`, fr:`Le shaomai — une bouchée vapeur à sommet ouvert : une fine pâte de blé étirée jusqu'à la transparence, refermée autour d'une garniture savoureuse.`, de:`Shaomai — oben offene gedämpfte Teigtaschen: ein hauchdünn ausgerollter Weizenteig, um eine herzhafte Füllung gelegt.`, es:`El shaomai — una empanadilla al vapor abierta por arriba: una fina masa de trigo estirada hasta la transparencia, recogida en torno a un relleno sabroso.`, ru:`Шаомай — открытые сверху паровые пельмени: тонкое пшеничное тесто, раскатанное до прозрачности, собранное вокруг сочной начинки.` },
  'c.tag':   { zh:`手工 · 二十四折`, ja:`手仕事 · 二十四のひだ`, ko:`수작업 · 스물네 주름`, fr:`À la main · 24 plis`, de:`Von Hand · 24 Falten`, es:`A mano · 24 pliegues`, ru:`Вручную · 24 складки` },
  'c.label': { zh:`蜻蜓之翼的艺术`, ja:`蜻蛉の翅の芸術`, ko:`잠자리 날개의 예술`, fr:`L'art des ailes de libellule`, de:`Die Kunst der Libellenflügel`, es:`El arte de las alas de libélula`, ru:`Искусство крыльев стрекозы` },
  'c.title': { zh:`通透之皮，<br>二十四道<em>褶</em>`, ja:`透ける皮、<br>二十四の<em>ひだ</em>`, ko:`비치는 피,<br>스물네 <em>주름</em>`, fr:`Pâte translucide,<br>vingt-quatre <em>plis</em>`, de:`Durchscheinender Teig,<br>vierundzwanzig <em>Falten</em>`, es:`Masa translúcida,<br>veinticuatro <em>pliegues</em>`, ru:`Прозрачное тесто,<br>двадцать четыре <em>складки</em>` },
  'c.tech.idx':   { zh:`技法`, ja:`技法`, ko:`기법`, fr:`La technique`, de:`Die Technik`, es:`La técnica`, ru:`Техника` },
  'c.tech.tag':   { zh:`薄如蝉翼`, ja:`蝉の翅のごとく`, ko:`매미 날개처럼`, fr:`Fin comme une aile de cigale`, de:`Dünn wie ein Zikadenflügel`, es:`Fino como ala de cigarra`, ru:`Тонко, как крыло цикады` },
  'c.tech.label': { zh:`手工封口`, ja:`手で封じる`, ko:`손으로 여미다`, fr:`Scellé à la main`, de:`Von Hand verschlossen`, es:`Sellado a mano`, ru:`Скреплено вручную` },
  'c.tech.title': { zh:`擀至极薄，<br>能<em>透光</em>`, ja:`極限まで薄く、<br>光を<em>通す</em>`, ko:`지극히 얇게,<br>빛이 <em>비치도록</em>`, fr:`Étalé si fin<br>qu'il retient la <em>lumière</em>`, de:`So dünn gerollt,<br>dass er das <em>Licht</em> hält`, es:`Estirado tan fino<br>que retiene la <em>luz</em>`, ru:`Раскатано так тонко,<br>что держит <em>свет</em>` },
  'c.tech.body':  { zh:`一只烧麦要历经十六道工序。师傅以"走槌"将面皮压至通透，再聚拢成二十四道花褶，暗合二十四节气——如花般绽放，自宫廷年代传承至今，全凭双手延续。`, ja:`焼売一つに十六の工程。職人は「走槌」で皮を透けるまで延ばし、二十四の花びらのようなひだに寄せる——それは二十四節気を映し、花のように開く。宮廷の時代から変わらぬ技を、今も手だけで受け継ぐ。`, ko:`사오마이 하나에 열여섯 공정이 든다. 장인은 '走槌'로 피를 비칠 때까지 밀어 스물네 개의 꽃잎 같은 주름으로 모은다 — 스물네 절기를 담아 꽃처럼 피어난다. 궁정 시대 그대로의 기법을 지금도 오직 손으로 잇는다.`, fr:`Chaque shaomai demande seize étapes. Au « rouleau marcheur », la pâte est étalée jusqu'à la transparence puis rassemblée en vingt-quatre plis — un pour chacun des vingt-quatre termes solaires — qui s'ouvrent comme une fleur. Une technique inchangée depuis l'époque impériale, perpétuée à la main.`, de:`Ein Shaomai durchläuft sechzehn Schritte. Mit dem „Laufhammer" wird der Teig hauchdünn ausgerollt und zu vierundzwanzig Falten gerafft — eine für jeden der vierundzwanzig Sonnenabschnitte —, die sich wie eine Blüte öffnen. Eine seit der Kaiserzeit unveränderte Kunst, von Hand bewahrt.`, es:`Cada shaomai exige dieciséis pasos. Con el «rodillo andante», la masa se estira hasta la transparencia y se reúne en veinticuatro pliegues — uno por cada uno de los veinticuatro términos solares — que se abren como una flor. Una técnica inalterada desde la época imperial, perpetuada a mano.`, ru:`Каждый шаомай проходит шестнадцать этапов. «Шагающей скалкой» тесто раскатывают до прозрачности и собирают в двадцать четыре складки — по одной на каждый из двадцати четырёх солнечных периодов, — раскрывающиеся, как цветок. Техника, неизменная со времён империи, и поныне хранимая руками.` },
  'c.cta':   { zh:`预订餐位 →`, ja:`席を予約する →`, ko:`자리 예약 →`, fr:`Réserver une table →`, de:`Tisch reservieren →`, es:`Reservar mesa →`, ru:`Забронировать стол →` },

  // ── contact ──
  'ct.idx':   { zh:`到访`, ja:`来店`, ko:`방문`, fr:`Visite`, de:`Besuch`, es:`Visita`, ru:`Визит` },
  'ct.tag':   { zh:`前门 · 北京`, ja:`前門 · 北京`, ko:`첸먼 · 베이징`, fr:`Qianmen · Pékin`, de:`Qianmen · Peking`, es:`Qianmen · Pekín`, ru:`Цяньмэнь · Пекин` },
  'ct.addr':  { zh:`北京市东城区前门大街 38 号`, ja:`北京市東城区 前門大街 38 号`, ko:`베이징 둥청구 첸먼다제 38호`, fr:`38 rue Qianmen, Dongcheng, Pékin`, de:`Qianmen-Straße 38, Dongcheng, Peking`, es:`Calle Qianmen 38, Dongcheng, Pekín`, ru:`Пекин, Дунчэн, ул. Цяньмэнь, 38` },
  'ct.title': { zh:`唯一<br><em>之所</em>`, ja:`唯一<br>の<em>場所</em>`, ko:`오직<br>이 <em>곳</em>`, fr:`Le lieu<br><em>unique</em>`, de:`Der einzige<br><em>Ort</em>`, es:`El <em>único</em><br>lugar`, ru:`Единственное<br><em>место</em>` },
  'ct.sub':   { zh:`一张 {YEARS} 年的餐桌，仍设于老北京之心。`, ja:`{YEARS}年つづく食卓は、今も古き北京の中心にある。`, ko:`{YEARS}년의 식탁이 여전히 옛 베이징의 한가운데 놓여 있다.`, fr:`Une table de {YEARS} ans, toujours dressée au cœur du vieux Pékin.`, de:`Ein {YEARS} Jahre alter Tisch, noch immer im Herzen des alten Peking gedeckt.`, es:`Una mesa de {YEARS} años, aún puesta en el corazón del viejo Pekín.`, ru:`Стол с {YEARS}-летней историей всё так же накрыт в сердце старого Пекина.` },
  'ct.reserve.idx': { zh:`预订`, ja:`予約`, ko:`예약`, fr:`Réserver`, de:`Reservieren`, es:`Reservar`, ru:`Бронь` },
  'ct.hours': { zh:`营业 10:00 — 21:00`, ja:`営業 10:00 — 21:00`, ko:`영업 10:00 — 21:00`, fr:`Ouvert 10h00 — 21h00`, de:`Geöffnet 10:00 — 21:00`, es:`Abierto 10:00 — 21:00`, ru:`Открыто 10:00 — 21:00` },
  'ct.book.label': { zh:`订座`, ja:`席のご予約`, ko:`자리 예약`, fr:`Réserver une table`, de:`Tisch buchen`, es:`Reservar una mesa`, ru:`Бронь стола` },
  'ct.book.title': { zh:`预订您的<em>餐位</em>`, ja:`お席を<em>ご予約</em>`, ko:`<em>자리</em>를 예약하세요`, fr:`Réservez votre <em>table</em>`, de:`Reservieren Sie Ihren <em>Tisch</em>`, es:`Reserve su <em>mesa</em>`, ru:`Забронируйте <em>стол</em>` },
  'ct.f.name':  { zh:`姓名`, ja:`お名前`, ko:`이름`, fr:`Nom`, de:`Name`, es:`Nombre`, ru:`Имя` },
  'ct.f.phone': {"en": "Phone or email", "zh": "电话或邮箱", "ja": "電話番号またはメール", "ko": "전화번호 또는 이메일", "fr": "Téléphone ou courriel", "de": "Telefon oder E-Mail", "es": "Teléfono o correo", "ru": "Телефон или почта"},
  'ct.f.date':  { zh:`日期`, ja:`日付`, ko:`날짜`, fr:`Date`, de:`Datum`, es:`Fecha`, ru:`Дата` },
  'ct.f.time':  { zh:`时间`, ja:`時間`, ko:`시간`, fr:`Heure`, de:`Uhrzeit`, es:`Hora`, ru:`Время` },
  'ct.f.guests':{ zh:`人数`, ja:`人数`, ko:`인원`, fr:`Convives`, de:`Gäste`, es:`Comensales`, ru:`Гостей` },
  'ct.f.room':  { zh:`座位`, ja:`お席`, ko:`좌석`, fr:`Salle`, de:`Sitzplatz`, es:`Sala`, ru:`Зал` },
  'ct.f.notes': { zh:`备注`, ja:`ご要望`, ko:`요청`, fr:`Demandes`, de:`Wünsche`, es:`Solicitudes`, ru:`Пожелания` },
  'ct.f.namePh':{ zh:`您的姓名`, ja:`お名前`, ko:`성함`, fr:`Votre nom`, de:`Ihr Name`, es:`Su nombre`, ru:`Ваше имя` },
  'ct.f.notesPh':{ zh:`过敏、场合、偏好…`, ja:`アレルギー、ご利用シーン、ご希望など…`, ko:`알레르기, 방문 목적, 선호 사항…`, fr:`Allergies, occasion, préférences…`, de:`Allergien, Anlass, Vorlieben…`, es:`Alergias, ocasión, preferencias…`, ru:`Аллергии, повод, пожелания…` },
  'ct.room.hall':    { zh:`大堂`, ja:`大広間`, ko:`홀`, fr:`Salle principale`, de:`Haupthalle`, es:`Sala principal`, ru:`Главный зал` },
  'ct.room.private': { zh:`包间`, ja:`個室`, ko:`개별실`, fr:`Salon privé`, de:`Privatraum`, es:`Sala privada`, ru:`Отдельный кабинет` },
  'ct.room.window':  { zh:`临窗`, ja:`窓際`, ko:`창가`, fr:`Près de la fenêtre`, de:`Fensterplatz`, es:`Junto a la ventana`, ru:`У окна` },
  'ct.submit': { zh:`确认预订`, ja:`予約を確定`, ko:`예약 확정`, fr:`Confirmer la réservation`, de:`Reservierung bestätigen`, es:`Confirmar la reserva`, ru:`Подтвердить бронь` },
  'ct.wechat': { zh:`微信预订`, ja:`WeChat 予約`, ko:`위챗 예약`, fr:`Réserver sur WeChat`, de:`WeChat-Buchung`, es:`Reserva por WeChat`, ru:`Бронь в WeChat` },
  'ct.wechatNote': { zh:`扫码添加，即时预订与确认`, ja:`スキャンして追加、その場で予約・確認`, ko:`스캔하여 추가, 즉시 예약·확인`, fr:`Scannez pour nous ajouter — réservation et confirmation instantanées`, de:`Scannen, um uns hinzuzufügen — sofortige Buchung und Bestätigung`, es:`Escanee para añadirnos — reserva y confirmación al instante`, ru:`Отсканируйте, чтобы добавить нас — мгновенная бронь и подтверждение` },
  'ct.direct': { zh:`直接联系`, ja:`お問い合わせ`, ko:`직접 연락`, fr:`Contact direct`, de:`Direkter Kontakt`, es:`Contacto directo`, ru:`Прямая связь` },
  'ct.hoursLine': { zh:`前门大街 38 号 · 每日 10:00 — 21:00`, ja:`前門大街 38 号 · 毎日 10:00 — 21:00`, ko:`첸먼다제 38호 · 매일 10:00 — 21:00`, fr:`38 rue Qianmen · tous les jours 10h00 — 21h00`, de:`Qianmen-Str. 38 · täglich 10:00 — 21:00`, es:`Calle Qianmen 38 · todos los días 10:00 — 21:00`, ru:`ул. Цяньмэнь, 38 · ежедневно 10:00 — 21:00` },

  // ── reservation confirmation (used by the contact inline script via t()) ──
  'ct.success':  { en:`Your request is ready, send the email that just opened, or scan the WeChat code to confirm instantly.`, zh:`您的预订请求已生成——请发送刚刚打开的邮件，或扫描微信二维码即时确认。`, ja:`ご予約リクエストを作成しました。開いたメールを送信するか、WeChat コードをスキャンしてその場で確定してください。`, ko:`예약 요청이 준비되었습니다. 방금 열린 이메일을 보내거나 위챗 코드를 스캔해 즉시 확정하세요.`, fr:`Votre demande est prête — envoyez l'e-mail qui vient de s'ouvrir, ou scannez le code WeChat pour confirmer aussitôt.`, de:`Ihre Anfrage ist bereit — senden Sie die soeben geöffnete E-Mail oder scannen Sie den WeChat-Code zur sofortigen Bestätigung.`, es:`Su solicitud está lista — envíe el correo que acaba de abrirse o escanee el código de WeChat para confirmar al instante.`, ru:`Ваш запрос готов — отправьте только что открывшееся письмо или отсканируйте код WeChat для мгновенного подтверждения.` },
  'ct.prepared': { en:`Request prepared`, zh:`请求已生成`, ja:`リクエストを作成しました`, ko:`요청이 준비됨`, fr:`Demande préparée`, de:`Anfrage vorbereitet`, es:`Solicitud preparada`, ru:`Запрос готов` },

  // ── visit logistics (tourist-friendly: works with no Chinese SIM / WeChat) ──
  'v.book.title':     { en:`Book a table`, zh:`预订餐位`, ja:`テーブルを予約`, ko:`테이블 예약`, fr:`Réserver une table`, de:`Einen Tisch reservieren`, es:`Reservar una mesa`, ru:`Забронировать столик` },
  'v.book.online':    { zh:`在线预订`, ja:`オンライン予約`, ko:`온라인 예약`, fr:`Réserver en ligne`, de:`Online reservieren`, es:`Reservar en línea`, ru:`Забронировать онлайн` },
  'v.book.onlineSub': { zh:`安全预订 · 支持国际信用卡`, ja:`安全な予約 · 海外カード対応`, ko:`안전한 예약 · 해외 카드 가능`, fr:`Paiement sécurisé · cartes internationales acceptées`, de:`Sichere Buchung · internationale Karten`, es:`Reserva segura · se aceptan tarjetas internacionales`, ru:`Безопасное бронирование · принимаются зарубежные карты` },
  'v.book.or':        { zh:`或在下方申请餐位——我们会尽快回复`, ja:`または下記からお席をリクエスト — できるだけ早くご返信します`, ko:`또는 아래에서 예약을 요청하세요 — 최대한 빨리 답변드립니다`, fr:`ou demandez une table ci-dessous — réponse dès que possible`, de:`oder unten einen Tisch anfragen — Antwort so bald wie möglich`, es:`o solicite una mesa abajo — respondemos lo antes posible`, ru:`или оставьте заявку ниже — ответим как можно скорее` },
  'v.book.response':  { en:`We confirm every request by email or phone, as soon as we can.`, zh:`我们会尽快通过邮件或电话确认每一份预订请求。`, ja:`いただいたご予約は、メールまたはお電話にてできるだけ早く確認いたします。`, ko:`모든 예약 요청은 이메일 또는 전화로 최대한 빨리 확인해 드립니다.`, fr:`Nous confirmons chaque demande par e-mail ou par téléphone, dès que possible.`, de:`Wir bestätigen jede Anfrage so bald wie möglich per E-Mail oder Telefon.`, es:`Confirmamos cada solicitud por correo o teléfono lo antes posible.`, ru:`Мы подтверждаем каждую заявку по электронной почте или телефону как можно скорее.` },
  'v.book.confirmTitle': { en:`Request ready`, zh:`请求已生成`, ja:`リクエストの準備ができました`, ko:`요청이 준비되었습니다`, fr:`Demande prête`, de:`Anfrage bereit`, es:`Solicitud lista`, ru:`Заявка готова` },
  'v.book.confirmBody':  { en:`We will confirm as soon as we can. Send the details by email, or copy them to book through your preferred channel.`, zh:`我们会尽快确认。请通过邮件发送以下信息，或复制后通过您方便的渠道预订。`, ja:`できるだけ早く確認いたします。下記の内容をメールで送信するか、コピーしてご都合のよい方法でご予約ください。`, ko:`최대한 빨리 확인해 드립니다. 아래 내용을 이메일로 보내거나 복사하여 원하시는 방법으로 예약하세요.`, fr:`Nous confirmerons dès que possible. Envoyez les détails par e-mail, ou copiez-les pour réserver via le canal de votre choix.`, de:`Wir bestätigen so bald wie möglich. Senden Sie die Angaben per E-Mail oder kopieren Sie sie, um über Ihren bevorzugten Kanal zu buchen.`, es:`Lo confirmaremos lo antes posible. Envíe los datos por correo o cópielos para reservar por el canal que prefiera.`, ru:`Мы подтвердим как можно скорее. Отправьте данные по e-mail или скопируйте их, чтобы забронировать удобным способом.` },
  'v.book.status':    { en:`Awaiting confirmation`, zh:`等待确认`, ja:`確認待ち`, ko:`확인 대기 중`, fr:`En attente de confirmation`, de:`Wartet auf Bestätigung`, es:`A la espera de confirmación`, ru:`Ожидает подтверждения` },
  'v.book.sendEmail': { en:`Send by email`, zh:`通过邮件发送`, ja:`メールで送信`, ko:`이메일로 보내기`, fr:`Envoyer par e-mail`, de:`Per E-Mail senden`, es:`Enviar por correo`, ru:`Отправить по e-mail` },
  'v.book.edit': { en:'Edit details', zh:'修改信息', ja:'内容を編集', ko:'내용 수정', fr:'Modifier les informations', de:'Angaben ändern', es:'Editar datos', ru:'Изменить данные' },
  'v.book.copy':      { en:`Copy details`, zh:`复制信息`, ja:`内容をコピー`, ko:`내용 복사`, fr:`Copier les détails`, de:`Details kopieren`, es:`Copiar datos`, ru:`Скопировать данные` },
  'v.book.copied':    { en:`Copied`, zh:`已复制 ✓`, ja:`コピーしました ✓`, ko:`복사됨 ✓`, fr:`Copié ✓`, de:`Kopiert ✓`, es:`Copiado ✓`, ru:`Скопировано ✓` },

  'v.plan.idx':      { zh:`要点`, ja:`基本情報`, ko:`필수 정보`, fr:`Essentiel`, de:`Wissenswertes`, es:`Esencial`, ru:`Главное` },
  'v.plan.title':    { zh:`到访<em>指南</em>`, ja:`ご来店<em>案内</em>`, ko:`방문 <em>안내</em>`, fr:`Préparer votre <em>visite</em>`, de:`Ihren Besuch <em>planen</em>`, es:`Planifique su <em>visita</em>`, ru:`Планирование <em>визита</em>` },
  'v.hours.label':   { zh:`营业时间`, ja:`営業時間`, ko:`영업시간`, fr:`Horaires`, de:`Öffnungszeiten`, es:`Horario`, ru:`Часы работы` },
  'v.hours.value':   { zh:`每日 10:00 – 21:00`, ja:`毎日 10:00 – 21:00`, ko:`매일 10:00 – 21:00`, fr:`tous les jours 10h00 – 21h00`, de:`täglich 10:00 – 21:00`, es:`todos los días 10:00 – 21:00`, ru:`ежедневно 10:00 – 21:00` },
  'v.hours.note':    { zh:`全年无休，节假日照常营业；春节期间时间可能调整。`, ja:`祝日を含め年中無休。旧正月（春節）期間は時間が変更となる場合があります。`, ko:`공휴일 포함 연중무휴. 춘절 기간에는 시간이 변경될 수 있습니다.`, fr:`Ouvert tous les jours, y compris la plupart des jours fériés. Horaires modifiables pendant la fête du Printemps.`, de:`Täglich geöffnet, auch an den meisten Feiertagen. Während des Frühlingsfests können die Zeiten abweichen.`, es:`Abierto todos los días, incluida la mayoría de festivos. El horario puede variar durante el Año Nuevo chino.`, ru:`Открыто ежедневно, включая большинство праздников. В период Праздника весны часы могут меняться.` },
  'v.price.label':   { zh:`人均消费`, ja:`お一人様あたり`, ko:`1인 평균`, fr:`Prix moyen par personne`, de:`Durchschnitt pro Person`, es:`Media por persona`, ru:`Средний счёт на человека` },
  'v.price.value':   { zh:`¥80 – 150`, ja:`¥80 – 150（約 US$11 – 21）`, ko:`¥80 – 150 (약 US$11 – 21)`, fr:`80 – 150 ¥ · environ 11 – 21 US$`, de:`80 – 150 ¥ · etwa 11 – 21 US$`, es:`80 – 150 ¥ · unos 11 – 21 US$`, ru:`¥80 – 150 · около 11 – 21 US$` },
  'v.metro.label':   { zh:`最近地铁`, ja:`最寄り駅`, ko:`가장 가까운 지하철`, fr:`Métro le plus proche`, de:`Nächste U-Bahn`, es:`Metro más cercano`, ru:`Ближайшее метро` },
  'v.metro.value':   { zh:`前门站 · 2 号线 / 8 号线`, ja:`前門駅 · 2号線・8号線`, ko:`첸먼역 · 2호선·8호선`, fr:`Station Qianmen · lignes 2 et 8`, de:`Station Qianmen · Linien 2 & 8`, es:`Estación Qianmen · líneas 2 y 8`, ru:`Станция Цяньмэнь · линии 2 и 8` },
  'v.metro.walk':    { zh:`步行约 5 分钟`, ja:`徒歩約 5 分`, ko:`도보 약 5분`, fr:`≈ 5 min à pied`, de:`≈ 5 Min. zu Fuß`, es:`≈ 5 min a pie`, ru:`≈ 5 мин пешком` },
  'v.taxi.label':    { zh:`请出示给出租车司机`, ja:`タクシー運転手にお見せください`, ko:`택시 기사에게 보여 주세요`, fr:`Montrez ceci à votre chauffeur de taxi`, de:`Zeigen Sie dies Ihrem Taxifahrer`, es:`Muestre esto a su taxista`, ru:`Покажите это водителю такси` },
  'v.taxi.label2':   { en:`Getting here`, zh:`如何抵达`, ja:`アクセス`, ko:`오시는 길`, fr:`Y aller`, de:`Anfahrt`, es:`Cómo llegar`, ru:`Как добраться` },
  'v.taxi.copy':     { en:`Copy address`, zh:`复制地址`, ja:`住所をコピー`, ko:`주소 복사`, fr:`Copier l'adresse`, de:`Adresse kopieren`, es:`Copiar dirección`, ru:`Скопировать адрес` },
  'v.taxi.copied':   { en:`Copied`, zh:`已复制 ✓`, ja:`コピーしました ✓`, ko:`복사됨 ✓`, fr:`Copié ✓`, de:`Kopiert ✓`, es:`Copiado ✓`, ru:`Скопировано ✓` },

  'v.loc.idx':   { zh:`门店`, ja:`店舗`, ko:`매장`, fr:`Adresses`, de:`Standorte`, es:`Ubicaciones`, ru:`Адреса` },
  'v.loc.label': { zh:`就近选择门店`, ja:`最寄りの店舗へ`, ko:`가까운 매장 찾기`, fr:`Trouvez la maison la plus proche`, de:`Finden Sie das nächste Haus`, es:`Encuentre la casa más cercana`, ru:`Выберите ближайший дом` },

  // ── menu · dietary & allergen ──
  'c.menu.label': { zh:`馅料`, ja:`餡の種類`, ko:`소 종류`, fr:`Les garnitures`, de:`Die Füllungen`, es:`Los rellenos`, ru:`Начинки` },
  'c.menu.title': { zh:`选一味<br>你的<em>馅</em>`, ja:`お好みの<br><em>餡</em>を`, ko:`당신의 <em>소</em>를<br>고르다`, fr:`Choisissez<br>votre <em>garniture</em>`, de:`Wählen Sie<br>Ihre <em>Füllung</em>`, es:`Elija su<br><em>relleno</em>`, ru:`Выберите<br>свою <em>начинку</em>` },
  'c.menu.note':  { zh:`每张烧麦皮均为小麦粉所制，现点现包。预订时请告知任何过敏，厨房会为您安排。`, ja:`焼売の皮はすべて小麦粉製で、ご注文ごとに包みます。アレルギーがあればご予約時にお知らせください。厨房がご案内します。`, ko:`모든 사오마이 피는 밀가루로 만들며 주문 즉시 빚습니다. 알레르기가 있으면 예약 시 알려 주세요. 주방에서 안내해 드립니다.`, fr:`Toutes les pâtes à shaomai sont à base de blé et façonnées à la commande. Signalez toute allergie lors de la réservation — la cuisine vous guidera.`, de:`Alle Shaomai-Teighüllen enthalten Weizen und werden frisch gefaltet. Bitte nennen Sie Allergien bei der Reservierung — die Küche berät Sie.`, es:`Todas las masas de shaomai llevan trigo y se elaboran al momento. Indique cualquier alergia al reservar — la cocina le orientará.`, ru:`Все оболочки шаомай из пшеничной муки и лепятся под заказ. Сообщите об аллергии при бронировании — кухня поможет с выбором.` },
  'c.menu.allergens': { zh:`致敏成分`, ja:`アレルゲン`, ko:`알레르기 유발 성분`, fr:`Allergènes`, de:`Allergene`, es:`Alérgenos`, ru:`Аллергены` },
  // tags (also used as legend)
  'tag.wheat':     { en:`Wheat`, zh:`小麦`, ja:`小麦`, ko:`밀`, fr:`Blé`, de:`Weizen`, es:`Trigo`, ru:`Пшеница` },
  'tag.shellfish': crustaceans,
  'tag.pork':      { en:`Pork`, zh:`猪肉`, ja:`豚肉`, ko:`돼지고기`, fr:`Porc`, de:`Schwein`, es:`Cerdo`, ru:`Свинина` },
  'tag.lamb':      { en:`Lamb`, zh:`羊肉`, ja:`羊肉`, ko:`양고기`, fr:`Agneau`, de:`Lamm`, es:`Cordero`, ru:`Баранина` },
  'tag.veg':       { en:`Vegetarian`, zh:`纯素`, ja:`ベジタリアン`, ko:`채식`, fr:`Végétarien`, de:`Vegetarisch`, es:`Vegetariano`, ru:`Вегетарианское` },
  'tag.legend':    { zh:`图例`, ja:`凡例`, ko:`범례`, fr:`Légende`, de:`Legende`, es:`Leyenda`, ru:`Обозначения` },
  // gallery captions (designed photo slots — drop a real <img> in each frame)
  'gal.steam': { zh:`蒸笼初启`, ja:`せいろを開く`, ko:`찜기를 열다`, fr:`La vapeur`, de:`Der Dampf`, es:`El vapor`, ru:`Пар над пароваркой` },
  'gal.fold':  { zh:`二十四褶`, ja:`二十四のひだ`, ko:`스물네 주름`, fr:`Vingt-quatre plis`, de:`Vierundzwanzig Falten`, es:`Veinticuatro pliegues`, ru:`Двадцать четыре складки` },
  'gal.plate': { zh:`一桌之味`, ja:`食卓にて`, ko:`식탁에서`, fr:`À table`, de:`Am Tisch`, es:`En la mesa`, ru:`За столом` },

  // ── "Good to know" — costs, payment, language (Visit page) ──
  'gk.title':  { zh:`贴心提示`, ja:`ご利用にあたって`, ko:`알아두면 좋은 점`, fr:`Bon à savoir`, de:`Gut zu wissen`, es:`Información útil`, ru:`Полезно знать` },
  'gk.visa.l': { en:`Visa`, zh:`签证`, ja:`ビザ`, ko:`비자`, fr:`Visa`, de:`Visum`, es:`Visado`, ru:`Виза` },
  // Nationality-tailored: each language carries the rule that applies to that nationality.
  // Genericised & evergreen — no hard dates or country counts (they go stale); always tells travellers to confirm the current policy. Hidden for zh (domestic audience) via data-hide-lang.
  'gk.visa.v': { en:`Many nationalities can now enter China visa free for short tourist stays, and citizens of many more countries can transit visa free when travelling onward to a third country. Beijing is a valid entry point. These rules change often, please confirm the current policy with the China National Immigration Administration or your nearest Chinese embassy before you travel.`, zh:`多国公民现可免签来华短期旅游，更多国家公民经北京中转前往第三国时可享过境免签。相关政策时有调整，出行前请以中国国家移民管理局或就近中国使领馆的最新公告为准。`, ja:`現在、多くの国籍の方が短期観光目的でビザなしで中国に入国でき、第三国へ乗り継ぐ場合はさらに多くの国籍の方が通過ビザ免除を利用できます。北京は有効な入国地点です。規定は頻繁に変わりますので、渡航前に中国国家移民管理局または最寄りの中国大使館で最新の方針をご確認ください。`, ko:`현재 많은 국적의 여행자가 단기 관광 목적으로 무비자 입국할 수 있으며, 제3국으로 환승하는 경우 더 많은 국가의 국민이 무비자 경유를 이용할 수 있습니다. 베이징은 유효한 입국 지점입니다. 규정은 자주 바뀌므로 출발 전 중국 국가이민관리국 또는 가까운 중국 대사관에서 최신 정책을 확인하세요.`, fr:`De nombreuses nationalités peuvent désormais entrer en Chine sans visa pour de courts séjours touristiques, et les ressortissants de bien d'autres pays peuvent transiter sans visa lorsqu'ils poursuivent leur voyage vers un pays tiers. Pékin est un point d'entrée valable. Ces règles changent souvent — veuillez confirmer la politique en vigueur auprès de l'Administration nationale de l'immigration de Chine ou de l'ambassade de Chine la plus proche avant de partir.`, de:`Viele Nationalitäten können jetzt für kurze touristische Aufenthalte visumfrei nach China einreisen, und Staatsangehörige vieler weiterer Länder können bei der Weiterreise in ein Drittland visumfrei transitieren. Peking ist ein gültiger Einreisepunkt. Diese Regeln ändern sich häufig — bitte bestätigen Sie die aktuelle Politik vor der Reise bei der Nationalen Einwanderungsbehörde Chinas oder der nächstgelegenen chinesischen Botschaft.`, es:`Muchas nacionalidades pueden entrar ahora en China sin visado para estancias turísticas cortas, y los ciudadanos de muchos otros países pueden transitar sin visado cuando continúan viaje hacia un tercer país. Pekín es un punto de entrada válido. Estas normas cambian a menudo: confirme la política vigente con la Administración Nacional de Inmigración de China o la embajada china más cercana antes de viajar.`, ru:`Многие иностранные граждане теперь могут въезжать в Китай без визы для краткосрочных туристических поездок, а граждане многих других стран могут следовать транзитом без визы при поездке в третью страну. Пекин является действительным пунктом въезда. Эти правила часто меняются — уточните действующую политику в Государственном миграционном управлении Китая или ближайшем посольстве КНР перед поездкой.` },
  'gk.visa.src': { en:`Check the official rules`, zh:`查看官方政策 →`, ja:`公式の規定を確認 →`, ko:`공식 규정 확인 →`, fr:`Consulter les règles officielles →`, de:`Offizielle Regeln ansehen →`, es:`Consultar las normas oficiales →`, ru:`Официальные правила →` },
  'gk.tax.l':  { zh:`税费`, ja:`税`, ko:`세금`, fr:`Taxes`, de:`Steuer`, es:`Impuestos`, ru:`Налог` },
  'gk.tax.v':  { zh:`已含。所见即所付，无额外费用。`, ja:`込み。表示価格がそのままお支払い額です。`, ko:`포함. 보이는 가격이 내는 가격입니다.`, fr:`Comprises. Le prix affiché est le prix final.`, de:`Inklusive. Der angezeigte Preis ist der Endpreis.`, es:`Incluidos. El precio que ve es el que paga.`, ru:`Включён. Указанная цена — окончательная.` },
  'gk.tip.l':  { zh:`小费`, ja:`チップ`, ko:`팁`, fr:`Pourboire`, de:`Trinkgeld`, es:`Propina`, ru:`Чаевые` },
  'gk.tip.v':  { zh:`无需。中国不收小费，账单也不含服务费。`, ja:`不要です。中国にチップの習慣はなく、サービス料も加算されません。`, ko:`필요 없습니다. 중국에는 팁 문화가 없고 봉사료도 붙지 않습니다.`, fr:`Inutile. Le pourboire n'a pas cours en Chine et aucun service n'est ajouté.`, de:`Nicht üblich. In China gibt es kein Trinkgeld, und es wird kein Service berechnet.`, es:`No se espera. En China no hay propina ni se añade servicio.`, ru:`Не нужны. В Китае чаевых нет, и плата за обслуживание не добавляется.` },
  'gk.pay.l':  { zh:`支付`, ja:`お支払い`, ko:`결제`, fr:`Paiement`, de:`Zahlung`, es:`Pago`, ru:`Оплата` },
  'gk.pay.v':  { zh:`现金（人民币）与银联随时可用；支付宝、微信支付可在 App 内绑定境外卡。实体 Visa／万事达卡未必受理。`, ja:`現金（人民元）と銀聯（UnionPay）はいつでも可。Alipay・WeChat Pay はアプリ内で海外カードも使えます。実物の Visa／Mastercard は使えない場合があります。`, ko:`현금(위안)과 유니온페이는 언제나 가능합니다. 알리페이·위챗페이는 앱에서 해외 카드도 됩니다. 실물 Visa/Mastercard는 안 될 수 있습니다.`, fr:`Espèces (RMB) et UnionPay toujours acceptés. Alipay et WeChat Pay acceptent les cartes étrangères dans l'appli. Une carte Visa/Mastercard physique peut être refusée.`, de:`Bargeld (RMB) und UnionPay immer möglich. Alipay & WeChat Pay akzeptieren ausländische Karten in der App. Eine physische Visa/Mastercard wird evtl. nicht angenommen.`, es:`Efectivo (RMB) y UnionPay siempre válidos. Alipay y WeChat Pay aceptan tarjetas extranjeras en la app. Una Visa/Mastercard física puede no aceptarse.`, ru:`Наличные (юани) и UnionPay принимаются всегда. Alipay и WeChat Pay принимают зарубежные карты в приложении. Физическую Visa/Mastercard могут не принять.` },
  'gk.lang.l': { zh:`语言`, ja:`言語`, ko:`언어`, fr:`Langue`, de:`Sprache`, es:`Idioma`, ru:`Язык` },
  'gk.lang.v': { zh:`前台可用英文为您服务。到店出示本页或您的预订即可。`, ja:`受付では英語で対応いたします。ご来店時にこのページかご予約をお見せください。`, ko:`프런트에서 영어로 도와드립니다. 도착하시면 이 페이지나 예약을 보여 주세요.`, fr:`Notre accueil vous aidera en anglais. Présentez cette page ou votre réservation à l'arrivée.`, de:`Unser Empfang hilft Ihnen auf Englisch. Zeigen Sie bei der Ankunft diese Seite oder Ihre Reservierung.`, es:`Nuestra recepción le atenderá en inglés. Muestre esta página o su reserva al llegar.`, ru:`На стойке вам помогут по-английски. По прибытии покажите эту страницу или вашу бронь.` },
  'gk.diet.l': { zh:`饮食`, ja:`食事`, ko:`식단`, fr:`Régime`, de:`Ernährung`, es:`Dieta`, ru:`Питание` },
  'gk.diet.v': { zh:`六种馅料，每款均标注过敏原。预订时请告知我们您的过敏情况。`, ja:`六種の餡には、それぞれアレルゲン表示があります。ご予約時にアレルギーをお知らせください。`, ko:`여섯 가지 소에 모두 알레르기 정보를 표시합니다. 예약 시 알레르기를 알려 주세요.`, fr:`Six garnitures, chacune étiquetée par allergène. Signalez-nous toute allergie à la réservation.`, de:`Sechs Füllungen, jede mit Allergen-Kennzeichnung. Nennen Sie uns Allergien bei der Reservierung.`, es:`Seis rellenos, cada uno con etiqueta de alérgenos. Indíquenos cualquier alergia al reservar.`, ru:`Шесть начинок, каждая с маркировкой аллергенов. Сообщите об аллергии при бронировании.` },
  // ── faq (Visit #faq accordion). en·zh scaffold; a few answers await owner confirmation. ──
  'faq.eyebrow': { en:`Before you come`, zh:`来店之前` },
  'faq.title': { en:`Common questions`, zh:`常见问题` },
  'faq.q1': { en:`Visiting with or without a reservation`, zh:`需要预订吗，还是可以直接前往？` },
  'faq.a1': { en:`You are welcome to visit without a reservation. For weekends, holidays, or a group, we recommend booking ahead. Use the reservation page, message duyichu1738 on WeChat, or call +86 10 6702 1671.`, zh:`欢迎随到随吃。周末、节假日或团体用餐建议提前预订——可用预订页面、微信（duyichu1738）或致电 +86 10 6702 1671。` },
  'faq.q2': { en:`What to order on your first visit`, zh:`第一次吃烧麦，该点什么？` },
  'faq.a2': { en:`Shaomai are steamed dumplings with an open top and 24 pleats made by hand. Start with the classic pork filling. Fresh shrimp and three delicacies are house favourites. Order a few kinds and share.`, zh:`烧麦是顶端开口、手工捏出二十四褶的蒸点。初次来访推荐经典猪肉馅；鲜虾与三鲜亦是招牌。不妨多点几种，一同分享。` },
  'faq.q3': { en:`Vegetarian options and allergens`, zh:`有素食或过敏友好的选择吗？` },
  'faq.a3': { en:`One of the six fillings is vegetarian. All six contain wheat. The menu lists allergens for each filling. Please tell us about any allergy when you book.`, zh:`有——六种馅料中有一款为素馅，且每款均标注致敏原（皆含小麦）。预订时请告知我们您的过敏情况。` },
  'faq.q4': { en:`Groups and private events`, zh:`可以接待团体或私人宴请吗？` },
  'faq.a4': { en:`You can request a private room on the reservation form. For a larger party or a special occasion, note the size and date in your request and we will confirm the arrangements.`, zh:`可以——本店设有包间（可在预订表单中选择）。如为大型聚会或特别场合，请在预订中注明人数与日期，我们将与您确认安排。` },
  'faq.q5': { en:`Takeaway and delivery`, zh:`可以打包或寄送烧麦吗？` },
  'faq.a5': {"en": "See Gifts for current items. Ask the Qianmen restaurant about pickup, delivery, frozen shaomai or gift boxes before ordering.", "zh": "在礼品页查看当前商品。自取、配送、速冻烧麦及礼盒供应情况，请在下单前咨询前门店。", "ja": "最新の商品はギフトページをご覧ください。お受け取り、配達、冷凍焼売、ギフトセットについてはご注文前に前門店にお問い合わせください。", "ko": "현재 상품은 선물 페이지에서 확인하세요. 픽업, 배송, 냉동 샤오마이와 선물 세트는 주문 전에 첸먼점에 문의해 주세요.", "fr": "Consultez les articles sous Cadeaux. Avant de commander, renseignez-vous auprès du restaurant de Qianmen sur le retrait, la livraison, les shaomai surgelés et les coffrets.", "de": "Das aktuelle Angebot finden Sie unter Geschenke. Fragen Sie vor der Bestellung in Qianmen nach Abholung, Lieferung, tiefgekühlten Shaomai und Geschenkboxen.", "es": "Consulta los artículos en Regalos. Antes de pedir, pregunta en el restaurante de Qianmen por la recogida, el envío, los shaomai congelados y las cajas de regalo.", "ru": "Текущий ассортимент представлен в разделе «Подарки». Перед заказом уточните в ресторане на Цяньмэнь условия самовывоза и доставки, наличие замороженных шаомай и подарочных наборов."},
  'faq.q6': { en:`Visiting without speaking Chinese`, zh:`我不会中文，会有问题吗？` },
  'faq.a6': { en:`Not at all. Our front desk can help you in English, this site is in eight languages, and the menu is allergen labelled. Show this page or your booking when you arrive.`, zh:`完全不会。前台可用英文为您服务，本站提供八种语言，菜单亦附致敏原标识。到店时出示本页或您的预订即可。` },
  'faq.more': { en:`Still have a question`, zh:`还有其他问题？` },
  'faq.moreLink': { en:`Reach the house`, zh:`联系门店 →` },
  'v.cta':     { zh:`预订餐桌 →`, ja:`席を予約する →`, ko:`테이블 예약 →`, fr:`Réserver une table →`, de:`Tisch reservieren →`, es:`Reservar una mesa →`, ru:`Забронировать стол →` },
  'v.facts.open': { zh:`营业时间`, ja:`営業時間`, ko:`영업시간`, fr:`Ouvert`, de:`Geöffnet`, es:`Abierto`, ru:`Часы` },
  'v.lg.ring':  { zh:`环路`, ja:`環状道路`, ko:`순환로`, fr:`Périphériques`, de:`Ringstraßen`, es:`Anillos viales`, ru:`Кольцевые дороги` },
  'v.lg.hint':  { en:`Swipe through the three houses`, zh:`左右滑动，浏览三处门店`, ja:`左右にスワイプして 3 店舗を見る`, ko:`좌우로 밀어 세 매장 둘러보기`, fr:`Faites glisser pour parcourir les trois maisons`, de:`Wischen Sie durch die drei Häuser`, es:`Deslice para ver las tres casas`, ru:`Пролистайте три дома` },
  'v.directions': { en:`Directions`, zh:`查看路线 →`, ja:`ルートを見る →`, ko:`길찾기 →`, fr:`Itinéraire →`, de:`Route →`, es:`Cómo llegar →`, ru:`Маршрут →` },
  'v.hours.last': { en:`Last seating 8.15 pm`, zh:`最后入座 20:15`, ja:`ラストオーダー（最終入店）20:15`, ko:`마지막 입장 20:15`, fr:`Dernière table à 20h15`, de:`Letzter Einlass 20:15`, es:`Última mesa 20:15`, ru:`Последняя посадка 20:15` },

  // ── credentials / recognition ──
  'cred.title': { zh:`荣誉认证`, ja:`認定・受賞`, ko:`인증·영예`, fr:`Distinctions`, de:`Auszeichnungen`, es:`Reconocimientos`, ru:`Признание` },
  'cred.1': { zh:`中华老字号`, ja:`中華老舗（中華老字号）`, ko:`중화 라오쯔하오 (노포)`, fr:`Marque historique de Chine`, de:`Traditionsmarke Chinas`, es:`Marca histórica de China`, ru:`Историческая марка Китая` },
  'cred.2': { en:`National Intangible Cultural Heritage, 2008`, zh:`国家级非物质文化遗产 · 2008`, ja:`国家級無形文化遺産 · 2008`, ko:`국가급 무형문화유산 · 2008`, fr:`Patrimoine culturel immatériel national · 2008`, de:`Nationales immaterielles Kulturerbe · 2008`, es:`Patrimonio cultural inmaterial nacional · 2008`, ru:`Нац. нематериальное наследие · 2008` },
  'cred.3': { en:`Named by the Qianlong Emperor, 1752`, zh:`乾隆御赐其名 · 1752`, ja:`乾隆帝より命名 · 1752`, ko:`건륭제 친히 명명 · 1752`, fr:`Nommé par l'empereur Qianlong · 1752`, de:`Vom Qianlong-Kaiser benannt · 1752`, es:`Nombrado por el emperador Qianlong · 1752`, ru:`Назван императором Цяньлуном · 1752` },
  'cred.reviews': { zh:`各平台评价`, ja:`各サイトの評価`, ko:`리뷰 보기`, fr:`Avis & guides`, de:`Bewertungen`, es:`Reseñas`, ru:`Отзывы` },

  // ── Recognition section (Visit page): the imperial decree as the first review ──
  'rec.idx':   { zh:`赞誉`, ja:`評価`, ko:`평가`, fr:`Distinctions`, de:`Auszeichnungen`, es:`Reconocimiento`, ru:`Признание` },
  'rec.tag':   { zh:`誉满京城 · 始于 1752`, ja:`京を魅了 · 1752年より`, ko:`1752년부터 사랑받다`, fr:`Acclamé depuis 1752`, de:`Gefeiert seit 1752`, es:`Aclamado desde 1752`, ru:`Признан с 1752 года` },
  'rec.label': { zh:`第一份食评`, ja:`最初の評`, ko:`최초의 평가`, fr:`La première critique`, de:`Die erste Kritik`, es:`La primera reseña`, ru:`Первый отзыв` },
  'rec.quote': { zh:`京城之中，独此一处。`, ja:`都の中で、ただ一つの処。`, ko:`온 도성에서 오직 이곳뿐.`, fr:`Le seul endroit de son espèce dans toute la capitale.`, de:`Der einzige Ort seiner Art in der ganzen Hauptstadt.`, es:`El único lugar de su clase en toda la capital.`, ru:`Единственное место такого рода во всей столице.` },
  'rec.by':    { zh:`——乾隆帝，1752 年除夕`, ja:`——乾隆帝、1752年の大晦日`, ko:`— 건륭제, 1752년 섣달 그믐`, fr:`— L'empereur Qianlong, un soir de Nouvel An, 1752`, de:`— Kaiser Qianlong, an einem Silvesterabend 1752`, es:`— El emperador Qianlong, una víspera de Año Nuevo de 1752`, ru:`— Император Цяньлун, в канун Нового года 1752-го` },

  // ── Gifts / Shop (merch — 礼盒) ──
  'g.idx':   { zh:`礼盒`, ja:`ギフト`, ko:`선물`, fr:`Boutique`, de:`Geschenke`, es:`Regalos`, ru:`Подарки` },
  'g.tag':   { zh:`带一份回家`, ja:`お持ち帰り`, ko:`집으로 가져가기`, fr:`À emporter`, de:`Zum Mitnehmen`, es:`Para llevar`, ru:`Возьмите домой` },
  'g.label': { zh:`把都一处<br>带回家`, ja:`都一处を<br>お持ち帰り`, ko:`두이추를<br>집으로`, fr:`La maison,<br>à emporter`, de:`Das Haus,<br>für daheim`, es:`La casa,<br>para llevar`, ru:`Дом —<br>с собой` },
  'g.title': { zh:`把<em>传承</em><br>带回家`, ja:`<em>伝統</em>を<br>持ち帰る`, ko:`<em>전통</em>을<br>집으로`, fr:`Emportez la<br><em>tradition</em>`, de:`Die <em>Tradition</em><br>mit nach Hause`, es:`Llévese la<br><em>tradición</em>`, ru:`Заберите<br><em>традицию</em>` },
  'g.body':  { zh:`从国家级非遗的厨房，到您的餐桌——节令礼盒、可在家蒸制的速冻烧麦，以及来自这家 {YEARS} 年老店的纪念。`, ja:`国家級無形文化遺産の厨房から、あなたの食卓へ——季節のギフトボックス、家で蒸せる冷凍焼売、そして {YEARS} 年の老舗からの記念品。`, ko:`국가급 무형문화유산의 주방에서 당신의 식탁으로 — 명절 선물 세트, 집에서 찌는 냉동 사오마이, 그리고 {YEARS}년 노포의 기념품.`, fr:`De la cuisine classée patrimoine national à votre table — coffrets de fête, shaomai surgelés à cuire chez soi, et souvenirs d'une maison de {YEARS} ans.`, de:`Aus der Küche des nationalen Kulturerbes auf Ihren Tisch — Festtags-Geschenkboxen, gefrorene Shaomai zum Dämpfen daheim und Andenken eines {YEARS} Jahre alten Hauses.`, es:`De la cocina, patrimonio nacional, a su mesa — cajas de regalo festivas, shaomai congelados para cocer en casa y recuerdos de una casa de {YEARS} años.`, ru:`С кухни национального наследия — на ваш стол: праздничные наборы, замороженные шаомай для дома и сувениры заведения с {YEARS}-летней историей.` },
  'g.box.n':    { zh:`御礼礼盒`, ja:`御礼ギフトボックス`, ko:`황실 선물 세트`, fr:`Coffret impérial`, de:`Kaiserliche Geschenkbox`, es:`Caja de regalo imperial`, ru:`Императорский набор` },
  'g.box.d':    { zh:`手工烧麦 · 节令包装，中秋与春节首选。`, ja:`手包みの焼売・季節の化粧箱、中秋と春節に。`, ko:`수제 사오마이 · 명절 포장, 추석과 춘절에.`, fr:`Shaomai pliés à la main, écrin de fête — pour la mi-automne et le Nouvel An.`, de:`Handgefaltete Shaomai, festliche Verpackung — zum Mondfest und Frühlingsfest.`, es:`Shaomai hechos a mano, estuche festivo — para el Festival del Medio Otoño y el Año Nuevo.`, ru:`Шаомай ручной лепки, праздничная упаковка — к Празднику середины осени и Новому году.` },
  'g.frozen.n': { zh:`速冻烧麦`, ja:`冷凍焼売`, ko:`냉동 사오마이`, fr:`Shaomai surgelés`, de:`Tiefgekühlte Shaomai`, es:`Shaomai congelados`, ru:`Замороженные шаомай` },
  'g.frozen.d': { zh:`急冻封存，二十四褶完好——在家蒸 8 分钟即成。`, ja:`急速冷凍で二十四のひだそのまま——家で8分蒸すだけ。`, ko:`급속 냉동, 스물네 주름 그대로 — 집에서 8분만 찌면 완성.`, fr:`Surgélation rapide, vingt-quatre plis intacts — 8 minutes à la vapeur chez vous.`, de:`Schockgefroren, vierundzwanzig Falten intakt — daheim 8 Minuten dämpfen.`, es:`Ultracongelados, veinticuatro pliegues intactos — 8 minutos al vapor en casa.`, ru:`Шоковая заморозка, двадцать четыре складки целы — 8 минут на пару дома.` },
  'g.plaque.n': { zh:`"都一处"匾额复刻`, ja:`「都一处」扁額レプリカ`, ko:`'都一处' 편액 복각`, fr:`Réplique de la plaque 都一处`, de:`Replik der Tafel 都一处`, es:`Réplica de la placa 都一处`, ru:`Реплика таблички 都一处` },
  'g.plaque.d': { zh:`乾隆御赐之名，髹漆木雕，可悬于厅堂。`, ja:`乾隆帝御賜の名を、漆塗りの木彫で。`, ko:`건륭제가 내린 이름을 옻칠 목조로.`, fr:`Le nom décrété par Qianlong, en bois laqué.`, de:`Der von Qianlong verliehene Name, in lackiertem Holz.`, es:`El nombre concedido por Qianlong, en madera lacada.`, ru:`Имя, дарованное Цяньлуном, в лакированном дереве.` },
  'g.tea.n':    { zh:`老店茶`, ja:`老舗の茶`, ko:`노포의 차`, fr:`Thé de la maison`, de:`Haus-Tee`, es:`Té de la casa`, ru:`Чай заведения` },
  'g.tea.d':    { zh:`本店茶配，佐烧麦的热气而饮。`, ja:`店のブレンド茶、湯気のそばで一杯。`, ko:`집만의 블렌드 차, 김 곁에서 한 잔.`, fr:`Le mélange maison, à verser près de la vapeur.`, de:`Die Hausmischung, zum Dampf gereicht.`, es:`La mezcla de la casa, junto al vapor.`, ru:`Фирменный купаж — к горячему пару.` },
  'g.order': { zh:`门店选购，或微信咨询北京市内节令配送。`, ja:`店頭にてお求め、または WeChat で北京市内の季節配送をお問い合わせください。`, ko:`매장에서 구매하거나 위챗으로 베이징 시내 명절 배송을 문의하세요.`, fr:`En boutique, ou demandez sur WeChat la livraison festive dans Pékin.`, de:`Im Laden erhältlich, oder fragen Sie per WeChat nach Festtags-Lieferung in Peking.`, es:`En tienda, o pregunte por WeChat la entrega festiva en Pekín.`, ru:`В магазине или уточните в WeChat праздничную доставку по Пекину.` },

  // ── dynamic footer year (1738 — current) ──
  'footer.est': { en:`1738 to {NOW}`, zh:`1738 — {NOW}`, ja:`1738 — {NOW}`, ko:`1738 — {NOW}`, fr:`1738 — {NOW}`, de:`1738 — {NOW}`, es:`1738 — {NOW}`, ru:`1738 — {NOW}` },

  // ── per-language <title> (set from body[data-title-key]; en = static <title>) ──
  'title.home':   { zh:`都一处 · 京城烧麦老字号 · 始于 1738`, ja:`都一处 · 北京の焼売老舗 · 創業 1738`, ko:`두이추 都一处 · 베이징 사오마이 노포 · 1738`, fr:`都一处 Duyichu · maison de shaomai à Pékin · depuis 1738`, de:`都一处 Duyichu · Shaomai-Haus in Peking · seit 1738`, es:`都一处 Duyichu · casa de shaomai en Pekín · desde 1738`, ru:`都一处 Дуйичу · дом шаомай в Пекине · с 1738` },
  'title.origin': { zh:`起源 · 都一处`, ja:`起源 · 都一处`, ko:`기원 · 두이추 都一处`, fr:`Origine · 都一处 Duyichu`, de:`Ursprung · 都一处 Duyichu`, es:`Origen · 都一处 Duyichu`, ru:`Истоки · 都一处 Дуйичу` },
  'title.legacy': { zh:`传承 · 都一处`, ja:`伝承 · 都一处`, ko:`전통 · 두이추 都一处`, fr:`Héritage · 都一处 Duyichu`, de:`Erbe · 都一处 Duyichu`, es:`Legado · 都一处 Duyichu`, ru:`Наследие · 都一处 Дуйичу` },
  'title.craft':  { zh:`工艺 · 都一处`, ja:`技 · 都一处`, ko:`기예 · 두이추 都一处`, fr:`Savoir-faire · 都一处 Duyichu`, de:`Handwerk · 都一处 Duyichu`, es:`Oficio · 都一处 Duyichu`, ru:`Ремесло · 都一处 Дуйичу` },
  'title.visit':  { zh:`到访 · 都一处`, ja:`アクセス · 都一处`, ko:`오시는 길 · 두이추 都一处`, fr:`Visite · 都一处 Duyichu`, de:`Besuch · 都一处 Duyichu`, es:`Visita · 都一处 Duyichu`, ru:`Визит · 都一处 Дуйичу` },
  'title.menu':   { zh:`菜单 · 都一处`, ja:`メニュー · 都一处`, ko:`메뉴 · 두이추 都一处`, fr:`Menu · 都一处 Duyichu`, de:`Speisekarte · 都一处 Duyichu`, es:`Menú · 都一处 Duyichu`, ru:`Меню · 都一处 Дуйичу` },
  'title.process':{ en:`都一处, The Process, six moves, by hand`, zh:`工序 · 都一处 — 六道手工`, ja:`工程 · 都一处 — 六つの手仕事`, ko:`공정 · 두이추 都一处 — 여섯 번의 손길`, fr:`Le Procédé · 都一处 Duyichu — six gestes, à la main`, de:`Der Prozess · 都一处 Duyichu — sechs Handgriffe`, es:`El Proceso · 都一处 Duyichu — seis gestos, a mano`, ru:`Процесс · 都一处 Дуйичу — шесть движений вручную` },
  'title.shaomai':{ en:`都一处, The Shaomai, 24 folds, by hand`, zh:`烧麦 · 都一处 — 二十四褶，皆手工`, ja:`焼売 · 都一处 — 二十四のひだ、すべて手折り`, ko:`사오마이 · 두이추 都一处 — 스물네 겹, 모두 손으로`, fr:`Le Shaomai · 都一处 Duyichu — vingt-quatre plis, à la main`, de:`Das Shaomai · 都一处 Duyichu — vierundzwanzig Falten, von Hand`, es:`El Shaomai · 都一处 Duyichu — veinticuatro pliegues, a mano`, ru:`Шаомай · 都一处 Дуйичу — двадцать четыре складки, вручную` },
  'title.master': { en:`都一处, 吴华侠, the eighth generation keeper`, zh:`吴华侠 · 都一处 — 第八代传承人`, ja:`吴华侠 · 都一处 — 第八代の継承者`, ko:`우화샤 吴华侠 · 두이추 都一处 — 제8대 전승자`, fr:`吴华侠 Wu Huaxia · 都一处 Duyichu — la gardienne de huitième génération`, de:`吴华侠 Wu Huaxia · 都一处 Duyichu — die Hüterin der achten Generation`, es:`吴华侠 Wu Huaxia · 都一处 Duyichu — la guardiana de octava generación`, ru:`吴华侠 У Хуася · 都一处 Дуйичу — хранительница восьмого поколения` },
  'title.gifts':  { zh:`礼盒 · 都一处`, ja:`ギフト · 都一处`, ko:`선물 · 두이추 都一处`, fr:`Boutique · 都一处 Duyichu`, de:`Geschenke · 都一处 Duyichu`, es:`Regalos · 都一处 Duyichu`, ru:`Подарки · 都一处 Дуйичу` },

  /* Per-page meta DESCRIPTIONS — baked into each /<lang>/ page's <meta name="description">
     + og/twitter description by the prerender (scripts/prerender-i18n.mjs). en = the markup. */
  'meta.home':     { zh:`都一处——北京御赐烧麦老字号，乾隆赐名，自 1738 年起在前门大街以二十四道褶的烧麦待客，国家级非物质文化遗产。`, ja:`都一处——乾隆帝に名を賜った北京の焼売の老舗。1738 年より前門大街で二十四のひだの焼売を供する、国家級無形文化遺産。`, ko:`두이추——건륭제가 이름을 내린 베이징의 사오마이 노포. 1738년부터 첸먼대로에서 스물네 겹 사오마이를 내는 국가급 무형문화유산.`, fr:`都一处 Duyichu — maison de shaomai impériale de Pékin, nommée par l'empereur Qianlong, servant ses raviolis à 24 plis rue Qianmen depuis 1738. Patrimoine culturel immatériel national.`, de:`都一处 Duyichu — kaiserliches Shaomai-Haus in Peking, vom Qianlong-Kaiser benannt, serviert seit 1738 seine 24-fach gefalteten Teigtaschen an der Qianmen-Straße. Nationales immaterielles Kulturerbe.`, es:`都一处 Duyichu — casa imperial de shaomai de Pekín, nombrada por el emperador Qianlong, que sirve sus empanadillas de 24 pliegues en la calle Qianmen desde 1738. Patrimonio Cultural Inmaterial Nacional.`, ru:`都一处 Дуйичу — императорский дом шаомай в Пекине, названный императором Цяньлуном; подаёт пельмени в 24 складки на улице Цяньмэнь с 1738 года. Национальное нематериальное культурное наследие.` },
  'meta.heritage': { zh:`都一处近三百年传承：1738 年王瑞福创立，1752 年乾隆赐名，并列入国家级非物质文化遗产。`, ja:`都一处、三世紀におよぶ歩み——1738 年に王瑞福が創業、1752 年に乾隆帝が命名、国家級無形文化遺産に登録。`, ko:`두이추의 근 삼백 년——1738년 왕루이푸가 창업하고 1752년 건륭제가 이름을 내렸으며 국가급 무형문화유산에 등재.`, fr:`Près de trois siècles de 都一处 Duyichu : fondée par Wang Ruifu en 1738, nommée par l'empereur Qianlong en 1752, et inscrite au patrimoine culturel immatériel national.`, de:`Fast drei Jahrhunderte 都一处 Duyichu: 1738 von Wang Ruifu gegründet, 1752 vom Qianlong-Kaiser benannt und als nationales immaterielles Kulturerbe eingetragen.`, es:`Casi tres siglos de 都一处 Duyichu: fundada por Wang Ruifu en 1738, nombrada por el emperador Qianlong en 1752 e inscrita como Patrimonio Cultural Inmaterial Nacional.`, ru:`Почти три века 都一处 Дуйичу: основан Ван Жуйфу в 1738 году, назван императором Цяньлуном в 1752 году и внесён в список национального нематериального культурного наследия.` },
  'meta.process':  { en:`How one 都一处 Duyichu shaomai is made, six moves of the hand, unchanged since 1738, a wrapper scalded soft, a rim laced with the 走槌 rolling pin, 24 folds gathered at the crown, an open pomegranate mouth, a filling that turns with the season, and steam.`, zh:`一枚都一处烧麦如何做成——六道手工，自 1738 年至今未改：烫面开皮、走槌擀出荷叶边、二十四道褶、石榴嘴、时令馅、一屉清蒸。` },
  'meta.master':   { en:`吴华侠, Wu Huaxia, the eighth generation keeper of 都一处 shaomai at Duyichu craft, the hands behind the 24 folds, a deputy to the 全国人大, the national legislature of China, and keeper of a technique on the national register in China of Intangible Cultural Heritage.`, zh:`吴华侠——都一处烧麦制作技艺的第八代传承人：二十四道褶背后的一双手，全国人大代表，守护着一门列入国家级非物质文化遗产的手艺。` },
  'meta.shaomai':  { en:`都一处 shaomai at Duyichu in three dimensions, turn the folded by hand dumpling and read the craft, 24 pleats, the open pomegranate mouth, a lace thin rim. A National Intangible Cultural Heritage since 1738.`, zh:`都一处烧麦的三维呈现——转动这枚手折烧麦，细读其中手艺：二十四道褶、石榴般的开口、荷叶薄边。国家级非物质文化遗产，始于 1738。`, ja:`都一处の焼売を立体で——手折りの一品を回し、その技を読む。二十四のひだ、石榴のように開いた口、蓮の葉のように薄い縁。1738 年来の国家級無形文化遺産。`, ko:`두이추의 사오마이를 입체로——손으로 빚은 만두를 돌리며 기예를 읽다. 스물네 겹, 석류처럼 벌어진 입, 연잎처럼 얇은 가장자리. 1738년 이래 국가급 무형문화유산.`, fr:`Le shaomai de 都一处 Duyichu en trois dimensions — tournez le raviole plié à la main et lisez le savoir-faire : vingt-quatre plis, la bouche de grenade ouverte, un bord fin comme une feuille de lotus. Patrimoine culturel immatériel national depuis 1738.`, de:`Das Shaomai von 都一处 Duyichu dreidimensional — drehen Sie das von Hand gefaltete Täschchen und lesen Sie das Handwerk: vierundzwanzig Falten, der offene Granatapfelmund, ein hauchdünner Rand. Nationales immaterielles Kulturerbe seit 1738.`, es:`El shaomai de 都一处 Duyichu en tres dimensiones — gira el bocado plegado a mano y lee el oficio: veinticuatro pliegues, la boca de granada abierta, un borde fino como hoja de loto. Patrimonio Cultural Inmaterial Nacional desde 1738.`, ru:`Шаомай 都一处 Дуйичу в трёх измерениях — поверните слепленный вручную пельмень и прочтите ремесло: двадцать четыре складки, открытый гранатовый рот, тонкий, как лист лотоса, край. Национальное нематериальное культурное наследие с 1738 года.` },
  'meta.menu':     { zh:`都一处菜单：手工烧麦六种馅料，附过敏原标识——皮压至通透，捏出二十四道褶，对应二十四节气。`, ja:`都一处のメニュー：手折りの焼売を六種の餡で、アレルゲン表示付き。皮を透けるまで延ばし、二十四節気にちなむ二十四のひだに。`, ko:`두이추 메뉴: 손으로 빚은 사오마이 여섯 가지 소, 알레르기 표시 포함——투명하게 민 피를 스물네 절기를 따라 스물네 겹으로.`, fr:`La carte de 都一处 Duyichu : shaomai pliés à la main en six garnitures, avec étiquettes d'allergènes — une pâte rendue translucide et réunie en 24 plis, un par terme solaire.`, de:`Die Speisekarte von 都一处 Duyichu: handgefaltete Shaomai in sechs Füllungen, mit Allergen-Kennzeichnung — ein hauchdünn ausgerollter Teig, in 24 Falten gelegt, eine je Sonnenperiode.`, es:`La carta de 都一处 Duyichu: shaomai plegados a mano en seis rellenos, con etiquetas de alérgenos — una masa prensada translúcida y reunida en 24 pliegues, uno por término solar.`, ru:`Меню 都一处 Дуйичу: шаомай ручной лепки с шестью начинками и маркировкой аллергенов — тесто раскатано до прозрачности и собрано в 24 складки, по числу солнечных периодов.` },
  'meta.contact':  { zh:`到访北京都一处——三家门店、营业时间、人均价格、最近地铁、出租车司机卡片，以及面向境外宾客的订座。`, ja:`北京の都一处へ——三つの店舗、営業時間、価格、最寄り駅、タクシー運転手に見せるカード、海外のお客様のご予約。`, ko:`베이징 두이추를 방문하세요——세 매장, 영업시간, 가격, 가까운 지하철, 택시 기사용 카드, 해외 손님을 위한 예약.`, fr:`Visitez 都一处 Duyichu à Pékin — trois maisons, horaires, prix, le métro le plus proche, une carte pour votre chauffeur de taxi, et la réservation de table pour les visiteurs internationaux.`, de:`Besuchen Sie 都一处 Duyichu in Peking — drei Häuser, Öffnungszeiten, Preise, die nächste U-Bahn, eine Karte für Ihren Taxifahrer und Tischreservierungen für internationale Gäste.`, es:`Visite 都一处 Duyichu en Pekín — tres casas, horarios, precios, el metro más cercano, una tarjeta para su taxista y reservas de mesa para visitantes internacionales.`, ru:`Посетите 都一处 Дуйичу в Пекине — три дома, часы работы, цены, ближайшее метро, карточка для таксиста и бронирование столиков для зарубежных гостей.` },
};

let current = null;

function tr(key, lang) {
  if (lang === 'en') return null;            // en = page markup
  const row = T[key];
  return row && row[lang] != null ? row[lang] : null;
}

/* For scripts that need a string outside the DOM-attribute flow (e.g. the
   reservation confirmation). Falls back to the key's English, then the key. */
export function t(key) { const row = T[key] || {}; return row[current] != null ? row[current] : (row.en != null ? row.en : key); }
export function getLang() { return current || 'en'; }

// --- per-language URL routing (only active in the pre-rendered prod build) ---
// The build emits /<lang>/<page> static pages with <html data-prelang>. When
// present, switching language NAVIGATES to that page's URL in the new language
// (a full page load — consistent with the rest of the site's navigation, and it
// keeps the URL and its statically-translated content in sync). Without it
// (dev / single-URL build) we switch in place as before.
const isPrerendered = () => !!document.documentElement.dataset.prelang;
const langPrefix = () => { const p = document.documentElement.dataset.prelang; return p && p !== 'en' ? '/' + p : ''; };
function pageSeg() {
  let p = location.pathname.replace(/^\/(en|zh|ja|ko|fr|de|es|ru)(\/|$)/, '/');
  const seg = p.replace(/^\//, '');
  return (seg === '' || seg === 'index.html') ? '' : seg;
}
function langUrl(lang) { const s = pageSeg(); return lang === 'en' ? '/' + s : '/' + lang + '/' + s; }
function switchLang(lang) {
  if (!CODES.includes(lang)) return;
  if (isPrerendered()) {
    try { localStorage.setItem(STORE, lang); } catch (e) {}
    const url = langUrl(lang);
    if (url !== location.pathname) { location.href = url; return; }
  }
  applyLang(lang);
}

function applyLang(lang) {
  current = CODES.includes(lang) ? lang : 'en';
  const root = document.documentElement;
  root.setAttribute('lang', current === 'zh' ? 'zh-CN' : current);
  root.dataset.lang = current;
  try { localStorage.setItem(STORE, current); } catch (e) {}

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    if (el.dataset.i18nOrig === undefined) el.dataset.i18nOrig = el.innerHTML;
    const t = tr(el.dataset.i18n, current);
    const target = fillTokens(t != null ? t : el.dataset.i18nOrig);
    if (el.innerHTML !== target) {
      el.innerHTML = target;
      el.querySelectorAll('.reveal-text').forEach((s) => { s.style.opacity = '1'; s.style.transform = 'none'; });
    }
  });

  document.querySelectorAll('[data-i18n-ph]').forEach((el) => {
    if (el.dataset.i18nPhOrig === undefined) el.dataset.i18nPhOrig = el.getAttribute('placeholder') || '';
    const t = tr(el.dataset.i18nPh, current);
    el.setAttribute('placeholder', fillTokens(t != null ? t : el.dataset.i18nPhOrig));
  });

  // structural aria-labels + img alt that live in the HTML markup (en stays
  // from the markup; the original is stored so switching back to en restores it)
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    if (el.dataset.i18nAriaOrig === undefined) el.dataset.i18nAriaOrig = el.getAttribute('aria-label') || '';
    const v = tr(el.dataset.i18nAria, current);
    el.setAttribute('aria-label', fillTokens(v != null ? v : el.dataset.i18nAriaOrig));
  });
  document.querySelectorAll('[data-i18n-alt]').forEach((el) => {
    if (el.dataset.i18nAltOrig === undefined) el.dataset.i18nAltOrig = el.getAttribute('alt') || '';
    const v = tr(el.dataset.i18nAlt, current);
    el.setAttribute('alt', fillTokens(v != null ? v : el.dataset.i18nAltOrig));
  });

  // per-language <title> (SEO + shareability), from the page's data-title-key.
  // Capture the original (English) <title> so switching back to en restores it
  // instead of leaving the previous language's title in the tab.
  const tk = document.body && document.body.dataset.titleKey;
  if (tk) {
    if (document.body.dataset.titleOrig === undefined) document.body.dataset.titleOrig = document.title;
    const tt = tr(tk, current);
    document.title = fillTokens(tt != null ? tt : document.body.dataset.titleOrig);
  }

  // the nav / bottom switchers show the current language and open the chooser
  const meta = LANGS.find((l) => l.code === current);
  document.querySelectorAll('.lang-toggle').forEach((b) => {
    b.innerHTML = `<span class="lt-globe" aria-hidden="true">◷</span>${meta ? meta.native : 'EN'}`;
    b.setAttribute('aria-label', t('aria.changeLang'));
  });

  // JS-injected chrome that persists across language switches (modal + burger)
  const modalEl = document.getElementById('l10n');
  if (modalEl) {
    modalEl.setAttribute('aria-label', t('aria.selectLang'));
    const cl = modalEl.querySelector('.l10n-close');
    if (cl) cl.setAttribute('aria-label', t('aria.close'));
  }
  const burgerEl = document.querySelector('.nav-burger');
  if (burgerEl) burgerEl.setAttribute('aria-label', t('aria.menu'));

  // let the rest of the app react (e.g. the map relabels its markers)
  document.dispatchEvent(new CustomEvent('langchange', { detail: { lang: current } }));
}

/* ── auralee-style chooser: small centred modal, site visible behind ── */
let modal = null;
function buildModal() {
  if (modal) return modal;
  const wrap = document.createElement('div');
  wrap.id = 'l10n'; wrap.className = 'l10n-overlay';
  wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-label', t('aria.selectLang'));
  const rows = LANGS.map((l) =>
    `<li><button type="button" class="l10n-row" data-l="${l.code}">
       <span class="l10n-flag" aria-hidden="true">${l.flag}</span>
       <span class="l10n-native">${l.native}</span>
       <span class="l10n-en">${l.label}</span>
       <span class="l10n-check" aria-hidden="true">✓</span>
     </button></li>`).join('');
  wrap.innerHTML =
    `<div class="l10n-modal" role="document">
       <button class="l10n-close" type="button" aria-label="${t('aria.close')}">✕</button>
       <div class="l10n-brand">都一处</div>
       <div class="l10n-title">Select language · 选择语言</div>
       <ul class="l10n-list">${rows}</ul>
     </div>`;
  document.body.appendChild(wrap);
  wrap.addEventListener('click', (e) => { if (e.target === wrap) closeModal(); });        // backdrop closes
  wrap.querySelector('.l10n-close').addEventListener('click', closeModal);
  wrap.querySelectorAll('.l10n-row').forEach((btn) => {
    btn.addEventListener('click', () => { switchLang(btn.dataset.l); markActive(); closeModal(); });
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && wrap.classList.contains('open')) closeModal(); });
  modal = wrap;
  return wrap;
}
function markActive() {
  if (!modal) return;
  modal.querySelectorAll('.l10n-row').forEach((b) => b.classList.toggle('active', b.dataset.l === current));
}
function openModal(opener) {
  // capture the trigger explicitly — clicking a <button> doesn't focus it on
  // macOS Safari/Firefox, so document.activeElement would be unreliable here
  const ret = (opener && typeof opener.focus === 'function') ? opener : document.activeElement;
  buildModal(); markActive();
  playSwish(320);                          // a whisper of silk as the chooser slides in
  requestAnimationFrame(() => {
    modal.classList.add('open');
    requestAnimationFrame(() => trapFocus(modal, ret));   // focus only once the overlay is actually visible
  });
}
function closeModal() { if (modal && modal.classList.contains('open')) { modal.classList.remove('open'); releaseTrap(); } }

function injectToggles() {
  const nav = document.querySelector('nav');
  const navLinks = document.querySelector('nav .nav-links');
  if (navLinks && !navLinks.querySelector('.lang-toggle')) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'lang-toggle nav-lang';
    b.addEventListener('click', () => openModal(b));
    navLinks.appendChild(b);
  }
  // mobile hamburger — the desktop link row can't fit a phone, so collapse it
  if (nav && navLinks && !nav.querySelector('.nav-burger')) {
    const burger = document.createElement('button');
    burger.type = 'button'; burger.className = 'nav-burger'; burger.setAttribute('aria-label', t('aria.menu')); burger.setAttribute('aria-expanded', 'false');
    burger.innerHTML = '<span></span><span></span><span></span>';
    const closeNav = () => { if (!nav.classList.contains('open')) return; nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); releaseTrap(); };
    burger.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) { playSwish(260); trapFocus(navLinks, burger); } else releaseTrap();
    });
    navLinks.addEventListener('click', (e) => { if (e.target.closest('a')) closeNav(); });
    // Esc closes the menu (unless the language modal is the thing on top)
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !(modal && modal.classList.contains('open'))) closeNav();
    });
    nav.appendChild(burger);
  }
  // (the bottom .lang-bottom toggle was removed — the nav language toggle is the
  //  single, always-visible control; a second one read as out of place)

  // persistent Reserve CTA — booking one tap from anywhere (not on the Visit
  // page itself). Shown from the start on every page INCLUDING home, so a
  // first-time visitor can book/skip-ahead without waiting for the 3D entry to
  // finish (the preloader poster covers it during load; it surfaces with the
  // landing). main.js also re-asserts .show after entry (idempotent).
  const ns = document.querySelector('[data-barba-namespace]')?.dataset.barbaNamespace;
  if (ns !== 'contact' && !document.getElementById('reserve-cta')) {
    const a = document.createElement('a');
    a.id = 'reserve-cta'; a.href = langPrefix() + '/contact.html'; a.className = 'reserve-cta show';
    a.innerHTML = `<span class="rcta-dot"></span><span data-i18n="nav.reserve">Reserve</span>`;
    document.body.appendChild(a);
  }
}

export function initI18n() {
  injectToggles();
  // Pre-rendered page (<html data-prelang>): the markup is already in that
  // language — honour it over any stored preference and remember it, and never
  // pop the chooser (the visitor arrived on a language-specific URL on purpose).
  const pre = document.documentElement.dataset.prelang;
  if (pre && CODES.includes(pre)) {
    try { localStorage.setItem(STORE, pre); } catch (e) {}
    applyLang(pre);
    return;
  }
  let stored = null;
  try { stored = localStorage.getItem(STORE); } catch (e) {}
  if (CODES.includes(stored)) {
    applyLang(stored);
  } else {
    applyLang('en');     // sensible default while the chooser is open
    openModal();         // first visit → ask
  }
}


/* ═══════════════════════════════════════════════════════════════════════════
   AI-DRAFTED TRANSLATIONS — ja · ko · fr · de · es · ru (generated 2026-08-21).
   Fills the six non-Chinese languages for the 173 keys that were
   English + Chinese only (heritage-heavy). These are machine drafts kept apart
   from the human-authored T above and merged into it at load, so applyLang and
   the prerender emit them for the /ja/ /ko/ /fr/ /de/ /es/ /ru/ pages.
   → PENDING native-speaker / owner review before they are considered final.
   ═══════════════════════════════════════════════════════════════════════════ */
const _fillDrafts = {
 "mm.menu": {
  "ja": "六種の餡",
  "ko": "여섯 가지 소",
  "fr": "Les six farces",
  "de": "Die sechs Füllungen",
  "es": "Los seis rellenos",
  "ru": "Шесть начинок"
 },
 "mm.making": {
  "ja": "厨房の手仕事",
  "ko": "주방의 손길",
  "fr": "Le façonnage à la main",
  "de": "Die Handarbeit",
  "es": "La elaboración a mano",
  "ru": "Ручная работа"
 },
 "pv.h.store": {
  "ja": "何を、どこに保存するか",
  "ko": "무엇을, 어디에 저장하는가",
  "fr": "Ce qui est conservé, et où",
  "de": "Was gespeichert wird, und wo",
  "es": "Qué se almacena, y dónde",
  "ru": "Что хранится и где"
 },
 "cr.h.where": {
  "ja": "あなたが加われる場所",
  "ko": "함께할 수 있는 자리",
  "fr": "Où nous rejoindre",
  "de": "Wo Sie zu uns stoßen können",
  "es": "Dónde puede unirse a nosotros",
  "ru": "Где вы можете к нам присоединиться"
 },
 "home.craft.title": {
  "ja": "二十四のひだ、すべて手仕事",
  "ko": "스물네 개의 주름, 모두 손으로",
  "fr": "Vingt-quatre plis, à la main",
  "de": "Vierundzwanzig Falten, von Hand",
  "es": "Veinticuatro pliegues, a mano",
  "ru": "Двадцать четыре складки, вручную"
 },
 "hz.c1.body": {
  "ja": "Qianlong 三年、Shanxi の人 Wang Ruifu は南へ下って都に入り、Qianmen の Xianyukou の路地に小さな酒舗を開いた。店はまともな看板さえないほど小さく——あるのは自家醸造の焼酒、幾皿かの冷菜、そして界隈のどこよりも遅くまで灯る一つの灯りだけだった。",
  "ko": "Qianlong 3년, Shanxi 사람 Wang Ruifu는 남쪽으로 내려와 도성에 들어, Qianmen의 Xianyukou 골목에 작은 술집을 열었다. 가게는 변변한 간판 하나 없을 만큼 작아——손수 빚은 소주와 몇 가지 냉채, 그리고 이웃 어느 집보다 늦도록 밝혀 둔 등불 하나가 전부였다.",
  "fr": "La troisième année du règne de Qianlong, Wang Ruifu, un homme du Shanxi, descendit vers le sud jusqu'à la capitale et ouvrit une petite taverne dans une ruelle de Xianyukou, près de Qianmen. La boutique était si modeste qu'elle n'avait même pas d'enseigne digne de ce nom — seulement son eau-de-vie maison, quelques plats froids, et une lampe qui brûlait plus tard que celles du voisinage.",
  "de": "Im dritten Jahr der Regierung Qianlongs zog Wang Ruifu, ein Mann aus Shanxi, nach Süden in die Hauptstadt und eröffnete in einer Gasse von Xianyukou nahe Qianmen eine kleine Weinschänke. Der Laden war so klein, dass er nicht einmal ein ordentliches Schild besaß — nur den selbst gebrannten Schnaps, ein paar kalte Gerichte und eine Lampe, die länger brannte als die der Nachbarn.",
  "es": "En el tercer año del reinado de Qianlong, Wang Ruifu, un hombre de Shanxi, bajó hacia el sur a la capital y abrió una pequeña taberna en un callejón de Xianyukou, junto a Qianmen. El local era tan modesto que ni siquiera tenía un letrero digno — solo su aguardiente casero, unos cuantos platos fríos y una lámpara que ardía hasta más tarde que las del vecindario.",
  "ru": "На третий год правления Qianlong уроженец Shanxi по имени Wang Ruifu отправился на юг, в столицу, и открыл в переулке Xianyukou близ Qianmen маленькую винную лавку. Лавка была так мала, что не имела даже приличной вывески — лишь своё домашнее вино, несколько холодных закусок и фонарь, что горел дольше соседских."
 },
 "hz.c2.body": {
  "ja": "十四度の寒い冬を経た除夜、街じゅうが年越しのために店を閉ざしていた。微服で宮へ戻る途中の一人の客が、路地でただ一軒、門前の灯りだけが消えずにいるのを見て、温かい酒を一杯もとめて中へ入った。主客ともに大いに和み、客が屋号を尋ねると、店には名がなかった。客は笑って言った——「このような夜、これほど広い都にあって、開いているのはただ此処一処のみ」。その客こそ、Qianlong 帝その人であった。ほどなく宮中より御筆の扁額が届けられ、みずからしたためた三文字——都一处。",
  "ko": "열네 번의 겨울이 지난 섣달 그믐밤, 온 도성이 설을 쇠느라 문을 닫았다. 미복 차림으로 궁으로 돌아가던 한 손님이, 골목에서 오직 한 집만이 문 앞 등불을 끄지 않은 것을 보고, 따뜻한 술 한 잔을 청하러 들어섰다. 주인과 손님이 더없이 즐거웠는데, 손님이 상호를 묻자 가게에는 이름이 없었다. 손님이 웃으며 말했다——“이런 밤, 이 넓은 도성에서 문 연 곳은 오직 이 한 곳뿐이로구나.” 그 손님이 바로 Qianlong 황제였다. 얼마 지나지 않아 궁중에서 어필 편액이 내려왔으니, 친히 쓴 세 글자——都一处.",
  "fr": "Quatorze hivers plus tard, la nuit du réveillon du Nouvel An, la ville entière avait fermé ses portes pour la fête. Un client qui regagnait le palais en habits ordinaires vit que, dans la ruelle, une seule porte gardait sa lampe allumée ; il entra demander une coupe de vin chaud. L'hôte et le convive se plurent, et lorsque le client s'enquit de l'enseigne, la boutique n'avait pas de nom. Il dit en riant : « Par une nuit pareille, dans cette immense capitale, il n'est plus que cet unique endroit. » — ce client était l'empereur Qianlong. Peu après, le palais fit porter un panneau tracé de sa propre main, trois caractères de son pinceau : 都一处.",
  "de": "Vierzehn kalte Winter später, am Silvesterabend, hatte die ganze Stadt zum Neujahrsfest geschlossen. Ein Gast, der in schlichter Kleidung zum Palast zurückkehrte, sah, dass in der Gasse nur ein einziger Eingang noch seine Lampe brennen ließ, und trat ein, um einen Becher warmen Weins zu erbitten. Wirt und Gast fanden großes Gefallen aneinander; als der Gast nach dem Namen des Hauses fragte, hatte es keinen. Lachend sagte er: „In einer solchen Nacht gibt es in der ganzen weiten Hauptstadt nur diesen einen Ort.“ — dieser Gast war der Kaiser Qianlong. Bald darauf sandte der Palast eine Tafel von eigener Hand, drei Zeichen mit dem kaiserlichen Pinsel geschrieben: 都一处.",
  "es": "Catorce inviernos después, en la víspera del Año Nuevo, toda la ciudad había cerrado sus puertas por la fiesta. Un cliente que regresaba al palacio vestido de incógnito vio que, en el callejón, una sola puerta mantenía encendida su lámpara, y entró a pedir una copa de vino caliente. El anfitrión y el huésped congeniaron, y cuando el cliente preguntó por el nombre del local, la tienda no tenía ninguno. Riendo dijo: « En una noche así, en toda esta vasta capital, no queda más que este único lugar. » — aquel cliente era el emperador Qianlong. Poco después, el palacio envió una tabla trazada de su puño y letra, tres caracteres escritos con el pincel imperial: 都一处.",
  "ru": "Четырнадцать студёных зим спустя, в канун Нового года, весь город затворил двери ради праздника. Один гость, что возвращался во дворец в простом платье, увидел, что в переулке лишь у единственной двери ещё горит фонарь, и вошёл попросить чарку горячего вина. Хозяин и гость пришлись друг другу по душе; когда гость спросил, как называется заведение, у лавки не оказалось имени. Смеясь, он произнёс: « В такую ночь во всей огромной столице открыто лишь это одно-единственное место. » — тем гостем был сам император Qianlong. Вскоре из дворца доставили вывеску, начертанную его собственной рукой, три знака, писанные императорской кистью: 都一处."
 },
 "hz.d.pleats": {
  "ja": "二十四のひだ、頂に集いて",
  "ko": "스물네 개의 주름, 꼭대기에 모이다",
  "fr": "Vingt-quatre plis, rassemblés au sommet",
  "de": "Vierundzwanzig Falten, am Scheitel versammelt",
  "es": "Veinticuatro pliegues, reunidos en la cúspide",
  "ru": "Двадцать четыре складки, собранные на вершине"
 },
 "hz.c4.title": {
  "ja": "受け継がれる灯火",
  "ko": "이어지는 불씨",
  "fr": "La flamme transmise",
  "de": "Die weitergegebene Flamme",
  "es": "La llama que se transmite",
  "ru": "Огонь, передаваемый из рук в руки"
 },
 "hz.act3.en": {
  "ja": "宝を蔵する店",
  "ko": "보물을 간직한 가게",
  "fr": "La boutique au trésor",
  "de": "Der Laden mit dem Schatz",
  "es": "La tienda del tesoro",
  "ru": "Лавка, хранящая сокровище"
 },
 "hz.road.title": {
  "ja": "Shanxi の男、都へ来たる",
  "ko": "도성에 온 Shanxi 사내",
  "fr": "Un homme du Shanxi arrive dans la capitale",
  "de": "Ein Mann aus Shanxi kommt in die Hauptstadt",
  "es": "Un hombre de Shanxi llega a la capital",
  "ru": "Человек из Shanxi приходит в столицу"
 },
 "hz.gourd.body": {
  "ja": "まともな看板に描くほどの名もなかった。道行く人は門前に吊るされた酒の瓢箪だけを頼りに、親しみを込めて「酔いどれ瓢箪」と呼んだ。まる十四年、そこは賑わう路地のありふれた小店にすぎなかった——旨い酒、温かなもてなし、そして誰よりも長く灯りつづける明かり。",
  "ko": "간판에 새길 만한 이름조차 없었다. 지나는 이들은 문 앞에 걸린 술 호리병만으로 그곳을 알아보고, 다정하게 “취한 호리병”이라 불렀다. 꼬박 열네 해 동안, 그곳은 붐비는 골목의 또 하나의 작은 가게였을 뿐이다——좋은 술과 따뜻한 맞이, 그리고 누구보다 오래 타오르던 등불 하나.",
  "fr": "Elle n'avait pas de nom digne d'être peint sur une enseigne. Les passants ne la reconnaissaient qu'à la gourde de vin suspendue à sa porte, et l'appelaient tendrement « la gourde ivre ». Quatorze années durant, elle ne fut qu'une petite boutique de plus dans une ruelle animée — du bon vin, un accueil chaleureux, et une lampe qui brûlait plus longtemps que les autres.",
  "de": "Es hatte keinen Namen, der es wert gewesen wäre, auf ein Schild gemalt zu werden. Die Vorübergehenden erkannten es nur an der Weinkürbisflasche, die an seiner Tür hing, und nannten es liebevoll die „trunkene Kürbisflasche“. Vierzehn Jahre lang war es nur ein weiterer kleiner Laden in einer belebten Gasse — guter Wein, ein warmer Empfang und ein Licht, das länger brannte als die übrigen.",
  "es": "No tenía un nombre digno de pintarse en un letrero. Los transeúntes solo la reconocían por la calabaza de vino colgada a su puerta, y la llamaban con cariño « la calabaza ebria ». Durante catorce años fue una tiendecita más en un callejón bullicioso — buen licor, una acogida cálida y una luz que se prolongaba más que las demás.",
  "ru": "У неё не было имени, достойного вывески. Прохожие узнавали её лишь по винной тыкве-горлянке, что висела у двери, и ласково звали « хмельной горлянкой ». Целых четырнадцать лет она была всего лишь ещё одной лавочкой в шумном переулке — доброе вино, тёплый приём и огонёк, что горел дольше прочих."
 },
 "hz.shut.kicker": {
  "ja": "第二章 · 大晦日、1752年",
  "ko": "제2장 · 1752년 섣달 그믐",
  "fr": "Chapitre deux · Réveillon du Nouvel An, 1752",
  "de": "Kapitel zwei · Silvester, 1752",
  "es": "Capítulo dos · Víspera de Año Nuevo, 1752",
  "ru": "Глава вторая · Канун Нового года, 1752"
 },
 "hz.lamp.body": {
  "ja": "Qianmen の門のかたわらの路地に、ただ一つの戸口だけがなお灯っていた。その夜、一人の旅人が微服のまま宮へ戻ろうとしていた——寒く、飢え、どの店も戸を閉ざしている。やがて彼はその灯りを見つけ、光のほうへと歩を向けた。",
  "ko": "Qianmen 성문 곁 골목에, 오직 한 문간만이 여전히 은은한 빛을 흘리고 있었다. 그날 밤, 한 나그네가 미복 차림으로 궁으로 돌아가고 있었다——춥고 굶주린 데다, 집집마다 문을 닫아걸었다. 이윽고 그는 그 불빛을 보고, 빛을 향해 발길을 돌렸다.",
  "fr": "Dans la ruelle près de la porte de Qianmen, un seul seuil brillait encore. Cette nuit-là, un voyageur regagnait le palais en habits ordinaires — transi, affamé, trouvant chaque boutique close devant lui. Puis il aperçut la lumière, et se tourna vers elle.",
  "de": "In der Gasse neben dem Tor von Qianmen leuchtete noch ein einziger Eingang. In jener Nacht kehrte ein Reisender in schlichter Kleidung zum Palast zurück — fror, hungerte und fand jeden Laden vor sich verschlossen. Dann sah er das Licht und wandte sich ihm zu.",
  "es": "En el callejón junto a la puerta de Qianmen, un solo umbral seguía encendido. Aquella noche, un viajero regresaba al palacio vestido con ropa sencilla — con frío, hambriento y hallando cada local cerrado ante él. Entonces vio la luz y se volvió hacia ella.",
  "ru": "В переулке у ворот Qianmen светился лишь один-единственный вход. В ту ночь некий путник возвращался во дворец в простом платье — озябший, голодный, и всякая лавка была перед ним заперта. Потом он увидел свет и повернул к нему."
 },
 "hz.name.kicker": {
  "ja": "第二章 · 名を賜る",
  "ko": "제2장 · 이름을 하사받다",
  "fr": "Chapitre deux · Le nom",
  "de": "Kapitel zwei · Der Name",
  "es": "Capítulo dos · El nombre",
  "ru": "Глава вторая · Имя"
 },
 "hz.arr.body": {
  "ja": "相伝によれば、年が明けて間もなく、宮中の官吏が黄絹に包まれた扁額をかかえて路地をやって来た。その額には、御筆による三つの文字——都一处。名もなき小さな酒舗は、皇帝みずからその名を賜ったのである。",
  "ko": "전하는 바에 따르면, 설이 지난 지 얼마 되지 않아 궁중의 관리들이 황색 비단에 싼 편액을 안고 골목으로 내려왔다. 그 위에는 황제가 친히 쓴 세 글자——都一处. 이름 없던 작은 술집이, 한 황제로부터 그 이름을 하사받은 것이다.",
  "fr": "Peu après le Nouvel An, dit-on, des officiers du palais descendirent la ruelle, portant un panneau enveloppé de soie impériale. Y figuraient, de la main même de l'empereur, trois caractères — 都一处. La petite taverne sans nom avait reçu le sien d'un empereur.",
  "de": "Nicht lange nach dem Neujahrsfest, so erzählt man, kamen Palastbeamte die Gasse herab und trugen eine in kaiserliche Seide gehüllte Tafel. Darauf standen, von des Kaisers eigener Hand, drei Zeichen — 都一处. Der namenlosen kleinen Weinschänke hatte ein Kaiser ihren Namen gegeben.",
  "es": "No mucho después del Año Nuevo, según cuenta la historia, oficiales del palacio bajaron por el callejón portando una tabla envuelta en seda imperial. En ella, de puño y letra del emperador, había tres caracteres — 都一处. La pequeña taberna sin nombre había recibido su nombre de un emperador.",
  "ru": "Вскоре после Нового года, как гласит предание, дворцовые чиновники спустились по переулку, неся вывеску, обёрнутую императорским шёлком. На ней рукою самого императора были начертаны три знака — 都一处. Безымянная винная лавочка получила своё имя от императора."
 },
 "hz.dragon.kicker": {
  "ja": "第三章 · 店の宝",
  "ko": "제3장 · 가게의 보물",
  "fr": "Chapitre trois · Le trésor",
  "de": "Kapitel drei · Der Schatz",
  "es": "Capítulo tres · El tesoro",
  "ru": "Глава третья · Сокровище"
 },
 "hz.renown.body": {
  "ja": "御筆の額を高々と掲げてよりこの方、店の運は大きく開けた。行き交う文人たちは、これを都の見聞録に書き留めた。その酒と温かなもてなしは、かつて筵掛けの小屋が建っていた場所に、織るがごとき客を招いた。「都に唯一つ」であったこの店は、それ自身が都の名所の一つとなったのである。",
  "ko": "어필 편액을 문 위에 높이 건 뒤로, 가게의 운은 크게 트였다. 오가는 문인들은 그곳을 도성 견문록에 적어 넣었고, 그 술과 따뜻한 인심은 한때 거적 움막이 서 있던 자리에 구름 같은 손님을 불러들였다. 도성에 ‘오직 한 곳’이던 그곳이, 스스로 도성의 명소 하나가 된 것이다.",
  "fr": "Le panneau impérial au-dessus de sa porte fit la fortune de la boutique. Les lettrés de passage la consignèrent dans leurs chroniques de la ville ; son vin et son accueil attirèrent les foules là où ne s'était dressé qu'un appentis de nattes. Le seul endroit de la capitale était devenu lui-même l'un des hauts lieux de la capitale.",
  "de": "Mit der kaiserlichen Tafel über der Tür war das Glück des Ladens gemacht. Reisende Gelehrte schrieben ihn in ihre Berichte über die Stadt; sein Wein und sein Empfang zogen Scharen dorthin, wo einst nur ein Mattenschuppen gestanden hatte. Der einzige Ort der Hauptstadt war selbst zu einem ihrer Wahrzeichen geworden.",
  "es": "Con la tabla imperial sobre su puerta, la fortuna del local quedó hecha. Los eruditos de paso lo consignaron en sus crónicas de la ciudad; su vino y su acogida atrajeron multitudes allí donde antes solo había un cobertizo de esteras. El único lugar de la capital se había convertido él mismo en uno de los emblemas de la capital.",
  "ru": "Императорская вывеска над дверью принесла лавке удачу. Странствующие книжники заносили её в свои описания столицы; её вино и радушие привлекали толпы туда, где прежде стоял лишь навес из циновок. Единственное место в столице само стало одной из её достопримечательностей."
 },
 "hz.rep.kicker": {
  "ja": "第五章 · 民国期",
  "ko": "제5장 · 민국 시대",
  "fr": "Chapitre cinq · La République",
  "de": "Kapitel fünf · Die Republik",
  "es": "Capítulo cinco · La República",
  "ru": "Глава пятая · Республика"
 },
 "hz.endure.body": {
  "ja": "1949年ののち、店は公私合営の字号となった。常連であった詩人 Guo Moruo が、新たな扁額を揮毫した。1964年、店は Qianmen 大街へ移った。その古き名は一時のあいだ棚上げにされ——1981年、「都一处」の三文字が、ふたたび門楣に掲げられた。",
  "ko": "1949년 이후, 가게는 공사합영(公私合營)의 상호가 되었다. 단골이던 시인 Guo Moruo가 새 편액을 써 주었다. 1964년, 가게는 Qianmen 대가로 옮겼다. 그 옛 이름은 한동안 밀려나 있었으나——1981년, ‘都一处’ 세 글자가 다시 문 위에 내걸렸다.",
  "fr": "Après 1949, la boutique devint une maison à gestion mixte public-privé ; le poète Guo Moruo, habitué de ses tables, lui traça une nouvelle enseigne. En 1964, elle s'installa rue Qianmen. Son ancien nom fut, un temps, mis de côté — et en 1981, les caractères 都一处 furent de nouveau hissés au-dessus de la porte.",
  "de": "Nach 1949 wurde der Laden zu einem gemischt staatlich-privaten Haus; der Dichter Guo Moruo, Stammgast an seinen Tischen, schrieb ihm ein neues Schild. 1964 zog er in die Qianmen-Straße. Sein alter Name wurde eine Zeit lang beiseitegelegt — und 1981 wurde 都一处 wieder über der Tür angebracht.",
  "es": "Después de 1949, el local pasó a ser una casa de gestión mixta público-privada; el poeta Guo Moruo, asiduo de sus mesas, le trazó un nuevo letrero. En 1964 se trasladó a la calle Qianmen. Su antiguo nombre quedó, por un tiempo, apartado — y en 1981, los caracteres 都一处 se alzaron de nuevo sobre la puerta.",
  "ru": "После 1949 года лавка стала предприятием совместного государственно-частного управления; поэт Guo Moruo, завсегдатай её столов, начертал ей новую вывеску. В 1964 году она переехала на улицу Qianmen. Её старое имя на время отложили — а в 1981 году знаки 都一处 вновь подняли над дверью."
 },
 "hz.seasons.pin": {
  "ja": "蓮の葉のように薄いあの縁は、走槌で延ばされる——幾つもの頭を持つこの麺棒は、ほかのどの厨房にも見あたらない。小麦粉から蒸籠まで、そのあいだには十六の工程があり、そのどれもが手仕事である。",
  "ko": "연잎처럼 얇은 그 가장자리는 走槌로 밀어 낸다——여러 개의 머리가 달린 이 밀방망이는 다른 어느 주방에서도 볼 수 없다. 밀가루에서 찜통에 이르기까지, 그 사이에는 열여섯 단계가 놓여 있으며, 하나하나가 모두 손으로 이루어진다.",
  "fr": "Ce bord fin comme de la dentelle est étalé au 走槌, un rouleau à plusieurs têtes qu'on ne trouve dans aucune autre cuisine. Seize étapes distinctes, chacune à la main, séparent la farine du panier-vapeur.",
  "de": "Der spitzenfeine Rand wird mit dem 走槌 ausgerollt, einem vielköpfigen Nudelholz, das in keiner anderen Küche zu finden ist. Sechzehn einzelne Arbeitsschritte, jeder von Hand, liegen zwischen Mehl und Dämpfkorb.",
  "es": "El borde fino como el encaje se estira con el 走槌, un rodillo de varias cabezas que no se halla en ninguna otra cocina. Dieciséis pasos distintos, cada uno a mano, median entre la harina y la vaporera.",
  "ru": "Тончайший, кружевной край раскатывают инструментом 走槌 — многоголовой скалкой, какой не найти ни в одной другой кухне. Шестнадцать отдельных операций, и каждая — вручную, отделяют муку от пароварки."
 },
 "ms.role": {
  "ja": "都一处の shaomai 製作技芸の守り手——二十四のひだの背後にある一双の手。",
  "ko": "都一处 shaomai 제작 기예의 지킴이——스물네 개의 주름 뒤에 있는 두 손.",
  "fr": "Gardienne du savoir-faire des shaomai de 都一处 — les mains derrière les vingt-quatre plis.",
  "de": "Hüterin der shaomai-Kunst von 都一处 — die Hände hinter den vierundzwanzig Falten.",
  "es": "Guardiana del arte del shaomai de 都一处 — las manos tras los veinticuatro pliegues.",
  "ru": "Хранительница искусства приготовления shaomai 都一处 — руки, стоящие за двадцатью четырьмя складками."
 },
 "ms.f1": {
  "ja": "技芸の第八代伝承者",
  "ko": "기예의 제8대 전승자",
  "fr": "Héritière de la huitième génération de ce savoir-faire",
  "de": "Erbin des Handwerks in der achten Generation",
  "es": "Heredera de la octava generación de este oficio",
  "ru": "Наследница ремесла в восьмом поколении"
 },
 "ms.cta.heritage": {
  "ja": "全物語、1738年より →",
  "ko": "전체 이야기, 1738년부터 →",
  "fr": "L'histoire complète, depuis 1738 →",
  "de": "Die ganze Geschichte, seit 1738 →",
  "es": "La historia completa, desde 1738 →",
  "ru": "Полная история, с 1738 года →"
 },
 "hz.tl.1738": {
  "ja": "<b>創業。</b>Wang Ruifu が Qianmen の門のかたわらに小さな酒舗を開く。",
  "ko": "<b>창업.</b> Wang Ruifu가 Qianmen 성문 곁에 작은 술집을 연다.",
  "fr": "<b>Fondation.</b> Wang Ruifu ouvre une petite taverne près de la porte de Qianmen.",
  "de": "<b>Gegründet.</b> Wang Ruifu eröffnet eine kleine Weinschänke am Tor von Qianmen.",
  "es": "<b>Fundación.</b> Wang Ruifu abre una pequeña taberna junto a la puerta de Qianmen.",
  "ru": "<b>Основание.</b> Wang Ruifu открывает маленькую винную лавку у ворот Qianmen."
 },
 "hz.tl.1981": {
  "ja": "<b>都一处</b>の名が、扉の上にふたたび掲げられる。",
  "ko": "<b>都一处</b>라는 이름이 다시 문 위에 걸린다.",
  "fr": "Le nom <b>都一处</b> est de nouveau apposé au-dessus de la porte.",
  "de": "Der Name <b>都一处</b> wird wieder über der Tür angebracht.",
  "es": "El nombre <b>都一处</b> vuelve a colocarse sobre la puerta.",
  "ru": "Имя <b>都一处</b> вновь водружают над дверью."
 },
 "faq.title": {
  "ja": "よくあるご質問",
  "ko": "자주 묻는 질문",
  "fr": "Questions fréquentes",
  "de": "Häufige Fragen",
  "es": "Preguntas frecuentes",
  "ru": "Частые вопросы"
 },
 "faq.a3": {
  "ja": "はい——六種の餡のうち一種は野菜（精進）の餡で、いずれの餡もアレルゲンを表示しております（すべて小麦を含みます）。ご予約の際に、アレルギーがございましたらお知らせください。",
  "ko": "네——여섯 가지 소 가운데 하나는 채소 소이며, 모든 소에는 알레르겐이 표시되어 있습니다(전부 밀을 포함합니다). 예약하실 때 알레르기가 있으시면 알려 주십시오.",
  "fr": "Oui — l'une des six farces est végétale, et chaque farce est étiquetée par allergène (toutes contiennent du blé). Merci de nous signaler toute allergie au moment de la réservation.",
  "de": "Ja — eine der sechs Füllungen ist vegetarisch, und jede Füllung ist nach Allergenen gekennzeichnet (alle enthalten Weizen). Bitte teilen Sie uns bei der Reservierung etwaige Allergien mit.",
  "es": "Sí — uno de los seis rellenos es vegetal, y cada relleno está etiquetado por alérgeno (todos contienen trigo). Por favor, indíquenos cualquier alergia al hacer la reserva.",
  "ru": "Да — одна из шести начинок овощная, и каждая начинка снабжена маркировкой аллергенов (все содержат пшеницу). Пожалуйста, сообщите нам о любой аллергии при бронировании."
 },
 "faq.a6": {
  "ja": "まったく問題ございません。フロントは英語で対応でき、本サイトは八言語に対応し、メニューにはアレルゲン表示がございます。ご来店の際に、本ページまたはご予約をお見せください。",
  "ko": "전혀 문제 없습니다. 프런트에서 영어로 도와드릴 수 있고, 본 사이트는 여덟 개 언어를 제공하며, 메뉴에는 알레르겐이 표시되어 있습니다. 방문하실 때 이 페이지나 예약 내역을 보여 주십시오.",
  "fr": "Pas du tout. Notre accueil peut vous aider en anglais, ce site est en huit langues, et le menu indique les allergènes. Présentez cette page ou votre réservation à votre arrivée.",
  "de": "Überhaupt nicht. Unser Empfang hilft Ihnen auf Englisch, diese Website gibt es in acht Sprachen, und die Speisekarte ist mit Allergenen gekennzeichnet. Zeigen Sie bei Ihrer Ankunft diese Seite oder Ihre Reservierung.",
  "es": "En absoluto. Nuestra recepción puede ayudarle en inglés, este sitio está en ocho idiomas y el menú indica los alérgenos. Muestre esta página o su reserva al llegar.",
  "ru": "Вовсе нет. Наша стойка регистрации поможет вам на английском, сайт доступен на восьми языках, а в меню указаны аллергены. Покажите эту страницу или вашу бронь по прибытии."
 },
 "mm.heritage": {
  "ja": "1738年創業",
  "ko": "1738년 창업",
  "fr": "Depuis 1738",
  "de": "Seit 1738",
  "es": "Desde 1738",
  "ru": "С 1738 года"
 },
 "mm.keeper": {
  "ja": "味の守り手",
  "ko": "맛의 수호자",
  "fr": "Le gardien",
  "de": "Der Hüter",
  "es": "El guardián",
  "ru": "Хранитель"
 },
 "pv.h.rights": {
  "ja": "あなたの選択",
  "ko": "귀하의 선택",
  "fr": "Vos choix",
  "de": "Ihre Auswahl",
  "es": "Sus opciones",
  "ru": "Ваш выбор"
 },
 "cr.h.look": {
  "ja": "私たちが求める人",
  "ko": "우리가 찾는 사람",
  "fr": "Ceux que nous recherchons",
  "de": "Wen wir suchen",
  "es": "A quién buscamos",
  "ru": "Кого мы ищем"
 },
 "home.craft.lede": {
  "ja": "皮は一枚ずつ麺棒で透けるほど薄く延ばし、二十四のひだ――一年の節気それぞれに一つずつ――に寄せ集めて、花のように開かせます。宮廷の時代から、少しも変わることなく。",
  "ko": "껍질은 하나하나 밀대로 눌러 비칠 만큼 얇게 편 뒤, 한 해의 절기마다 하나씩 스물네 개의 주름으로 오므리면 꽃처럼 피어납니다. 황실 시대 이래로 변함이 없습니다.",
  "fr": "Chaque feuille est aplatie au rouleau jusqu'à devenir translucide, puis rassemblée en vingt-quatre plis — un pour chaque terme solaire de l'année — qui s'ouvrent comme une fleur. Inchangé depuis l'époque impériale.",
  "de": "Jede Teighülle wird mit dem Rollholz hauchdünn und durchscheinend ausgerollt und dann in vierundzwanzig Falten gelegt – eine für jede Sonnenperiode des Jahres –, die sich wie eine Blüte öffnen. Unverändert seit der Kaiserzeit.",
  "es": "Cada envoltura se prensa con el rodillo hasta quedar traslúcida y luego se recoge en veinticuatro pliegues —uno por cada período solar del año— que se abren como una flor. Sin cambios desde la época imperial.",
  "ru": "Каждый листок теста раскатывают скалкой до полупрозрачности, а затем собирают в двадцать четыре складки — по одной на каждый солнечный период года, — и они раскрываются, словно цветок. Неизменно со времён империи."
 },
 "hz.c1.cap": {
  "ja": "Wang Ruifuの小さな酒場、Xianyukou横丁――イラスト制作中。",
  "ko": "Wang Ruifu의 작은 술집, Xianyukou 골목 — 삽화 작업 중.",
  "fr": "La petite taverne de Wang Ruifu, ruelle de Xianyukou — illustration en cours.",
  "de": "Wang Ruifus kleine Weinschenke, Xianyukou-Gasse – Illustration in Arbeit.",
  "es": "La pequeña taberna de Wang Ruifu, callejón de Xianyukou — ilustración en proceso.",
  "ru": "Маленькая винная лавка Wang Ruifu, переулок Xianyukou — иллюстрация в работе."
 },
 "hz.c2.plaqueCap": {
  "ja": "Duyichu――「都にただ一処」、Qianlong帝みずからの御筆、1752年。",
  "ko": "Duyichu — '도성에 오직 이곳뿐', Qianlong 황제의 친필, 1752년.",
  "fr": "Duyichu — « dans la capitale, ce lieu et nul autre », calligraphié de la main même de l'empereur Qianlong, 1752.",
  "de": "Duyichu – „in der Hauptstadt nur dieser eine Ort“, eigenhändig kalligrafiert von Kaiser Qianlong, 1752.",
  "es": "Duyichu — «en la capital, solo este lugar», caligrafiado de puño y letra por el emperador Qianlong, 1752.",
  "ru": "Duyichu — «в столице лишь это место», собственноручно начертано императором Qianlong, 1752 год."
 },
 "hz.d.mouth": {
  "ja": "上は閉じず――「石榴口」",
  "ko": "위는 여미지 않은 채 — '석류 입'",
  "fr": "Ouvert sur le dessus — la « bouche de grenade »",
  "de": "Oben offen – der „Granatapfelmund“",
  "es": "Abierto por arriba — la «boca de granada»",
  "ru": "Открыт сверху — «гранатовый зёв»"
 },
 "hz.c4.body": {
  "ja": "王朝は倒れ、民国も去った。だがこの小さな酒場は、老舗となった。1956年に公私合営となり、通りの北側のより広い店へ移る。2008年には、shaomaiの製法が国家級無形文化遺産に登録された。今日、Bianyifangグループのもとで、職人たちは今なお一つひとつのshaomaiに二十四のひだをきっちりと寄せる――かつてあの灯が真夜中を過ぎても灯っていた、Qianmenのあの古い通りで。",
  "ko": "왕조는 무너지고 민국도 오갔지만, 이 작은 술집은 노포가 되었다. 1956년 공사합영으로 거리 북쪽의 더 넓은 자리로 옮겼고, 2008년에는 shaomai 제작 기예가 국가급 무형문화유산에 등재되었다. 오늘날 Bianyifang 그룹 아래에서 장인들은 여전히 shaomai 하나하나에 스물네 개의 주름을 온전히 잡는다 — 그 옛날 등불이 자정을 넘겨 밝혀지던, Qianmen의 그 오래된 거리에서.",
  "fr": "La dynastie s'effondra, la République vint puis s'en alla ; mais cette petite taverne, elle, devint une maison réputée. En 1956, elle passa en gestion mixte public-privé et s'installa dans un local plus vaste, au nord de la rue ; en 2008, l'art de façonner le shaomai entra au patrimoine culturel immatériel national. Aujourd'hui, au sein du groupe Bianyifang, les maîtres plient encore chaque shaomai en vingt-quatre plis exactement — sur cette vieille rue de Qianmen, là même où, jadis, une lampe brûlait passé minuit.",
  "de": "Die Dynastie stürzte, die Republik kam und ging – doch diese kleine Weinschenke wurde zu einem altehrwürdigen Haus. 1956 ging sie in eine öffentlich-private Trägerschaft über und zog in ein größeres Ladenlokal auf der Nordseite der Straße; 2008 wurde die Kunst der shaomai-Herstellung in das nationale Verzeichnis des immateriellen Kulturerbes aufgenommen. Heute, unter dem Dach der Bianyifang-Gruppe, legen die Meister noch immer jeden shaomai in genau vierundzwanzig Falten – in jener alten Straße von Qianmen, dort, wo einst eine Lampe bis über Mitternacht brannte.",
  "es": "La dinastía cayó, la República vino y se fue; pero esta pequeña taberna se convirtió en una casa de renombre. En 1956 pasó a régimen mixto público-privado y se trasladó a un local más amplio, en el lado norte de la calle; en 2008, el arte de elaborar el shaomai entró en el patrimonio cultural inmaterial nacional. Hoy, bajo el grupo Bianyifang, los maestros siguen plegando cada shaomai en veinticuatro pliegues exactos — en aquella vieja calle de Qianmen, allí donde, antaño, una lámpara ardía pasada la medianoche.",
  "ru": "Династия пала, Республика пришла и ушла — а эта маленькая винная лавка стала прославленным старинным домом. В 1956 году она перешла в совместное государственно-частное владение и переехала в более просторное помещение на северной стороне улицы; в 2008 году искусство приготовления shaomai было внесено в национальный реестр нематериального культурного наследия. Сегодня, под крылом группы Bianyifang, мастера по-прежнему собирают каждый shaomai ровно в двадцать четыре складки — на той самой старой улице Qianmen, там, где когда-то лампа горела за полночь."
 },
 "hz.act4.en": {
  "ja": "看板",
  "ko": "간판",
  "fr": "La signature",
  "de": "Das Markenzeichen",
  "es": "El sello",
  "ru": "Визитная карточка"
 },
 "hz.road.body": {
  "ja": "Qianlong三年、Wang RuifuというShanxiの男が故郷の山々を離れ、南へBeijingへと下った。同郷の会館の助けを借りて、彼はQianmenの門のすぐ外に小さな酒場を構えた――のちにその名を授けることになる王朝よりも長らえる一軒の店、その第一歩であった。",
  "ko": "Qianlong 3년, Wang Ruifu라는 Shanxi 사람이 고향의 산들을 떠나 남쪽 Beijing으로 내려왔다. 동향 회관의 도움으로 그는 Qianmen 성문 바로 밖에 작은 술집을 열었다 — 훗날 그 이름을 지어 줄 바로 그 왕조보다도 오래 살아남을 한 노포의 첫걸음이었다.",
  "fr": "La troisième année du règne de Qianlong, un homme du nom de Wang Ruifu quitta les collines du Shanxi et descendit jusqu'à Beijing. Avec l'appui de la guilde de sa province natale, il ouvrit une petite taverne juste à l'extérieur de la porte de Qianmen — le premier pas d'une maison qui allait survivre à la dynastie même sur le point de la nommer.",
  "de": "Im dritten Jahr der Regierung Qianlongs verließ ein Mann namens Wang Ruifu die Berge von Shanxi und zog hinab nach Beijing. Mit der Hilfe der Landsmannschaft seiner Heimatprovinz eröffnete er eine kleine Weinschenke unmittelbar vor dem Tor von Qianmen – der erste Schritt eines Hauses, das die Dynastie, die ihm bald ihren Namen geben sollte, überdauern würde.",
  "es": "En el tercer año del reinado de Qianlong, un hombre llamado Wang Ruifu dejó las montañas de Shanxi y bajó hasta Beijing. Con la ayuda del gremio de su provincia natal, abrió una pequeña taberna justo a las afueras de la puerta de Qianmen — el primer paso de una casa que sobreviviría a la mismísima dinastía que estaba a punto de darle nombre.",
  "ru": "На третьем году правления Qianlong человек по имени Wang Ruifu покинул горы Shanxi и спустился в Beijing. При поддержке гильдии земляков из родной провинции он открыл маленькую винную лавку у самых ворот Qianmen — первый шаг дома, которому суждено было пережить саму династию, что вот-вот даст ему имя."
 },
 "hz.gourd.cap": {
  "ja": "酒葫芦 · 屋号の代わりを務めた酒の瓢箪。",
  "ko": "酒葫芦 · 상호를 대신한 술 호리병.",
  "fr": "酒葫芦 · la gourde à vin qui tenait lieu d'enseigne.",
  "de": "酒葫芦 · der Weinkürbis, der den Namen ersetzte.",
  "es": "酒葫芦 · la calabaza de vino que hacía las veces de nombre.",
  "ru": "酒葫芦 · винная тыква-горлянка, что заменяла вывеску."
 },
 "hz.shut.title": {
  "ja": "町じゅうが戸を閉ざす",
  "ko": "온 성이 문을 닫다",
  "fr": "Toute la ville ferme ses portes",
  "de": "Die Stadt verriegelt ihre Türen",
  "es": "La ciudad entera cierra sus puertas",
  "ru": "Весь город запирает двери"
 },
 "hz.lamp.cap": {
  "ja": "大いなる都で、なお開いている唯一の扉。",
  "ko": "드넓은 도성에서 홀로 열려 있는 단 하나의 문.",
  "fr": "La seule porte encore ouverte dans toute la capitale.",
  "de": "Die einzige Tür, die in der ganzen Hauptstadt noch offen steht.",
  "es": "La única puerta aún abierta en toda la capital.",
  "ru": "Единственная дверь, что осталась открытой во всей столице."
 },
 "hz.name.title": {
  "ja": "「ただ一処」",
  "ko": "'오직 이곳뿐'",
  "fr": "« Ce lieu et nul autre »",
  "de": "„Der einzige Ort“",
  "es": "«El único lugar»",
  "ru": "«Единственное место»"
 },
 "hz.arr.cap": {
  "ja": "御笔亲题 · 三つの文字は、いずれも皇帝みずからの手による。",
  "ko": "御笔亲题 · 세 글자 모두 황제의 친필이다.",
  "fr": "御笔亲题 · trois caractères tracés de la main même de l'empereur.",
  "de": "御笔亲题 · drei Schriftzeichen, von der Hand des Kaisers selbst.",
  "es": "御笔亲题 · tres caracteres de la propia mano del emperador.",
  "ru": "御笔亲题 · три иероглифа, начертанные собственной рукой императора."
 },
 "hz.dragon.title": {
  "ja": "土龍",
  "ko": "대지의 용",
  "fr": "Le dragon de terre",
  "de": "Der Erddrache",
  "es": "El dragón de tierra",
  "ru": "Земляной дракон"
 },
 "hz.renown.cap": {
  "ja": "名もなき屋台から、Beijingじゅうに名を知られた店へ。",
  "ko": "이름 없는 노점에서, Beijing 전역에 이름난 상호로.",
  "fr": "D'un étal sans nom à une enseigne connue dans tout Beijing.",
  "de": "Von einem namenlosen Stand zu einem in ganz Beijing bekannten Namen.",
  "es": "De un puesto sin nombre a un nombre conocido en todo Beijing.",
  "ru": "От безымянного лотка до имени, известного всему Beijing."
 },
 "hz.rep.title": {
  "ja": "苦しい歳月も、味は変えず",
  "ko": "고단한 시절에도, 맛은 그대로",
  "fr": "Des années maigres, tenues avec honnêteté",
  "de": "Magere Jahre, redlich bewahrt",
  "es": "Años de escasez, guardados con honradez",
  "ru": "Скудные годы, честно сбережённые"
 },
 "hz.endure.cap": {
  "ja": "公私合営 · Guo Moruoが扁額を揮毫 · 1964年 Qianmen大街へ移転 · 1981年 旧名に復す。",
  "ko": "공사합영 · Guo Moruo가 편액을 씀 · 1964년 Qianmen 대가로 이전 · 1981년 옛 이름 회복.",
  "fr": "Capital mixte public-privé · plaque calligraphiée par Guo Moruo · 1964, transfert avenue Qianmen · 1981, retour au nom d'origine.",
  "de": "Öffentlich-private Trägerschaft · Tafel kalligrafiert von Guo Moruo · 1964 Umzug in die Qianmen-Straße · 1981 Rückkehr zum alten Namen.",
  "es": "Régimen mixto público-privado · placa caligrafiada por Guo Moruo · 1964, traslado a la avenida Qianmen · 1981, recuperación del nombre.",
  "ru": "Совместное государственно-частное владение · табличка, начертанная Guo Moruo · 1964 — переезд на улицу Qianmen · 1981 — возвращение прежнего имени."
 },
 "hz.master.kicker": {
  "ja": "第六章 · 第八代",
  "ko": "제6장 · 제8대",
  "fr": "Chapitre six · La huitième génération",
  "de": "Kapitel sechs · Die achte Generation",
  "es": "Capítulo seis · La octava generación",
  "ru": "Глава шестая · Восьмое поколение"
 },
 "ms.lede": {
  "ja": "三世紀近く受け継がれてきた製法を守るのは、建物ではない。一双の手である――そして、どの代においても、その手はただ一人のものだ。",
  "ko": "거의 세 세기 동안 지켜 온 비법은 건물이 지키는 것이 아니다. 그것을 지키는 것은 한 쌍의 손이며 — 대대로, 그 손은 오직 한 사람의 것이다.",
  "fr": "Une recette gardée depuis près de trois siècles ne tient pas à un bâtiment. Elle tient à une paire de mains — et, à chaque génération, ces mains sont celles d'une seule personne.",
  "de": "Ein Rezept, das seit fast drei Jahrhunderten bewahrt wird, ruht nicht in einem Gebäude. Es ruht in einem Paar Hände – und in jeder Generation gehören diese Hände einem einzigen Menschen.",
  "es": "Una receta guardada durante casi tres siglos no la sostiene un edificio. La sostienen un par de manos — y, en cada generación, esas manos pertenecen a una sola persona.",
  "ru": "Рецепт, который берегут почти три столетия, держится не на здании. Он держится на паре рук — и в каждом поколении эти руки принадлежат одному человеку."
 },
 "ms.f2": {
  "ja": "全国人民代表大会 代表",
  "ko": "전국인민대표대회 대표",
  "fr": "Députée à l'Assemblée populaire nationale",
  "de": "Abgeordnete des Nationalen Volkskongresses",
  "es": "Diputada de la Asamblea Popular Nacional",
  "ru": "Депутат Всекитайского собрания народных представителей"
 },
 "hz.now.kicker": {
  "ja": "第六章 · 今なお、ここに",
  "ko": "제6장 · 여전히 이곳에",
  "fr": "Chapitre six · Toujours là",
  "de": "Kapitel sechs · Noch immer hier",
  "es": "Capítulo seis · Todavía aquí",
  "ru": "Глава шестая · По-прежнему здесь"
 },
 "hz.tl.1752": {
  "ja": "<b>「都一处」と名づけられる</b>――Qianlong帝の手で、みずから記した扁額を賜って。",
  "ko": "<b>「都一处」라는 이름을 받다</b> — Qianlong 황제가 친필 편액을 함께 하사하다.",
  "fr": "<b>Nommé 都一处</b> par l'empereur Qianlong, qui lui offre une plaque de sa propre main.",
  "de": "<b>都一处 genannt</b> von Kaiser Qianlong, der ihm mit eigener Hand eine Tafel verleiht.",
  "es": "<b>Nombrado 都一处</b> por el emperador Qianlong, que le entrega una placa de su puño y letra.",
  "ru": "<b>Названо 都一处</b> императором Qianlong, который жалует ему табличку, начертанную собственной рукой."
 },
 "hz.tl.2008": {
  "ja": "shaomaiの製法が、中国の<b>無形文化遺産</b>名録に登録される。",
  "ko": "shaomai 제작 기예가 중국의 <b>무형문화유산</b> 목록에 등재되다.",
  "fr": "L'art du shaomai entre au registre chinois du <b>patrimoine culturel immatériel</b>.",
  "de": "Die shaomai-Kunst wird in Chinas Verzeichnis des <b>immateriellen Kulturerbes</b> aufgenommen.",
  "es": "El arte del shaomai entra en el registro chino del <b>patrimonio cultural inmaterial</b>.",
  "ru": "Искусство приготовления shaomai вносится в реестр <b>нематериального культурного наследия</b> Китая."
 },
 "faq.q1": {
  "ja": "予約は必要ですか、それとも直接伺えますか？",
  "ko": "예약이 필요한가요, 아니면 그냥 방문해도 되나요?",
  "fr": "Faut-il réserver, ou puis-je venir sans réservation ?",
  "de": "Muss ich reservieren, oder kann ich einfach vorbeikommen?",
  "es": "¿Necesito reservar o puedo entrar directamente?",
  "ru": "Нужно ли бронировать столик или можно прийти без записи?"
 },
 "faq.q4": {
  "ja": "団体でのご利用や、貸切での宴会は可能ですか？",
  "ko": "단체 예약이나 프라이빗 행사도 가능한가요?",
  "fr": "Pouvez-vous accueillir un groupe ou organiser un événement privé ?",
  "de": "Können Sie eine Gruppe unterbringen oder eine private Veranstaltung ausrichten?",
  "es": "¿Pueden acomodar a un grupo u organizar un evento privado?",
  "ru": "Можно ли разместить группу или провести частное мероприятие?"
 },
 "faq.more": {
  "ja": "ほかにご質問がございますか？",
  "ko": "더 궁금한 점이 있으신가요?",
  "fr": "Vous avez encore une question ?",
  "de": "Noch eine Frage?",
  "es": "¿Aún tiene alguna pregunta?",
  "ru": "Остались вопросы?"
 },
 "mm.tour": {
  "ja": "邸内へ",
  "ko": "안으로 들어서기",
  "fr": "Entrer dans la maison",
  "de": "Das Haus betreten",
  "es": "Entrar en la casa",
  "ru": "Войти в дом"
 },
 "mm.explore": {
  "ja": "探訪",
  "ko": "둘러보기",
  "fr": "Explorer",
  "de": "Entdecken",
  "es": "Explorar",
  "ru": "Обзор"
 },
 "ac.h.build": {
  "ja": "私たちが備えるもの",
  "ko": "우리가 갖춘 것",
  "fr": "Ce que nous intégrons",
  "de": "Was wir einbauen",
  "es": "Lo que integramos",
  "ru": "Что мы предусмотрели"
 },
 "sm.explore": {
  "ja": "探訪",
  "ko": "둘러보기",
  "fr": "Explorer",
  "de": "Entdecken",
  "es": "Explorar",
  "ru": "Обзор"
 },
 "hz.intro": {
  "ja": "今からおよそ三百年前、Qianmen ぎわの路地に、一軒の名もなき小さな酒屋が開いた。ある年の大晦日、一人の皇帝がこの店に名を授け、さらに自らの筆になる扁額を贈った。こうして一籠の shaomai は、帝都にただ一つの店となったのである。",
  "ko": "지금으로부터 근 삼백 년 전, Qianmen 밖 한 골목에 이름 없는 작은 술집이 문을 열었다. 어느 해 섣달그믐, 한 황제가 이 집에 이름을 내리고 손수 쓴 편액을 하사했다. 그렇게 한 판의 shaomai가 도성에서 오직 이곳 하나뿐인 집이 되었다.",
  "fr": "Il y a près de trois siècles, une taverne ouvrit dans une ruelle près de la porte de Qianmen. Elle n’avait pas de nom. Un soir de réveillon du Nouvel An, un empereur lui en donna un — et un panneau tracé de sa propre main. C’est ainsi qu’une corbeille de shaomai devint le seul établissement de la capitale.",
  "de": "Vor fast dreihundert Jahren öffnete in einer Gasse am Qianmen-Tor eine Weinschänke. Sie hatte keinen Namen. An einem Silvesterabend gab ihr ein Kaiser einen — und dazu eine Tafel von eigener Hand. So wurde ein Körbchen shaomai zum einzigen seiner Art in der Hauptstadt.",
  "es": "Hace casi tres siglos, una taberna abrió en un callejón junto a la puerta de Qianmen. No tenía nombre. Una Nochevieja, un emperador le dio uno, y una placa de su puño y letra. Así fue como una cesta de shaomai se convirtió en el único lugar de la capital.",
  "ru": "Почти три столетия назад в переулке у ворот Qianmen открылась винная лавка. Имени у неё не было. Однажды в канун Нового года император даровал ей имя — и табличку, начертанную его собственной рукой. Так корзинка shaomai стала единственным во всей столице местом."
 },
 "hz.c1.cap2": {
  "ja": "王记酒铺——王家の酒屋。戸口に掛けた一つの瓢箪が、そのまま看板であった。",
  "ko": "王记酒铺 — Wang의 술집. 문 앞에 걸린 조롱박 하나가 곧 그 간판이었다.",
  "fr": "王记酒铺 — la taverne de Wang, reconnaissable à la gourde suspendue à sa porte.",
  "de": "王记酒铺 — Wangs Weinschänke, kenntlich an der Kürbisflasche über der Tür.",
  "es": "王记酒铺 — la taberna de Wang, reconocible por la calabaza colgada en su puerta.",
  "ru": "王记酒铺 — винная лавка Вана, узнаваемая по тыкве-горлянке, висевшей у двери."
 },
 "hz.c3.kicker": {
  "ja": "第三章 · 一つの手わざ",
  "ko": "제3장 · 한 가지 손기술",
  "fr": "Chapitre trois · Un savoir-faire",
  "de": "Kapitel drei · Ein Handwerk",
  "es": "Capítulo tres · Un oficio",
  "ru": "Глава третья · Ремесло"
 },
 "hz.d.edge": {
  "ja": "レースのように薄い縁を、手で打ち延ばして。",
  "ko": "레이스처럼 얇은 가장자리, 손으로 밀어 빚다.",
  "fr": "Un bord fin comme de la dentelle, roulé à la main.",
  "de": "Ein spitzenfeiner Rand, von Hand ausgerollt.",
  "es": "Un borde fino como encaje, extendido a mano.",
  "ru": "Тонкий, как кружево, край — раскатанный вручную."
 },
 "hz.close": {
  "ja": "いまなお、ただ一処——Qianmen、1738 年より。",
  "ko": "여전히 오직 이곳 하나 — Qianmen, 1738년부터.",
  "fr": "Toujours le seul et unique — Qianmen, depuis 1738.",
  "de": "Noch immer der einzige Ort — Qianmen, seit 1738.",
  "es": "Todavía el único lugar — Qianmen, desde 1738.",
  "ru": "По-прежнему единственное место — Qianmen, с 1738 года."
 },
 "hz.act4.yr": {
  "ja": "Tongzhi 年間 · 1862–1874",
  "ko": "Tongzhi 연간 · 1862–1874",
  "fr": "Ère Tongzhi · 1862–1874",
  "de": "Tongzhi-Ära · 1862–1874",
  "es": "Era Tongzhi · 1862–1874",
  "ru": "Эпоха Tongzhi · 1862–1874"
 },
 "hz.road.cap": {
  "ja": "王瑞福 · Wang Ruifu、創業者——Shanxi 出身、1738 年。",
  "ko": "王瑞福 · Wang Ruifu, 창업자 — Shanxi 출신, 1738년.",
  "fr": "王瑞福 · Wang Ruifu, fondateur — un homme du Shanxi, 1738.",
  "de": "王瑞福 · Wang Ruifu, Gründer — ein Mann aus Shanxi, 1738.",
  "es": "王瑞福 · Wang Ruifu, fundador — un hombre de Shanxi, 1738.",
  "ru": "王瑞福 · Wang Ruifu, основатель — уроженец Shanxi, 1738 год."
 },
 "hz.firstdoor.kicker": {
  "ja": "第一章 · 1742",
  "ko": "제1장 · 1742",
  "fr": "Chapitre un · 1742",
  "de": "Kapitel eins · 1742",
  "es": "Capítulo uno · 1742",
  "ru": "Глава первая · 1742"
 },
 "hz.shut.body": {
  "ja": "一年の最後の夜、都は挙げて年越しのために店を閉じた。門には閂がかかり、窓板は閉ざされ、長い通りはただ寒さと降りしきる雪に明け渡された。Wang Ruifu が最初の灯をともしてから、十四度の冬が過ぎていた。路地の店はどこも灯を消していた——ただ一軒を除いて。",
  "ko": "한 해의 마지막 밤, 온 도성이 설을 쇠느라 문을 닫았다. 빗장이 걸리고 덧문이 닫히고, 긴 거리는 추위와 흩날리는 눈에 내맡겨졌다. Wang Ruifu가 첫 등불을 밝힌 지 열네 번의 겨울이 지나 있었다. 골목의 가게들은 하나같이 불이 꺼져 있었다 — 오직 한 곳만 빼고.",
  "fr": "Au soir du dernier jour de l’année, la capitale tout entière ferma pour la fête. Portes verrouillées, volets clos, les rues abandonnées au froid et à la neige qui tombait. Quatorze hivers avaient passé depuis que Wang Ruifu avait allumé sa première lampe. Toutes les boutiques de la ruelle s’étaient éteintes — sauf une.",
  "de": "In der letzten Nacht des Jahres schloss die ganze Hauptstadt zum Fest. Die Türen verriegelt, die Läden geschlossen, die Straßen der Kälte und dem fallenden Schnee überlassen. Vierzehn Winter waren vergangen, seit Wang Ruifu seine erste Lampe entzündet hatte. Jedes Geschäft in der Gasse war dunkel geworden — bis auf eines.",
  "es": "En la última noche del año, toda la capital cerró por la fiesta. Puertas atrancadas, postigos echados, las calles entregadas al frío y a la nieve que caía. Catorce inviernos habían pasado desde que Wang Ruifu encendió su primera lámpara. Todas las tiendas del callejón se habían apagado — salvo una.",
  "ru": "В последнюю ночь года вся столица закрылась ради праздника. Двери на засовах, ставни затворены, улицы отданы холоду и падающему снегу. Четырнадцать зим минуло с тех пор, как Wang Ruifu зажёг свой первый фонарь. Все лавки в переулке погасли — кроме одной."
 },
 "hz.thr.kicker": {
  "ja": "第二章 · 寒さを逃れて",
  "ko": "제2장 · 추위를 피해 들어서다",
  "fr": "Chapitre deux · À l’abri du froid",
  "de": "Kapitel zwei · Herein aus der Kälte",
  "es": "Capítulo dos · Al abrigo del frío",
  "ru": "Глава вторая · С холода — в тепло"
 },
 "hz.name.body": {
  "ja": "主客ともに歓を尽くしたころ、上座の客がこの店の屋号を尋ねた。主人は答えた——ささやかな商い、名などございません、と。客は言った。「このような夜に、これほど大きな都で、なお戸を開けているのは、あなた方ただ一処きりだ」。その客こそ、後の世まで語り継がれるとおり、Qianlong 皇帝その人であった。",
  "ko": "손님과 주인이 함께 즐거워하던 차에, 상석의 손님이 가게의 상호를 물었다. 주인은 답했다 — 조촐한 장사라 이름 같은 건 없습니다, 라고. 손님이 말했다. “이런 밤에, 이토록 큰 도성에서 아직도 문을 연 곳은 그대들 이 한 곳뿐이구려.” 그 손님이 바로, 대대로 전해지기를, Qianlong 황제였다.",
  "fr": "Charmé par cet accueil, le plus âgé des convives demanda à l’établissement son nom. Il n’en avait pas, répondit le patron — une simple petite affaire. « Par une nuit pareille, reprit le convive, dans toute cette grande capitale, vous êtes le seul encore ouvert. » Ce convive, dit-on depuis lors, n’était autre que l’empereur Qianlong lui-même.",
  "de": "Erfreut über den Empfang, fragte der älteste Gast das Haus nach seinem Namen. Es habe keinen, sagte der Wirt — nur ein kleines Geschäft. „In einer Nacht wie dieser“, erwiderte der Gast, „seid ihr in dieser ganzen großen Hauptstadt das einzige Haus, das noch geöffnet hat.“ Jener Gast, so heißt es seither, war kein anderer als der Qianlong-Kaiser selbst.",
  "es": "Complacido por la acogida, el mayor de los comensales preguntó a la casa su nombre. No tenía ninguno, dijo el dueño — solo un pequeño negocio. « En una noche como esta —repuso el comensal—, en toda esta gran capital, el vuestro es el único lugar que sigue abierto. » Aquel comensal, según se ha contado desde entonces, no era otro que el propio emperador Qianlong.",
  "ru": "Довольный приёмом, старший из гостей спросил у заведения его название. Названия не было, ответил хозяин, — дело-то небольшое. « В такую ночь, — молвил гость, — во всей этой огромной столице лишь у вас одних ещё открыто ». Тот гость, как передают с тех пор, был не кто иной, как сам император Qianlong."
 },
 "hz.plq.kicker": {
  "ja": "都一处",
  "ko": "都一处",
  "fr": "都一处",
  "de": "都一处",
  "es": "都一处",
  "ru": "都一处"
 },
 "hz.dragon.body": {
  "ja": "Wang Ruifu はこの貴き客を大切にした。皇帝が腰かけたその椅子を黄色い絹で覆い、皇帝が歩んだ道を掃くことを許さなかった。年を経るごとに塵は積もり、床に沿って低い畝をなした——人はこれを「土龙」、地の龍と呼び、旧き Beijing の案内記も都の一景として書き留めている。",
  "ko": "Wang Ruifu는 이 귀한 손님을 소중히 여겼다. 황제가 앉았던 그 의자를 노란 비단으로 덮고, 황제가 걸었던 길목은 쓸지 못하게 했다. 해가 갈수록 먼지가 쌓여 바닥을 따라 나지막한 등성이를 이루었으니 — 사람들은 이를 ‘흙의 용’, 土龙이라 불렀고, 옛 Beijing의 안내서들은 이것을 도성의 한 경물로 기록했다.",
  "fr": "Wang Ruifu chérissait son hôte impérial. Il couvrit de soie jaune la chaise même où l’empereur s’était assis et interdit qu’on balayât le chemin qu’il avait foulé. Année après année, la poussière s’éleva en une basse arête le long du sol — le « dragon de terre », 土龙, que les anciens guides de Beijing consignaient parmi les curiosités de la capitale.",
  "de": "Wang Ruifu hielt seinen kaiserlichen Gast in Ehren. Den Stuhl, auf dem der Kaiser gesessen hatte, hüllte er in gelbe Seide, und den Weg, den der Kaiser gegangen war, ließ er nicht fegen. Jahr um Jahr wuchs der Staub zu einem niedrigen Grat entlang des Bodens — dem „Erddrachen“, 土龙, den alte Reiseführer von Beijing zu den Sehenswürdigkeiten der Hauptstadt zählten.",
  "es": "Wang Ruifu apreciaba a su huésped imperial. Cubrió con seda amarilla la misma silla en que el emperador se había sentado y no permitió que se barriera el camino que el emperador había recorrido. Año tras año, el polvo se alzó en un bajo caballón a lo largo del suelo — el « dragón de tierra », 土龙, que las antiguas guías de Beijing registraban como una vista de la capital.",
  "ru": "Wang Ruifu дорожил своим августейшим гостем. Кресло, в котором сидел император, он укрыл жёлтым шёлком, а тропу, по которой прошёл император, не велел подметать. Год за годом пыль поднималась низким гребнем вдоль пола — это и был « земляной дракон », 土龙, который старые путеводители по Beijing отмечали как одну из достопримечательностей столицы."
 },
 "hz.food.kicker": {
  "ja": "第四章 · Tongzhi 年間",
  "ko": "제4장 · Tongzhi 연간",
  "fr": "Chapitre quatre · Ère Tongzhi",
  "de": "Kapitel vier · Tongzhi-Ära",
  "es": "Capítulo cuatro · Era Tongzhi",
  "ru": "Глава четвёртая · Эпоха Tongzhi"
 },
 "hz.rep.body": {
  "ja": "1912 年に王朝は倒れ、民国は苦しく先の見えない数十年をもたらした。その間も店は持ちこたえた。帳簿が苦しいときも、店の者たちは帳面には目をつむっても、この一口の味だけは損なうまいとした——餡には肉を多く、決して少なくはしない——こうして shaomai は昔ながらの旨さを保った。古き Beijing は、その 马莲肉 と 晾肉 を語り草にした。",
  "ko": "1912년에 왕조가 무너지고, 민국은 고단하고 앞이 보이지 않는 수십 년을 가져왔다. 그 세월을 가게는 버텨냈다. 장부가 빠듯할 때에도 일꾼들은 장부에는 미안할지언정 이 한 입의 음식만은 아끼지 않았다 — 소에는 고기를 더 넣었을지언정 결코 덜 넣지 않았다 — 그리하여 shaomai는 예나 다름없는 맛을 지켰다. 옛 Beijing은 그 马莲肉과 晾肉을 오래 기억했다.",
  "fr": "La dynastie tomba en 1912, et la République apporta des décennies dures et incertaines. La maison les traversa. Quand les comptes se faisaient maigres, le personnel restait fidèle à la table — davantage de viande dans la farce, jamais moins — et les shaomai demeuraient aussi bons que toujours. Le vieux Beijing se souvenait d’elle pour son 马莲肉 et son 晾肉.",
  "de": "Die Dynastie fiel 1912, und die Republik brachte harte, ungewisse Jahrzehnte. Das Haus hielt sie durch. Wenn die Kassen knapp wurden, hielten die Leute dem Essen die Treue — mehr Fleisch in der Füllung, niemals weniger — und die shaomai blieben so gut wie eh und je. Das alte Beijing erinnerte sich seiner wegen seines 马莲肉 und seines 晾肉.",
  "es": "La dinastía cayó en 1912, y la República trajo décadas duras e inciertas. La casa las sobrellevó. Cuando las cuentas escaseaban, el personal se mantenía fiel a la comida — más carne en el relleno, nunca menos — y los shaomai seguían tan buenos como siempre. El viejo Beijing la recordaba por su 马莲肉 y su 晾肉.",
  "ru": "Династия пала в 1912 году, и Республика принесла тяжёлые, смутные десятилетия. Заведение их выстояло. Когда в счетах становилось туго, работники хранили верность еде — мяса в начинке больше, а не меньше — и shaomai оставались всё так же хороши. Старый Beijing помнил его за 马莲肉 и за 晾肉."
 },
 "hz.craft.kicker": {
  "ja": "第六章 · 手わざ",
  "ko": "제6장 · 손기술",
  "fr": "Chapitre six · Le savoir-faire",
  "de": "Kapitel sechs · Das Handwerk",
  "es": "Capítulo seis · El oficio",
  "ru": "Глава шестая · Ремесло"
 },
 "hz.master.title": {
  "ja": "手が受け継ぐ",
  "ko": "손으로 잇다",
  "fr": "Transmis par la main",
  "de": "Von Hand bewahrt",
  "es": "Transmitido a mano",
  "ru": "Хранимое руками"
 },
 "ms.body1": {
  "ja": "今日、その手は<b>吴华侠</b>のものである。Duyichu の shaomai を受け継ぐ<b>第八代の伝承者</b>として、彼女は今なお毎朝、湯がいた生地の皮をのし広げ、走槌でその縁をレースのように薄く延ばし、<b>二十四のひだ</b>——一年の二十四節気にひとつずつ——を寄せていく。それは 1738 年以来、一枚の 都一处 の shaomai を定めてきた形である。1752 年の大晦日に Qianlong 皇帝が味わったその一口は、ひだの一つひとつまで、彼女が今日かたちづくるものと寸分違わない。",
  "ko": "오늘, 그 손은 <b>吴华侠</b>의 것이다. Duyichu의 shaomai를 잇는 <b>제8대 전승자</b>로서, 그녀는 지금도 매일 새벽 데친 반죽으로 피를 밀어 열고, 走槌로 그 가장자리를 레이스처럼 얇게 밀어내며, <b>스물네 개의 주름</b> — 한 해의 이십사절기마다 하나씩 — 을 잡는다. 이것이 1738년 이래 한 알의 都一处 shaomai를 정해 온 방식이다. 1752년 섣달그믐에 Qianlong 황제가 맛본 그 한 입은, 주름 하나하나까지 그녀가 오늘 빚는 것과 똑같다.",
  "fr": "Aujourd’hui, ces mains sont celles de <b>吴华侠</b>. <b>Gardienne de huitième génération</b> du shaomai de Duyichu, elle roule encore chaque matin la pâte échaudée, en dentelle le bord au 走槌 et le presse en <b>vingt-quatre plis</b> — un pour chacun des termes solaires de l’année — qui définissent un shaomai 都一处 depuis 1738. Ce que l’empereur Qianlong goûta un soir de réveillon en 1752 est, pli pour pli, ce qu’elle façonne aujourd’hui.",
  "de": "Heute gehören diese Hände <b>吴华侠</b>. Als <b>Hüterin der achten Generation</b> des Duyichu-shaomai rollt sie noch jeden Morgen den gebrühten Teig aus, säumt seinen Rand mit dem 走槌 und legt ihn in <b>vierundzwanzig Falten</b> — eine für jeden der vierundzwanzig Sonnenabschnitte des Jahres — die einen 都一处-shaomai seit 1738 ausmachen. Was der Qianlong-Kaiser an einem Silvesterabend im Jahr 1752 kostete, ist, Falte um Falte, was sie heute formt.",
  "es": "Hoy, estas manos son las de <b>吴华侠</b>. Como <b>guardiana de octava generación</b> del shaomai de Duyichu, cada mañana sigue extendiendo la masa escaldada, ribetea su borde con el 走槌 y lo pliega en <b>veinticuatro pliegues</b> — uno por cada uno de los términos solares del año — que definen un shaomai 都一处 desde 1738. Lo que el emperador Qianlong probó en una Nochevieja de 1752 es, pliegue a pliegue, lo que ella modela hoy.",
  "ru": "Сегодня эти руки принадлежат <b>吴华侠</b>. Как <b>хранительница восьмого поколения</b> shaomai заведения Duyichu, она и поныне каждое утро раскатывает ошпаренное тесто, обрамляет его край с помощью 走槌 тонким кружевом и собирает в <b>двадцать четыре складки</b> — по одной на каждый из двадцати четырёх солнечных периодов года, — которые с 1738 года определяют облик shaomai 都一处. То, что император Qianlong отведал в канун Нового года в 1752 году, — это, складка за складкой, то, что она лепит сегодня."
 },
 "ms.f3": {
  "ja": "中国点心 金鼎賞",
  "ko": "중국 면점 금정상",
  "fr": "Prix du Trépied d’or de la pâtisserie chinoise",
  "de": "Goldener-Dreifuß-Preis für chinesisches Feingebäck",
  "es": "Premio Trípode de Oro de la repostería china",
  "ru": "Премия «Золотой треножник» за китайскую выпечку"
 },
 "hz.now.title": {
  "ja": "いまなお、ただ一処",
  "ko": "여전히 오직 이곳 하나",
  "fr": "Toujours le seul et unique",
  "de": "Noch immer der einzige Ort",
  "es": "Todavía el único lugar",
  "ru": "По-прежнему единственное место"
 },
 "hz.tl.tongzhi.yr": {
  "ja": "1862–74",
  "ko": "1862–74",
  "fr": "1862–74",
  "de": "1862–74",
  "es": "1862–74",
  "ru": "1862–74"
 },
 "hz.tl.now.yr": {
  "ja": "現在",
  "ko": "오늘날",
  "fr": "Aujourd’hui",
  "de": "Heute",
  "es": "Hoy",
  "ru": "Сегодня"
 },
 "faq.a1": {
  "ja": "予約なしのご来店も歓迎いたします。週末・祝祭日・団体でのご利用は、事前のご予約をおすすめします——予約ページ、WeChat（duyichu1738）、またはお電話 +86 10 6702 1671 をご利用ください。",
  "ko": "예약 없이 오셔도 환영합니다. 주말, 공휴일 또는 단체 이용 시에는 미리 예약하시길 권해 드립니다 — 예약 페이지, WeChat(duyichu1738), 또는 전화 +86 10 6702 1671로 연락 주십시오.",
  "fr": "Les visites sans réservation sont les bienvenues. Pour les week-ends, les jours fériés ou un groupe, nous vous recommandons de réserver à l’avance — via la page de réservation, WeChat (duyichu1738) ou en appelant le +86 10 6702 1671.",
  "de": "Gäste ohne Reservierung sind willkommen. Für Wochenenden, Feiertage oder Gruppen empfehlen wir, im Voraus zu buchen — über die Reservierungsseite, WeChat (duyichu1738) oder telefonisch unter +86 10 6702 1671.",
  "es": "Se admiten visitas sin reserva. Para fines de semana, festivos o grupos, recomendamos reservar con antelación — a través de la página de reservas, WeChat (duyichu1738) o llamando al +86 10 6702 1671.",
  "ru": "Гостям без предварительной записи мы всегда рады. На выходные, праздничные дни или для группы рекомендуем бронировать заранее — через страницу бронирования, в WeChat (duyichu1738) или по телефону +86 10 6702 1671."
 },
 "faq.a4": {
  "ja": "はい——個室をご用意しております（予約フォームでお選びいただけます）。大人数のご宴会や特別な席をご希望の場合は、ご予約時に人数と日付をご記入ください。追って手配を確認させていただきます。",
  "ko": "네 — 별실을 마련해 두고 있습니다(예약 양식에서 선택하실 수 있습니다). 대규모 모임이나 특별한 자리라면 예약 시 인원과 날짜를 적어 주시면, 저희가 준비 사항을 확인해 드리겠습니다.",
  "fr": "Oui — un salon privé est disponible (à sélectionner dans le formulaire de réservation). Pour un groupe plus important ou une occasion particulière, indiquez le nombre de convives et la date dans votre demande, et nous confirmerons les dispositions.",
  "de": "Ja — ein Séparée steht zur Verfügung (im Reservierungsformular auswählbar). Für eine größere Gesellschaft oder einen besonderen Anlass vermerken Sie bitte Personenzahl und Datum in Ihrer Anfrage, und wir bestätigen Ihnen die Einzelheiten.",
  "es": "Sí — disponemos de un reservado (puede elegirlo en el formulario de reserva). Para un grupo más numeroso o una ocasión especial, indique el número de comensales y la fecha en su solicitud, y le confirmaremos los preparativos.",
  "ru": "Да — у нас есть отдельный кабинет (его можно выбрать в форме бронирования). Для большой компании или особого случая укажите в заявке число гостей и дату, и мы подтвердим все приготовления."
 },
 "faq.moreLink": {
  "ja": "店へのお問い合わせ →",
  "ko": "매장에 연락하기 →",
  "fr": "Contacter la maison →",
  "de": "Das Haus erreichen →",
  "es": "Contactar con la casa →",
  "ru": "Связаться с заведением →"
 },
 "mm.visit": {
  "ja": "Beijing の三店舗",
  "ko": "Beijing의 세 점포",
  "fr": "Trois maisons à Beijing",
  "de": "Drei Häuser in Beijing",
  "es": "Tres casas en Beijing",
  "ru": "Три дома в Beijing"
 },
 "mm.houses": {
  "ja": "私たちの店舗",
  "ko": "우리 점포",
  "fr": "Nos maisons",
  "de": "Unsere Häuser",
  "es": "Nuestras casas",
  "ru": "Наши дома"
 },
 "ac.h.tell": {
  "ja": "何が障壁になっているかお聞かせください",
  "ko": "무엇이 불편하신지 알려주세요",
  "fr": "Dites-nous ce qui vous gêne",
  "de": "Sagen Sie uns, was Ihnen im Weg steht",
  "es": "Cuéntenos qué barreras encuentra",
  "ru": "Расскажите, что вам мешает"
 },
 "sm.visit": {
  "ja": "ご来店",
  "ko": "방문",
  "fr": "Visiter",
  "de": "Besuch",
  "es": "Visitar",
  "ru": "Посетить"
 },
 "hz.scrollcue": {
  "ja": "物語を読む",
  "ko": "이야기 읽기",
  "fr": "Lire l'histoire",
  "de": "Die Geschichte lesen",
  "es": "Leer la historia",
  "ru": "Читать историю"
 },
 "hz.slot.tag": {
  "ja": "イラスト",
  "ko": "일러스트",
  "fr": "Illustration",
  "de": "Illustration",
  "es": "Ilustración",
  "ru": "Иллюстрация"
 },
 "hz.c3.title": {
  "ja": "二十四のひだ",
  "ko": "스물네 개의 주름",
  "fr": "Vingt-quatre plis",
  "de": "Vierundzwanzig Falten",
  "es": "Veinticuatro pliegues",
  "ru": "Двадцать четыре складки"
 },
 "hz.d.filling": {
  "ja": "季節とともに変わる餡",
  "ko": "계절 따라 바뀌는 소",
  "fr": "Une farce qui change au fil des saisons",
  "de": "Eine Füllung, die mit der Jahreszeit wechselt",
  "es": "Un relleno que cambia con la estación",
  "ru": "Начинка, что меняется с сезоном"
 },
 "hz.act1.en": {
  "ja": "Qianmen の小さな酒屋",
  "ko": "Qianmen의 작은 술집",
  "fr": "Une petite échoppe de vin à Qianmen",
  "de": "Eine kleine Weinschenke am Qianmen",
  "es": "Una pequeña taberna en Qianmen",
  "ru": "Винная лавочка в Qianmen"
 },
 "hz.act5.en": {
  "ja": "屋号は生き続ける",
  "ko": "이름은 길이 남는다",
  "fr": "Le nom perdure",
  "de": "Der Name besteht fort",
  "es": "El nombre perdura",
  "ru": "Имя живёт"
 },
 "hz.c1.body2": {
  "ja": "店は Qianmen 大街の東側、Xianyukou の路地のすぐ南に構えていた。はじめは葦のむしろを掛けただけの小屋だったが、ほどなく自前の看板を掲げる店となった——王记酒铺、王家の酒屋——自家醸造の焼酒、胡麻焼餅、それに数品の冷菜を売り、その灯りはどの隣家よりも遅くまで灯っていた。",
  "ko": "가게는 Qianmen 거리 동쪽, Xianyukou 골목 바로 남쪽에 있었다. 처음에는 갈대 자리로 엮은 오두막이었으나, 머지않아 제 간판을 내건 가게가 되었다——王记酒铺, 왕씨의 술집——손수 빚은 술과 참깨 소병, 그리고 몇 가지 냉채를 팔았고, 그 등불은 어느 이웃보다도 늦도록 켜져 있었다.",
  "fr": "Sa boutique se dressait du côté est de la rue Qianmen, juste au sud de la ruelle Xianyukou. Ce ne fut d'abord qu'un appentis de nattes de roseau, bientôt une échoppe portant sa propre enseigne — 王记酒铺, la maison de vin des Wang — où l'on vendait de l'alcool maison, des galettes de sésame et quelques plats froids, sa lampe s'allumant plus tard que celle d'aucun voisin.",
  "de": "Sein Laden stand an der Ostseite der Qianmen-Straße, gleich südlich der Gasse Xianyukou. Anfangs war es nur ein Verschlag aus Schilfmatten, bald ein Geschäft mit eigenem Schild — 王记酒铺, Wangs Weinschenke — wo hausgebrannter Schnaps, Sesamfladen und ein paar kalte Gerichte verkauft wurden; seine Lampe brannte länger als die aller Nachbarn.",
  "es": "Su tienda se alzaba en el lado este de la calle Qianmen, justo al sur del callejón Xianyukou. Al principio fue un cobertizo de esteras de junco, y pronto un local con su propio rótulo — 王记酒铺, la casa de vinos de Wang — donde se vendía licor de elaboración propia, tortas de sésamo y algunos platos fríos, con su lámpara encendida hasta más tarde que la de cualquier vecino.",
  "ru": "Его лавка стояла на восточной стороне улицы Qianmen, чуть южнее переулка Xianyukou. Поначалу это был лишь навес из тростниковых циновок, а вскоре — заведение с собственной вывеской — 王记酒铺, винная лавка семьи Wang — где торговали домашним хлебным вином, кунжутными лепёшками и несколькими холодными закусками, и его фонарь горел дольше, чем у любого из соседей."
 },
 "hz.firstdoor.title": {
  "ja": "自前の店構え",
  "ko": "자기만의 문간",
  "fr": "Une devanture à soi",
  "de": "Eine eigene Ladenfront",
  "es": "Una fachada propia",
  "ru": "Своя витрина"
 },
 "hz.shut.cap": {
  "ja": "除夕 · 大晦日——都は戸を閉ざし、静まりかえっていた。",
  "ko": "除夕 · 섣달그믐——도성은 문을 닫고 고요에 잠겼다.",
  "fr": "除夕 · La veille du Nouvel An — la capitale close et silencieuse.",
  "de": "除夕 · Neujahrsabend — die Hauptstadt verschlossen und still.",
  "es": "除夕 · Víspera de Año Nuevo — la capital cerrada y en silencio.",
  "ru": "除夕 · Канун Нового года — столица заперта и безмолвна."
 },
 "hz.thr.title": {
  "ja": "三人、雪を踏んで入り来る",
  "ko": "세 사람이 눈을 밟고 들어서다",
  "fr": "Trois entrent, venus du froid",
  "de": "Drei kommen aus der Kälte herein",
  "es": "Tres entran desde el frío",
  "ru": "Трое входят с мороза"
 },
 "hz.name.cap": {
  "ja": "都一处 — 「都でただ一つの店」。",
  "ko": "都一处 — “도성에 오직 한 곳”.",
  "fr": "都一处 — « le seul endroit de la capitale ».",
  "de": "都一处 — „der einzige Ort der Hauptstadt“.",
  "es": "都一处 — «el único lugar de la capital».",
  "ru": "都一处 — «единственное место в столице»."
 },
 "hz.plq.title": {
  "ja": "ただ一つの場所",
  "ko": "오직 한 곳",
  "fr": "Le seul endroit",
  "de": "Der einzige Ort",
  "es": "El único lugar",
  "ru": "Единственное место"
 },
 "hz.dragon.cap": {
  "ja": "土龙 · 「帳場の前にあり、長さ三丈、背は剣の峰のごとし」——《都门纪略》",
  "ko": "土龙 · “계산대 앞, 길이 세 丈, 등마루는 칼등 같다.”——《都门纪略》",
  "fr": "土龙 · « devant le comptoir, longue de trois 丈, le dos comme l'arête d'une lame. » — 《都门纪略》",
  "de": "土龙 · „vor dem Tresen, drei 丈 lang, der Rücken wie der Grat einer Klinge.“ — 《都门纪略》",
  "es": "土龙 · «ante el mostrador, de tres 丈 de largo, el lomo como la arista de una espada». — 《都门纪略》",
  "ru": "土龙 · «перед прилавком, длиной в три 丈, спина как гребень клинка». — 《都门纪略》"
 },
 "hz.food.title": {
  "ja": "shaomai の店",
  "ko": "shaomai의 집",
  "fr": "La maison du shaomai",
  "de": "Das Shaomai-Haus",
  "es": "La casa del shaomai",
  "ru": "Дом shaomai"
 },
 "hz.rep.cap": {
  "ja": "どれほど世が苦しくとも、あの餡が縮んだことは一度もない。",
  "ko": "아무리 세월이 힘겨워도, 그 소는 한 번도 줄어든 적이 없다.",
  "fr": "Même dans les années difficiles, la farce n'a jamais rétréci.",
  "de": "Auch in harten Jahren wurde die Füllung nie kleiner.",
  "es": "En los años difíciles, el relleno nunca menguó.",
  "ru": "В трудные годы начинка ни разу не становилась меньше."
 },
 "hz.seasons.kicker": {
  "ja": "第六章 · 二十四节气",
  "ko": "제6장 · 二十四节气",
  "fr": "Chapitre six · 二十四节气",
  "de": "Kapitel sechs · 二十四节气",
  "es": "Capítulo seis · 二十四节气",
  "ru": "Глава шестая · 二十四节气"
 },
 "hz.master.body": {
  "ja": "手わざは師から弟子へと受け継がれてきた。今日もなお Wu Huaxia——吴华侠、Duyichu の shaomai 製法を受け継ぐ第八代の担い手であり、全国労働模範、そして全国人民代表大会の代表——は、一枚ごとの皮を二十四のひだに折り上げている。彼女は中国点心の<b>金鼎賞</b>を受賞し、2008 年、その受け継ぐ技は中国の国家級無形文化遺産の名録に登録された。",
  "ko": "솜씨는 스승에서 제자로 전해진다. 오늘도 Wu Huaxia——吴华侠, Duyichu shaomai 제작 기예의 제8대 전승자이자 전국 노동 모범, 전국인민대표대회 대표——는 한 장 한 장의 피를 스물네 주름으로 빚어낸다. 그녀는 중국 면점 <b>금정상</b>을 받았고, 2008년 그녀가 잇는 이 기예는 중국의 국가급 무형문화유산 명록에 올랐다.",
  "fr": "Le métier se transmet du maître à l'apprenti. Aujourd'hui encore, Wu Huaxia — 吴华侠, gardienne de la huitième génération du shaomai de Duyichu, Ouvrière modèle nationale et députée à l'Assemblée populaire nationale — plisse chaque feuille de pâte de ses vingt-quatre plis. Elle a reçu le <b>Prix du Trépied d'or</b> de la pâtisserie chinoise, et en 2008 le savoir-faire qu'elle perpétue est entré au registre national du patrimoine culturel immatériel de la Chine.",
  "de": "Das Handwerk geht vom Meister auf den Lehrling über. Noch heute drückt Wu Huaxia — 吴华侠, Hüterin der achten Generation des shaomai von Duyichu, nationale Modellarbeiterin und Abgeordnete des Nationalen Volkskongresses — jede Teighülle in ihre vierundzwanzig Falten. Sie erhielt den <b>Goldenen-Dreifuß-Preis</b> der chinesischen Backkunst, und 2008 wurde das von ihr bewahrte Handwerk in Chinas Verzeichnis des immateriellen Kulturerbes aufgenommen.",
  "es": "El oficio pasa del maestro al aprendiz. Hoy, Wu Huaxia — 吴华侠, guardiana de la octava generación del shaomai de Duyichu, Trabajadora Modelo Nacional y diputada a la Asamblea Popular Nacional — sigue plegando cada oblea en sus veinticuatro pliegues. Ganó el <b>Premio Trípode de Oro</b> de la repostería china, y en 2008 el arte que preserva entró en el registro nacional del Patrimonio Cultural Inmaterial de China.",
  "ru": "Ремесло передаётся от мастера к ученику. И сегодня Wu Huaxia — 吴华侠, хранительница shaomai Duyichu в восьмом поколении, Национальный образцовый работник и депутат Всекитайского собрания народных представителей — по-прежнему собирает каждый листок теста в двадцать четыре складки. Она удостоена <b>премии «Золотой треножник»</b> китайского кондитерского искусства, а в 2008 году сохраняемое ею ремесло вошло в государственный реестр нематериального культурного наследия Китая."
 },
 "ms.body2": {
  "ja": "この手わざを受け継ぎ伝えた功により、彼女は<b>全国人民代表大会代表</b>に選ばれ、全国労働模範に選出され、<b>中国点心金鼎賞</b>を受けた。2008 年、彼女が守り継ぐ技は中国の国家級<b>無形文化遺産</b>名録に登録された——一枚の製法書が、一国の伝承となり、その手に委ねられた。",
  "ko": "이 손기술을 이어 전한 공로로 그녀는 <b>전국인민대표대회 대표</b>로 선출되고 전국 노동 모범으로 뽑혔으며, <b>중국 면점 금정상</b>을 받았다. 2008년 그녀가 잇는 기예는 중국의 국가급 <b>무형문화유산</b> 명록에 올랐다——한 장의 비방이 한 나라의 전승이 되어, 그녀의 손에 맡겨졌다.",
  "fr": "Pour avoir perpétué ce savoir-faire, elle fut élue <b>députée à l'Assemblée populaire nationale</b> et nommée Ouvrière modèle nationale, et elle détient le <b>Prix national du Trépied d'or de la pâtisserie chinoise</b>. En 2008, la technique qu'elle préserve a été inscrite au registre chinois du <b>patrimoine culturel immatériel</b> — une recette devenue l'héritage d'une nation, et remise entre ses mains.",
  "de": "Für die Weitergabe dieses Handwerks wurde sie zur <b>Abgeordneten des Nationalen Volkskongresses</b> gewählt und zur nationalen Modellarbeiterin ernannt, und sie trägt den <b>nationalen Goldenen-Dreifuß-Preis der chinesischen Backkunst</b>. 2008 wurde die von ihr bewahrte Technik in Chinas Verzeichnis des <b>immateriellen Kulturerbes</b> aufgenommen — ein Rezept, zum Erbe einer Nation geworden und in ihre Hände gelegt.",
  "es": "Por llevar adelante este oficio fue elegida <b>diputada a la Asamblea Popular Nacional</b> y nombrada Trabajadora Modelo Nacional, y ostenta el <b>Premio Nacional Trípode de Oro de la repostería china</b>. En 2008 la técnica que preserva quedó inscrita en el registro chino del <b>Patrimonio Cultural Inmaterial</b> — una receta convertida en herencia de una nación, y dejada a su cuidado.",
  "ru": "За продолжение этого ремесла она была избрана <b>депутатом Всекитайского собрания народных представителей</b> и удостоена звания Национального образцового работника, а также обладает национальной <b>премией «Золотой треножник» китайского кондитерского искусства</b>. В 2008 году хранимая ею техника была внесена в государственный реестр <b>нематериального культурного наследия</b> Китая — рецепт, ставший наследием целой нации и оставленный на её попечение."
 },
 "ms.f4": {
  "ja": "国家級無形文化遺産",
  "ko": "국가급 무형문화유산",
  "fr": "Patrimoine culturel immatériel national",
  "de": "Nationales immaterielles Kulturerbe",
  "es": "Patrimonio Cultural Inmaterial Nacional",
  "ru": "Национальное нематериальное культурное наследие"
 },
 "hz.now.body": {
  "ja": "三百年近くを経てなお、Duyichu は Qianmen 大街に立ち続けている——いまは Bianyifang グループの一員として——日が暮れれば匾額は金色に輝き、蒸籠は湯気を立ちのぼらせ、変わらぬあの一枚の shaomai を、変わらぬ手つきで蒸し上げる。かつて真夜中を過ぎても灯り続けたあの灯りは、実のところ、一度も本当には消えていない。",
  "ko": "삼백 년 가까이 지난 지금도 Duyichu는 Qianmen 거리에 서 있다——이제는 Bianyifang 그룹의 일원으로——날이 저물면 편액은 금빛으로 물들고, 찜통은 김을 피워 올리며, 여전히 그 한 알의 shaomai를, 여전히 그 손길로 빚어낸다. 한때 자정을 넘겨 밝히던 그 등불은, 실은 한 번도 정말로 꺼진 적이 없다.",
  "fr": "Près de trois siècles plus tard, Duyichu se dresse toujours sur la rue Qianmen — désormais au sein du groupe Bianyifang — sa plaque éclairée d'or à la nuit tombée, ses paniers vapeur montant avec le même shaomai plié de la même façon. La lampe qui veillait jadis au-delà de minuit ne s'est jamais vraiment éteinte.",
  "de": "Fast drei Jahrhunderte später steht Duyichu noch immer an der Qianmen-Straße — heute Teil der Bianyifang-Gruppe —, seine Tafel nach Einbruch der Dunkelheit golden erleuchtet, seine Dampfkörbe steigen mit demselben shaomai, auf dieselbe Weise gefaltet. Die Lampe, die einst über Mitternacht hinaus brannte, ist nie wirklich erloschen.",
  "es": "Casi tres siglos después, Duyichu sigue en pie en la calle Qianmen — hoy parte del grupo Bianyifang —, su placa encendida de oro al caer la noche, sus cestas de vapor alzándose con el mismo shaomai plegado de la misma manera. La lámpara que antaño seguía encendida pasada la medianoche nunca se ha apagado del todo.",
  "ru": "Спустя почти три века Duyichu по-прежнему стоит на улице Qianmen — теперь в составе группы Bianyifang, — его вывеска светится золотом после наступления темноты, а из бамбуковых пароварок поднимается тот же shaomai, сложенный тем же манером. Фонарь, что некогда горел за полночь, так по-настоящему и не погас."
 },
 "hz.tl.tongzhi": {
  "ja": "<b>shaomai</b> と揚げ三角が、この店の看板となった。",
  "ko": "<b>shaomai</b>와 튀김 삼각이 이 집의 간판이 되었다.",
  "fr": "Le <b>shaomai</b> et les triangles frits deviennent la spécialité de la maison.",
  "de": "<b>Shaomai</b> und frittierte Dreiecke werden zum Aushängeschild des Hauses.",
  "es": "El <b>shaomai</b> y los triángulos fritos se convierten en la especialidad de la casa.",
  "ru": "<b>Shaomai</b> и жареные треугольники становятся визитной карточкой заведения."
 },
 "hz.tl.now": {
  "ja": "今も Qianmen 大街に——今も二十四のひだを、すべて手で。",
  "ko": "여전히 Qianmen 거리에——여전히 스물네 주름을, 모두 손으로.",
  "fr": "Toujours sur la rue Qianmen — toujours vingt-quatre plis, à la main.",
  "de": "Noch immer an der Qianmen-Straße — noch immer vierundzwanzig Falten, von Hand.",
  "es": "Aún en la calle Qianmen — aún veinticuatro pliegues, a mano.",
  "ru": "По-прежнему на улице Qianmen — по-прежнему двадцать четыре складки, вручную."
 },
 "faq.q2": {
  "ja": "shaomai を食べるのは初めてです。何を頼めばよいですか？",
  "ko": "shaomai를 처음 먹어보는데, 무엇을 주문하면 좋을까요?",
  "fr": "Je n'ai jamais mangé de shaomai — que dois-je commander ?",
  "de": "Ich hatte noch nie shaomai — was sollte ich bestellen?",
  "es": "Nunca he comido shaomai, ¿qué debería pedir?",
  "ru": "Я никогда не пробовал shaomai — что заказать?"
 },
 "faq.q5": {
  "ja": "shaomai は持ち帰りや配送はできますか？",
  "ko": "shaomai를 포장하거나 배송받을 수 있나요?",
  "fr": "Puis-je emporter des shaomai ou me les faire livrer ?",
  "de": "Kann ich shaomai mitnehmen oder versenden lassen?",
  "es": "¿Puedo llevarme el shaomai o pedir que me lo envíen?",
  "ru": "Можно ли взять shaomai с собой или заказать доставку?"
 },
 "meta.process": {
  "ja": "一枚の 都一处 Duyichu の shaomai は、いかにして作られるか——1738 年から変わらぬ、六つの手さばき。湯通しして柔らかくした皮、走槌（麺棒）で刻む蓮の葉のような縁、頂に寄せた二十四のひだ、開いた石榴の口、季節とともに移ろう餡、そして立ちのぼる蒸気。",
  "ko": "한 알의 都一处 Duyichu shaomai가 어떻게 빚어지는가——1738년 이래 변함없는 여섯 번의 손놀림. 데쳐 부드럽게 한 피, 走槌(밀대)로 밀어낸 연잎 같은 가장자리, 꼭대기에 모은 스물네 주름, 벌어진 석류 입, 계절 따라 바뀌는 소, 그리고 김.",
  "fr": "Comment se fait un shaomai de 都一处 Duyichu — six gestes de la main, inchangés depuis 1738 : une abaisse ébouillantée jusqu'à la souplesse, un bord festonné au rouleau 走槌, vingt-quatre plis rassemblés au sommet, une bouche de grenade ouverte, une farce qui change au fil des saisons, et la vapeur.",
  "de": "Wie ein shaomai von 都一处 Duyichu entsteht — sechs Handgriffe, unverändert seit 1738: eine weich gebrühte Teighülle, ein mit dem Nudelholz 走槌 gekräuselter Rand, vierundzwanzig am Scheitel versammelte Falten, ein offener Granatapfelmund, eine Füllung, die mit der Jahreszeit wechselt, und Dampf.",
  "es": "Cómo se hace un shaomai de 都一处 Duyichu — seis gestos de la mano, sin cambios desde 1738: una oblea escaldada hasta ablandarse, un borde festoneado con el rodillo 走槌, veinticuatro pliegues reunidos en la cima, una boca de granada abierta, un relleno que cambia con la estación y el vapor.",
  "ru": "Как делают один shaomai 都一处 Duyichu — шесть движений руки, неизменных с 1738 года: тесто, ошпаренное до мягкости; край, завитый скалкой 走槌; двадцать четыре складки, собранные на макушке; раскрытый гранатовый рот; начинка, что меняется с сезоном; и пар."
 },
 "mm.gifts": {
  "ja": "持ち運びやすい化粧箱",
  "ko": "휴대하기 좋은 선물 상자",
  "fr": "En coffret, prêt à emporter",
  "de": "Im Geschenkkarton, für unterwegs",
  "es": "En estuche, listo para llevar",
  "ru": "В подарочной коробке, удобно взять с собой"
 },
 "lg.eyebrow": {
  "ja": "法的事項 · Duyichu",
  "ko": "법적 고지 · Duyichu",
  "fr": "Mentions légales · Duyichu",
  "de": "Rechtliches · Duyichu",
  "es": "Aviso legal · Duyichu",
  "ru": "Правовая информация · Duyichu"
 },
 "cr.eyebrow": {
  "ja": "Duyichu · 採用情報",
  "ko": "Duyichu · 채용 안내",
  "fr": "Duyichu · Rejoignez-nous",
  "de": "Duyichu · Arbeiten Sie mit uns",
  "es": "Duyichu · Trabaja con nosotros",
  "ru": "Duyichu · Работайте с нами"
 },
 "sm.shop": {
  "ja": "ショップ",
  "ko": "쇼핑",
  "fr": "Boutique",
  "de": "Shop",
  "es": "Tienda",
  "ru": "Магазин"
 },
 "hz.c1.kicker": {
  "ja": "第一章 · Xianyukou",
  "ko": "제1장 · Xianyukou",
  "fr": "Chapitre un · Xianyukou",
  "de": "Kapitel eins · Xianyukou",
  "es": "Capítulo uno · Xianyukou",
  "ru": "Глава первая · Xianyukou"
 },
 "hz.c2.kicker": {
  "ja": "第二章 · Qianlong 十七年 · 大晦日",
  "ko": "제2장 · Qianlong 17년 · 섣달그믐",
  "fr": "Chapitre deux · Dix-septième année du règne de Qianlong · Réveillon du Nouvel An",
  "de": "Kapitel zwei · Siebzehntes Jahr der Regierung Qianlongs · Silvester",
  "es": "Capítulo dos · Decimoséptimo año del reinado de Qianlong · Víspera de Año Nuevo",
  "ru": "Глава вторая · Семнадцатый год правления Qianlong · Канун Нового года"
 },
 "hz.c3.body": {
  "ja": "御賜の扁額がもたらした名声を、厨房は手わざで守り続けてきた。Duyichu の shaomai はすべて手作り。走槌で皮の縁を蓮の葉のような花びら状に延ばし、頂に二十四のひだを寄せる——一つのひだは一年の節気の一つひとつに対応すると伝えられる——口は封じず、ざくろが綻び始めたかのよう。餡は時節とともに移ろうが、ひだの数だけは終始変わらない。",
  "ko": "하사된 편액이 안겨준 명성을, 부엌은 손의 솜씨로 지켜왔다. Duyichu의 shaomai는 오로지 손으로 빚는다. 走槌로 피의 가장자리를 연잎 같은 물결 모양으로 밀어 편 뒤, 꼭대기에 스물네 개의 주름을 모은다——한 주름이 한 해의 절기 하나하나에 대응한다고 전해진다——윗부분은 봉하지 않아 갓 벌어지는 석류와도 같다. 소는 철 따라 바뀌어도 주름의 수만은 한결같다.",
  "fr": "La renommée que le panneau impérial lui valut, la cuisine l'a préservée par le métier. Les shaomai de Duyichu sont entièrement façonnés à la main : au 走槌, le bord de la pâte est ourlé en un feston pareil à une feuille de lotus, puis rassemblé au sommet en vingt-quatre plis — un pli, dit la tradition, pour chacun des termes solaires de l'année — la cime laissée ouverte, telle une grenade qui vient d'éclore. La farce change au fil des saisons ; le nombre de plis, jamais.",
  "de": "Den Ruhm, den die kaiserliche Tafel ihr verlieh, hat die Küche durch Handwerk bewahrt. Die shaomai von Duyichu entstehen ganz in Handarbeit: Mit dem 走槌 wird der Rand des Teigs zu einem Saum wie ein Lotosblatt gezogen und oben zu vierundzwanzig Falten gerafft — der Überlieferung nach entspricht jede Falte einer Sonnenperiode des Jahres —, die Krone bleibt offen wie ein eben aufspringender Granatapfel. Die Füllung wechselt mit den Jahreszeiten; die Zahl der Falten niemals.",
  "es": "La fama que le valió la tabla imperial, la cocina la ha guardado con oficio. Los shaomai de Duyichu se elaboran enteramente a mano: con el 走槌 se ribetea el borde de la masa en un festón como una hoja de loto, y luego se recoge en la cima en veinticuatro pliegues —según la tradición, un pliegue por cada término solar del año—, con la boca sin cerrar, como una granada que apenas se abre. El relleno cambia con las estaciones; el número de pliegues, nunca.",
  "ru": "Славу, что пожаловала императорская вывеска, кухня хранит мастерством. В Duyichu shaomai лепят целиком вручную: с помощью 走槌 край теста раскатывают в оборку, подобную листу лотоса, а наверху собирают в двадцать четыре складки — по преданию, одна складка на каждый солнечный период года, — а вершину оставляют открытой, точно едва раскрывшийся гранат. Начинка меняется со временем года, а число складок остаётся неизменным."
 },
 "hz.d.note": {
  "ja": "——一年の節気の一つひとつに、ひだを一つずつ。その数は決して変わらない。",
  "ko": "——한 해의 절기 하나하나에 주름 하나씩. 그 수는 결코 변하지 않는다.",
  "fr": "— un pli pour chacun des termes solaires de l'année ; le nombre ne change jamais.",
  "de": "— eine Falte für jede Sonnenperiode des Jahres; ihre Zahl ändert sich nie.",
  "es": "— un pliegue por cada uno de los términos solares del año; el número nunca cambia.",
  "ru": "— по одной складке на каждый солнечный период года; их число не меняется никогда."
 },
 "hz.act2.en": {
  "ja": "皇帝のあの夜",
  "ko": "황제의 그 밤",
  "fr": "La nuit de l'empereur",
  "de": "Die Nacht des Kaisers",
  "es": "La noche del emperador",
  "ru": "Ночь императора"
 },
 "hz.act6.en": {
  "ja": "生きた伝統",
  "ko": "살아 있는 유산",
  "fr": "Un patrimoine vivant",
  "de": "Lebendiges Erbe",
  "es": "Patrimonio vivo",
  "ru": "Живое наследие"
 },
 "hz.gourd.kicker": {
  "ja": "第一章 · 看板",
  "ko": "제1장 · 간판",
  "fr": "Chapitre un · L'enseigne",
  "de": "Kapitel eins · Das Aushängeschild",
  "es": "Capítulo uno · La enseña",
  "ru": "Глава первая · Вывеска"
 },
 "hz.firstdoor.body": {
  "ja": "Qianlong 七年になると商いは十分に安定し、葦簀張りの小屋は、きちんとした戸口と二階の一室を備えた木造の小さな店構えへと変わった。灯は相変わらず夜更けまで灯っていた。それでも道行く人の目には、そこは依然として名のない一軒の店だった。",
  "ko": "Qianlong 7년에 이르러 장사가 제법 안정되면서, 거적 천막은 번듯한 문과 위층 방 한 칸을 갖춘 자그마한 목조 점포로 바뀌었다. 등불은 여전히 밤늦도록 타올랐다. 그럼에도 지나는 이들의 눈에 그곳은 여전히 이름 없는 가게였다.",
  "fr": "À la septième année du règne de Qianlong, le commerce était assez régulier pour que la cahute de nattes cède la place à une petite échoppe de bois, avec une vraie porte et une pièce à l'étage. La lampe brûlait toujours tard dans la nuit. Et pourtant, pour tous ceux qui passaient, c'était encore une boutique sans nom.",
  "de": "Im siebten Jahr der Regierung Qianlongs ging der Handel so stetig, dass die Mattenbude einem kleinen hölzernen Ladengeschäft wich — mit einer richtigen Tür und einer Kammer darüber. Die Lampe brannte noch immer bis tief in die Nacht. Und noch immer war es für jeden, der vorüberkam, ein Laden ohne Namen.",
  "es": "Hacia el séptimo año del reinado de Qianlong, el negocio era ya lo bastante firme como para que el cobertizo de esteras diera paso a una pequeña tienda de madera, con una puerta como es debido y un cuarto arriba. La lámpara seguía ardiendo hasta bien entrada la noche. Y aun así, para todo el que pasaba, era todavía una tienda sin nombre.",
  "ru": "На седьмой год правления Qianlong торговля шла достаточно ровно, чтобы циновочный навес уступил место маленькой деревянной лавке — с настоящей дверью и комнатой наверху. Лампа по-прежнему горела до глубокой ночи. И всё же для каждого, кто проходил мимо, это была лавка без имени."
 },
 "hz.lamp.kicker": {
  "ja": "第二章 · ただ一つの灯火",
  "ko": "제2장 · 유일한 등불",
  "fr": "Chapitre deux · La seule lampe",
  "de": "Kapitel zwei · Das einzige Licht",
  "es": "Capítulo dos · La única lámpara",
  "ru": "Глава вторая · Единственный огонёк"
 },
 "hz.thr.body": {
  "ja": "三人の男が雪の積もった石段を上り、暖と一杯の酒を求めて中に入った。主人はあるものをそのまま注ぎ、遅くに来たその客たちに多くを問いはしなかった——どんな冬の夜ともそうであったように。自分の卓に誰が座っていたのかを知るのは、ずっと後になってからだった。",
  "ko": "세 사람이 눈 쌓인 계단을 올라, 몸을 녹이고 술 한 잔을 청하러 안으로 들어섰다. 주인은 있는 대로 따라 주었을 뿐, 늦게 든 손님들에게 이것저것 묻지 않았다——여느 겨울밤과 다름없이. 누가 자기 탁자에 앉았었는지를 그는 한참 뒤에야 알게 되었다.",
  "fr": "Trois hommes gravirent les marches enneigées et entrèrent se réchauffer autour d'un verre de vin. Le patron versa ce qu'il avait et ne posa aucune question à ces clients tardifs — comme il l'eût fait par n'importe quelle nuit d'hiver. Ce n'est que plus tard qu'il apprit qui s'était assis à sa table.",
  "de": "Drei Männer stiegen die verschneiten Stufen hinauf und traten ein, um sich zu wärmen und einen Becher Wein zu trinken. Der Wirt schenkte aus, was er hatte, und stellte seinen späten Gästen keine Fragen — wie in jeder Winternacht. Erst später sollte er erfahren, wer an seinem Tisch gesessen hatte.",
  "es": "Tres hombres subieron los peldaños cubiertos de nieve y entraron a calentarse con una copa de vino. El tabernero sirvió lo que tenía y no hizo preguntas a aquellos huéspedes tardíos — como habría hecho cualquier noche de invierno. Solo más tarde sabría quién se había sentado a su mesa.",
  "ru": "Трое мужчин поднялись по заснеженным ступеням и вошли погреться за чаркой вина. Хозяин налил, что было, и ни о чём не стал расспрашивать поздних гостей — как поступил бы в любой зимний вечер. Лишь позже он узнал, кто сидел за его столом."
 },
 "hz.arr.kicker": {
  "ja": "第二章 · 御賜",
  "ko": "제2장 · 하사",
  "fr": "Chapitre deux · Le présent impérial",
  "de": "Kapitel zwei · Das kaiserliche Geschenk",
  "es": "Capítulo dos · El obsequio imperial",
  "ru": "Глава вторая · Высочайший дар"
 },
 "hz.plq.body": {
  "ja": "扉の上に高く掲げられた金字の扁額は、一夜にしてこの小さな酒場の名を都じゅうに轟かせた。以来およそ三百年、それはこの店の名であり——そして一つの約束であり続けてきた。",
  "ko": "문 위에 높이 내걸린 금박 편액은 하룻밤 사이에 이 작은 술집의 이름을 온 도성에 떨쳤다. 그로부터 근 삼백 년, 그것은 이 집의 이름이자——하나의 약속이었다.",
  "fr": "Suspendu au-dessus de la porte, le panneau doré rendit la petite taverne célèbre du jour au lendemain. Depuis, et pour près de trois siècles, il est le nom de la maison — et sa promesse.",
  "de": "Über der Tür angebracht, machte die vergoldete Tafel die kleine Weinschenke über Nacht berühmt. Seither ist sie, seit nunmehr fast drei Jahrhunderten, der Name des Hauses — und sein Versprechen.",
  "es": "Colgada sobre la puerta, la placa dorada hizo célebre a la pequeña taberna de la noche a la mañana. Desde entonces, y por casi tres siglos, ha sido el nombre de la casa — y su promesa.",
  "ru": "Позолоченная вывеска, поднятая над дверью, за одну ночь прославила маленькую винную лавку. С тех пор вот уже почти три века она была именем этого дома — и его обещанием."
 },
 "hz.renown.kicker": {
  "ja": "第三章 · 名声",
  "ko": "제3장 · 명성",
  "fr": "Chapitre trois · La renommée",
  "de": "Kapitel drei · Ruhm",
  "es": "Capítulo tres · Renombre",
  "ru": "Глава третья · Слава"
 },
 "hz.food.body": {
  "ja": "Tongzhi 年間、厨房の品書きは増えていった——数十種の炒め物、香ばしく揚げた三角揚げ（炸三角）、そしてなにより、頂を開いた蒸し点心 shaomai。これがのちに店の看板となる。手で捏ね、注文を受けてから蒸し上げるこの一品は、Duyichu を二度目の名声へと導いた——今度は扁額ではなく、その卓によって。",
  "ko": "Tongzhi 연간, 부엌의 가짓수는 늘어 갔다——수십 가지 볶음 요리, 바삭하게 튀긴 세모 튀김(炸三角), 그리고 무엇보다 윗부분이 열린 찐만두 shaomai. 훗날 이 집의 간판이 될 음식이었다. 손으로 빚어 주문마다 쪄 내는 이 한 접시는 Duyichu에 두 번째 명성을 안겼다——이번에는 편액이 아니라 그 밥상으로.",
  "fr": "Sous l'ère Tongzhi, la cuisine s'enrichit : des dizaines de plats sautés, de croustillants triangles frits — 炸三角 — et, par-dessus tout, le shaomai, ce ravioli vapeur ouvert sur le dessus qui allait devenir la signature de la maison. Plissé à la main et cuit à la commande, il fit la renommée de Duyichu une seconde fois — cette fois par sa table, non par son panneau.",
  "de": "In den Tongzhi-Jahren wuchs die Küche: Dutzende Pfannengerichte, knusprig frittierte Dreiecke — 炸三角 — und vor allem das shaomai, die oben offene, gedämpfte Teigtasche, die zum Aushängeschild des Hauses werden sollte. Von Hand gefaltet und auf Bestellung gedämpft, machte es Duyichu ein zweites Mal berühmt — diesmal durch seinen Tisch, nicht durch seine Tafel.",
  "es": "En los años de Tongzhi, la cocina creció: decenas de salteados, crujientes triángulos fritos — 炸三角 — y, sobre todo, el shaomai, ese dumpling al vapor abierto por arriba que llegaría a ser el emblema de la casa. Plegado a mano y cocido al momento, hizo célebre a Duyichu por segunda vez — ahora por su mesa y no por su placa.",
  "ru": "В годы Tongzhi кухня разрослась: десятки блюд из вока, хрустящие жареные треугольники — 炸三角 — и, прежде всего, shaomai, открытый сверху паровой пельмень, которому суждено было стать визитной карточкой дома. Слепленный вручную и подаваемый прямо из пароварки под заказ, он во второй раз прославил Duyichu — теперь своим столом, а не вывеской."
 },
 "hz.endure.kicker": {
  "ja": "第五章 · 新しい時代",
  "ko": "제5장 · 새로운 시대",
  "fr": "Chapitre cinq · Une ère nouvelle",
  "de": "Kapitel fünf · Ein neues Zeitalter",
  "es": "Capítulo cinco · Una nueva era",
  "ru": "Глава пятая · Новая эпоха"
 },
 "hz.seasons.title": {
  "ja": "一つのひだに、一つの節気",
  "ko": "한 주름에 한 절기",
  "fr": "Un pli pour chaque terme solaire",
  "de": "Eine Falte für jede Sonnenperiode",
  "es": "Un pliegue por cada término solar",
  "ru": "Одна складка на каждый солнечный период"
 },
 "hz.master.cap": {
  "ja": "Wu Huaxia · 第八代伝承者 · 全国人民代表大会代表 · 国家級無形文化遺産、2008年。",
  "ko": "Wu Huaxia · 제8대 전승자 · 전국인민대표대회 대표 · 국가급 무형문화유산, 2008년.",
  "fr": "Wu Huaxia · héritière de huitième génération · députée à l'Assemblée populaire nationale · patrimoine culturel immatériel national, 2008.",
  "de": "Wu Huaxia · Erbin der achten Generation · Abgeordnete des Nationalen Volkskongresses · nationales immaterielles Kulturerbe, 2008.",
  "es": "Wu Huaxia · heredera de octava generación · diputada de la Asamblea Popular Nacional · patrimonio cultural inmaterial nacional, 2008.",
  "ru": "Wu Huaxia · наследница традиции в восьмом поколении · депутат Всекитайского собрания народных представителей · национальное нематериальное культурное наследие, 2008."
 },
 "ms.body3": {
  "ja": "彼女はただ一つのやり方でそれを受け継がせていく——師から弟子へ、手に手を添えて、Qianmen の老舗の仕事台の前で。この手が業を置くその日には、もう一方の手が、二十四のひだをすでに諳んじているように。",
  "ko": "그녀는 오직 한 가지 방식으로만 그것을 전한다——스승에서 제자로, 손을 맞잡아, Qianmen 노포의 작업대 앞에서. 이 손이 일을 내려놓는 날, 또 다른 손이 스물네 개의 주름을 이미 마음에 새기고 있도록.",
  "fr": "Elle ne l'enseigne que de la seule manière possible : du maître à l'apprenti, la main guidant la main, au comptoir de la maison de Qianmen — pour qu'au jour où ces mains-là le déposeront, une autre paire connaisse déjà par cœur les vingt-quatre plis.",
  "de": "Sie lehrt es auf die einzige Weise, wie es sich lehren lässt: von Meisterin zu Lehrling, Hand über Hand, an der Werkbank des Hauses in Qianmen — damit an dem Tag, an dem diese Hände es niederlegen, ein anderes Paar die vierundzwanzig Falten längst auswendig kennt.",
  "es": "Lo enseña de la única manera en que puede enseñarse: de maestra a aprendiz, mano sobre mano, en el mostrador de la casa de Qianmen — para que, el día en que estas manos lo dejen, otro par se sepa ya de memoria los veinticuatro pliegues.",
  "ru": "Она передаёт это единственным возможным способом: от мастера к ученику, рука в руке, за рабочим столом дома в Qianmen — чтобы в тот день, когда эти руки оставят ремесло, другие уже знали наизусть двадцать четыре складки."
 },
 "ms.cta.process": {
  "ja": "作る手わざを見る →",
  "ko": "만드는 과정 보기 →",
  "fr": "Voir le geste →",
  "de": "Dem Handwerk zusehen →",
  "es": "Ver el proceso →",
  "ru": "Посмотреть, как это делается →"
 },
 "hz.tl.kicker": {
  "ja": "沿革",
  "ko": "연혁",
  "fr": "La chronique",
  "de": "Die Chronik",
  "es": "La crónica",
  "ru": "Летопись"
 },
 "hz.tl.1956": {
  "ja": "<b>公私合営</b>の店となる。Guo Moruo が新しい扁額を揮毫する。",
  "ko": "<b>공사합영</b>으로 전환되다; Guo Moruo가 새 편액을 휘호하다.",
  "fr": "Devient une maison en <b>gestion mixte public–privé</b> ; Guo Moruo calligraphie un nouveau panneau.",
  "de": "Wird zu einem Haus in <b>öffentlich-privater</b> Trägerschaft; Guo Moruo kalligrafiert eine neue Tafel.",
  "es": "Pasa a ser una casa de <b>gestión mixta público-privada</b>; Guo Moruo caligrafía una nueva placa.",
  "ru": "Становится предприятием <b>государственно-частного</b> управления; Guo Moruo пишет кистью новую вывеску."
 },
 "hz.tl.note": {
  "ja": "出典：Beijing 首都之窗 · 中国非物质文化遗产网 · 商务部中华老字号数字博物馆。1752年、Qianlong による命名は、この店が語り継いできた名高い創業伝説であり、伝えられてきたとおりに記した。",
  "ko": "자료 출처: Beijing 首都之窗 · 中国非物质文化遗产网 · 商务部中华老字号数字博物馆. 1752년 Qianlong의 사명(賜名)은 이 집안이 대대로 전해 온 이름난 창업 전설로, 예로부터 전하는 대로 기록하였다.",
  "fr": "Sources : Beijing 首都之窗 · 中国非物质文化遗产网 · 商务部中华老字号数字博物馆. L'attribution impériale du nom par Qianlong en 1752 est la célèbre légende fondatrice de la maison, rapportée telle qu'elle s'est transmise.",
  "de": "Quellen: Beijing 首都之窗 · 中国非物质文化遗产网 · 商务部中华老字号数字博物馆. Die kaiserliche Namensverleihung durch Qianlong im Jahr 1752 ist die berühmte Gründungslegende des Hauses, wiedergegeben, wie sie überliefert wurde.",
  "es": "Fuentes: Beijing 首都之窗 · 中国非物质文化遗产网 · 商务部中华老字号数字博物馆. La imposición imperial del nombre por Qianlong en 1752 es la célebre leyenda fundacional de la casa, referida tal como se ha transmitido.",
  "ru": "Источники: Beijing 首都之窗 · 中国非物质文化遗产网 · 商务部中华老字号数字博物馆. Высочайшее наречение имени, дарованное Qianlong в 1752 году, — прославленная легенда об основании дома, изложенная так, как её передавали из поколения в поколение."
 },
 "faq.a2": {
  "ja": "shaomai は頂の開いた蒸し点心で、手作業で二十四のひだを寄せて作ります。初めての方には定番の豚肉あんを。生海老あんと三鮮あんも当店の人気です。数種類を頼んで、皆さまで分け合ってお召し上がりください。",
  "ko": "shaomai는 윗부분이 열린 찐만두로, 손으로 스물네 개의 주름을 잡아 빚습니다. 처음 오신 분께는 정통 돼지고기 소를 권해 드립니다. 생새우와 삼선(三鮮)도 이 집의 인기 메뉴입니다. 여러 가지를 시켜 함께 나눠 드셔 보세요.",
  "fr": "Les shaomai sont des raviolis vapeur ouverts au sommet, plissés à la main en vingt-quatre plis. Pour une première fois, le porc classique est tout indiqué ; la crevette fraîche et les trois délices font les préférences de la maison. Commandez-en plusieurs sortes et partagez.",
  "de": "shaomai sind oben offene, gedämpfte Teigtaschen, von Hand in vierundzwanzig Falten gelegt. Wer zum ersten Mal kommt, greift gern zum klassischen Schwein; frische Garnele und die Drei Köstlichkeiten sind die Favoriten des Hauses. Bestellen Sie ein paar Sorten und teilen Sie.",
  "es": "Los shaomai son dumplings al vapor abiertos por arriba, plegados a mano en veinticuatro pliegues. Para la primera vez, el cerdo clásico es una gran elección; la gamba fresca y los tres manjares son los favoritos de la casa. Pida varias clases y compártalas.",
  "ru": "shaomai — это приготовленные на пару пельмешки, открытые сверху, со сложенными вручную двадцатью четырьмя складками. Для первого раза хороша классическая свинина; свежая креветка и «три деликатеса» — любимцы дома. Закажите несколько видов и разделите на всех."
 },
 "meta.master": {
  "ja": "Wu Huaxia——Duyichu の shaomai 製作技芸を受け継ぐ第八代の守り手。二十四のひだの背後にある一双の手であり、全国人民代表大会の代表、そして国家級無形文化遺産に列せられた技を守る担い手。",
  "ko": "Wu Huaxia——Duyichu shaomai 제작 기예를 잇는 제8대 지킴이. 스물네 개의 주름 뒤에 있는 두 손이자, 전국인민대표대회 대표이며, 국가급 무형문화유산에 등재된 기예를 지키는 사람.",
  "fr": "Wu Huaxia, gardienne de huitième génération du savoir-faire du shaomai de Duyichu — les mains derrière les vingt-quatre plis, députée à l'Assemblée populaire nationale et dépositaire d'une technique inscrite au patrimoine culturel immatériel national de Chine.",
  "de": "Wu Huaxia, Hüterin der achten Generation der shaomai-Kunst von Duyichu — die Hände hinter den vierundzwanzig Falten, Abgeordnete des Nationalen Volkskongresses und Bewahrerin einer Technik, die in Chinas Verzeichnis des immateriellen Kulturerbes eingetragen ist.",
  "es": "Wu Huaxia, guardiana de octava generación del arte del shaomai de Duyichu — las manos tras los veinticuatro pliegues, diputada de la Asamblea Popular Nacional y depositaria de una técnica inscrita en el registro nacional de Patrimonio Cultural Inmaterial de China.",
  "ru": "Wu Huaxia — хранительница мастерства shaomai дома Duyichu в восьмом поколении: руки за двадцатью четырьмя складками, депутат Всекитайского собрания народных представителей и хранительница техники, внесённой в реестр нематериального культурного наследия Китая."
 },
 "mm.feature": {
  "ja": "唯一無二の店 — 1738年より",
  "ko": "오직 이곳 — 1738년부터",
  "fr": "L'unique adresse — depuis 1738",
  "de": "Der einzige Ort — seit 1738",
  "es": "El único lugar — desde 1738",
  "ru": "Единственное место — с 1738 года"
 },
 "tm.title": {
  "ja": "利用規約",
  "ko": "이용약관",
  "fr": "Conditions d'utilisation",
  "de": "Nutzungsbedingungen",
  "es": "Condiciones de uso",
  "ru": "Условия использования"
 },
 "cr.title": {
  "ja": "この老舗に加わる",
  "ko": "이 노포에 합류하기",
  "fr": "Rejoindre la maison",
  "de": "Werden Sie Teil des Hauses",
  "es": "Únase a la casa",
  "ru": "Присоединяйтесь к нашему дому"
 },
 "home.her.lede": {
  "ja": "ある年の大晦日、一人の皇帝が名もなき酒場に名を授け、自らの手で扁額をしたためた。ひと碗のshaomaiは、こうして都で唯一無二の店となった。",
  "ko": "어느 해 섣달그믐, 한 황제가 이름 없는 주막에 이름을 내리고 손수 편액을 써 주었다. 한 그릇의 shaomai는 그렇게 도성에서 오직 하나뿐인 곳이 되었다.",
  "fr": "Une veille de Nouvel An, un empereur donna un nom à une taverne anonyme — et une plaque de sa propre main. C'est ainsi qu'un bol de shaomai devint le seul lieu de la capitale.",
  "de": "An einem Silvesterabend gab ein Kaiser einer namenlosen Weinschenke einen Namen — und eine Tafel von eigener Hand. So wurde eine Schale shaomai zum einzigen Ort der Hauptstadt.",
  "es": "Una Nochevieja, un emperador dio nombre a una taberna anónima — y una placa de su puño y letra. Así, un tazón de shaomai se convirtió en el único lugar de la capital.",
  "ru": "В канун Нового года император дал имя безымянной винной лавке — и вывеску, начертанную собственной рукой. Так чаша shaomai стала единственным местом в столице."
 },
 "hz.c1.title": {
  "ja": "Xianyukou の一灯",
  "ko": "Xianyukou의 등불 하나",
  "fr": "Une lampe à Xianyukou",
  "de": "Eine Lampe in Xianyukou",
  "es": "Una lámpara en Xianyukou",
  "ru": "Фонарь в Xianyukou"
 },
 "hz.c2.title": {
  "ja": "都に、ただ一処のみ",
  "ko": "도성에 오직 한 곳",
  "fr": "L'unique adresse de la capitale",
  "de": "Einzig in der Hauptstadt",
  "es": "Único en la capital",
  "ru": "Единственное в столице"
 },
 "hz.c3.lede": {
  "ja": "御匾が約束した名を、厨房はいまも守り続ける——一枚一枚のshaomaiは、すべて手で折られ、寸分の狂いもなく：",
  "ko": "황제의 편액이 약속한 것을, 주방은 지금도 지킨다 — 한 알 한 알의 shaomai를 여전히 온전히 손으로, 한 치의 어긋남도 없이:",
  "fr": "Ce que la tablette de l'empereur avait promis, la cuisine le tient encore — chaque shaomai plié entièrement à la main, exactement ainsi :",
  "de": "Was die Tafel des Kaisers versprach, hält die Küche noch heute — jedes shaomai ganz von Hand gefaltet, genau so:",
  "es": "Lo que prometió la tabla del emperador, la cocina aún lo cumple — cada shaomai plegado enteramente a mano, exactamente así:",
  "ru": "То, что обещала императорская доска, кухня хранит и поныне — каждый shaomai слеплен целиком вручную, в точности так:"
 },
 "hz.c4.kicker": {
  "ja": "第四章 · 生きた伝統",
  "ko": "제4장 · 살아있는 전통",
  "fr": "Chapitre Quatre · Une tradition vivante",
  "de": "Viertes Kapitel · Eine lebendige Tradition",
  "es": "Capítulo Cuatro · Una tradición viva",
  "ru": "Глава четвёртая · Живая традиция"
 },
 "hz.act2.yr": {
  "ja": "大晦日 · 1752年",
  "ko": "섣달그믐 · 1752년",
  "fr": "Veille du Nouvel An · 1752",
  "de": "Silvester · 1752",
  "es": "Nochevieja · 1752",
  "ru": "Канун Нового года · 1752"
 },
 "hz.road.kicker": {
  "ja": "第一章 · 1738",
  "ko": "제1장 · 1738",
  "fr": "Chapitre Un · 1738",
  "de": "Erstes Kapitel · 1738",
  "es": "Capítulo Uno · 1738",
  "ru": "Глава первая · 1738"
 },
 "hz.gourd.title": {
  "ja": "酔い瓢箪",
  "ko": "취한 호리병",
  "fr": "La gourde ivre",
  "de": "Die trunkene Kalebasse",
  "es": "La calabaza ebria",
  "ru": "Пьяная тыква-горлянка"
 },
 "hz.firstdoor.cap": {
  "ja": "1742年 · 自らの店構えを持つ——だが、まだ屋号はない。",
  "ko": "1742년 · 자신만의 가게를 갖추다 — 그러나 아직 이름은 없었다.",
  "fr": "1742 · une devanture bien à elle — mais toujours sans nom.",
  "de": "1742 · ein eigener Laden — doch noch immer ohne Namen.",
  "es": "1742 · un local propio — pero aún sin nombre.",
  "ru": "1742 · собственная лавка — но всё ещё без имени."
 },
 "hz.lamp.title": {
  "ja": "ただ一灯、なお消えず",
  "ko": "오직 한 등불, 아직 꺼지지 않은",
  "fr": "Une lampe, encore allumée",
  "de": "Eine Lampe, noch nicht erloschen",
  "es": "Una lámpara, aún encendida",
  "ru": "Один фонарь, ещё не погасший"
 },
 "hz.thr.cap": {
  "ja": "温もりがあり、酒があり、余計なことは訊かない。",
  "ko": "온기가 있고, 술이 있고, 묻지 않는다.",
  "fr": "De la chaleur, du vin, et aucune question.",
  "de": "Wärme, Wein und keine Fragen.",
  "es": "Calor, vino y ninguna pregunta.",
  "ru": "Тепло, вино — и никаких вопросов."
 },
 "hz.arr.title": {
  "ja": "宮中から届いた贈り物",
  "ko": "궁에서 보내온 선물",
  "fr": "Un présent du palais",
  "de": "Ein Geschenk aus dem Palast",
  "es": "Un regalo del palacio",
  "ru": "Дар из дворца"
 },
 "hz.plq.cap": {
  "ja": "御匾、1752年——今なおこの店の屋号である。",
  "ko": "황제의 편액, 1752년 — 오늘날까지도 이 집의 이름이다.",
  "fr": "La plaque impériale, 1752 — aujourd'hui encore le nom de la maison.",
  "de": "Die kaiserliche Tafel, 1752 — bis heute der Name des Hauses.",
  "es": "La placa imperial, 1752 — todavía hoy el nombre de la casa.",
  "ru": "Императорская вывеска, 1752 — и поныне имя этого дома."
 },
 "hz.renown.title": {
  "ja": "都に響く名",
  "ko": "도성에 떨친 이름",
  "fr": "Un nom dans la capitale",
  "de": "Ein Name in der Hauptstadt",
  "es": "Un nombre en la capital",
  "ru": "Имя на всю столицу"
 },
 "hz.food.cap": {
  "ja": "同治年間 · shaomai と炸三角が献立に加わり——やがて看板料理となった。",
  "ko": "Tongzhi 연간 · shaomai와 삼각형 튀김이 차림에 오르며 — 이내 이 집의 간판이 되었다.",
  "fr": "Sous le règne de Tongzhi · le shaomai et les triangles frits rejoignent la carte — et en deviennent la signature.",
  "de": "Während der Tongzhi-Ära · shaomai und frittierte Dreiecke kommen auf die Speisekarte — und werden zu ihrem Aushängeschild.",
  "es": "Durante el reinado de Tongzhi · el shaomai y los triángulos fritos entran en la carta — y se convierten en su especialidad.",
  "ru": "В годы правления Tongzhi · shaomai и жареные треугольники входят в меню — и становятся его визитной карточкой."
 },
 "hz.endure.title": {
  "ja": "屋号は永く残る",
  "ko": "이름은 길이 남는다",
  "fr": "Le nom perdure",
  "de": "Der Name bleibt",
  "es": "El nombre perdura",
  "ru": "Имя живёт"
 },
 "hz.seasons.pleats": {
  "ja": "一枚一枚のshaomaiは、その頂に二十四のひだを寄せ集める——一つのひだが、一年の二十四節気のそれぞれに対応するのだと伝えられている。ひだの数は決して変わらず、移ろうのは時季とともにめぐる餡だけである。",
  "ko": "한 알 한 알의 shaomai는 꼭대기에 스물네 개의 주름을 모은다 — 한 주름이 한 해의 스물네 절기 하나하나에 대응한다고 전해진다. 주름의 수는 결코 바뀌지 않으며, 바뀌는 것은 계절 따라 도는 소뿐이다.",
  "fr": "Vingt-quatre plis se rassemblent au sommet de chaque shaomai — un, dit-on, pour chacun des vingt-quatre termes solaires de l'année. Le nombre ne change jamais ; seule la farce tourne avec la saison.",
  "de": "Vierundzwanzig Falten versammeln sich an der Krone jedes shaomai — eine, so heißt es, für jede der vierundzwanzig Sonnenperioden des Jahres. Die Zahl ändert sich nie; nur die Füllung wechselt mit der Jahreszeit.",
  "es": "Veinticuatro pliegues se reúnen en la cima de cada shaomai — uno, se dice, por cada uno de los veinticuatro términos solares del año. El número nunca cambia; solo el relleno gira con la estación.",
  "ru": "Двадцать четыре складки собираются на вершине каждого shaomai — по одной, как говорят, на каждый из двадцати четырёх солнечных периодов года. Число не меняется никогда; меняется лишь начинка, следуя за сезоном."
 },
 "ms.eyebrow": {
  "ja": "八代目の継承者 · 手が受け継ぐもの",
  "ko": "제8대 전승자 · 손끝으로 잇는 전통",
  "fr": "Huitième génération · L'héritage entre ses mains",
  "de": "Achte Generation · Das Erbe in ihren Händen",
  "es": "Octava generación · El legado en sus manos",
  "ru": "Восьмое поколение · Наследие в её руках"
 },
 "ms.honors.h": {
  "ja": "栄誉",
  "ko": "명예",
  "fr": "Distinctions",
  "de": "Auszeichnungen",
  "es": "Reconocimientos",
  "ru": "Признание"
 },
 "ms.cta.shaomai": {
  "ja": "shaomai を3Dで回してみる →",
  "ko": "shaomai를 3D로 돌려보기 →",
  "fr": "Faire tourner un shaomai en 3D →",
  "de": "Ein shaomai in 3D drehen →",
  "es": "Girar un shaomai en 3D →",
  "ru": "Повернуть shaomai в 3D →"
 },
 "hz.tl.title": {
  "ja": "およそ三百年を、八つの年に",
  "ko": "300년 가까운 세월, 여덟 개의 연도로",
  "fr": "Près de trois siècles, en huit dates",
  "de": "Fast drei Jahrhunderte, in acht Daten",
  "es": "Casi tres siglos, en ocho fechas",
  "ru": "Почти три века — в восьми датах"
 },
 "hz.tl.1964": {
  "ja": "<b>Qianmen通り</b>へ移転する。",
  "ko": "<b>Qianmen 거리</b>로 옮기다.",
  "fr": "S'installe <b>rue Qianmen</b>.",
  "de": "Zieht in die <b>Qianmen-Straße</b>.",
  "es": "Se traslada a la <b>calle Qianmen</b>.",
  "ru": "Переезжает на <b>улицу Qianmen</b>."
 },
 "faq.eyebrow": {
  "ja": "ご来店の前に",
  "ko": "방문하시기 전에",
  "fr": "Avant de venir",
  "de": "Bevor Sie kommen",
  "es": "Antes de venir",
  "ru": "Перед визитом"
 },
 "faq.q3": {
  "ja": "ベジタリアン向けやアレルギー対応のメニューはありますか？",
  "ko": "채식 또는 알레르기 대응 메뉴가 있나요?",
  "fr": "Proposez-vous des options végétariennes ou adaptées aux allergies ?",
  "de": "Gibt es vegetarische oder allergikerfreundliche Optionen?",
  "es": "¿Tienen opciones vegetarianas o aptas para alérgicos?",
  "ru": "Есть ли у вас вегетарианские блюда или варианты для аллергиков?"
 },
 "faq.q6": {
  "ja": "中国語が話せませんが、問題ありますか？",
  "ko": "중국어를 못하는데, 괜찮을까요?",
  "fr": "Je ne parle pas chinois — est-ce un problème ?",
  "de": "Ich spreche kein Chinesisch — ist das ein Problem?",
  "es": "No hablo chino, ¿será un problema?",
  "ru": "Я не говорю по-китайски — это будет проблемой?"
 }
};
for (const _k in _fillDrafts) { T[_k] = Object.assign({}, T[_k], _fillDrafts[_k]); }

// Page labels are shared by the runtime language menu and the static build.
import { applyPageLabels } from './page-labels.js';
applyPageLabels(T);
