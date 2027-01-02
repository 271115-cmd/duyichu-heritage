import './pleats.css';
import { keepsakes, backToShop, shopRoute } from './keepsakes.js';
import { UI } from './shop-i18n.js';
import { mountSaved } from './saved.js';
import { T } from '../i18n.js';
import { lang, t } from './catalog.js';
import { pleatsCopy } from './pleats-copy.js';
import { terms, english, term } from './solar-terms.js';

// Register before the shared site translates the markup. Only Gifts loads this copy.
Object.assign(T, pleatsCopy, { 'pleats.back': UI['pdp.back'], 'pleats.detail': UI['pdp.details'] });

function setupGallery(root) {
  const gallery = root.querySelector('.pleats-gallery');
  const images = [...gallery.querySelectorAll('img')];
  const choices = [...root.querySelectorAll('.pleats-switch button')];
  let current = 0;
  function select(index) {
    current = (index + images.length) % images.length;
    images.forEach((image, i) => {
      image.setAttribute('aria-hidden', String(i !== current));
      choices[i].classList.toggle('vbtn--on', i === current);
      choices[i].setAttribute('aria-pressed', String(i === current));
    });
    gallery.classList.toggle('show-box', current === 1);
  }
  choices.forEach((button, i) => button.addEventListener('click', () => {
    select(i);
    // On small screens the image may have scrolled away from the product choices.
    const header = document.querySelector('.header').offsetHeight;
    if (innerWidth <= 1024 && gallery.getBoundingClientRect().bottom < header + 140) {
      gallery.scrollIntoView({ block: 'start' });
    }
  }));
  gallery.addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    select(current + (e.key === 'ArrowLeft' ? -1 : 1));
  });
  let origin;
  gallery.addEventListener('touchstart', e => {
    origin = e.touches.length === 1 ? e.touches[0] : null;
  }, { passive: true });
  gallery.addEventListener('touchend', e => {
    if (!origin) return;
    const dx = e.changedTouches[0].clientX - origin.clientX;
    const dy = e.changedTouches[0].clientY - origin.clientY;
    if (Math.abs(dx) > Math.max(40, Math.abs(dy))) select(current + (dx < 0 ? 1 : -1));
    origin = null;
  });
}

// Alternate between a keepsake and its box. Native dialog handles focus and Escape.
function setupDetails(root) {
  const dialog = root.querySelector('.pleats-detail');
  const pane = dialog.querySelector('.pleats-magnify');
  const zoom = pane.querySelector('button');
  const picture = zoom.querySelector('img');
  const views = [...root.querySelectorAll('.pleats-gallery img')];
  let view = 0;

  function show(i) {
    view = (i + views.length) % views.length;
    zoom.setAttribute('aria-pressed', 'false');
    picture.src = views[view].src;
    dialog.querySelector('#detail-name').textContent = views[view].alt;
    pane.scrollTo(0, 0);
  }
  for (const opener of root.querySelectorAll('.pleats-open')) {
    opener.addEventListener('click', () => {
      const image = root.querySelector('.pleats-gallery img:not([aria-hidden=true])');
      show(views.indexOf(image));
      dialog.showModal();
    });
  }
  dialog.querySelector('[autofocus]').onclick = () => dialog.close();
  dialog.querySelectorAll('[data-step]').forEach(button => {
    button.onclick = () => show(view + Number(button.dataset.step));
  });
  dialog.addEventListener('keydown', e => {
    if (zoom.getAttribute('aria-pressed') === 'true') return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      show(view + (e.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  zoom.addEventListener('click', e => {
    const rect = picture.getBoundingClientRect();
    const x = e.detail ? (e.clientX - rect.left) / rect.width : .5;
    const y = e.detail ? (e.clientY - rect.top) / rect.height : .5;
    const enlarge = zoom.getAttribute('aria-pressed') !== 'true';
    zoom.setAttribute('aria-pressed', String(enlarge));
    pane.scrollTo(picture.offsetWidth * x - pane.clientWidth / 2, picture.offsetHeight * y - pane.clientHeight / 2);
  });
}

function setupCard(root) {
  const dialog = root.querySelector('.gift-card-dialog');
  root.querySelector('[data-make-card]').onclick = () => dialog.showModal();
  dialog.querySelector('.gift-close').onclick = () => dialog.close();
  const form = dialog.querySelector('form');
  const date = form.querySelector('#visit-day');
  const dateHelp = {
    en: 'Choose a date from 2026 to 2030.', zh: '请选择2026年至2030年之间的日期。',
    ja: '2026年から2030年までの日付を選んでください。', ko: '2026년부터 2030년 사이의 날짜를 선택하세요.',
    fr: 'Choisissez une date entre 2026 et 2030.', de: 'Wählen Sie ein Datum zwischen 2026 und 2030.',
    es: 'Elige una fecha entre 2026 y 2030.', ru: 'Выберите дату с 2026 по 2030 год.',
  };
  const names = form.querySelector('#visit-names');
  const canvas = root.querySelector('canvas');
  const output = root.querySelector('output');
  const button = form.querySelector('button');
  const logo = new Image();
  const ctx = canvas.getContext('2d');
  const red = '#ab2c19', ink = '#351c10';
  const textStyle = getComputedStyle(root);
  const song = textStyle.getPropertyValue('--song');
  const sans = textStyle.getPropertyValue('--sans');
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date());
  if (term(today) >= 0) date.value = today;

  function words(text, x, y, size, color, font = song, width = 590) {
    ctx.fillStyle = color;
    ctx.font = size + 'px ' + font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y, width);
  }

  // The first pleat at twelve o'clock is 立春, as on the printed insert.
  function fold(i, active) {
    const a = (i - 2) * Math.PI / 12;
    ctx.save();
    ctx.translate(360, 326);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, -94);
    ctx.bezierCurveTo(-8, -119, -20, -143, -20, -171);
    ctx.quadraticCurveTo(-19, -188, 0, -178);
    ctx.quadraticCurveTo(19, -188, 20, -171);
    ctx.bezierCurveTo(20, -143, 8, -119, 0, -94);
    ctx.closePath();
    ctx.strokeStyle = active ? red : '#af874f';
    ctx.lineWidth = 1.45;
    ctx.stroke();
    if (active) { ctx.fillStyle = red; ctx.fill(); }
    ctx.beginPath();
    ctx.moveTo(0, -178);
    ctx.lineTo(0, -96);
    ctx.strokeStyle = active ? '#ffead4' : '#af874f';
    ctx.stroke();
    ctx.restore();
    words(terms[i], 360 + 209 * Math.sin(a), 326 - 209 * Math.cos(a), 19, active ? red : '#624328');
  }

  function draw() {
    const k = term(date.value);
    const translated = {
      ja:'小寒|大寒|立春|雨水|啓蟄|春分|清明|穀雨|立夏|小満|芒種|夏至|小暑|大暑|立秋|処暑|白露|秋分|寒露|霜降|立冬|小雪|大雪|冬至',
      ko:'소한|대한|입춘|우수|경칩|춘분|청명|곡우|입하|소만|망종|하지|소서|대서|입추|처서|백로|추분|한로|상강|입동|소설|대설|동지',
      fr:'Petit froid|Grand froid|Début du printemps|Eau de pluie|Réveil des insectes|Équinoxe de printemps|Clarté pure|Pluie des grains|Début de l’été|Petite plénitude|Grains en épis|Solstice d’été|Petite chaleur|Grande chaleur|Début de l’automne|Fin des chaleurs|Rosée blanche|Équinoxe d’automne|Rosée froide|Premières gelées|Début de l’hiver|Petite neige|Grande neige|Solstice d’hiver',
      de:'Kleine Kälte|Große Kälte|Frühlingsbeginn|Regenwasser|Erwachen der Insekten|Frühlingsäquinoktium|Helle Klarheit|Getreideregen|Sommerbeginn|Kleine Fülle|Ährenbildung|Sommersonnenwende|Kleine Hitze|Große Hitze|Herbstbeginn|Ende der Hitze|Weißer Tau|Herbstäquinoktium|Kalter Tau|Erster Frost|Winterbeginn|Kleiner Schnee|Großer Schnee|Wintersonnenwende',
      es:'Frío menor|Frío mayor|Inicio de la primavera|Agua de lluvia|Despertar de los insectos|Equinoccio de primavera|Claridad pura|Lluvia de cereales|Inicio del verano|Granos en crecimiento|Granos en espiga|Solsticio de verano|Calor menor|Calor mayor|Inicio del otoño|Fin del calor|Rocío blanco|Equinoccio de otoño|Rocío frío|Primeras heladas|Inicio del invierno|Nevada menor|Nevada mayor|Solsticio de invierno',
      ru:'Малые холода|Большие холода|Начало весны|Дождевая вода|Пробуждение насекомых|Весеннее равноденствие|Ясность и чистота|Хлебные дожди|Начало лета|Малое изобилие|Колошение|Летнее солнцестояние|Малая жара|Большая жара|Начало осени|Конец жары|Белые росы|Осеннее равноденствие|Холодные росы|Выпадение инея|Начало зимы|Малые снега|Большие снега|Зимнее солнцестояние'
    }[lang()]?.split('|') || english;
    const zh = lang() === 'zh';
    const name = names.value.trim();
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.fillStyle = '#fffaee';
    ctx.fillRect(0, 0, 720, 720);
    ctx.strokeStyle = '#c69d65';
    ctx.lineWidth = 1;
    ctx.strokeRect(19, 19, 682, 682);
    if (logo.naturalWidth) ctx.drawImage(logo, 306, 36, 108, 108 * logo.naturalHeight / logo.naturalWidth);
    else words('都一处', 360, 64, 28, ink);
    terms.forEach((_, i) => fold(i, i === k));
    words(terms[k] || '择日', 360, 314, 51, red);
    words(zh && k >= 0 ? '二十四节气' : translated[k] || (lang() === 'en' ? '2026 to 2030' : '2026 / 2030'), 360, 359, 14, ink, sans, 162);
    const group = zh ? '与 ' + name + ' 同桌' : name;
    words(name ? group : (zh ? '前门都一处 · 同桌一日' : t(T['ct.tag']) || 'Qianmen  ·  Beijing'), 360, 593, 32, ink);
    words(date.value.replaceAll('-', '  .  '), 360, 647, 20, red, sans);
    const caption = k < 0 ? dateHelp[lang()] : zh || terms[k] === translated[k] ? terms[k] : terms[k] + (lang() === 'en' ? ', ' : ' · ') + translated[k];
    if (output.textContent !== caption) output.textContent = caption;
    canvas.setAttribute('aria-label', t(pleatsCopy['pleats.card']) + (lang() === 'en' ? ', ' + date.value.replaceAll('-', '.') : ' · ' + date.value));
    button.disabled = k < 0;
  }

  // No names in the URL, file name, browser storage or network request.
  form.addEventListener('input', draw);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (term(date.value) < 0) return;
    draw();
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = 'Duyichu_' + date.value + '.png';
    link.click();
  });
  logo.onload = draw;
  logo.src = '/images/plaque.webp';
  draw();
  document.fonts.ready.then(draw);
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
}

// Insert before initSite so the existing navigation, language and motion systems
// can register the same way as they do on a normal product page.
export function prepareGift() {
  const slug = new URLSearchParams(location.search).get('slug');
  const gift = keepsakes.find(item => item.slug === slug);
  if (!gift) return null;
  const other = keepsakes.find(item => item !== gift);
  const root = document.getElementById('gift-template').content.firstElementChild.cloneNode(true);
  const find = selector => root.querySelector(selector);
  function label(node, key) {
    node.dataset.i18n = 'pleats.' + key;
    node.textContent = pleatsCopy[node.dataset.i18n].en;
  }
  find('.pdp-back').href = backToShop();
  label(find('#gift-name'), gift.item);
  label(find('.gift-detail'), gift.description);
  const buttons = root.querySelectorAll('.pleats-switch button');
  const images = root.querySelectorAll('.pleats-gallery img');
  [gift.item, gift.colour].forEach((key, index) => {
    const img = images[index];
    img.dataset.i18nAlt = 'pleats.' + key;
    img.alt = pleatsCopy[img.dataset.i18nAlt].en;
    img.src = '/shop/pleats/' + (index ? gift.box : gift.image) + '.webp';
    const thumb = buttons[index].querySelector('img');
    thumb.dataset.i18nAlt = img.dataset.i18nAlt;
    thumb.alt = img.alt;
    thumb.src = img.src;
  });
  const companion = find('.gift-companion');
  const params = new URLSearchParams(new URL(backToShop(), location.origin).search);
  params.set('slug', other.slug);
  companion.href = shopRoute('product.html?' + params);
  companion.querySelector('img').src = '/shop/' + other.img + '.webp';
  label(companion.querySelector('.rtile-name'), other.item);
  document.getElementById('pdp').append(root);
  return () => {
    mountSaved();
    setupGallery(root);
    setupDetails(root);
    setupCard(root);
    const refresh = () => {
      document.title = t(gift.name) + (lang() === 'zh' ? ' | 都一处' : lang() === 'en' ? ', Duyichu' : ' | Duyichu');
    };
    refresh();
    new MutationObserver(refresh).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  };
}
