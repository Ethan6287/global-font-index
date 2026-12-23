(function(root){
const fonts=typeof module!=='undefined'&&module.exports
 ? require('./font-data.js') : root.GfiFontData;
const coverage=typeof module!=='undefined'&&module.exports
 ? Object.assign({},...[1,2,3,4].map(i=>require('./font-coverage-'+i+'.js'))) : root.GfiCoverage;
const samples={'中文':'山河旧梦','英文':'Beyond the Horizon','日文':'春の記憶','韩文':'봄의 기억'};
for(const f of fonts)if(f.sample&&!samples[f.lang])samples[f.lang]=f.sample;
function sampleFor(f){return f.sample||samples[f.lang]||f.name}
function matches(f,query,category='全部'){
 const hay=[f.name,f.lang,f.style,f.aliases,f.tags,f.primaryScript,...f.subsets].join(' ').toLowerCase();
 return (category==='全部'||(category==='历史风格'?f.tags.includes('历史'):[f.lang,f.style].includes(category)))&&query.toLowerCase().trim().split(/\s+/).every(t=>hay.includes(t));
}
function rank(f,tag){return tag&&f.tags.includes(tag)?1:0}
const decoded=new Map();
function rangesFor(name){
 if(decoded.has(name))return decoded.get(name);
 if(!coverage||typeof coverage[name]!=='string')return null;
 let next=0;
 const ranges=coverage[name].split(',').map(pair=>{
  const [delta,length]=pair.split('.').map(v=>parseInt(v,36));
  const start=next+delta,end=start+length;next=end+1;return [start,end];
 });
 decoded.set(name,ranges);return ranges;
}
function checkCoverage(f,text){
 const ranges=rangesFor(f.name);
 if(!ranges)return {known:false,missing:[],total:0};
 const chars=[...new Set(Array.from(text).filter(c=>!/\s|[\p{Cc}\p{Cf}\uFE00-\uFE0F\u{E0100}-\u{E01EF}]/u.test(c)))];
 const missing=chars.filter(c=>{
  const p=c.codePointAt(0);let lo=0,hi=ranges.length-1;
  while(lo<=hi){const mid=(lo+hi)>>1,[a,b]=ranges[mid];if(p<a)hi=mid-1;else if(p>b)lo=mid+1;else return false}
  return true;
 });
 return {known:true,missing,total:chars.length};
}
const api={fonts,samples,sampleFor,matches,rank,checkCoverage};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FontCatalog=api;
})(globalThis);
