const fonts = [
 ["Noto Serif SC","中文","宋体"],["Noto Sans SC","中文","黑体"],["Ma Shan Zheng","中文","书法"],["Zhi Mang Xing","中文","书法"],["Long Cang","中文","手写"],["Liu Jian Mao Cao","中文","书法"],["ZCOOL XiaoWei","中文","宋体"],["ZCOOL KuaiLe","中文","艺术"],
 ["Inter","英文","无衬线"],["Playfair Display","英文","衬线"],["Bebas Neue","英文","无衬线"],["Cinzel","英文","衬线"],["Oswald","英文","无衬线"],["Pacifico","英文","手写"],["Cormorant Garamond","英文","衬线"],["Space Grotesk","英文","无衬线"],["Dancing Script","英文","手写"],["Noto Sans JP","日文","无衬线"],["Noto Sans KR","韩文","无衬线"]
];
const $=id=>document.getElementById(id);
const names=fonts.map(f=>f[0]);
const sheet=document.createElement('link'); sheet.rel='stylesheet';
sheet.href='https://fonts.googleapis.com/css2?'+names.map(n=>'family='+encodeURIComponent(n).replace(/%20/g,'+')).join('&')+'&display=swap'; document.head.append(sheet);
let saved=[];try{saved=JSON.parse(localStorage.getItem('font-favorites')||'[]');if(!Array.isArray(saved))saved=[]}catch{}
let filter='全部', only=false, bg='';
const filters=['全部','中文','英文','日文','韩文','宋体','黑体','书法','手写','衬线','无衬线','艺术'];
function render(){
 $('count').textContent=saved.length;
 $('favorites').classList.toggle('active',only);
 $('filters').replaceChildren();
 filters.forEach(f=>{let b=document.createElement('button');b.textContent=f;b.className=f===filter?'active':'';b.onclick=()=>{filter=f;only=false;render()};$('filters').append(b)});
 let q=$('search').value.trim().toLowerCase();
 let list=fonts.filter(f=>(filter==='全部'||f.includes(filter))&&(!only||saved.includes(f[0]))&&f.join(' ').toLowerCase().includes(q));
 $('heading').textContent=only?'我的收藏':'字体画廊';$('total').textContent=list.length+' 款字体';
 $('grid').replaceChildren();
 if(!list.length){let p=document.createElement('p');p.textContent='没有符合条件的字体。';$('grid').append(p)}
 list.forEach(([name,lang,style])=>{
 let card=document.createElement('article');card.className='card';
 let preview=document.createElement('div');preview.className='preview';
 preview.style.fontFamily='"'+name+'",'+(lang==='中文'?'"PingFang SC",serif':'serif');
 preview.style.fontSize=$('size').value+'px';preview.style.color=$('color').value;
 if(bg)preview.style.backgroundImage='linear-gradient(#0004,#0004),url("'+bg+'")';
 preview.textContent=$('sample').value||(lang==='中文'?'山河旧梦':'Beyond the Horizon');
 let meta=document.createElement('div');meta.className='meta';
 let info=document.createElement('div');let title=document.createElement('strong');title.textContent=name;let sub=document.createElement('small');sub.textContent=lang+' · '+style;info.append(title,sub);
 let heart=document.createElement('button');heart.textContent=saved.includes(name)?'♥':'♡';heart.setAttribute('aria-label','收藏 '+name);
 heart.onclick=()=>{saved=saved.includes(name)?saved.filter(n=>n!==name):[...saved,name];try{localStorage.setItem('font-favorites',JSON.stringify(saved))}catch{}render()};
 meta.append(info,heart);
 let links=document.createElement('div');links.className='links';let a=document.createElement('a');a.href='https://fonts.google.com/specimen/'+name.replace(/ /g,'+');a.target='_blank';a.rel='noopener';a.textContent='来源与许可';links.append(a);
 card.append(preview,meta,links);$('grid').append(card);
 });
}
['sample','search','size','color'].forEach(id=>$(id).addEventListener('input',render));
$('favorites').onclick=()=>{only=!only;filter='全部';render()};
$('upload').onchange=()=>{let file=$('upload').files[0];if(!file)return;if(bg)URL.revokeObjectURL(bg);bg=URL.createObjectURL(file);render()};
$('clear').onclick=()=>{if(bg)URL.revokeObjectURL(bg);bg='';$('upload').value='';render()};
render();
