/**
 * 都一处 Duyichu — photo-forward site + Buttermax motion layer.
 * -------------------------------------------------------------------------
 * The bright, food-first site, now with the living-motion register:
 *   · Lenis        — weighted smooth scroll
 *   · GSAP + ScrollTrigger — scroll reveals, the hero-photo parallax
 *   · SplitText    — the 都一处 wordmark resolves character by character
 *   · lottie-web   — real steam rises over the hero food (a self-authored
 *                    Lottie; the Buttermax "living object" touch)
 * All gated by gsap.matchMedia — a reduced-motion visitor gets the full, calm,
 * readable site with everything already in place and nothing moving.
 * The 8-language switch + the taxi-card copy run unconditionally.
 */

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import lottie from 'lottie-web';
import { T, LANGS } from '../i18n.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

const FOUNDED = 1738;
const fillTokens = (s) => {
  if (typeof s !== 'string' || s.indexOf('{') === -1) return s;
  const y = new Date().getFullYear();
  return s.replace(/\{YEARS\}/g, y - FOUNDED).replace(/\{NOW\}/g, y);
};

/* ---- 8-language switch ------------------------------------------------- */
const _orig = new WeakMap();
function applyLang(lang) {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    if (!_orig.has(el)) _orig.set(el, el.innerHTML);
    const row = T[el.dataset.i18n];
    const val = lang === 'en' ? null : (row && row[lang] != null ? row[lang] : null);
    el.innerHTML = val != null ? fillTokens(val) : _orig.get(el);
  });
  const attr = (sel, dsKey, name) => document.querySelectorAll(sel).forEach((el) => {
    const row = T[el.dataset[dsKey]];
    const val = row && (lang === 'en' ? row.en : (row[lang] != null ? row[lang] : row.en));
    if (val) el.setAttribute(name, fillTokens(val));
  });
  attr('[data-i18n-aria]', 'i18nAria', 'aria-label');
  attr('[data-i18n-alt]', 'i18nAlt', 'alt');
  // per-nationality visibility: hide items not relevant to the active language
  // (e.g. the visa note is hidden for domestic zh). data-hide-lang="zh,ja" → hide for those.
  document.querySelectorAll('[data-hide-lang]').forEach((el) => {
    el.hidden = el.dataset.hideLang.split(',').map((s) => s.trim()).includes(lang);
  });
  document.documentElement.lang = lang;
  try { localStorage.setItem('duyichu_lang', lang); } catch (e) { /* private mode */ }
  const label = document.getElementById('lang-label');
  const meta = LANGS.find((l) => l.code === lang);
  if (label && meta) label.textContent = meta.native;
  ScrollTrigger.refresh();   // text length changed → re-measure trigger points
}

function setupLanguage() {
  const btn = document.getElementById('lang-btn');
  if (!btn) return;
  const menu = document.createElement('div');
  menu.className = 'lang-menu'; menu.setAttribute('role', 'menu'); menu.hidden = true;
  menu.innerHTML = LANGS.map((l) =>
    `<button type="button" role="menuitem" data-lang="${l.code}">${l.native}<span class="lm-label">${l.label || l.native}</span></button>`
  ).join('');
  document.body.appendChild(menu);
  const place = () => { const r = btn.getBoundingClientRect(); menu.style.top = `${Math.round(r.bottom + 8)}px`; menu.style.right = `${Math.round(window.innerWidth - r.right)}px`; };
  const open = () => { place(); menu.hidden = false; btn.setAttribute('aria-expanded', 'true'); };
  const close = () => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  btn.addEventListener('click', () => (menu.hidden ? open() : close()));
  menu.addEventListener('click', (e) => { const b = e.target.closest('[data-lang]'); if (b) { applyLang(b.dataset.lang); close(); } });
  document.addEventListener('click', (e) => { if (!menu.hidden && !menu.contains(e.target) && !btn.contains(e.target)) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  let start = '';
  try { start = localStorage.getItem('duyichu_lang') || ''; } catch (e) { /* ignore */ }
  // No stored choice → follow the browser's language, so a Chinese (or Japanese,
  // French …) visitor lands in their own language instead of English.
  if (!start) {
    const navs = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''];
    for (const l of navs) { const code = String(l).toLowerCase().split('-')[0]; if (LANGS.some((x) => x.code === code)) { start = code; break; } }
  }
  // A prerendered localized page (/zh/, /ja/, …) declares its language on
  // <html data-prelang>; honour it so a visitor landing there sees that language.
  const pre = document.documentElement.dataset.prelang;
  if (pre && pre !== 'en' && LANGS.some((l) => l.code === pre)) start = pre;
  if (!LANGS.some((l) => l.code === start)) start = 'en';
  applyLang(start);
}

/* ---- mobile navigation — a hamburger + full-screen overlay ------------
 * The desktop nav-links hide below 960px; without this there was no way to
 * navigate on a phone. Built once from the current page's own nav (so the
 * links are correct per page) + Reserve + a language row. Runs on every page
 * (initSite), so the tabs are reachable at the top of each one. */
function setupMobileNav() {
  const header = document.querySelector('.header');
  const nav = header && header.querySelector('.nav-links');
  const end = header && header.querySelector('.col-3-end');
  if (!header || !nav || !end || document.querySelector('.nav-toggle')) return;

  const burger = document.createElement('button');
  burger.className = 'nav-toggle'; burger.type = 'button';
  burger.setAttribute('aria-label', 'Menu'); burger.setAttribute('aria-expanded', 'false');
  burger.innerHTML = '<span></span><span></span><span></span>';
  end.appendChild(burger);

  const overlay = document.createElement('div');
  overlay.className = 'nav-overlay'; overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true'); overlay.setAttribute('aria-label', 'Menu'); overlay.hidden = true;
  const inner = document.createElement('div'); inner.className = 'nav-overlay-inner';
  nav.querySelectorAll('a').forEach((a) => {
    const c = a.cloneNode(true); c.className = 'nav-ov-link'; inner.appendChild(c);
  });
  const reserve = end.querySelector('.btn-hot');
  if (reserve) { const c = reserve.cloneNode(true); c.className = 'nav-ov-link nav-ov-reserve'; inner.appendChild(c); }
  const langRow = document.createElement('div'); langRow.className = 'nav-ov-langs';
  LANGS.forEach((l) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = l.native;
    b.addEventListener('click', () => { applyLang(l.code); close(); });
    langRow.appendChild(b);
  });
  inner.appendChild(langRow);
  overlay.appendChild(inner);
  const x = document.createElement('button');
  x.className = 'nav-x'; x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.textContent = '✕';
  overlay.appendChild(x);
  document.body.appendChild(overlay);

  const open = () => { overlay.hidden = false; requestAnimationFrame(() => overlay.classList.add('on'));
    burger.setAttribute('aria-expanded', 'true'); document.documentElement.style.overflow = 'hidden'; };
  const close = () => { overlay.classList.remove('on'); burger.setAttribute('aria-expanded', 'false');
    document.documentElement.style.overflow = ''; setTimeout(() => { overlay.hidden = true; }, 420); };
  burger.addEventListener('click', open);
  x.addEventListener('click', close);
  overlay.addEventListener('click', (e) => { if (e.target.closest('.nav-ov-link')) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !overlay.hidden) close(); });
}

/* ---- real photos, injected in DOM order (graceful fallback) ------------
 * The .photo blocks appear in a fixed order; drop matching files into
 * /public/images/ and they replace the labeled placeholders. A missing file
 * removes its <img> and the designed placeholder shows through — so the layout
 * is never broken while photography is still being shot. */
const PHOTO_FILES = [
  // Base names only — the extension doesn't matter (see EXTS). Slots 3 and 7
  // are video. Anything missing simply keeps its labelled placeholder.
  // 1–8 · the home filmstrip
  'mosaic-steamer', 'mosaic-room', 'mosaic-steam', 'mosaic-folding',
  'mosaic-closeup', 'plaque', 'mosaic-hands', 'mosaic-craft',
  // 9–11 · the three houses
  'house-qianmen', 'house-yongdingmen', 'house-fangzhuang',
  // 12–15 · the gifts
  'gift-box', 'gift-frozen', 'gift-plaque', 'gift-tea',
];
const EXTS = ['webp', 'jpg', 'jpeg', 'png'];

/* The 匾额 — the gold plaque. Dropped in as /images/plaque.(png|jpg|webp) it
 * appears on the loading screen and in the heritage section. Any of the three
 * extensions works; the first that loads wins, and if none do, the text
 * fallbacks that are already in the markup simply stay. */
function setupPlaque() {
  const targets = [...document.querySelectorAll('[data-plaque]')];
  if (!targets.length) return;
  // webp FIRST — it's the one the page <head> preloads, so by the time this
  // runs the image is already fetched and decoding is near-instant (no pop-in).
  const exts = ['webp', 'png', 'jpg'];
  const tryNext = (i) => {
    if (i >= exts.length) return;
    const probe = new Image();
    probe.onload = () => targets.forEach((t) => {
      const img = new Image();
      img.fetchPriority = 'high';
      img.decoding = 'async';
      img.src = probe.src;                // already cached → swaps in immediately
      img.alt = '都一处 — the plaque named by the Qianlong Emperor';
      img.className = t.dataset.plaque;   // e.g. "plaque-img" / "plaque-hero"
      t.replaceChildren(img);
      if (t.dataset.plaque === 'plaque-hero') setupPlaqueHero(img);
    });
    probe.onerror = () => tryNext(i + 1);
    probe.src = `/images/plaque.${exts[i]}`;
  };
  tryNext(0);
}

/* The hero plaque tries the REAL 3D metal (three.js + HDRI reflection, lazy-
 * loaded so only the hero pays). ?env=brown|workshop|studio picks the room the
 * gold reflects (default: brown = molten gold). If three or WebGL can't run, it
 * falls back to the lightweight 2D ripple, then to the plain <img>. */
function setupPlaqueHero(img) {
  const which = new URLSearchParams(location.search).get('env');
  import('./plaque3d.js')
    .then(async (m) => {
      const cfg = m.ENVS[which] || m.ENVS.brown;
      const ok = await m.initPlaque3D(img, cfg);
      if (!ok) setupPlaqueRipple(img);
    })
    .catch(() => setupPlaqueRipple(img));
}

/* ---- the hero plaque: a slow LIQUID flow under the cursor -------------
 * At rest the mark is solid gold. On hover the whole plaque wakes into a slow,
 * domain-warped current (buttermax.net's dissolve, translated): a large pixel
 * grid with wide gaps, the inner 都一处 field a hammered silver melting into
 * light, the outer frame a bold RGB chromatic split — while the cursor cuts a
 * hotter channel through it, "a cut through water". Raw WebGL (the plaque image
 * is the texture; no three.js → no bundle cost). Fine-pointer + motion-allowed +
 * WebGL only; otherwise the plain <img> is left untouched. */
function setupPlaqueRipple(img) {
  const box = img.parentElement;
  if (!box) return;
  box.classList.add('plaque-fx');
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'pg-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: true });
  if (!gl) return;                                   // no WebGL → keep the plain plaque
  box.appendChild(canvas);

  const VS = 'attribute vec2 aPos; varying vec2 vUv;'
    + 'void main(){ vUv = aPos*0.5+0.5; gl_Position = vec4(aPos,0.0,1.0); }';
  // The plaque flows like liquid on hover: the WHOLE mark wakes (a slow domain-warped
  // current), and the cursor cuts a stronger channel through it — "a cut through water".
  // A large pixel grid with wide gaps; inner field = hammered silver melting into light
  // (sometimes resolving to a carbon-fibre weave), outer frame = bold RGB chromatic split.
  const FS = `precision highp float;
  uniform sampler2D uTex; uniform vec2 uMouse,uRes; uniform float uTime,uHover,uAspect;
  varying vec2 vUv;
  float hash(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x), mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x), f.y); }
  float fbm(vec2 p){ float s=0.0,a=0.55; for(int k=0;k<4;k++){ s+=a*vn(p); p=p*2.03+7.1; a*=0.5; } return s; }
  void main(){
    vec2 uv=vUv;
    vec4 solid=texture2D(uTex,uv);                                   // the plaque at rest

    // hover wakes the whole plaque (base); the cursor cuts a hotter channel (wake)
    vec2 dm=uv-uMouse; dm.x*=uAspect; float d=length(dm);
    float wake=smoothstep(0.5,0.0,d);                                // 1 at the cursor -> 0 by ~half the plaque
    float amt=uHover*(0.4+0.6*wake);                                 // calm shimmer everywhere, full liquid at the cut

    // slow, non-repeating current: domain-warped fbm + a horizontal band shear (the liquid "scan")
    float t=uTime*0.14;
    vec2 fp=uv*vec2(2.6*uAspect,2.6);
    vec2 q=vec2(fbm(fp+t), fbm(fp+vec2(5.2,1.3)-t*0.8));
    vec2 r=vec2(fbm(fp+3.0*q+t*0.5), fbm(fp+3.0*q-t*0.6+vec2(8.3,2.8)));
    float flow=fbm(fp+4.0*r);
    float sheen=fbm(fp*1.7+3.0*r+t*1.4);
    float band=fbm(vec2(uv.y*6.0-t*1.1, t*0.5+r.x));                 // rows glide sideways like a current
    vec2 disp=vec2((band-0.5)*0.11,0.0)+(q-0.5)*0.05+(r-0.5)*0.03; disp.x/=uAspect;
    disp+=(uv-uMouse)*wake*0.05*uHover;                             // the cursor pushes the current aside (calm eye at the tip)
    disp*=amt;

    // LARGE pixel grid — square blocks, wide gaps (block ~66% of the cell)
    float cols=26.0; float cellPx=uRes.x/cols; vec2 cUv=vec2(cellPx)/uRes;
    vec2 cId=floor(uv/cUv); vec2 cCen=(cId+0.5)*cUv; vec2 f=fract(uv/cUv);
    float e=0.05;
    float pix=smoothstep(0.17-e,0.17+e,f.x)*(1.0-smoothstep(0.83-e,0.83+e,f.x))
             *smoothstep(0.17-e,0.17+e,f.y)*(1.0-smoothstep(0.83-e,0.83+e,f.y));

    // inner field (the 都一处 characters) vs outer frame
    vec2 cc=(uv-0.5); cc.x*=uAspect;
    float inner=1.0-smoothstep(0.85,1.15, length(cc/vec2(0.46*uAspect,0.34)));

    vec2 sCen=cCen+disp;                                             // sample the plaque at the flowed cell centre
    vec4 pc=texture2D(uTex,sCen);
    float lum=dot(pc.rgb,vec3(0.299,0.587,0.114));

    // OUTER frame — bold RGB chromatic split, mostly horizontal ghosts, neon-lifted by the current
    vec2 cd=vec2(band-0.5+(q.x-0.5),0.0); cd.x/=uAspect;
    float cg=0.012+0.03*wake;
    vec3 chroma=vec3(texture2D(uTex,sCen-cd*cg*1.7).r,
                     texture2D(uTex,sCen).g,
                     texture2D(uTex,sCen+cd*cg*1.7).b);
    chroma*=(0.85+0.6*flow);

    // INNER field — hammered silver melting into light; sometimes resolving to a carbon-fibre weave
    float carbon=smoothstep(0.5,0.82,flow);
    float weave=step(mod(cId.x-cId.y,4.0),1.5);
    vec3 liquid=vec3(0.34+0.72*sheen+0.18*lum)*vec3(0.92,0.96,1.08);
    vec3 fibre=mix(vec3(0.05,0.055,0.075),vec3(0.32,0.34,0.40),weave)*(0.5+1.0*sheen);
    vec3 silver=mix(liquid,fibre,carbon);
    silver+=vec3(1.0,0.96,0.82)*smoothstep(0.72,1.0,sheen)*amt*0.55;  // bloom: blow out highlights to warm light

    vec3 pixRgb=mix(chroma,silver,inner);
    float gap=mix(1.0,pix,smoothstep(0.05,0.6,amt));                 // gaps only open where the cut runs hot
    float pixA=pc.a*gap;

    gl_FragColor=vec4(mix(solid.rgb,pixRgb,amt), mix(solid.a,pixA,amt));  // solid at rest -> flowing gapped pixels on hover
  }`;

  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { return null; } return s; };
  const vsO = sh(gl.VERTEX_SHADER, VS), fsO = sh(gl.FRAGMENT_SHADER, FS);
  if (!vsO || !fsO) { canvas.remove(); return; }
  const prog = gl.createProgram();
  gl.attachShader(prog, vsO); gl.attachShader(prog, fsO); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.remove(); return; }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  const uMouse = gl.getUniformLocation(prog, 'uMouse');
  const uTime = gl.getUniformLocation(prog, 'uTime');
  const uHover = gl.getUniformLocation(prog, 'uHover');
  const uAspect = gl.getUniformLocation(prog, 'uAspect');
  const uRes = gl.getUniformLocation(prog, 'uRes');

  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
  [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
   [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]
    .forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));

  let ready = false;
  const tImg = new Image();
  tImg.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tImg);
    ready = true;
    box.classList.add('fx-on');                      // canvas has the plaque now — hide the plain img
  };
  tImg.src = img.src;

  const resize = () => {
    const r = img.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(uAspect, r.width / r.height);
    gl.uniform2f(uRes, canvas.width, canvas.height);
  };
  resize();
  if (window.ResizeObserver) new ResizeObserver(resize).observe(img);
  else window.addEventListener('resize', resize, { passive: true });

  let mx = 0.5, my = 0.5, tmx = 0.5, tmy = 0.5, hov = 0, thov = 0;
  window.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    const u = (e.clientX - r.left) / r.width, v = 1 - (e.clientY - r.top) / r.height;
    const over = u > -0.06 && u < 1.06 && v > -0.06 && v < 1.06;
    if (over) { tmx = u; tmy = v; }
    thov = over ? 1 : 0;
  }, { passive: true });

  const t0 = performance.now();
  const draw = (now) => {
    mx += (tmx - mx) * 0.07; my += (tmy - my) * 0.07;   // slower, trailing pointer (calmer)
    const hr = thov > hov ? 0.06 : 0.025;                 // wake in deliberately, melt away slower
    hov += (thov - hov) * hr;
    if (ready) {
      gl.uniform2f(uMouse, mx, my);
      gl.uniform1f(uTime, (now - t0) / 1000);
      gl.uniform1f(uHover, hov);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}

/* the craft-sequence frames each name their own image via data-seq */
function setupSeqPhotos() {
  document.querySelectorAll('.seq-frame[data-seq]').forEach((frame) => {
    const name = frame.dataset.seq;
    (function tryExt(k) {
      if (k >= EXTS.length) return;      // none → the 汉字 mark stands in
      const probe = new Image();
      probe.onload = () => frame.insertBefore(probe, frame.firstChild);
      probe.onerror = () => tryExt(k + 1);
      probe.src = `/images/${name}.${EXTS[k]}`;
    })(0);
  });
}

function setupPhotos() {
  // placeholders in DOM order: the 8 filmstrip tiles, then houses, then gifts.
  // Scope to #strip so the counter-drift .band tiles (also .tile .ph) don't shift the indices
  // and steal the house/gift photos.
  document.querySelectorAll('#strip .ph, .ph-sm').forEach((el, i) => {
    const name = el.dataset.photo || PHOTO_FILES[i];   // explicit data-photo wins (robust off-home, e.g. Visit)
    if (!name) return;
    const fit = el.dataset.fit || 'cover';   // the plaque is a graphic → contain
    const place = (node) => {
      node.style.cssText =
        `position:absolute;inset:0;width:100%;height:100%;object-fit:${fit};z-index:2`;
      el.appendChild(node);   // INSIDE the positioned placeholder → inset:0 fills the slot,
                              // not the whole section (.house has no position of its own)
    };

    if (/\.(mp4|webm)$/i.test(name)) {
      const v = document.createElement('video');
      v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true;
      v.setAttribute('playsinline', '');
      v.onerror = () => v.remove();
      v.src = '/images/' + name;
      place(v);
      return;
    }

    // probe the extensions in order; the first that decodes wins
    (function tryExt(k) {
      if (k >= EXTS.length) return;          // none found → keep the placeholder
      const probe = new Image();
      probe.onload = () => {
        probe.alt = el.getAttribute('data-shot') || '';
        probe.loading = i > 1 ? 'lazy' : 'eager';
        probe.decoding = 'async';
        place(probe);
      };
      probe.onerror = () => tryExt(k + 1);
      probe.src = `/images/${name}.${EXTS[k]}`;
    })(0);
  });
}

/* ---- the house switcher — pick a house, see its panel ----------------- */
function setupHouses() {
  const btns = [...document.querySelectorAll('[data-house]')];
  const panels = [...document.querySelectorAll('[data-house-panel]')];
  if (!btns.length || !panels.length) return;
  btns.forEach((b) => b.addEventListener('click', () => {
    const i = b.dataset.house;
    btns.forEach((o) => o.classList.toggle('active', o === b));
    panels.forEach((p) => { p.hidden = p.dataset.housePanel !== i; });
  }));
}

/* ---- taxi-card copy ---------------------------------------------------- */
function setupChrome() {
  const copyBtn = document.getElementById('taxi-copy');
  const addr = document.getElementById('taxi-addr');
  if (copyBtn && addr && navigator.clipboard) {
    const original = copyBtn.textContent;
    copyBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(addr.textContent.trim()).then(() => {
        const cl = document.documentElement.lang || 'en';
        copyBtn.textContent = (T['v.taxi.copied'] && (T['v.taxi.copied'][cl] || T['v.taxi.copied'].en)) || 'Copied ✓';
        setTimeout(() => { copyBtn.textContent = original; }, 1800);
      }).catch(() => {});
    });
  }
}

/* ---- reservation request → email/copy confirmation (no backend) -------- */
function setupReservation() {
  const form = document.getElementById('reservation-form');
  if (!form) return;                       // only present on the Visit page
  const EMAIL = 'reservations@duyichu.com';
  const confirmBox = document.getElementById('r-confirm');
  const details = document.getElementById('rc-details');
  const emailBtn = document.getElementById('rc-email');
  const copyBtn = document.getElementById('rc-copy');
  const tr = (k) => { const r = T[k] || {}; const l = document.documentElement.lang || 'en'; return r[l] != null ? r[l] : (r.en != null ? r.en : k); };
  let lastText = '';

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const f = new FormData(form);
    const val = (k) => (f.get(k) || '').toString().trim();
    const name = val('name'), phone = val('phone'), date = val('date'), time = val('time'),
          guests = val('guests'), room = val('room'), notes = val('notes');
    // bilingual, so the house reads it whatever the guest's language
    lastText = [
      '都一处 — Reservation Request / 预订申请',
      `Name 姓名: ${name}`, `Phone/Email 联系方式: ${phone}`,
      `Date 日期: ${date}`, `Time 时间: ${time}`,
      `Guests 人数: ${guests}`, `Seating 座位: ${room}`,
      notes ? `Requests 备注: ${notes}` : null,
    ].filter(Boolean).join('\n');
    const subject = encodeURIComponent(`Reservation — ${name} · ${guests} · ${date} ${time}`);
    if (emailBtn) emailBtn.href = `mailto:${EMAIL}?subject=${subject}&body=${encodeURIComponent(lastText)}`;
    if (details) details.textContent = lastText;
    form.hidden = true;
    if (confirmBox) { confirmBox.hidden = false; confirmBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
  });

  if (copyBtn) copyBtn.addEventListener('click', () => {
    const restore = copyBtn.textContent;
    const done = () => { copyBtn.textContent = tr('v.book.copied'); setTimeout(() => { copyBtn.textContent = restore; }, 1800); };
    if (navigator.clipboard && lastText) navigator.clipboard.writeText(lastText).then(done).catch(done);
    else done();
  });
}

/* ---- lottie steam over the hero food ---------------------------------- */
function setupLottie() {
  const el = document.getElementById('hero-steam');
  if (!el) return;
  try {
    lottie.loadAnimation({ container: el, renderer: 'svg', loop: true, autoplay: true, path: '/lottie/steam.json' });
  } catch (e) { /* steam is a garnish; never let it break the page */ }
}

/* ---- loading screen — steam rises while the house wakes --------------- */
function setupLoader() {
  const loader = document.getElementById('loader');
  if (!loader) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const steam = document.getElementById('loader-steam');
  if (steam && !reduce) {
    try { lottie.loadAnimation({ container: steam, renderer: 'svg', loop: true, autoplay: true, path: '/lottie/steam.json' }); } catch (e) { /* ignore */ }
  }
  const hide = () => { loader.classList.add('loaded'); setTimeout(() => { loader.style.display = 'none'; }, 520); };
  const start = (performance && performance.now) ? performance.now() : Date.now();
  const finish = () => {
    const now = (performance && performance.now) ? performance.now() : Date.now();
    setTimeout(hide, Math.max(0, 200 - (now - start)));   // brief brand beat, then reveal fast (~<0.5s)
  };
  if (document.readyState === 'complete') finish();
  else window.addEventListener('load', finish, { once: true });
}

/* ---- custom cursor — a living gilt ember that follows the pointer ------ */
function setupCursor() {
  const cur = document.getElementById('cursor');
  if (!cur || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  try { lottie.loadAnimation({ container: cur, renderer: 'svg', loop: true, autoplay: true, path: '/lottie/cursor.json' }); } catch (e) { /* ignore */ }
  const xTo = gsap.quickTo(cur, 'x', { duration: 0.35, ease: 'power3' });
  const yTo = gsap.quickTo(cur, 'y', { duration: 0.35, ease: 'power3' });
  let shown = false;
  window.addEventListener('pointermove', (e) => {
    xTo(e.clientX); yTo(e.clientY);
    if (!shown) { shown = true; cur.classList.add('on'); }
  }, { passive: true });
  // the ember swells a little over anything interactive
  document.querySelectorAll('a, button, .dish, .gift, .house-card').forEach((el) => {
    el.addEventListener('pointerenter', () => gsap.to(cur, { scale: 1.7, duration: 0.3, overwrite: 'auto' }));
    el.addEventListener('pointerleave', () => gsap.to(cur, { scale: 1, duration: 0.3, overwrite: 'auto' }));
  });
}

/* ---- the cursor-following dish image on the menu ----------------------
 * Hovering a menu row brings up that dish and tracks the pointer with an
 * eased lag. Image-led, so the menu is interactive without a word of copy. */
function setupHoverImage() {
  const box = document.getElementById('hover-img');
  const rows = [...document.querySelectorAll('.menu-row[data-img]')];
  if (!box || !rows.length || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  const xTo = gsap.quickTo(box, 'x', { duration: 0.5, ease: 'power3' });
  const yTo = gsap.quickTo(box, 'y', { duration: 0.5, ease: 'power3' });
  window.addEventListener('pointermove', (e) => {
    xTo(e.clientX + 26); yTo(e.clientY - 90);
  }, { passive: true });

  rows.forEach((row) => {
    row.addEventListener('pointerenter', () => {
      const name = row.dataset.img;
      box.replaceChildren();
      const mark = document.createElement('span');
      mark.className = 'mark';
      mark.textContent = row.dataset.mark || '';
      box.appendChild(mark);
      // use the photo if one exists for this dish; otherwise the mark stands in
      (function tryExt(k) {
        if (k >= EXTS.length) return;
        const probe = new Image();
        probe.onload = () => box.insertBefore(probe, box.firstChild);
        probe.onerror = () => tryExt(k + 1);
        probe.src = `/images/${name}.${EXTS[k]}`;
      })(0);
      gsap.to(box, { autoAlpha: 1, scale: 1, duration: 0.35, ease: 'power3.out', overwrite: 'auto' });
    });
    row.addEventListener('pointerleave', () => {
      gsap.to(box, { autoAlpha: 0, scale: 0.94, duration: 0.3, ease: 'power2.in', overwrite: 'auto' });
    });
  });
}

/* ---- wait for real layout before measuring ----------------------------
 * The strips build before the stylesheet's <link> has applied, so --col is
 * still unresolved; the vw-sized tiles measure 0, the width reduce() sums to
 * 0, the early return bails, and the duplicate set that seams the loop is
 * never created (the strip shows one set, the wrap-around jumps). This polls
 * across a few animation frames until `el` actually has width, then runs cb.
 * It gives up after `tries` frames and runs cb anyway — cb's own zero-width
 * guard then bails cleanly — so a genuinely empty element can't spin forever.
 * Returns a canceller for teardown / rebuilds. */
function whenMeasurable(el, cb, tries = 30) {
  let id = 0;
  const tick = (n) => {
    if (!el || el.getBoundingClientRect().width > 0 || n <= 0) { cb(); return; }
    id = requestAnimationFrame(() => tick(n - 1));
  };
  tick(tries);
  return () => cancelAnimationFrame(id);
}

/* ---- the counter-drift band — a second strip running the other way ----
 * Layered movement: the hero drifts left, this drifts right, so the page
 * never reads as one conveyor belt. */
function startBands() {
  const stops = [];
  document.querySelectorAll('.band .strip').forEach((strip) => {
    if (!strip.children.length) return;
    const originals = [...strip.children];
    // measure a real tile, not the flex strip (which spans the viewport regardless)
    const cancel = whenMeasurable(strip.firstElementChild, () => {
      const setWidth = originals.reduce((s, t) => s + t.getBoundingClientRect().width, 0);
      if (!setWidth) return;
      originals.forEach((t) => {
        const c = t.cloneNode(true);
        c.setAttribute('aria-hidden', 'true');
        strip.appendChild(c);
      });
      // start shifted left by one set, then travel right — the opposite direction
      gsap.set(strip, { x: -setWidth });
      const tw = gsap.to(strip, { x: 0, duration: setWidth / 34, ease: 'none', repeat: -1 });
      stops.push(() => tw.kill());
    });
    stops.push(cancel);   // cancels a still-pending poll if we tear down early
  });
  return () => stops.forEach((fn) => fn());
}

/* ---- the craft sequence — the making plays out as you scroll ----------
 * The frames cross-fade under a scrubbed ScrollTrigger, so the visitor's own
 * scrolling drives the process rather than watching a loop. */
function setupSequence() {
  const seq = document.querySelector('.seq');
  if (!seq) return;
  const frames = [...seq.querySelectorAll('.seq-frame')];
  const bar = seq.querySelector('.seq-progress');
  if (frames.length < 2) return;

  const tl = gsap.timeline({
    scrollTrigger: { trigger: seq, start: 'top 80%', end: 'bottom 30%', scrub: 0.8 },
  });
  frames.forEach((f, i) => {
    if (i === 0) return;
    tl.to(frames[i - 1], { autoAlpha: 0, duration: 1 }, i - 1)
      .to(f, { autoAlpha: 1, duration: 1 }, i - 1);
  });
  if (bar) {
    gsap.to(bar, {
      width: '100%', ease: 'none',
      scrollTrigger: { trigger: seq, start: 'top 80%', end: 'bottom 30%', scrub: 0.8 },
    });
  }
}

/* ---- the numbers count up as they arrive ------------------------------ */
function setupCounters() {
  document.querySelectorAll('[data-count]').forEach((el) => {
    const target = parseFloat(el.dataset.count);
    const obj = { v: 0 };
    gsap.to(obj, {
      v: target, duration: 1.8, ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      onUpdate: () => { el.textContent = Math.round(obj.v).toString(); },
    });
  });
}

/* ---- extra lottie steam drifting over the dark sections --------------- */
function setupSteamAccents() {
  document.querySelectorAll('.steam-accent').forEach((el, i) => {
    try {
      const anim = lottie.loadAnimation({
        container: el, renderer: 'svg', loop: true, autoplay: true, path: '/lottie/steam.json',
      });
      anim.setSpeed(0.55 + i * 0.12);   // each wisp on its own clock
    } catch (e) { /* a garnish — never break the page */ }
  });
}

/* ---- the full motion layer (motion-allowed only) ---------------------- */
function setupMotion() {
  // weighted smooth scroll, driven by the single gsap ticker
  const lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  const raf = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);
  // smooth-scroll to in-page anchors
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      const target = id.length > 1 && document.querySelector(id);
      if (target) { e.preventDefault(); lenis.scrollTo(target, { offset: -70 }); }
    });
  });

  // the wordmark resolves character by character over the mosaic
  const heroHan = document.querySelector('.mosaic-mark .han');
  if (heroHan) {
    const split = new SplitText(heroHan, { type: 'chars' });
    gsap.from(split.chars, { yPercent: 120, autoAlpha: 0, duration: 1.15, ease: 'expo.out', stagger: 0.14, delay: 0.15 });
  }
  gsap.from('.mosaic-mark .sub', { autoAlpha: 0, y: 14, duration: 1, delay: 0.75 });
  gsap.from('.mosaic-cta .btn', { autoAlpha: 0, y: 20, duration: .9, stagger: .1, delay: .9, ease: 'power3.out' });

  // the wall fades up as one (a per-tile stagger would fight the drift)
  gsap.from('.strip', { autoAlpha: 0, duration: 1.4, ease: 'power2.out' });
  gsap.to('.mosaic-mark', {
    yPercent: -18, autoAlpha: 0, ease: 'none',
    scrollTrigger: { trigger: '#home', start: 'top top', end: 'bottom top', scrub: true },
  });
  const stopStrip = startFilmstrip();
  const stopBands = startBands();
  setupHoverImage();
  setupSequence();
  setupCounters();
  setupSteamAccents();

  // everything else settles into place on arrival, in staggered groups
  ScrollTrigger.batch('.reveal', {
    start: 'top 88%',
    onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, overwrite: true }),
  });
  // reveal anything already above the fold on load
  ScrollTrigger.refresh();

  // Deep links (e.g. /visit.html#reserve) arrive via a native hash-jump that the
  // batch above doesn't register as a scroll-enter, leaving the target section
  // stuck at autoAlpha:0. Reveal any .reveal that's on screen, and again after the
  // hash target is scrolled into place.
  const revealInView = () => document.querySelectorAll('.reveal').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.98 && r.bottom > 0) gsap.set(el, { autoAlpha: 1, y: 0 });
  });
  // A deep-linked section (#faq, #reserve …) is always shown in full — the smooth
  // scroll to it can outrun the in-view check above, so reveal its own .reveal
  // descendants outright, on load and on every hashchange.
  const revealSection = (id) => {
    const t = id && document.getElementById(id);
    if (!t) return;
    if (t.classList.contains('reveal')) gsap.set(t, { autoAlpha: 1, y: 0 });
    t.querySelectorAll('.reveal').forEach((el) => gsap.set(el, { autoAlpha: 1, y: 0 }));
  };
  revealInView();
  if (location.hash.length > 1) {
    revealSection(location.hash.slice(1));
    const target = document.getElementById(location.hash.slice(1));
    if (target) requestAnimationFrame(() => { target.scrollIntoView(); revealInView(); });
  }
  window.addEventListener('hashchange', () => revealSection(location.hash.slice(1)));

  return () => { stopStrip(); stopBands(); gsap.ticker.remove(raf); lenis.destroy(); };
}

/* ---- the home filmstrip — one continuous, effortless drift ------------
 * Not a stepping carousel: the track never stops and never jumps. The tiles
 * are duplicated once, then the whole track glides left at a CONSTANT speed
 * (ease 'none'); when it has travelled exactly the width of the original set
 * the tween repeats, and because the duplicate set is sitting in precisely
 * that position the reset is invisible. Constant velocity is what makes it
 * read as effortless rather than mechanical.
 * ------------------------------------------------------------------------ */
function startFilmstrip() {
  const strip = document.getElementById('strip');
  if (!strip || !strip.children.length) return () => {};
  const SPEED = 46;                       // px per second — slow and unhurried

  let tween = null;
  let cancelPoll = null;
  const build = () => {
    if (cancelPoll) { cancelPoll(); cancelPoll = null; }
    if (tween) { tween.kill(); tween = null; }
    strip.querySelectorAll('[data-clone]').forEach((n) => n.remove());
    gsap.set(strip, { x: 0 });

    // build() can run before the <link> stylesheet resolves --col, leaving the
    // vw-sized tiles at width 0; wait for real layout, then measure and clone.
    cancelPoll = whenMeasurable(strip.firstElementChild, () => {
      cancelPoll = null;
      const originals = [...strip.children];
      const setWidth = originals.reduce((sum, t) => sum + t.getBoundingClientRect().width, 0);
      if (!setWidth) return;

      // one duplicate set, so the wrap-around lands on identical pixels
      originals.forEach((t) => {
        const c = t.cloneNode(true);
        c.setAttribute('data-clone', '');
        c.setAttribute('aria-hidden', 'true');
        strip.appendChild(c);
        const v = c.querySelector('video');
        if (v) { v.muted = true; const p = v.play(); if (p) p.catch(() => {}); }
      });

      tween = gsap.to(strip, {
        x: -setWidth,
        duration: setWidth / SPEED,
        ease: 'none',
        repeat: -1,
      });
    });
  };

  build();
  // the tile widths are vw-based, so re-measure after a resize settles
  let rt;
  const onResize = () => { clearTimeout(rt); rt = setTimeout(build, 250); };
  window.addEventListener('resize', onResize, { passive: true });

  return () => {
    window.removeEventListener('resize', onResize);
    clearTimeout(rt);
    if (cancelPoll) { cancelPoll(); cancelPoll = null; }
    if (tween) tween.kill();
    strip.querySelectorAll('[data-clone]').forEach((n) => n.remove());
    gsap.set(strip, { x: 0 });
  };
}

export function initSite() {
  document.documentElement.classList.add('js-ready');
  // real scrollbar width → --sbw, so the 12-col float grid doesn't overflow its padded
  // container by the scrollbar width (which wraps Heritage/footer columns on Windows/Linux).
  const setSBW = () => document.documentElement.style.setProperty('--sbw',
    (window.innerWidth - document.documentElement.clientWidth) + 'px');
  setSBW();
  window.addEventListener('resize', setSBW, { passive: true });
  setupLoader();
  setupPlaque();
  setupPhotos();
  setupSeqPhotos();
  setupLanguage();
  setupMobileNav();
  setupHouses();
  setupChrome();
  setupReservation();

  const mm = gsap.matchMedia();
  mm.add(
    { motion: '(prefers-reduced-motion: no-preference)', reduced: '(prefers-reduced-motion: reduce)' },
    (ctx) => {
      if (ctx.conditions.reduced) { gsap.set('.reveal', { autoAlpha: 1, y: 0 }); return; }
      try { setupLottie(); setupCursor(); return setupMotion(); }
      catch (e) { gsap.set('.reveal', { autoAlpha: 1, y: 0 }); } // never leave content stuck hidden
    }
  );
}
