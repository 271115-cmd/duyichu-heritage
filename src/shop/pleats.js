import './pleats.css';
import { keepsakes, backToShop, shopRoute } from './keepsakes.js';
import { UI } from './shop-i18n.js';
import { mountSaved } from './saved.js';
import { T } from '../i18n.js';
import { lang, t } from './catalog.js';
import { pleatsCopy } from './pleats-copy.js';
import { terms, english, term } from './solar-terms.js';

// Register before the shared site translates the markup. Only Gifts loads this copy.
Object.assign(T, pleatsCopy, { 'pleats.back': UI['pdp.back'] });

function setupGallery(root) {
  const gallery = root.querySelector('.pleats-gallery');
  const images = [...gallery.querySelectorAll('img')];
  const choices = [...root.querySelectorAll('.pleats-switch button')];
  const label = root.querySelector('.pleats-name');
  let current = 0;
  function select(index) {
    current = (index + images.length) % images.length;
    images.forEach((image, i) => {
      image.setAttribute('aria-hidden', String(i !== current));
      choices[i].setAttribute('aria-pressed', String(i === current));
    });
    label.dataset.i18n = choices[current].dataset.i18n;
    label.textContent = choices[current].textContent;
    gallery.classList.toggle('show-box', current === 1);
    root.querySelector('#pleats-count').textContent = '0' + (current + 1) + ' / 02';
  }
  root.addEventListener('showbox', () => select(1));
  choices.forEach((button, i) => button.addEventListener('click', () => {
    select(i);
    // On small screens the image may have scrolled away from the product choices.
    const header = document.querySelector('.header').offsetHeight;
    if (innerWidth <= 1024 && gallery.getBoundingClientRect().bottom < header + 140) {
      gallery.scrollIntoView({ block: 'start' });
    }
  }));
  gallery.querySelectorAll('[data-step]').forEach(button => {
    button.addEventListener('click', () => select(current + Number(button.dataset.step)));
  });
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
  const dialog = root.querySelector('dialog');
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
  const form = root.querySelector('form');
  const date = form.querySelector('#visit-day');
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
    words(english[k] || '2026 / 2027', 360, 359, 14, ink, sans, 162);
    const group = zh ? '与 ' + name + ' 同桌' : name;
    words(name ? group : (zh ? '前门都一处 · 同桌一日' : 'Qianmen  ·  Beijing'), 360, 593, 32, ink);
    words(date.value.replaceAll('-', '  .  '), 360, 647, 20, red, sans);
    const caption = k < 0 ? '2026 / 2027' : terms[k] + ' · ' + english[k];
    if (output.textContent !== caption) output.textContent = caption;
    canvas.setAttribute('aria-label', t(pleatsCopy['pleats.card']) + ' · ' + date.value);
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
  label(find('.gift-description'), gift.item + 'Line');
  label(find('.gift-detail'), gift.description);
  label(find('.pleats-name'), gift.item);
  const buttons = root.querySelectorAll('.pleats-switch button');
  const images = root.querySelectorAll('.pleats-gallery img');
  [gift.item, gift.colour].forEach((key, index) => {
    label(buttons[index], key);
    const img = images[index];
    img.dataset.i18nAlt = 'pleats.' + key;
    img.alt = pleatsCopy[img.dataset.i18nAlt].en;
    img.src = '/shop/pleats/' + (index ? gift.box : gift.image) + '.webp';
  });
  const companion = find('.gift-companion');
  const params = new URLSearchParams(new URL(backToShop(), location.origin).search);
  params.set('slug', other.slug);
  companion.href = shopRoute('product.html?' + params);
  companion.querySelector('img').src = '/shop/' + other.img + '.webp';
  label(companion.querySelector('h2'), other.item);
  find('.pdp-acc:last-of-type').addEventListener('toggle', event => {
    if (event.target.open) root.dispatchEvent(new Event('showbox'));
  });
  document.getElementById('pdp').append(root);
  return () => {
    mountSaved();
    setupGallery(root);
    setupDetails(root);
    setupCard(root);
    const header = document.querySelector('.header');
    const resize = () => root.style.setProperty('--shop-head', header.offsetHeight + 'px');
    const refresh = () => {
      document.title = t(gift.name) + ' · ' + t(pleatsCopy['pleats.series']) + ' · 都一处';
      find('.gift-contents').textContent = t(pleatsCopy['pleats.' + gift.colour]) + ' · ' + t(gift.name);
    };
    resize();
    refresh();
    new ResizeObserver(resize).observe(header);
    new MutationObserver(refresh).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  };
}
