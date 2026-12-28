// Public listing at www.bianyifang.com. Reconfirm each entrance and line before release.
export const stores=[
 {id:'qianmen',name:'前门店',en:'Qianmen',address:'前门大街 38 号',phone:'010-67021671'},
 {id:'yongdingmen',name:'永定门店',en:'Yongdingmen',address:'永内东街中里 9-17 号',phone:'010-67057974'},
 {id:'fangzhuang',name:'方庄店',en:'Fangzhuang',address:'芳城园三区 15 号楼',phone:'010-67663975'}
];
export function branchList(cn){
 return '<h1>'+(cn?'电话订位':'Call a branch')+'</h1><p>'+(cn?'请选择门店致电咨询，订位以门店回复为准。':'Please call the branch directly. Only the restaurant can confirm a table.')+'</p>'+stores.map(s=>{
 const q=encodeURIComponent('北京 都一处烧麦馆 '+s.name+' '+s.address);
 return '<article id="'+s.id+'"><h2>'+s.name+' '+s.en+'</h2><a href="tel:+86'+s.phone.slice(1).replace('-','')+'">'+s.phone+'</a><p>北京市'+s.address+'</p><nav><button type="button" data-copy="北京市'+s.address+'">'+(cn?'复制地址':'Copy')+'</button><a href="https://uri.amap.com/search?keyword='+q+'&amp;src=duyichu">高德地图</a><a href="https://apis.map.qq.com/uri/v1/search?keyword='+q+'&amp;region=北京&amp;referer=duyichu">腾讯地图</a></nav></article>'
 }).join('')
}
export function notice(file,cn){
 const copy={
 'privacy.html':['隐私说明','本站提供菜单和到店信息。电话订位由门店接听，网页不收集订位表单。打开地图后，地图服务商将收到门店查询。浏览器可保存语言、最近搜索和收藏。','Privacy','Reservations are by telephone. No booking form is submitted. Opening a map sends the branch query to the map provider. Language, searches and favourites may be stored on this device.'],
 'cookies.html':['本机存储','可在浏览器中清除本网站的数据，包括偏好设置、搜索记录和离线缓存。','Local storage','Clear site data in browser settings to remove preferences, recent searches and offline cache.'],
 'terms.html':['使用说明','菜单、供应情况和价格请向门店核实。本站不接受在线付款。','Terms','Please confirm availability and prices with the branch. Online payments are disabled.'],
 'legal-notice.html':['网站信息','都一处烧麦馆。门店咨询请使用电话订位页面。','Site information','Duyichu. Contact the restaurant directly using the branch directory.'],
 'faq.html':['常见问题','如何订位？请在电话订位页面选择门店，拨打门店电话确认时间和人数。','Reservations','Select a location and call the branch to confirm your date, time and party size.'],
 'careers.html':['招聘咨询','招聘信息以门店公布为准。请勿通过本站提交个人资料。','Careers','Please contact the restaurant directly. This site does not accept applications.']
 }[file];
 if(!copy)return '';
 const i=cn?0:2;
 return '<h1>'+copy[i]+'</h1><p>'+copy[i+1]+'</p><a href="reserve.html">'+(cn?'联系门店':'Contact a branch')+'</a>';
}
