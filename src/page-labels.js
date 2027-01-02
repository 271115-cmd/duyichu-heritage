// English source titles and their navigation equivalents in each locale.
const titles = {
  "title.careers": "Careers, Duyichu",
  "title.home": "Duyichu, Beijing shaomai since 1738",
  "title.bag": "Shopping bag, Duyichu",
  "title.accessibility": "Accessibility, Duyichu",
  "title.sitemap": "Sitemap, Duyichu",
  "title.legalNotice": "Legal Notice, Duyichu",
  "title.product": "Gift details, Duyichu",
  "title.tour": "3D tour, Duyichu",
  "title.menu": "Shaomai menu, Duyichu",
  "title.scene": "Qianmen in 3D, Duyichu",
  "title.master": "Wu Huaxia, Duyichu",
  "title.process": "Making shaomai, Duyichu",
  "title.shaomai": "Shaomai, Duyichu",
  "title.visit": "Beijing locations, Duyichu",
  "title.cookies": "Cookie Policy, Duyichu",
  "title.account": "Account, Duyichu",
  "title.gifts": "Gifts, Duyichu",
  "title.privacy": "Privacy Policy, Duyichu",
  "title.faq": "FAQ, Duyichu",
  "title.archive": "Archive, Duyichu",
  "title.legacy": "Heritage, Duyichu",
  "title.sustainability": "Sustainability, Duyichu",
  "title.reserve": "Book a table, Duyichu",
  "title.terms": "Terms of Use, Duyichu",
  "title.wishlist": "Wishlist, Duyichu"
};
const titleLabels = {
  "title.master": "nav.master",
  "title.shaomai": "nav.shaomai",
  "title.process": "nav.process",
  "title.menu": "c.menu.title",
  "title.visit": "h.map.title",
  "title.tour": "nav.tour",
  "title.reserve": "v.book.title",
  "title.archive": "nav.archive",
  "title.legacy": "nav.heritage",
  "title.gifts": "nav.gifts",
  "title.product": "gift.name",
  "title.scene": "scene.name"
};
const copy = {
  "design.since": {"en": "Since", "zh": "始于", "ja": "創業", "ko": "창업", "fr": "Depuis", "de": "Seit", "es": "Desde", "ru": "С"},
  "design.branches": {"en": "Three locations, Beijing", "zh": "三店 · 北京", "ja": "北京 · 3店舗", "ko": "베이징 · 세 지점", "fr": "Trois adresses · Pékin", "de": "Drei Standorte · Peking", "es": "Tres locales · Pekín", "ru": "Три ресторана · Пекин"},
  "design.scroll": {"en": "Scroll to follow each step.", "zh": "滚动查看每道工序。", "ja": "スクロールして各工程をご覧ください。", "ko": "스크롤하여 각 단계를 살펴보세요.", "fr": "Faites défiler pour voir les étapes.", "de": "Scrollen Sie durch die einzelnen Schritte.", "es": "Desplázate para ver cada paso.", "ru": "Прокрутите страницу, чтобы увидеть каждый этап."},
  "design.collect": {"en": "Seeking material", "zh": "征集中", "ja": "資料募集中", "ko": "자료 수집 중", "fr": "Collecte en cours", "de": "Gesucht", "es": "En búsqueda", "ru": "Идёт сбор"},
  "design.records": {"en": "Photographs and documents", "zh": "照片与文献", "ja": "写真と資料", "ko": "사진과 문서", "fr": "Photos et documents", "de": "Fotos und Dokumente", "es": "Fotos y documentos", "ru": "Фотографии и документы"},
  "design.plate0": {"en": "Xianyukou", "zh": "鲜鱼口", "ja": "鮮魚口", "ko": "셴위커우", "fr": "Xianyukou", "de": "Xianyukou", "es": "Xianyukou", "ru": "Сяньюйкоу"},
  "design.plate1": {"en": "The eve of the Lunar New Year", "zh": "除夕", "ja": "大晦日", "ko": "섣달그믐", "fr": "Réveillon du Nouvel An", "de": "Neujahrsabend", "es": "Nochevieja", "ru": "Канун Нового года"},
  "design.plate2": {"en": "The plaque", "zh": "匾额", "ja": "扁額", "ko": "현판", "fr": "L’enseigne", "de": "Das Schild", "es": "El letrero", "ru": "Вывеска"},
  "design.plate3": {"en": "Shopfront", "zh": "门面", "ja": "店先", "ko": "가게 외관", "fr": "Façade", "de": "Fassade", "es": "Fachada", "ru": "Фасад"},
  "design.plate4": {"en": "Dining room", "zh": "大堂", "ja": "食堂", "ko": "식당 내부", "fr": "Salle", "de": "Gastraum", "es": "Comedor", "ru": "Зал"},
  "design.plate5": {"en": "Signboard", "zh": "招牌", "ja": "看板", "ko": "간판", "fr": "Enseigne", "de": "Ladenschild", "es": "Letrero", "ru": "Вывеска"},
  "design.plate6": {"en": "Shaomai masters", "zh": "烧麦师傅", "ja": "焼売職人", "ko": "사오마이 장인", "fr": "Maîtres du shaomai", "de": "Shaomai-Meister", "es": "Maestros del shaomai", "ru": "Мастера шаомай"},
  "design.plate7": {"en": "New premises", "zh": "新店址", "ja": "移転先", "ko": "새 점포", "fr": "Nouveaux locaux", "de": "Neues Lokal", "es": "Nuevo local", "ru": "Новое здание"},
  "design.plate8": {"en": "Staff portrait", "zh": "员工合影", "ja": "従業員の集合写真", "ko": "직원 단체 사진", "fr": "Photo d’équipe", "de": "Gruppenfoto", "es": "Foto del equipo", "ru": "Коллектив"},
  "design.plate9": {"en": "Printed menu", "zh": "纸质菜单", "ja": "献立表", "ko": "인쇄 메뉴", "fr": "Menu imprimé", "de": "Speisekarte", "es": "Menú impreso", "ru": "Печатное меню"},
  "design.plate10": {"en": "Heritage certificate", "zh": "非遗证书", "ja": "文化遺産証書", "ko": "문화유산 증서", "fr": "Certificat patrimonial", "de": "Kulturerbeurkunde", "es": "Certificado patrimonial", "ru": "Свидетельство"},
  "design.plate11": {"en": "Folding by hand", "zh": "手工捏褶", "ja": "手作業のひだ寄せ", "ko": "손으로 주름 잡기", "fr": "Pliage à la main", "de": "Falten von Hand", "es": "Pliegues a mano", "ru": "Складки вручную"},
  "design.plate12": {"en": "24 pleats", "zh": "二十四褶", "ja": "24のひだ", "ko": "주름 24개", "fr": "24 plis", "de": "24 Falten", "es": "24 pliegues", "ru": "24 складки"},
  "design.plate13": {"en": "Qianmen at night", "zh": "前门夜景", "ja": "夜の前門", "ko": "밤의 첸먼", "fr": "Qianmen la nuit", "de": "Qianmen bei Nacht", "es": "Qianmen de noche", "ru": "Ночной Цяньмэнь"},
  "design.steps": {"en": "steps", "zh": "道工序", "ja": "工程", "ko": "단계", "fr": "étapes", "de": "Schritte", "es": "pasos", "ru": "этапов"},
  "design.pleats": {"en": "pleats", "zh": "褶", "ja": "ひだ", "ko": "주름", "fr": "plis", "de": "Falten", "es": "pliegues", "ru": "складки"},
  "design.piece": {"en": "shaomai", "zh": "枚烧麦", "ja": "個の焼売", "ko": "개 사오마이", "fr": "shaomai", "de": "Shaomai", "es": "shaomai", "ru": "шаомай"},

  "nav.menuToggle": {"en": "Explore", "zh": "导航", "ja": "ナビ", "ko": "탐색", "fr": "Explorer", "de": "Entdecken", "es": "Explorar", "ru": "Разделы"},
  "nav.contact": {"en": "Locations", "zh": "门店", "ja": "店舗案内", "ko": "매장 안내", "fr": "Adresses", "de": "Standorte", "es": "Locales", "ru": "Адреса"},
  "nav.gifts": {"en": "Gifts", "zh": "礼品", "ja": "ギフト", "ko": "선물", "fr": "Cadeaux", "de": "Geschenke", "es": "Regalos", "ru": "Подарки"},
  "nav.master": {"en": "Wu Huaxia", "zh": "吴华侠", "ja": "呉華侠", "ko": "우화샤", "fr": "Wu Huaxia", "de": "Wu Huaxia", "es": "Wu Huaxia", "ru": "У Хуася"},
  "nav.process": {"en": "Making shaomai", "zh": "烧麦制作", "ja": "焼売の作り方", "ko": "사오마이 만들기", "fr": "Préparation des shaomai", "de": "Zubereitung", "es": "Cómo se hacen", "ru": "Как готовят шаомай"},
  "nav.shaomai": {"en": "Shaomai", "zh": "烧麦", "ja": "焼売", "ko": "사오마이", "fr": "Shaomai", "de": "Shaomai", "es": "Shaomai", "ru": "Шаомай"},
  "nav.tour": {"en": "3D tour", "zh": "三维导览", "ja": "3Dツアー", "ko": "3D 투어", "fr": "Visite 3D", "de": "3D-Rundgang", "es": "Visita 3D", "ru": "3D-тур"},
  "nav.archive": {"en": "Archive", "zh": "档案", "ja": "アーカイブ", "ko": "기록 보관소", "fr": "Archives", "de": "Archiv", "es": "Archivo", "ru": "Архив"},
  "home.disc.title": {"en": "Explore Duyichu", "zh": "走进都一处", "ja": "都一処を知る", "ko": "두이추 둘러보기", "fr": "Découvrir Duyichu", "de": "Duyichu entdecken", "es": "Descubre Duyichu", "ru": "Знакомство с Дуичу"},
  "h.map.title": {"en": "Beijing locations", "zh": "北京门店", "ja": "北京の店舗", "ko": "베이징 매장", "fr": "Nos adresses à Pékin", "de": "Standorte in Peking", "es": "Locales en Pekín", "ru": "Адреса в Пекине"},
  "home.awards": {"en": "National recognition", "zh": "国家级荣誉", "ja": "国による認定", "ko": "국가 공인", "fr": "Distinctions nationales", "de": "Nationale Auszeichnungen", "es": "Distinciones nacionales", "ru": "Национальные награды"},
  "c.menu.title": {"en": "Shaomai menu", "zh": "烧麦菜单", "ja": "焼売メニュー", "ko": "사오마이 메뉴", "fr": "Carte des shaomai", "de": "Shaomai-Karte", "es": "Menú de shaomai", "ru": "Меню шаомай"},
  "dish.shrimp": {"en": "Fresh shrimp", "zh": "鲜虾", "ja": "エビ", "ko": "새우", "fr": "Crevettes", "de": "Garnelen", "es": "Gambas", "ru": "Креветки"},
  "dish.crab": {"en": "Crab roe", "zh": "蟹黄", "ja": "カニみそ", "ko": "게알", "fr": "Œufs de crabe", "de": "Krabbenrogen", "es": "Huevas de cangrejo", "ru": "Крабовая икра"},
  "dish.three": {"en": "Three delicacies", "zh": "三鲜", "ja": "三鮮", "ko": "삼선", "fr": "Trois délices", "de": "Drei Köstlichkeiten", "es": "Tres delicias", "ru": "Три деликатеса"},
  "dish.veg": {"en": "Vegetable", "zh": "素菜", "ja": "野菜", "ko": "채소", "fr": "Légumes", "de": "Gemüse", "es": "Verduras", "ru": "Овощи"},
  "dish.lamb": {"en": "Lamb", "zh": "羊肉", "ja": "羊肉", "ko": "양고기", "fr": "Agneau", "de": "Lamm", "es": "Cordero", "ru": "Баранина"},
  "dish.pork": {"en": "Classic pork", "zh": "猪肉", "ja": "豚肉", "ko": "돼지고기", "fr": "Porc", "de": "Schweinefleisch", "es": "Cerdo", "ru": "Свинина"},
  "dish.caption": {"en": "Pictured with chives and shrimp", "zh": "图为韭菜鲜虾烧麦", "ja": "写真はニラとエビ入り", "ko": "사진은 부추 새우 사오마이", "fr": "Photo avec ciboulette et crevettes", "de": "Abgebildet mit Schnittlauch und Garnelen", "es": "En la foto, gambas y cebollino", "ru": "На фото с зелёным луком и креветками"},
  "v.book.title": {"en": "Book a table", "zh": "预订餐位", "ja": "席の予約", "ko": "테이블 예약", "fr": "Réserver une table", "de": "Tisch reservieren", "es": "Reservar mesa", "ru": "Бронирование столика"},
  "ct.submit": {"en": "Review request", "zh": "核对预订信息", "ja": "内容を確認", "ko": "예약 내용 확인", "fr": "Vérifier la demande", "de": "Anfrage prüfen", "es": "Revisar solicitud", "ru": "Проверить заявку"},
  "v.book.status": {"en": "Not sent yet", "zh": "尚未发送", "ja": "未送信", "ko": "아직 전송되지 않음", "fr": "Non envoyée", "de": "Noch nicht gesendet", "es": "Aún sin enviar", "ru": "Ещё не отправлено"},
  "v.book.confirmBody": {"en": "Send these details by email or copy them into a message to the restaurant. Your table is booked once the restaurant confirms.", "zh": "请通过邮件发送以下信息，或复制后发给门店。收到门店确认后，预订才生效。", "ja": "メールで送るか、内容をコピーして店舗にお送りください。店舗からの返信で予約が確定します。", "ko": "이메일로 보내거나 내용을 복사해 매장에 전달하세요. 매장이 확인해야 예약이 확정됩니다.", "fr": "Envoyez ces informations par e-mail ou copiez-les dans un message au restaurant. La réservation est effective après confirmation du restaurant.", "de": "Per E-Mail senden oder in eine Nachricht an das Restaurant kopieren. Erst die Zusage des Restaurants bestätigt die Reservierung.", "es": "Envía los datos por correo o cópialos en un mensaje al restaurante. La reserva solo es válida cuando el restaurante la confirma.", "ru": "Отправьте данные по почте или скопируйте их в сообщение ресторану. Бронь действует после подтверждения рестораном."},
  "v.book.sendEmail": {"en": "Open email app", "zh": "打开邮件应用", "ja": "メールアプリを開く", "ko": "이메일 앱 열기", "fr": "Ouvrir la messagerie", "de": "E-Mail-App öffnen", "es": "Abrir el correo", "ru": "Открыть почту"},
  "v.book.response": {"en": "Send your request after reviewing it. Wait for the restaurant to confirm by email or phone.", "zh": "核对后请发送预订申请，等候门店通过邮件或电话确认。", "ja": "内容を確認して送信し、店舗からのメールまたは電話をお待ちください。", "ko": "내용을 확인하고 전송한 후 매장의 이메일이나 전화 확인을 기다려 주세요.", "fr": "Vérifiez et envoyez la demande, puis attendez la confirmation par e-mail ou téléphone.", "de": "Anfrage prüfen und senden. Warten Sie auf die Bestätigung per E-Mail oder Telefon.", "es": "Revisa y envía la solicitud. Espera la confirmación por correo o teléfono.", "ru": "Проверьте и отправьте заявку. Дождитесь подтверждения по почте или телефону."},
  "sm.read.title": {"en": "The wrapper and filling", "zh": "面皮与馅料", "ja": "皮と具", "ko": "피와 소", "fr": "La pâte et la farce", "de": "Teig und Füllung", "es": "La masa y el relleno", "ru": "Тесто и начинка"},
  "tour.location": {"en":"Qianmen, Beijing","zh":"北京前门","ja":"北京、前門","ko":"베이징 첸먼","fr":"Qianmen, Pékin","de":"Qianmen, Peking","es":"Qianmen, Pekín","ru":"Цяньмэнь, Пекин"},
  "tour.inside": {"en":"Inside Duyichu","zh":"走进都一处","ja":"都一処の店内へ","ko":"두이추 안으로","fr":"Chez Duyichu","de":"Im Duyichu","es":"Dentro de Duyichu","ru":"Внутри Дуйичу"},
  "tour.start3d": {"en":"Start the 3D tour","zh":"开始三维导览","ja":"3Dツアーを始める","ko":"3D 투어 시작","fr":"Commencer la visite 3D","de":"3D-Rundgang starten","es":"Iniciar el recorrido 3D","ru":"Начать 3D-тур"},
  "tour.enter": {"en": "Start the tour", "zh": "开始导览", "ja": "ツアーを始める", "ko": "투어 시작", "fr": "Commencer la visite", "de": "Rundgang starten", "es": "Iniciar visita", "ru": "Начать тур"},
  "tour.lede": {"en": "Explore the Qianmen restaurant in 3D, from the street entrance to the kitchen.", "zh": "从前门店门口走进后厨，在线参观都一处。", "ja": "前門店の入口から厨房までを3Dで見学できます。", "ko": "첸먼점 입구부터 주방까지 3D로 둘러보세요.", "fr": "Visitez le restaurant de Qianmen en 3D, de l’entrée à la cuisine.", "de": "Erkunden Sie das Restaurant in Qianmen in 3D, vom Eingang bis zur Küche.", "es": "Recorre el restaurante de Qianmen en 3D, desde la entrada hasta la cocina.", "ru": "Осмотрите ресторан на Цяньмэнь в 3D от входа до кухни."},
  "tour.note": {"en": "Best viewed on a computer", "zh": "建议使用电脑浏览", "ja": "パソコンでの閲覧を推奨", "ko": "컴퓨터에서 보기를 권장합니다", "fr": "Sur ordinateur de préférence", "de": "Am besten am Computer ansehen", "es": "Mejor en ordenador", "ru": "Лучше смотреть на компьютере"},
  "pr.intro": {"en": "Eight steps", "zh": "八道工序", "ja": "八つの工程", "ko": "여덟 단계", "fr": "Huit étapes", "de": "Acht Schritte", "es": "Ocho pasos", "ru": "Восемь этапов"},
  "pr.1": {"en": "Roll out the dough", "zh": "擀皮", "ja": "生地を伸ばす", "ko": "반죽 밀기", "fr": "Étaler la pâte", "de": "Teig ausrollen", "es": "Estirar la masa", "ru": "Раскатать тесто"},
  "pr.2": {"en": "Thin the edges", "zh": "擀出荷叶边", "ja": "縁を薄く伸ばす", "ko": "가장자리 얇게 밀기", "fr": "Affiner les bords", "de": "Ränder ausdünnen", "es": "Afinar los bordes", "ru": "Истончить края"},
  "pr.3": {"en": "Form 24 pleats", "zh": "捏出二十四褶", "ja": "24のひだを作る", "ko": "주름 24개 잡기", "fr": "Former 24 plis", "de": "24 Falten formen", "es": "Formar 24 pliegues", "ru": "Сделать 24 складки"},
  "pr.4": {"en": "Add the filling", "zh": "放馅", "ja": "具をのせる", "ko": "소 넣기", "fr": "Déposer la farce", "de": "Füllung hinzufügen", "es": "Añadir el relleno", "ru": "Выложить начинку"},
  "pr.5": {"en": "Gather the wrapper", "zh": "收口", "ja": "皮を寄せる", "ko": "피 오므리기", "fr": "Rassembler les bords", "de": "Teig zusammenziehen", "es": "Juntar los bordes", "ru": "Собрать края"},
  "pr.6": {"en": "Shape by hand", "zh": "用手塑形", "ja": "手で形を整える", "ko": "손으로 모양 잡기", "fr": "Façonner à la main", "de": "Von Hand formen", "es": "Dar forma a mano", "ru": "Придать форму"},
  "pr.7": {"en": "Open the top", "zh": "理出石榴嘴", "ja": "上部を開く", "ko": "윗부분 펴기", "fr": "Ouvrir le sommet", "de": "Oben öffnen", "es": "Abrir la parte superior", "ru": "Раскрыть верхушку"},
  "pr.8": {"en": "Steam in a bamboo basket", "zh": "上屉蒸制", "ja": "せいろで蒸す", "ko": "대나무 찜통에 찌기", "fr": "Cuire à la vapeur", "de": "Im Bambuskorb dämpfen", "es": "Cocer al vapor", "ru": "Приготовить на пару"},
  "arc.intro": {"en": "The illustrations reconstruct scenes from the history of Duyichu. We are still collecting photographs and documents.", "zh": "插图再现了都一处的历史场景。老照片与文献仍在征集中。", "ja": "挿絵は都一処の歴史を再現しています。写真や資料を引き続き募集しています。", "ko": "삽화는 두이추의 역사를 재현합니다. 사진과 자료를 계속 수집하고 있습니다.", "fr": "Ces illustrations reconstituent l’histoire de Duyichu. Nous recherchons encore des photos et des documents.", "de": "Die Bilder zeigen rekonstruierte Szenen aus der Geschichte von Duyichu. Wir sammeln weiterhin Fotos und Dokumente.", "es": "Las ilustraciones recrean la historia de Duyichu. Seguimos reuniendo fotos y documentos.", "ru": "Иллюстрации воссоздают историю Дуичу. Мы продолжаем собирать фотографии и документы."},
  "pr.lead": {"en": "A thin edge gives the wrapper room to form 24 pleats.", "zh": "面皮边缘擀得薄，才能捏出二十四道褶。", "ja": "皮の縁を薄く伸ばすと、24のひだが作れます。", "ko": "피 가장자리를 얇게 밀어 주름 24개를 잡습니다.", "fr": "Le bord fin de la pâte permet de former 24 plis.", "de": "Der dünne Teigrand lässt sich in 24 Falten legen.", "es": "El borde fino de la masa permite formar 24 pliegues.", "ru": "Тонкий край теста позволяет сделать 24 складки."},
  "pr.out": {"en": "The top stays open so you can see the filling.", "zh": "顶部留口，能看见里面的馅料。", "ja": "上部を開けて具が見えるようにします。", "ko": "윗부분을 열어 소가 보이게 합니다.", "fr": "Le dessus reste ouvert pour laisser voir la farce.", "de": "Oben bleibt die Füllung sichtbar.", "es": "La parte superior queda abierta y deja ver el relleno.", "ru": "Через открытый верх видна начинка."},
  "arc.1": {"en": "The first wine shop", "zh": "鲜鱼口酒铺", "ja": "最初の酒屋", "ko": "첫 주점", "fr": "La première taverne", "de": "Die erste Weinstube", "es": "La primera taberna", "ru": "Первая винная лавка"},
  "arc.2": {"en": "How Duyichu got its name", "zh": "都一处的由来", "ja": "店名の由来", "ko": "이름의 유래", "fr": "L’origine du nom", "de": "Der Ursprung des Namens", "es": "El origen del nombre", "ru": "История названия"},
  "arc.3": {"en": "Early photographs", "zh": "早期照片", "ja": "初期の写真", "ko": "초기 사진", "fr": "Premières photographies", "de": "Frühe Fotografien", "es": "Primeras fotografías", "ru": "Первые фотографии"},
  "arc.4": {"en": "The move to larger premises", "zh": "迁入新址", "ja": "新店舗への移転", "ko": "매장 이전", "fr": "Le déménagement", "de": "Der Umzug", "es": "El traslado", "ru": "Переезд"},
  "arc.5": {"en": "National heritage listing", "zh": "列入国家级非遗名录", "ja": "国家無形文化遺産に登録", "ko": "국가 무형문화유산 등재", "fr": "Inscription au patrimoine national", "de": "Nationales Kulturerbe", "es": "Patrimonio nacional", "ru": "Национальное наследие"},
  "arc.6": {"en": "Qianmen today", "zh": "今日前门", "ja": "現在の前門", "ko": "오늘의 첸먼", "fr": "Qianmen aujourd’hui", "de": "Qianmen heute", "es": "Qianmen hoy", "ru": "Цяньмэнь сегодня"},
  "arc.n1": {"en": "Wang Ruifu opened a wine shop at Xianyukou, near Qianmen. A broken gourd marked the entrance.", "zh": "王瑞福在前门鲜鱼口开了酒铺，门口挂着一个破葫芦。", "ja": "王瑞福は前門近くの鮮魚口で酒屋を開き、割れたひょうたんを目印にしました。", "ko": "왕루이푸는 첸먼 근처 셴위커우에 주점을 열고 깨진 호리병을 걸었습니다.", "fr": "Wang Ruifu ouvre une taverne à Xianyukou, près de Qianmen. Une calebasse cassée marque l’entrée.", "de": "Wang Ruifu eröffnete in Xianyukou bei Qianmen eine Weinstube. Am Eingang hing ein zerbrochener Flaschenkürbis.", "es": "Wang Ruifu abrió una taberna en Xianyukou, cerca de Qianmen. Una calabaza rota señalaba la entrada.", "ru": "Ван Жуйфу открыл винную лавку в Сяньюйкоу у Цяньмэнь. У входа висела треснувшая тыква."},
  "arc.n2": {"en": "According to the story told at the restaurant, the Qianlong Emperor found only one shop open on the eve of the Lunar New Year. He named it Duyichu, the only place.", "zh": "相传除夕夜，乾隆皇帝只见这一家酒铺开门，便赐名“都一处”。", "ja": "伝承によると、大晦日にここだけが営業していたため、乾隆帝が「都一処」と名付けました。", "ko": "전해지는 이야기에 따르면 섣달그믐에 이 가게만 열려 있어 건륭제가 두이추라는 이름을 지었습니다.", "fr": "Selon la tradition, l’empereur Qianlong ne trouva qu’une taverne ouverte le soir du Nouvel An. Il la nomma Duyichu, « le seul endroit ».", "de": "Der Überlieferung nach fand Kaiser Qianlong am Neujahrsabend nur ein offenes Lokal. Er nannte es Duyichu, „der einzige Ort“.", "es": "Según la tradición, el emperador Qianlong encontró una sola taberna abierta en Nochevieja y la llamó Duyichu, «el único lugar».", "ru": "По преданию, в канун Нового года император Цяньлун нашёл лишь одну открытую лавку и назвал её Дуичу — «единственное место»."},
  "arc.n3": {"en": "We are looking for photographs of the entrance, dining room and kitchen from this period.", "zh": "我们正在征集这一时期的门面、餐厅和后厨照片。", "ja": "当時の店先、客席、厨房の写真を探しています。", "ko": "이 시기의 입구와 홀, 주방 사진을 찾고 있습니다.", "fr": "Nous recherchons des photos de la façade, de la salle et de la cuisine de cette époque.", "de": "Wir suchen Fotos von Eingang, Gastraum und Küche aus dieser Zeit.", "es": "Buscamos fotos de la entrada, el comedor y la cocina de esta época.", "ru": "Мы ищем снимки входа, зала и кухни того времени."},
  "arc.n4": {"en": "Duyichu reopened in a larger building north of Xianyukou.", "zh": "都一处迁至鲜鱼口北侧更宽敞的新址。", "ja": "鮮魚口の北側にある広い建物に移転しました。", "ko": "셴위커우 북쪽의 더 넓은 건물로 이전했습니다.", "fr": "Duyichu rouvre dans un bâtiment plus spacieux au nord de Xianyukou.", "de": "Duyichu zog in ein größeres Gebäude nördlich von Xianyukou.", "es": "Duyichu reabrió en un edificio más grande al norte de Xianyukou.", "ru": "Ресторан переехал в более просторное здание к северу от Сяньюйкоу."},
  "arc.n5": {"en": "China added the technique of making shaomai at Duyichu to its national list of intangible cultural heritage.", "zh": "都一处烧麦制作技艺列入国家级非物质文化遗产名录。", "ja": "都一処の焼売作りが中国の国家無形文化遺産に登録されました。", "ko": "두이추의 사오마이 제조 기술이 중국 국가 무형문화유산에 등재됐습니다.", "fr": "La Chine inscrit la préparation des shaomai de Duyichu au patrimoine culturel immatériel national.", "de": "China nahm die Zubereitung der Shaomai von Duyichu in die nationale Liste des immateriellen Kulturerbes auf.", "es": "China incluyó la elaboración de shaomai de Duyichu en su lista nacional del patrimonio cultural inmaterial.", "ru": "Технику приготовления шаомай в Дуичу включили в список нематериального культурного наследия Китая."},
  "arc.n6": {"en": "At Qianmen, the cooks still shape each shaomai by hand, gathering the wrapper into 24 pleats.", "zh": "在前门店，师傅们依然手工捏出二十四道褶。", "ja": "前門店では今も手で24のひだを作ります。", "ko": "첸먼점에서는 지금도 손으로 주름 24개를 잡습니다.", "fr": "À Qianmen, les cuisiniers forment toujours les 24 plis à la main.", "de": "In Qianmen werden die 24 Falten bis heute von Hand geformt.", "es": "En Qianmen se siguen formando los 24 pliegues a mano.", "ru": "В Цяньмэнь повара по-прежнему делают 24 складки вручную."},
  "arc.kind": {"en": "Illustration", "zh": "复原插图", "ja": "復元図", "ko": "복원도", "fr": "Illustration", "de": "Illustration", "es": "Ilustración", "ru": "Иллюстрация"},
  "ms.lede": {"en": "Wu Huaxia teaches apprentices at the Qianmen restaurant.", "zh": "吴华侠在前门店传授烧麦制作技艺。", "ja": "呉華侠は前門店で弟子を指導しています。", "ko": "우화샤는 첸먼점에서 제자를 가르칩니다.", "fr": "Wu Huaxia forme les apprentis au restaurant de Qianmen.", "de": "Wu Huaxia bildet Lehrlinge im Restaurant in Qianmen aus.", "es": "Wu Huaxia enseña a los aprendices en el restaurante de Qianmen.", "ru": "У Хуася обучает учеников в ресторане на Цяньмэнь."},
  "ms.body1": {"en": "She works a rolling pin around the edge of the wrapper to make it thinner than the centre. The centre holds the filling while the edge gathers into 24 pleats.", "zh": "她用走槌把面皮边缘擀薄。中间稍厚，托住馅料，边缘则捏出二十四道褶。", "ja": "麺棒で皮の縁を薄く伸ばします。厚みのある中央で具を支え、縁には24のひだを作ります。", "ko": "밀대로 피 가장자리를 얇게 밉니다. 두꺼운 가운데는 소를 받치고 가장자리는 주름 24개로 접습니다.", "fr": "Elle affine le bord de la pâte au rouleau. Le centre plus épais soutient la farce et le bord forme 24 plis.", "de": "Sie rollt den Teig am Rand dünner aus. Die dickere Mitte trägt die Füllung, am Rand entstehen 24 Falten.", "es": "Afina el borde de la masa con el rodillo. El centro más grueso sostiene el relleno y el borde forma 24 pliegues.", "ru": "Она раскатывает края теста тоньше середины. Середина удерживает начинку, а по краю образуются 24 складки."},
  "v.start": {"en": "Start a request", "zh": "填写预订信息", "ja": "予約を申し込む", "ko": "예약 신청", "fr": "Faire une demande", "de": "Anfrage starten", "es": "Iniciar solicitud", "ru": "Оставить заявку"},
  "ms.role": {"en": "Shaomai master at Duyichu, eighth generation", "zh": "都一处烧麦制作技艺第八代传承人", "ja": "都一処の焼売作りの八代目継承者", "ko": "두이추 사오마이 기술의 8대 전승자", "fr": "Huitième génération à perpétuer le savoir-faire de Duyichu", "de": "Meisterin der achten Generation bei Duyichu", "es": "Maestra de shaomai de la octava generación de Duyichu", "ru": "Мастер шаомай в восьмом поколении"},
  "v.lg.hint": {"en": "Swipe to see all three locations", "zh": "左右滑动查看三家门店", "ja": "スワイプして3店舗を見る", "ko": "밀어서 매장 세 곳 보기", "fr": "Balayez pour voir les trois adresses", "de": "Wischen, um alle drei Standorte zu sehen", "es": "Desliza para ver los tres locales", "ru": "Смахните, чтобы увидеть все три адреса"},
  "loc.metro": {"en": "Qianmen Station, lines 2 and 8. Five minutes on foot.", "zh": "地铁2号线或8号线前门站，步行约5分钟。", "ja": "地下鉄2・8号線前門駅から徒歩5分。", "ko": "지하철 2·8호선 첸먼역에서 도보 5분.", "fr": "À cinq minutes à pied de la station Qianmen, lignes 2 et 8.", "de": "Fünf Gehminuten vom Bahnhof Qianmen, Linien 2 und 8.", "es": "A cinco minutos a pie de la estación Qianmen, líneas 2 y 8.", "ru": "Пять минут пешком от станции Цяньмэнь, линии 2 и 8."},
  "ct.f.namePh": {"en": "Your name", "zh": "姓名", "ja": "お名前", "ko": "성함", "fr": "Votre nom", "de": "Ihr Name", "es": "Tu nombre", "ru": "Ваше имя"},
  "ct.f.notesPh": {"en": "Allergies or seating preferences", "zh": "过敏原或座位偏好", "ja": "アレルギーや席のご希望", "ko": "알레르기 또는 좌석 요청", "fr": "Allergies ou préférences de placement", "de": "Allergien oder Sitzplatzwünsche", "es": "Alergias o preferencias de mesa", "ru": "Аллергии или пожелания к столику"},
  "v.book.confirmTitle": {"en": "Reservation request", "zh": "预订申请", "ja": "予約リクエスト", "ko": "예약 요청", "fr": "Demande de réservation", "de": "Reservierungsanfrage", "es": "Solicitud de reserva", "ru": "Заявка на бронирование"},
  "viewer.views": {"en": "Views", "zh": "导览", "ja": "視点", "ko": "보기", "fr": "Vues", "de": "Ansichten", "es": "Vistas", "ru": "Виды"},
  "viewer.play": {"en": "Guided tour", "zh": "播放导览", "ja": "ガイドツアー", "ko": "가이드 투어", "fr": "Visite guidée", "de": "Führung", "es": "Visita guiada", "ru": "Экскурсия"},
  "viewer.pause": {"en": "Pause", "zh": "暂停", "ja": "一時停止", "ko": "일시 정지", "fr": "Pause", "de": "Pause", "es": "Pausar", "ru": "Пауза"},
  "viewer.reset": {"en": "Reset view", "zh": "返回全景", "ja": "全景に戻る", "ko": "전체 보기", "fr": "Vue initiale", "de": "Gesamtansicht", "es": "Vista inicial", "ru": "Общий вид"},
  "viewer.enter": {"en": "Enter", "zh": "进入店内", "ja": "店内へ", "ko": "입장", "fr": "Entrer", "de": "Eintreten", "es": "Entrar", "ru": "Войти"},
  "scene.front": {"en": "Entrance", "zh": "正门", "ja": "入口", "ko": "입구", "fr": "Entrée", "de": "Eingang", "es": "Entrada", "ru": "Вход"},
  "scene.columns": {"en": "Columns", "zh": "立柱", "ja": "柱", "ko": "기둥", "fr": "Colonnes", "de": "Säulen", "es": "Columnas", "ru": "Колонны"},
  "scene.balcony": {"en": "Balcony", "zh": "露台", "ja": "バルコニー", "ko": "발코니", "fr": "Balcon", "de": "Balkon", "es": "Balcón", "ru": "Балкон"},
  "scene.light": {"en": "Lanterns", "zh": "灯笼", "ja": "提灯", "ko": "등롱", "fr": "Lanternes", "de": "Laternen", "es": "Faroles", "ru": "Фонари"},
  "scene.enter": {"en": "Enter the restaurant", "zh": "进入店内", "ja": "店内へ", "ko": "매장 입장", "fr": "Entrer", "de": "Eintreten", "es": "Entrar", "ru": "Войти"},
  "scene.film": {"en": "Tour in progress", "zh": "导览播放中", "ja": "ツアー再生中", "ko": "투어 재생 중", "fr": "Visite en cours", "de": "Rundgang läuft", "es": "Visita en curso", "ru": "Идёт экскурсия"},
  "scene.inside": {"en": "Press Enter to go inside", "zh": "按回车键进入店内", "ja": "Enter キーで店内へ", "ko": "Enter 키를 눌러 입장", "fr": "Appuyez sur Entrée pour entrer", "de": "Mit der Eingabetaste eintreten", "es": "Pulsa Intro para entrar", "ru": "Нажмите Enter, чтобы войти"},
  "scene.unsupported": {"en": "The 3D tour requires WebGL. Try a browser with hardware acceleration enabled.", "zh": "三维导览需要 WebGL，请在浏览器中启用硬件加速。", "ja": "3DツアーにはWebGLが必要です。ハードウェアアクセラレーションを有効にしてください。", "ko": "3D 투어에는 WebGL이 필요합니다. 하드웨어 가속을 켜 주세요.", "fr": "La visite 3D nécessite WebGL. Activez l’accélération matérielle du navigateur.", "de": "Für den 3D-Rundgang ist WebGL erforderlich. Aktivieren Sie die Hardwarebeschleunigung.", "es": "La visita 3D requiere WebGL. Activa la aceleración por hardware.", "ru": "Для 3D-тура нужен WebGL. Включите аппаратное ускорение в браузере."},
  "sm.f1": {"en": "Duyichu opens in Beijing", "zh": "都一处在北京开业", "ja": "北京で創業", "ko": "베이징에서 개업", "fr": "Ouverture à Pékin", "de": "Eröffnung in Peking", "es": "Apertura en Pekín", "ru": "Открытие в Пекине"},
  "sm.f2": {"en": "The story of the imperial plaque", "zh": "御赐匾额的故事", "ja": "皇帝の扁額の伝承", "ko": "황제의 현판 이야기", "fr": "La légende de l’enseigne impériale", "de": "Die Geschichte des kaiserlichen Schilds", "es": "La historia del letrero imperial", "ru": "История императорской вывески"},
  "sm.f4": {"en": "Pleats on each shaomai", "zh": "每个烧麦的褶数", "ja": "焼売一つのひだの数", "ko": "사오마이 한 개의 주름 수", "fr": "Plis par shaomai", "de": "Falten pro Shaomai", "es": "Pliegues por shaomai", "ru": "Складки на каждом шаомае"},
  "scene.name": {"en": "Qianmen in 3D", "zh": "前门店三维实景", "ja": "前門店を3Dで見る", "ko": "첸먼점 3D 보기", "fr": "Qianmen en 3D", "de": "Qianmen in 3D", "es": "Qianmen en 3D", "ru": "Цяньмэнь в 3D"},
  "gift.name": {"en": "Gift details", "zh": "礼品详情", "ja": "ギフト詳細", "ko": "선물 상세 정보", "fr": "Détails du cadeau", "de": "Geschenkdetails", "es": "Detalles del regalo", "ru": "Описание подарка"},
  "scene.1": {"en": "The cream and terracotta facades face Qianmen Street.", "zh": "米白色和砖红色的立面朝向前门大街。", "ja": "クリーム色と赤茶色の外壁が前門大街に面しています。", "ko": "크림색과 적갈색 외벽이 첸먼 거리를 향합니다.", "fr": "Les façades crème et terre cuite donnent sur la rue Qianmen.", "de": "Die cremefarbene und die terrakottafarbene Fassade zeigen zur Qianmen-Straße.", "es": "Las fachadas de color crema y terracota dan a la calle Qianmen.", "ru": "Кремовый и терракотовый фасады выходят на улицу Цяньмэнь."},
  "scene.2": {"en": "Paired columns rise to the curved pediment.", "zh": "成对的立柱延伸至弧形山花。", "ja": "一対の柱が曲線のペディメントまで伸びています。", "ko": "한 쌍의 기둥이 곡선형 박공까지 이어집니다.", "fr": "Les colonnes jumelées montent jusqu’au fronton courbe.", "de": "Säulenpaare reichen bis zum geschwungenen Giebel.", "es": "Las columnas dobles llegan hasta el frontón curvo.", "ru": "Парные колонны поднимаются до изогнутого фронтона."},
  "scene.3": {"en": "A lattice railing runs along the balcony beneath the red eaves.", "zh": "红色屋檐下，露台围着格栅栏杆。", "ja": "赤い軒の下のバルコニーに格子の手すりがあります。", "ko": "붉은 처마 아래 발코니에 격자 난간이 있습니다.", "fr": "Sous l’avant-toit rouge, une balustrade ajourée borde le balcon.", "de": "Unter dem roten Dachvorsprung verläuft ein Gittergeländer am Balkon.", "es": "Una barandilla de celosía recorre el balcón bajo el alero rojo.", "ru": "Под красным карнизом вдоль балкона тянется решётчатое ограждение."},
  "scene.4": {"en": "Light from the dining room reaches the street through the windows.", "zh": "餐厅的灯光透过玻璃窗照到街上。", "ja": "客席の明かりが窓から通りにこぼれます。", "ko": "식당의 불빛이 창을 통해 거리로 비칩니다.", "fr": "La lumière de la salle traverse les fenêtres et éclaire la rue.", "de": "Das Licht des Gastraums fällt durch die Fenster auf die Straße.", "es": "La luz del comedor llega a la calle a través de las ventanas.", "ru": "Свет из зала падает через окна на улицу."},
  "hz.act3.en": {"en": "The imperial plaque", "zh": "御赐匾额", "ja": "皇帝の扁額", "ko": "황제의 현판", "fr": "L’enseigne impériale", "de": "Das kaiserliche Schild", "es": "El letrero imperial", "ru": "Императорская вывеска"},
  "hz.act4.en": {"en": "Shaomai at Duyichu", "zh": "都一处的烧麦", "ja": "都一処の焼売", "ko": "두이추의 사오마이", "fr": "Les shaomai de Duyichu", "de": "Shaomai bei Duyichu", "es": "Los shaomai de Duyichu", "ru": "Шаомай в Дуичу"},
  "hz.act5.en": {"en": "Keeping the recipe alive", "zh": "手艺传承", "ja": "製法の継承", "ko": "조리법의 전승", "fr": "La transmission de la recette", "de": "Weitergabe des Rezepts", "es": "La transmisión de la receta", "ru": "Передача рецепта"},
};

export function applyPageLabels(T) {
  T['home.hoursTime'] = {
    "en": "daily from 10 am to 9 pm",
    "zh": "每日 10:00 至 21:00",
    "ja": "毎日 10:00〜21:00",
    "ko": "매일 10:00부터 21:00까지",
    "fr": "tous les jours de 10 h à 21 h",
    "de": "täglich von 10 bis 21 Uhr",
    "es": "todos los días de 10 a 21 h",
    "ru": "ежедневно с 10:00 до 21:00"
  };
  T['home.zoom'] = {
    "en": "Enlarge plaques",
    "zh": "放大查看牌匾",
    "ja": "銘板を拡大",
    "ko": "현판 크게 보기",
    "fr": "Agrandir les plaques",
    "de": "Tafeln vergrößern",
    "es": "Ampliar placas",
    "ru": "Увеличить таблички"
  };
  T['home.awardsCaption'] = {
    "en": "China Time Honored Brand. National Intangible Cultural Heritage, the craft of making Duyichu shaomai.",
    "zh": "中华老字号。国家级非物质文化遗产，都一处烧麦制作技艺。",
    "ja": "中華老字号。国家級無形文化遺産、都一処の焼売作りの技。",
    "ko": "중화 라오쯔하오. 중국 국가급 무형문화유산, 두이추의 사오마이 제조 기법.",
    "fr": "Marque historique de Chine. La fabrication des shaomai de Duyichu est inscrite au patrimoine culturel immatériel national.",
    "de": "Traditionsmarke Chinas. Die Herstellung der Shaomai von Duyichu gehört zum nationalen immateriellen Kulturerbe.",
    "es": "Marca histórica de China. La elaboración de los shaomai de Duyichu forma parte del patrimonio cultural inmaterial nacional.",
    "ru": "Историческая марка Китая. Искусство приготовления шаомай в Дуичу входит в список национального нематериального культурного наследия."
  };

  // Shared captions keep their original separators outside English.
  for (const [key, en, original] of [
    ["archive.volume", "卷 I, 1738, 今", "卷 I · 1738 — 今"],
    ["archive.lateQing", "清末民初, c. 1900 to 1949", "清末民初 · c. 1900 – 1949"],
    ["process.wuLink", "吴华侠, Wu Huaxia", "吴华侠 · Wu Huaxia →"],
    ["reserve.wechatID", "WeChat, duyichu1738", "WeChat · duyichu1738"],
    ["scene.fallbackBrand", "都一处, Duyichu", "都一处 · Duyichu"],
  ]) {
    T[key] = { en, zh:original, ja:original, ko:original, fr:original, de:original, es:original, ru:original };
  }
  T['legal.copyright'] = { en:'Copyright Duyichu', zh:'© Duyichu', ja:'© Duyichu', ko:'© Duyichu', fr:'© Duyichu', de:'© Duyichu', es:'© Duyichu', ru:'© Duyichu' };
  // Preserve the original home panel independently of the request form.
  T['home.bookingTitle'] = T['v.book.title'];
  T['home.bookingResponse'] = T['v.book.response'];
  Object.assign(T, copy, {
  "ft.credits": {"en": "Image credits", "zh": "图片来源", "ja": "画像クレジット", "ko": "이미지 출처", "fr": "Crédits photo", "de": "Bildnachweise", "es": "Créditos de las imágenes", "ru": "Источники изображений"},
  "map.intro": {"en": "All pages in one place.", "zh": "在这里浏览全部页面。", "ja": "すべてのページを一覧でご覧いただけます。", "ko": "모든 페이지를 한눈에 보세요.", "fr": "Toutes les pages au même endroit.", "de": "Alle Seiten auf einen Blick.", "es": "Todas las páginas en un solo lugar.", "ru": "Все страницы в одном месте."},
  "bag.name": {"en": "Shopping bag", "zh": "购物袋", "ja": "ショッピングバッグ", "ko": "쇼핑백", "fr": "Panier", "de": "Warenkorb", "es": "Bolsa", "ru": "Корзина"},
  "search.ph": {"en": "Search dishes, locations and gifts", "zh": "搜索菜品、门店和礼品", "ja": "料理・店舗・ギフトを検索", "ko": "요리, 매장, 선물 검색", "fr": "Rechercher plats, adresses et cadeaux", "de": "Gerichte, Standorte und Geschenke suchen", "es": "Buscar platos, restaurantes y regalos", "ru": "Поиск блюд, ресторанов и подарков"},
  "search.popular": {"en": "Popular", "zh": "热门搜索", "ja": "人気の検索", "ko": "인기 검색어", "fr": "Recherches populaires", "de": "Beliebte Suchen", "es": "Búsquedas populares", "ru": "Популярные запросы"},
  "search.recent": {"en": "Recent", "zh": "最近搜索", "ja": "最近の検索", "ko": "최근 검색어", "fr": "Recherches récentes", "de": "Letzte Suchen", "es": "Búsquedas recientes", "ru": "Недавние запросы"},
  "search.clear": {"en": "Clear", "zh": "清除", "ja": "消去", "ko": "지우기", "fr": "Effacer", "de": "Löschen", "es": "Borrar", "ru": "Очистить"},
  "search.empty": {"en": "No results. Try a dish or a location.", "zh": "未找到结果，请尝试搜索菜品或门店。", "ja": "該当なし。料理名や店舗名をお試しください。", "ko": "검색 결과가 없습니다. 요리나 매장을 검색해 보세요.", "fr": "Aucun résultat. Essayez un plat ou une adresse.", "de": "Keine Treffer. Suchen Sie nach einem Gericht oder Standort.", "es": "Sin resultados. Busca un plato o un restaurante.", "ru": "Ничего не найдено. Попробуйте название блюда или ресторана."},
  "search.page": {"en": "Pages", "zh": "页面", "ja": "ページ", "ko": "페이지", "fr": "Pages", "de": "Seiten", "es": "Páginas", "ru": "Страницы"},
  "search.help": {"en": "Help", "zh": "帮助", "ja": "ヘルプ", "ko": "도움말", "fr": "Aide", "de": "Hilfe", "es": "Ayuda", "ru": "Помощь"},
  "search.payment": {"en": "Payment", "zh": "付款方式", "ja": "お支払い", "ko": "결제", "fr": "Paiement", "de": "Zahlung", "es": "Pago", "ru": "Оплата"},
  "search.six": {"en": "Six fillings", "zh": "六种馅料", "ja": "6種類の餡", "ko": "여섯 가지 소", "fr": "Six farces", "de": "Sechs Füllungen", "es": "Seis rellenos", "ru": "Шесть начинок"},
  "photo.prev": {"en": "Previous location", "zh": "上一家门店", "ja": "前の店舗", "ko": "이전 매장", "fr": "Adresse précédente", "de": "Voriger Standort", "es": "Restaurante anterior", "ru": "Предыдущий ресторан"},
  "photo.next": {"en": "Next location", "zh": "下一家门店", "ja": "次の店舗", "ko": "다음 매장", "fr": "Adresse suivante", "de": "Nächster Standort", "es": "Siguiente restaurante", "ru": "Следующий ресторан"},
  "shop.categories": {"en": "Categories", "zh": "分类", "ja": "カテゴリー", "ko": "카테고리", "fr": "Catégories", "de": "Kategorien", "es": "Categorías", "ru": "Категории"},
  "shop.related": {"en": "Related gifts", "zh": "相关礼品", "ja": "関連ギフト", "ko": "관련 선물", "fr": "Cadeaux similaires", "de": "Ähnliche Geschenke", "es": "Regalos relacionados", "ru": "Похожие подарки"},
  "film.scroll": {"en": "Scroll to the film", "zh": "滚动观看影片", "ja": "スクロールして動画を見る", "ko": "스크롤하여 영상 보기", "fr": "Faire défiler jusqu’au film", "de": "Zum Film scrollen", "es": "Desplázate hasta el vídeo", "ru": "Прокрутите до фильма"},
  "film.chapters": {"en": "Chapters", "zh": "章节", "ja": "章", "ko": "장", "fr": "Chapitres", "de": "Kapitel", "es": "Capítulos", "ru": "Главы"},
  "photo.plaque": {"en": "The imperial plaque at Duyichu", "zh": "都一处御赐匾额", "ja": "都一処の勅賜の扁額", "ko": "황제가 하사한 두이추 현판", "fr": "Enseigne impériale de Duyichu", "de": "Kaiserliche Tafel von Duyichu", "es": "Letrero imperial de Duyichu", "ru": "Императорская вывеска Duyichu"},
});
  T['nav.findus'] = T['cs.store'] = T['mm.houses'] = T['nav.contact'];
  T['archive.subtitle'] = { ...T['nav.archive'], zh: '都一处' };
  T['photo.awards'] = { zh:'中华老字号与国家级非物质文化遗产标志',ja:'中華老字号と国家級無形文化遺産の標章',ko:'중화 라오쯔하오 및 국가급 무형문화유산 표장',fr:'Labels du patrimoine commercial historique et du patrimoine culturel immatériel national chinois',de:'Chinesische Gütesiegel für Traditionsmarken und nationales immaterielles Kulturerbe',es:'Distintivos de marca histórica china y patrimonio cultural inmaterial nacional',ru:'Эмблемы исторической торговой марки Китая и национального нематериального культурного наследия' };
  T['sm.title'] = { ...T['nav.shaomai'], zh: '都一处' };
  T['aria.saved'] = { ...T['aria.saved'], ja: 'ウィッシュリスト', ko: '위시리스트' };
  T['cs.reserve'] = T['v.book.title'];
  for (const [key, en] of Object.entries(titles)) {
    const label = T[titleLabels[key]];
    const row = { ...T[key], en };
    if (label) {
      for (const [lang, name] of Object.entries(label)) {
        if (lang !== 'en') row[lang] = name + ' | ' + (lang === 'zh' ? '都一处' : 'Duyichu');
      }
    }
    if (!label && key !== 'title.home') {
      for (const lang of Object.keys(row)) {
        if (lang !== 'en') row[lang] = row[lang].split(' · ')[0] + ' | ' + (lang === 'zh' ? '都一处' : 'Duyichu');
      }
    }
    T[key] = row;
  }
}
