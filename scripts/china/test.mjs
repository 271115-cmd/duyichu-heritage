// Smoke tests over an origin that also serves an unrelated parent site.
// npm install --no-save @sparticuz/chromium@143 playwright-core@1.57
import binary from '@sparticuz/chromium';
import {chromium} from 'playwright-core';
import {createServer} from 'node:http';
import {resolve,extname,sep} from 'node:path';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {parse} from 'node-html-parser';
import assert from 'node:assert/strict';
const base=process.argv[2]||'', dir=resolve(base?'dist-cn-path':'dist-cn');
const fail=new Set();
function file(path){
 if(!path.startsWith(base+'/'))return;
 const f=resolve(dir,path.slice(base.length+1)+(path.endsWith('/')?'index.html':''));
 if(f.startsWith(dir+sep)&&existsSync(f)&&statSync(f).isFile())return f;
}
const server=createServer((req,res)=>{
 const f=file(new URL(req.url,'http://localhost').pathname);
 if(!f){res.writeHead(404);return res.end()}
 const type={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.wasm':'application/wasm','.svg':'image/svg+xml','.webp':'image/webp','.mp4':'video/mp4','.glb':'model/gltf-binary','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(f)];
 res.setHeader('Content-Type',type||'application/octet-stream'); res.end(readFileSync(f));
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const home=origin+base+'/';
const paths=[...readFileSync(dir+'/sitemap.xml','utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
assert.equal(new Set(paths).size,160);
for(const path of paths){
 const raw=readFileSync(file(path),'utf8');
 const doc=parse(raw);
 for(const n of doc.querySelectorAll('a[href],script[src],link[rel=stylesheet],img[src],source[data-src]')){
  const val=n.getAttribute('href')||n.getAttribute('src')||n.getAttribute('data-src');
  if(!val||val.startsWith('#'))continue;
  const u=new URL(val,origin+path);
  if(u.origin===origin&&!file(u.pathname))fail.add('Missing '+u.pathname);
  if(n.tagName!=='A'&&u.protocol.startsWith('http')&&u.origin!==origin)fail.add('External '+val);
 }
 if(/pages\.dev|reservations@duyichu|duyichu1738|<form id="reservation-form"/.test(raw))fail.add('stale '+path);
}
const b=await chromium.launch({args:binary.args.filter(s=>!s.includes('single-process')),executablePath:await binary.executablePath()});
try{
 const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'en-US',serviceWorkers:'block',reducedMotion:'reduce',userAgent:'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Mobile Safari/537.36 MicroMessenger/8.0'});
 await ctx.route('**/*',r=>{
  if(new URL(r.request().url()).origin===origin)return r.continue();
  fail.add('External runtime '+r.request().url());return r.abort()
 });
 const page=await ctx.newPage();page.setDefaultTimeout(5500);
 page.on('pageerror',e=>fail.add('JS '+e.message+' '+e.stack?.split('\n')[1]));
 page.on('response',r=>{if(r.status()>=400)fail.add('HTTP '+r.url())});
 const check=async(name,fn)=>{try{await fn();console.log('ok',name)}catch(e){console.error(name,e.message.slice(0,180));fail.add(name+' '+e.message.slice(0,180))}};
 for(const path of paths.filter(p=>!/^\/[a-z]{2}\//.test(p.slice(base.length))).concat([base+'/scene.html',base+'/account.html',base+'/bag.html'])){
  await check(path,async()=>{
   await page.goto(origin+path,{waitUntil:'domcontentloaded'});await page.waitForTimeout(120);
   if(path.endsWith('/scene.html'))return await page.waitForSelector('#sc-fallback:not([hidden])',{state:'attached'});
   assert.match(await page.locator('html').getAttribute('lang'),/^zh/);
   const bad=await page.evaluate(base=>[...document.links].filter(a=>a.origin===location.origin&&!a.pathname.startsWith(base+'/')).map(a=>a.pathname),base);
   if(bad.length)fail.add('prefix '+bad.join(',').slice(0,130));
   if(path.endsWith('/reserve.html')){
    assert.equal(await page.locator('main a[href^="tel:"]').count(),3);
    assert.equal(await page.locator('form').count(),0);
    await page.screenshot({path:dir+'-booking.png'});
   }
   if(path===base+'/')await page.screenshot({path:dir+'-home.png'});
  });
 }
 await check('language',async()=>{
  await page.goto(home+'menu.html#menu');
  await page.evaluate(()=>document.querySelector('.lang-menu [data-lang=en]').click());
  await page.waitForURL(home+'en/menu.html#menu');
  await page.waitForSelector('.lang-menu',{state:'attached'});
  assert.equal(await page.locator('html').getAttribute('lang'),'en');
 });
 await check('Chinese search',async()=>{
  await page.goto(home);
  await page.evaluate(()=>document.querySelector('.hd-search').click());
  await page.fill('input[type=search]','烧麦');
  await page.waitForSelector('.hd-sr[href]',{state:'attached'});
  const result=await page.locator('.hd-sr[href]').first().getAttribute('href');assert.ok(file(new URL(result,home).pathname),result);
 });
 await ctx.close();
 const desktop=await b.newContext({viewport:{width:1320,height:820},locale:'zh-CN'});
 const d=await desktop.newPage();
 d.on('pageerror',e=>fail.add('desktop '+e.message));
 d.on('response',r=>{if(r.status()>=400)fail.add('HTTP '+r.url())});
 d.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(home))fail.add('outside site '+r.url())});
 await check('desktop motion',async()=>{
  await d.goto(home);await d.waitForTimeout(1500);
  assert.equal(await d.locator('.cookie-notice').count(),0);
  assert.equal(await d.locator('.nav-toggle__label').first().textContent(),'菜单');
  await d.screenshot({path:dir+'-motion.png'});
 });
 await check('offline phone directory',async()=>{
  await d.goto(home+'reserve.html');
  await d.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:6000});
  await desktop.setOffline(true);
  await d.goto(home+'visit.html');
  assert.equal(await d.locator('a[href^="tel:"]').count(),3);
  await desktop.setOffline(false);
 });
 await desktop.close();
 const phone=await b.newContext({viewport:{width:375,height:667},isMobile:true,hasTouch:true,locale:'zh-CN',userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 MicroMessenger/8.0'});
 const scene=await phone.newPage();
 scene.on('pageerror',e=>fail.add('scene '+e.message));
 scene.on('response',r=>{if(r.status()>=400)fail.add('HTTP '+r.url())});
 scene.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(home))fail.add('outside site '+r.url())});
 await check('3D storefront',async()=>{
  await scene.goto(home+'scene.html',{waitUntil:'domcontentloaded'});
  assert.equal(await scene.evaluate(()=>window.cnQuality),'standard');
  await scene.waitForFunction(()=>window.__sceneReady||window.__scError,null,{timeout:65000});
  assert.equal(await scene.evaluate(()=>window.__scError||window.__sceneReady),true);
  await scene.waitForSelector('#sc-loader.done',{state:'attached',timeout:60000});
  await scene.waitForFunction(()=>typeof window.cnFrameVisible==='boolean',null,{timeout:60000});
  assert.equal(await scene.evaluate(()=>window.cnFrameVisible),true,'blank WebGL frame');
  await scene.screenshot({path:dir+'-scene.png',timeout:60000});
 });
}finally{await b.close();server.close()}
console.log('checked',paths.length,'pages. Issues:',fail.size,[...fail].slice(0,25));if(fail.size)process.exitCode=1;
