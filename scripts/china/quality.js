window.cnBase=__BASE__;
const network=navigator.connection||{};
const lite=network.saveData||/2g/.test(network.effectiveType)||matchMedia('(prefers-reduced-motion: reduce)').matches||(navigator.deviceMemory||8)<=2;
window.cnQuality=lite?'still':(matchMedia('(pointer: coarse)').matches||/MicroMessenger/i.test(navigator.userAgent)||(navigator.deviceMemory||8)<=4?'standard':'high');
document.documentElement.dataset.quality=window.cnQuality;
if ('serviceWorker' in navigator) addEventListener('load',()=>navigator.serviceWorker.register(window.cnBase+'/sw.js',{scope:window.cnBase+'/'}).catch(()=>{}));
if(location.pathname.endsWith('/scene.html')){
 const lang=new URLSearchParams(location.search).get('lang');
 if(['en','fr','ja','ko','es','de','ru'].includes(lang))addEventListener('DOMContentLoaded',()=>{
  document.querySelector('.sc-home').href=window.cnBase+'/'+lang+'/tour.html';
 });
}
