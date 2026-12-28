export const quality=window.cnQuality;
const prefix=window.cnBase;
const language=()=>document.documentElement.dataset.prelang||'zh';
function trim(path){
 if(prefix && path.startsWith(prefix+'/')) path=path.slice(prefix.length);
 return path.replace(/^\/(?:zh-cn|zh|en|ja|ko|ru|es|fr|de)\//,'/');
}
export function localLink(value,lang=language()){
 if(!value||value.startsWith('#'))return value;
 const url=new URL(value,location.href);
 if(url.origin!==location.origin)return value;
 let path=trim(url.pathname);
 if(path==='/scene.html')return prefix+path+'?lang='+lang;
 if(path==='/index.html'||path==='/experience-v4.html')path='/';
 if(path!=='/'&&!path.endsWith('.html'))return value;
 return prefix+(lang==='zh'?'':'/'+lang)+path+url.search+url.hash;
}
export function changeLanguage(lang){location.assign(localLink(location.href,lang))}
export function initChina(){
 const fix=a=>{
  const old=a.getAttribute('href'), next=localLink(old);
  if(old!==next)a.setAttribute('href',next);
 };
 document.querySelectorAll('a[href]').forEach(fix);
 new MutationObserver(events=>{
  for(const e of events){
   if(e.type==='attributes')fix(e.target);
   for(const n of e.addedNodes)if(n.nodeType===1){
    if(n.matches('a[href]'))fix(n);
    n.querySelectorAll('a[href]').forEach(fix);
   }
  }
 }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['href']});
 document.querySelectorAll('[data-copy]').forEach(btn=>btn.onclick=async()=>{
  try{await navigator.clipboard.writeText(btn.dataset.copy);btn.textContent=language()==='zh'?'已复制':'Copied'}
  catch{window.prompt('复制地址 / Copy address',btn.dataset.copy)}
 });
 document.querySelectorAll('video').forEach(v=>{
  v.muted=true;v.playsInline=true;v.setAttribute('webkit-playsinline','');
  v.setAttribute('x5-playsinline','true');
  v.addEventListener('error',()=>{v.hidden=true},{once:true});
 });
}
