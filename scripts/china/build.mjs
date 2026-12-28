// Run from repository root. International sources and dist remain untouched.
import {cpSync, readFileSync as read, writeFileSync as write, mkdtempSync, mkdirSync, rmSync, readdirSync, existsSync, renameSync} from 'node:fs';
import {execFileSync as run} from 'node:child_process';
import {resolve, join} from 'node:path';
import {parse} from 'node-html-parser';
import {createHash} from 'node:crypto';
import {stores, branchList, notice} from './content.mjs';
const root=process.cwd(), dir=mkdtempSync(resolve('.cn-stage-')), out=join(dir,'dist');
const origin=new URL(process.env.CN_URL||'https://preview.invalid/');
if(origin.protocol!=='https:' || origin.search || origin.hash || origin.username || origin.password || !/^[/a-z0-9_-]+$/i.test(origin.pathname)) throw Error('Expected an HTTPS URL and simple path');
const base=origin.pathname.replace(/\/+$/,'');
const site=origin.origin+base, production=process.env.CN_RELEASE==='yes';
const icp=process.env.CN_ICP||'', police=process.env.CN_POLICE||'';
if(icp&&!/^[\u4e00-\u9fff]ICP备\d+号-\d+$/.test(icp))throw Error('Check ICP website number');
if(police&&!/^\d{14}$/.test(police))throw Error('Check police record');
if(production && (!icp||origin.hostname.endsWith('.invalid')||origin.hostname.endsWith('pages.dev')||process.env.CN_APPROVED!=='yes')) throw Error('Need approved host, content and filing before release');
const langs=['zh','en','ja','ko','fr','de','es','ru'];
const get=p=>read(p,'utf8');
const edit=(file,changes)=>{
 const target=join(dir,file);
 let src=get(target);
 for(const [a,b] of changes){
  const next=src.replace(a,b);
  if(next===src)throw Error('Source changed: '+file+' '+a);
  src=next;
 }
 write(target,src);
};
const local=(path)=>resolve(root,'node_modules/.bin',path);
try {
 for(const file of readdirSync(root).filter(f=>f.endsWith('.html')||['src','public','scripts','package.json','vite.config.js'].includes(f)))cpSync(file,join(dir,file),{recursive:true});
 cpSync('scripts/china/client.js',join(dir,'src/site/china.js'));
 // Transform only this isolated build. Keep all account and checkout code out of the public app.
 edit('src/site/site.js',[
 [/^/, "import {localLink, initChina, changeLanguage, quality} from './china.js';\n"],
 ["applyLang(b.dataset.lang); close();","changeLanguage(b.dataset.lang); close();"],
 ["if (pre && pre !== 'en'","if (pre"],
 ["document.documentElement.lang = lang;","document.documentElement.lang = lang==='zh'?'zh-CN':lang;"],
 [/function _sLocalizeUrl\(u\) \{[\s\S]*?\n\}/,"function _sLocalizeUrl(u) { return localLink(_sCleanUrl(u)) }"],
 [/^    hours: +\{ k: zh.*$/m,"    hours: {k:zh?'营业时间':'Opening hours', v:zh?'请致电门店确认':'Check with the branch', cta:zh?'联系门店':'Call', href:'/reserve.html'},"],
 [/^.*lz:'营业时间'.*$/m,""],
 ["location.href = d.h;","location.href = localLink(d.h);"],
 [/function _sUrlLang\(\).*?\n/,"function _sUrlLang(){return document.documentElement.dataset.prelang || 'zh'}\n"],
 ["location.origin + '/pagefind/pagefind.js'","location.origin + "+JSON.stringify(base+'/pagefind/pagefind.js')],
 ["function setupPlaqueHero(img) {","function setupPlaqueHero(img) {\n  if (quality==='still') return;"],
 ["setupLoader();","setupLoader(); initChina();"],
 [/^function buildFooter\(\) \{[\s\S]*?^function reopenCookies/m,"function buildFooter() {}\nfunction reopenCookies"],
 [/^\s*row\('mailto:'.*$/m,""],
 [/^.*lz:'账户'.*$/m,""],
 ["end.append(acct, save);","end.append(save);"],
 ["setupReservation();","/* Phone-only booking. */"],
 ["mountCart();","/* Catalogue only. */"],
 ["applyLang(l.code); close();","changeLanguage(l.code); close();"],
 [/setupCookies\(\);/g,"/* No tracking integrations. */"],
 ["if (end && !document.getElementById('cart-btn')","if (false && end && !document.getElementById('cart-btn')"],
 ["const start = (performance && performance.now)","setTimeout(hide, 1200);\n  const start = (performance && performance.now)"],
 ]);
 edit('src/site/plaque3d.js',[
 ["Math.min(2, window.devicePixelRatio","Math.min(window.cnQuality==='standard'?1:2, window.devicePixelRatio"],
 ["composer.addPass(bloomPass);","composer.addPass(bloomPass); bloomPass.enabled=window.cnQuality!=='standard';"],
 ["const draw = (now) => {","let lastFrame=-100;\n  const draw = (now) => {\n    if(document.hidden || (window.cnQuality==='standard' && now-lastFrame<32)){requestAnimationFrame(draw);return} lastFrame=now;"]
 ]);
 edit('src/scene.js',[
 ["(c.getContext('webgl2') || c.getContext('webgl'))","c.getContext('webgl2')"],
 ["if (!canvas || !webglOK())","if (window.cnQuality==='still' || !canvas || !webglOK())"],
 ["coarse ? 1.5 : 2","window.cnQuality==='standard'?1:(coarse ? 1.5 : 2)"],
 ["function frame(now) {","function frame(now) {\n    if(window.cnQuality==='standard' && now-lastNow<32){raf=requestAnimationFrame(frame);return}"],
 ["function refreshEnv() {","function refreshEnv() { if(window.cnQuality==='standard')return;"],
 ["  function frame(now) {",`  let direct=window.cnQuality==='standard', checked=false;
  function visibleFrame(){
    const preview=document.createElement('canvas');
    preview.width=24;preview.height=24;
    const ctx=preview.getContext('2d');
    if(!ctx)return true;
    ctx.drawImage(canvas,0,0,24,24);
    const pixels=ctx.getImageData(0,0,24,24).data;
    let light=0;
    for(let i=0;i<pixels.length;i+=4)if(Math.max(pixels[i],pixels[i+1],pixels[i+2])>24)light++;
    return light>14;
  }
  function drawExterior(){
    if(!direct)composer.render();
    if(!checked && window.__sceneReady && !direct && !visibleFrame())direct=true;
    if(direct){
      scene.environment=null;
      hemi.intensity=Math.max(hemi.intensity,2.4);
      renderer.toneMappingExposure=Math.max(renderer.toneMappingExposure,0.85);
      renderer.render(scene,camera);
    }
    if(!checked && window.__sceneReady){
      checked=true;
      window.cnFrameVisible=visibleFrame();
      if(!window.cnFrameVisible){showFallback();return false}
    }
    return true;
  }
  function frame(now) {`],
 ["    composer.render();\n    raf =", "    if(!drawExterior())return;\n    raf ="],
 ["renderer.shadowMap.enabled = true;","renderer.shadowMap.enabled = window.cnQuality!=='standard';"]
 ]);
 edit('src/shaomai3d.js',[
 ['if (!webglOK)',"if (window.cnQuality==='still' || !webglOK)"],
 ['Math.min(2, window.devicePixelRatio',"Math.min(window.cnQuality==='standard'?1:2, window.devicePixelRatio"]
 ]);
 edit('src/shop/product.js',[["info.append(add);","add.remove();"]]);
 // Drop unconfigured endpoints even if someone opens an old deep link.
 for(const f of ['account','bag'])write(join(dir,f+'.html'),get('reserve.html'));
 edit('src/shop/account.js',[[/^[\s\S]+$/,"export function mountAccount(){}"]]);
 // Use the group's published directory as staging data. Branch verification is required for release.
 const replacements=[

 [/\b36,? Qianmen/gi,'38 Qianmen'],
 [/6301[- ]?2841/g,'67021671'],[/前门大街\\? ?36 ?号/g,'前门大街 38 号'],[/36(?= (?:Qianmen|QIANMEN|前门))/g,'38'],
 [/永定门内东街中里 ?15 ?号/g,stores[1].address],[/蒲芳路 ?1-6 ?号/g,stores[2].address],
 [/电话 · 邮件 · 客服/g,'电话 · 门店'],[/Call · email · service/g,'Call a branch'],[/reservations@duyichu\.com/g,''],[/duyichu1738/gi,'']
 ];
 const clean=s=>replacements.reduce((v,[a,b])=>v.replace(a,b),s);
 for(const f of ['src/i18n.js','src/site/site.js','src/locations.js',...readdirSync(dir).filter(f=>f.endsWith('.html'))])write(join(dir,f),clean(get(join(dir,f))));
 const exec=(bin,args)=>run(bin,args,{cwd:dir,stdio:'inherit',env:{...process.env,SITE_URL:site}});
 exec(local('vite'),['build','--base',base+'/']);
 exec(process.execPath,['scripts/prerender-i18n.mjs']);
 const files=readdirSync(join(out,'zh')).filter(f=>f.endsWith('.html'));
 const route=(lang,f)=>base+'/'+(lang==='zh'?'':lang+'/')+(f==='index.html'?'':f);
 const entries=[];
 const version=createHash('sha256');
 const config=get('scripts/china/quality.js').replace('__BASE__',JSON.stringify(base));
 write(join(out,'cn.js'),config);
 version.update(config).update(get('scripts/china/cn.css'));
 const filing=(icp?'<a href="https://beian.miit.gov.cn/">'+icp+'</a>':'')+(police?'<a href="https://beian.mps.gov.cn/#/query/webSearch?code='+police+'">公安备案 '+police+'</a>':'');
 function render(html,lang,f){
  const cn=lang==='zh', doc=parse(html), head=doc.querySelector('head');
  const home=route(lang,'index.html'), url=origin.origin+route(lang,f);
  const utility=['account.html','bag.html','product.html','wishlist.html'].includes(f);
  for(const el of doc.querySelectorAll('link[rel=canonical], link[hreflang], meta[property="og:url"], meta[name=robots], script[type="application/ld+json"], link[as=fetch], [href^="mailto:"], [data-i18n="v.book.response"], .vi-when, [data-i18n="loc.2.desc"], [data-i18n="loc.3.desc"]'))el.remove();
  const alt=langs.map(l=>'<link rel="alternate" hreflang="'+l+'" href="'+origin.origin+route(l,f)+'">').join('');
  head.insertAdjacentHTML('beforeend','<link rel="canonical" href="'+url+'">'+alt+'<link rel="alternate" hreflang="x-default" href="'+origin.origin+route('zh',f)+'"><meta property="og:url" content="'+url+'"><script src="'+base+'/cn.js"></script><link rel="stylesheet" href="'+base+'/cn.css">'+(!production||utility?'<meta name="robots" content="noindex,nofollow">':''));
  for(const el of doc.querySelectorAll('.facts [data-i18n="ct.hours"]'))el.parentNode.remove();
  if(cn){
   for(const el of doc.querySelectorAll('.house-card__metro'))el.textContent='地铁前门站 · 2 号线、8 号线';
   for(const el of doc.querySelectorAll('h2'))if(el.text.trim()==='Recognized by the nation')el.textContent='中华老字号与非遗技艺';
   for(const el of doc.querySelectorAll('[data-i18n="nav.reserve"],[data-i18n="v.cta"]')){el.removeAttribute('data-i18n');el.textContent='电话订位'}
  }
  for(const el of doc.querySelectorAll('a[href]')){
   let link=el.getAttribute('href');
   if(!link.startsWith('/')||link.startsWith('//'))continue;
   if(base && link.startsWith(base+'/'))link=link.slice(base.length);
   link=link.replace(/^\/(zh|en|ja|ko|ru|fr|de|es)\//,'/');
   if(link==='/scene.html')el.setAttribute('href',base+link+'?lang='+lang);
   else if(link==='/'||link.includes('.html'))el.setAttribute('href',home+link.slice(1).replace(/^(experience-v4|index)\.html/,''));
  }
  for(const el of doc.querySelectorAll('[data-src]')){
   const path=el.getAttribute('data-src');
   if(/^\/(video|images|shop)\//.test(path))el.setAttribute('data-src',base+path);
  }
  const content=notice(f,cn);
  if(lang==='zh')doc.querySelector('body').setAttribute('data-cn','1');
  if(content || ['reserve.html','account.html','bag.html'].includes(f)){
   doc.querySelector('main').innerHTML='<section class="cn-info">'+(content||branchList(cn))+'</section>';
   const title=doc.querySelector('main h1').textContent+' · 都一处';
   doc.querySelector('title').textContent=title;
   doc.querySelector('body').removeAttribute('data-title-key');
   for(const e of doc.querySelectorAll('meta[name=description],meta[property="og:title"],meta[property="og:description"]'))e.remove();
  }
  const footer=doc.querySelector('footer');
  if(footer)footer.replaceWith('<footer class="footer cn-foot"><a href="'+home+'menu.html">'+(cn?'菜单':'Menu')+'</a><a href="'+home+'reserve.html">'+(cn?'门店与电话':'Contact')+'</a><a href="'+home+'privacy.html">'+(cn?'隐私说明':'Privacy')+'</a><a href="'+home+'legal-notice.html">'+(cn?'网站信息':'Legal')+'</a>'+filing+'</footer>');
  if(!utility)entries.push('<url><loc>'+url+'</loc>'+alt.replaceAll('<link ','<xhtml:link ').replaceAll('">','"/>')+'</url>');
  return doc.toString().replaceAll('https://duyichu-v3.pages.dev',site);
 }
 mkdirSync(join(out,'en'),{recursive:true});
 for(const f of files){
  for(const lang of ['en',...langs.filter(l=>l!=='en')]){
   const source=join(out,lang==='en'?'':lang,f);
   const result=render(get(source),lang,f);
   write(join(out,lang,f),result);
   if(lang==='zh')write(join(out,f),result);
   version.update(result);
  }
 }
 for(const f of ['_headers','_redirects','experience-v4.html','wechat-qr.svg'])rmSync(join(out,f),{force:true});
 for(const f of readdirSync(join(out,'assets')).filter(f=>f.endsWith('.js'))){
  const path=join(out,'assets',f);
  const code=get(path).replace(/(["'\x60])\/(?=(?:models|images|draco|lottie|env|shop|video|assets|heritage|textures|interior)\/|(?:duyichu-[\w-]+\.glb|shaomai\.stl|diorama-fallback\.jpg))/g,'$1'+base+'/');
  write(path,code);version.update(code);
 }
 const scene=join(out,'scene.html');
 const sceneHTML=get(scene).replace('<html lang="en">','<html lang="zh-CN">')
  .replace('</head>','<style>@media(max-width:720px){.hint{display:none}.sc-title{top:8vh}.sc-clock{display:none}.sc-solar{background:rgba(0,0,0,.48);border-radius:50%}.cap,.sc-title{text-shadow:0 1px 6px #000}.sc-home{bottom:2.4rem}}</style></head>')
  .replaceAll('zh-Hant','zh-Hans').replace(/[門臉臺燈]/g,c=>({門:'门',臉:'脸',臺:'台',燈:'灯'})[c])
  .replace('a short film is playing','短片播放中 · Film playing').replace('press <kbd>Enter</kbd> to step inside','按回车键入内 · Enter')
  .replace(/<link rel="preload"[^>]+as="fetch"[^>]*>/g,'').replace('<head>','<head><script src="'+base+'/cn.js"></script>').replace('href="/"','href="'+base+'/"').replace('A lantern-lit miniature of the historic Duyichu storefront at Qianmen — founded 1738. Enable a modern browser to step inside the scene.','前门店三维模型预览 · Qianmen storefront');
 write(scene,sceneHTML);version.update(sceneHTML);
 cpSync('scripts/china/cn.css',join(out,'cn.css'));
 const manifest=JSON.parse(get(join(out,'manifest.webmanifest')));
 Object.assign(manifest,{name:'都一处',lang:'zh-CN',description:'都一处烧麦馆 · 菜单、技艺与门店',start_url:base+'/',scope:base+'/'});
 manifest.icons.forEach(icon=>icon.src=base+icon.src);
 delete manifest.shortcuts;
 write(join(out,'manifest.webmanifest'),JSON.stringify(manifest));
 write(join(out,'sitemap.xml'),'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'+entries.join('\n')+'</urlset>');
 write(join(out,'robots.txt'),production?'User-agent: *\nAllow: /\nSitemap: '+site+'/sitemap.xml\n':'User-agent: *\nDisallow: /\n');
 for(const name of ['404.html','offline.html'])write(join(out,name),'<meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>都一处</title><p>页面暂时无法打开，请稍后重试。</p><a href="'+base+'/">返回首页</a>'+branchList(true));
 write(join(out,'sw.js'),get('scripts/china/sw.js').replace('__VERSION__',version.digest('hex').slice(0,16)));
 exec(local('pagefind'),['--site','dist']);
 const dest=resolve(base ? 'dist-cn-path' : 'dist-cn');
 if(existsSync(dest)&&!existsSync(join(dest,'cn.js')))throw Error('Unexpected dist-cn contents');
 rmSync(dest,{recursive:true,force:true});renameSync(out,dest);
 console.log('Built',entries.length,'URLs for',site);
} finally {rmSync(dir,{recursive:true,force:true})}
