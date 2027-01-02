import './region.css';

const languages = {zh:'简体中文',en:'English',ja:'日本語',ko:'한국어',fr:'Français',de:'Deutsch',es:'Español',ru:'Русский'};
const noMatch = {
  en:'No matching country or region. Try another name.',
  zh:'未找到匹配的国家或地区，请换个名称。', ja:'該当する国・地域がありません。別の名前を入力してください。',
  ko:'일치하는 국가나 지역이 없습니다. 다른 이름을 입력하세요.',
  fr:'Aucun pays ou région trouvé. Essayez un autre nom.',
  de:'Kein Treffer. Bitte einen anderen Namen eingeben.',
  es:'Sin coincidencias. Prueba con otro nombre.',
  ru:'Ничего не найдено. Введите другое название.',
};
const prompts = {
  en:['Hello,','Select your country or region and your language to continue.','Country or region','Language','Apply'],
  zh:['您好，','请选择您所在的国家或地区及使用语言。','国家或地区','语言','确认'],
  ja:['こんにちは。','国・地域と言語を選択してください。','国・地域','言語','適用'],
  ko:['안녕하세요.','국가 또는 지역과 언어를 선택해 주세요.','국가 · 지역','언어','적용'],
  fr:['Bonjour,','Sélectionnez votre pays ou région et votre langue pour continuer.','Pays · Région','Langue','Appliquer'],
  de:['Hallo,','Bitte wählen Sie Ihr Land oder Ihre Region und Ihre Sprache.','Land · Region','Sprache','Übernehmen'],
  es:['Hola,','Selecciona tu país o región y tu idioma para continuar.','País · Región','Idioma','Aplicar'],
  ru:['Здравствуйте!','Выберите страну или регион и язык, чтобы продолжить.','Страна · Регион','Язык','Применить']
};
const regions = 'AW AF AO AI AX AL AD AE AR AM AS AQ TF AG AU AT AZ BI BE BJ BQ BF BD BG BH BS BA BL BY BZ BM BO BR BB BN BT BV BW CF CA CC CH CL CN CI CM CD CG CK CO KM CV CR CU CW CX KY CY CZ DE DJ DM DK DO DZ EC EG ER EH ES EE ET FI FJ FK FR FO FM GA GB GE GG GH GI GN GP GM GW GQ GR GD GL GT GF GU GY HK HM HN HR HT HU ID IM IN IO IE IR IQ IS IL IT JM JE JO JP KZ KE KG KH KI KN KR KW LA LB LR LY LC LI LK LS LT LU LV MO MF MA MC MD MG MV MX MH MK ML MT MM ME MN MP MZ MR MS MQ MU MW MY YT NA NC NE NF NG NI NU NL NO NP NR NZ OM PK PA PN PE PH PW PG PL PR KP PT PY PS PF QA RE RO RU RW SA SD SN SG GS SH SJ SB SL SV SM SO PM RS SS ST SR SK SI SE SZ SX SC SY TC TD TG TH TJ TK TM TL TO TT TN TR TV TW TZ UG UA UM UY US UZ VA VC VE VG VI VN VU WF WS YE ZA ZM ZW XK'.split(' ');
const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
const save = (key,val) => { try { localStorage.setItem(key,val); } catch {} };
const valid = l => Object.hasOwn(languages,l);
const browser = navigator.languages?.map(l=>l.split('-')[0]).find(valid) || 'en';
const pre = document.documentElement.dataset.prelang;
const initial = pre && pre !== 'en' && valid(pre) ? pre : valid(read('duyichu_lang')) ? read('duyichu_lang') : browser;
let country = read('duyichu_country');
const first = !regions.includes(country);
if (first) {
  try { country = new Intl.Locale(navigator.language).region; } catch {}
  if (!regions.includes(country)) country = 'CN';
}
const display = (code,lang) => {
  try { return new Intl.DisplayNames([lang],{type:'region'}).of(code); } catch { return code; }
};
export function regionLabel(lang) {
  const target = document.querySelector('.ft-region__cur');
  if (target) target.textContent = display(country,lang) + (lang === 'en' ? ', ' : ' · ') + languages[lang];
}
export function selectLanguage(lang) {
  if (!valid(lang)) return;
  save('duyichu_lang',lang);
  const segment = location.pathname.replace(/^\/(en|zh|ja|ko|fr|de|es|ru)(?=\/|$)/,'').replace(/^\/(index|experience-v4)(\.html)?$/,'/') || '/';
  const path = (lang==='en'?'':'/'+lang) + segment;
  if (path !== location.pathname || document.documentElement.lang.split('-')[0] !== lang) {
    window.dispatchEvent(new CustomEvent('duyichu:language-change', {detail:path}));
  }
  if (path !== location.pathname) location.assign(path + location.search + location.hash);
  else if (document.documentElement.lang.split('-')[0] !== lang) location.reload();
}
export function chooseRegion(start=initial) {
  if (document.querySelector('#dy-region')) return;
  const lang = valid(start) ? start : 'en';
  const dialog = document.createElement('dialog');
  dialog.id='dy-region'; dialog.lang=lang;
  dialog.setAttribute('aria-labelledby','dy-intro');
  dialog.setAttribute('data-lenis-prevent','');
  const [greet,intro,label,language,apply] = prompts[lang];
  dialog.innerHTML = `<form>
    <p>${greet}</p><p id="dy-intro">${intro}</p>
    <label for="dy-place">${label}</label>
    <div class="dy-area"><input id="dy-place" aria-describedby="dy-feedback" role="combobox" aria-controls="dy-places" aria-expanded="false" aria-autocomplete="list" autocomplete="off" spellcheck="false" required>
    <div id="dy-places" role="listbox" hidden></div></div><div id="dy-feedback" role="status"></div>
    <p id="dy-language">${language}</p>
    <div class="dy-languages" role="radiogroup" aria-labelledby="dy-language">${Object.entries(languages).map(([code,name])=>`<label lang="${code}"><input type="radio" name="locale" value="${code}" ${code===lang?'checked autofocus':''}><span></span>${name}</label>`).join('')}</div>
    <button type="submit">${apply}</button></form>`;
  document.body.append(dialog);
  const form=dialog.querySelector('form'), field=form.querySelector('#dy-place'), list=form.querySelector('#dy-places'), submit=form.querySelector('button');
  const names=new Intl.DisplayNames([lang],{type:'region'}), en=new Intl.DisplayNames(['en'],{type:'region'});
  const clean=s=>s.toLocaleLowerCase(lang).normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
  const entries=regions.map(code=>({code,name:names.of(code),english:en.of(code)})).sort((a,b)=>a.name.localeCompare(b.name,lang));
  let choice=entries.find(x=>x.code===country),active=-1,shown=[];
  field.value=choice.name;
  function closeList(){
    list.hidden=true; field.setAttribute('aria-expanded','false'); field.removeAttribute('aria-activedescendant');active=-1;
  }
  const feedback=form.querySelector('#dy-feedback');
  function reportMatch(missing){
    feedback.textContent=missing ? noMatch[lang] : '';
    field.setAttribute('aria-invalid',String(missing));
  }
  function pick(entry){reportMatch(false);choice=entry;field.value=entry.name;submit.disabled=false;closeList();}
  function show(query=''){
    shown=entries.filter(x=>[x.name,x.code,x.english].some(v=>clean(v).includes(query)));
    reportMatch(!shown.length);
    field.removeAttribute('aria-activedescendant');
    list.replaceChildren(); active=-1;
    for (const [i,x] of shown.entries()){
      const item=document.createElement('div'); item.setAttribute('role','option'); item.id='dy-place-'+i;
      item.setAttribute('aria-selected',String(choice===x));item.textContent=x.name;
      const abbr=document.createElement('small');abbr.textContent=x.code;item.append(abbr);
      item.addEventListener('click',()=>pick(x));list.append(item);
    }
    list.hidden=!shown.length;field.setAttribute('aria-expanded',String(!list.hidden));
  }
  field.addEventListener('click',()=>{field.select();show(choice ? '' : clean(field.value))});
  field.addEventListener('input',()=>{
    const q=clean(field.value);
    choice=entries.find(x=>[x.name,x.english,x.code].some(v=>clean(v)===q));
    submit.disabled=!choice;show(q);
  });
  field.addEventListener('keydown',event=>{
    if (event.key==='Tab') return closeList();
    if (event.key==='Enter' && active>=0){event.preventDefault();return pick(shown[active]);}
    if (!['ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();if(list.hidden)show(choice ? '' : clean(field.value));if(!shown.length)return;
    active=(active+(event.key==='ArrowUp'?-1:1)+shown.length)%shown.length;
    for (const [i,item] of [...list.children].entries()) item.setAttribute('aria-selected',String(i===active));
    const item=list.children[active]; field.setAttribute('aria-activedescendant',item.id);item.scrollIntoView({block:'nearest'});
  });
  // Keep native scrolling inside the modal without triggering the homepage scene controls.
  for (const type of ['wheel','touchstart','touchmove','touchend','touchcancel','keydown']) {
    dialog.addEventListener(type, event => event.stopPropagation(), { passive: true });
  }
  dialog.addEventListener('pointerdown',e=>{if(!e.target.closest('.dy-area'))closeList()});
  dialog.addEventListener('cancel',event=>{if(!list.hidden){event.preventDefault();closeList()}});
  dialog.addEventListener('close',()=>dialog.remove());
  form.addEventListener('submit',event=>{
    event.preventDefault(); if(!choice)return;
    country=choice.code;save('duyichu_country',country);
    const code=form.elements.locale.value;regionLabel(code);dialog.close();selectLanguage(code);
  });
  dialog.showModal();
  // Keep the keyboard closed until the visitor taps the country field.
  form.querySelector('input:checked').focus({preventScroll:true});
}
if (typeof document !== 'undefined') {
  if(first) chooseRegion();
  else if (pre==='en' && initial!=='en' && read('duyichu_lang')===initial) {
    location.replace('/'+initial+location.pathname+location.search+location.hash);
  }
}

// These labels are created after the static translations have been applied.
// Limit the English edits to site copy. Never format input values or guest notes.
function englishLabels() {
  if (document.documentElement.lang !== 'en') return;
  const set = (node, text) => {
    if (node && node.textContent !== text) node.textContent = text;
  };
  const watch = (node, format) => {
    if (!node) return;
    const render = () => format(node);
    new MutationObserver(render).observe(node, {childList:true, subtree:true});
    render();
  };
  set(document.querySelector('.ft-copy'), 'Copyright 1738 to ' + new Date().getFullYear() + ' 都一处 Duyichu. All rights reserved.');
  set(document.querySelector('.ft-news__ok'), 'Thank you. Our newsletter is not open yet. Please check back soon.');
  set(document.querySelector('.cs-hours [data-i18n="cs.hours"]'), 'Daily from 10 am to 9 pm, Beijing time.');
  const cookieLink = () => set(document.querySelector('.ck-more'), 'Cookie policy');
  cookieLink();
  document.querySelector('[data-ft-act="cookies"]')?.addEventListener('click', () => queueMicrotask(cookieLink));
  watch(document.querySelector('#hd-searchov-list'), list => {
    for (const item of list.querySelectorAll('.hd-ans__v, .hd-sr__s')) {
      set(item, item.textContent.replaceAll(' · ', ', '));
    }
  });
  watch(document.querySelector('#rc-details'), node => {
    const labels = ['Name 姓名','Phone or email 联系方式','Date 日期','Time 时间','Guests 人数','Seating 座位','Requests 备注'];
    const lines = node.textContent.split('\n');
    if (lines[0] !== '都一处 — Reservation Request / 预订申请') return;
    lines[0] = '都一处, Reservation request, 预订申请';
    for (let i=1; i<lines.length && i<=labels.length; i++) {
      lines[i] = lines[i].replace(/^[^:]+: /, labels[i-1] + ', ');
    }
    set(node, lines.join('\n'));
  });
  watch(document.querySelector('#sc-clock-meta'), node => {
    set(node,node.textContent.replace(/^(\d+) · (\d+) · (\d+) · /,'$1.$2.$3, '));
  });
  watch(document.querySelector('#solar-sr'), node => set(node,node.textContent.replace(' · ', ', ')));
  for (const node of document.querySelectorAll('.cin-hint,.cin-sr')) {
    watch(node, el => set(el, el.textContent.replaceAll(' · ', ', ').replace(/(\d+) \/ (\d+)/g,'$1 of $2')));
  }
}
if (typeof document !== 'undefined') {
  if (document.readyState === 'complete') englishLabels();
  else document.addEventListener('DOMContentLoaded', englishLabels, {once:true});
}
