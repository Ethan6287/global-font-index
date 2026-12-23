(function(){
 const by=id=>document.getElementById(id),el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
 const button=(label,fn)=>{const b=el('button',label);b.type='button';b.onclick=fn;return b};
 const prefKey='gfi-creator-preferences-v1',styleKey='gfi-creator-styles-v1';
 const fontMap=new Map(fonts.map(f=>[f.name,f]));
 function read(key,fallback){try{return JSON.parse(localStorage.getItem(key)||'null')||fallback}catch{return fallback}}
 function write(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
 let pref=read(prefKey,{enabled:true,votes:{}});if(!pref.votes||typeof pref.votes!=='object')pref.votes={};
 const voteKey=(name,mood)=>mood+'|'+name;
 const preferences={
  enabled:()=>pref.enabled!==false,
  rating:(name,mood)=>Number(pref.votes[voteKey(name,mood)])||0,
  score:(font,mood)=>preferences.enabled()?(preferences.rating(font.name,mood)>0?4:preferences.rating(font.name,mood)<0?-8:0):0,
  rate:(name,mood,value)=>{
   if(!preferences.enabled()||!fontMap.has(name))return false;
   const key=voteKey(name,mood);if(preferences.rating(name,mood)===value)delete pref.votes[key];else pref.votes[key]=value;
   return write(prefKey,pref);
  }
 };
 window.CreatorPreferences=preferences;
 function prefStatus(){
  by('prefEnabled').checked=preferences.enabled();
  by('prefStatus').textContent=Object.keys(pref.votes).length+' 条本机偏好记录。';
 }
 by('prefsOpen').onclick=()=>{prefStatus();by('prefsDialog').showModal()};
 by('prefsClose').onclick=()=>by('prefsDialog').close();
 by('prefEnabled').onchange=()=>{
  pref.enabled=by('prefEnabled').checked;const ok=write(prefKey,pref);prefStatus();
  if(!ok)by('prefStatus').textContent='浏览器无法保存设置，本次会话内有效。';
 };
 by('prefReset').onclick=()=>{
  if(!confirm('清除本机字体推荐偏好？'))return;
  pref.votes={};const ok=write(prefKey,pref);prefStatus();if(!ok)by('prefStatus').textContent='浏览器无法保存清除结果。';
 };
 const starters=[
  ['中文 · 古典书写','Ma Shan Zheng','山河旧梦',400,5,'vertical','#eee7d6'],
  ['中文 · 历史宋体','Noto Serif SC','山河旧梦',600,8,'horizontal','#e1bd7f'],
  ['中文 · 文艺留白','ZCOOL XiaoWei','山河旧梦',400,6,'horizontal','#e7dbca'],
  ['中文 · 科幻标题','Noto Sans SC','山河旧梦',500,8,'horizontal','#dceaf7'],
  ['中文 · 醒目海报','ZCOOL QingKe HuangYou','山河旧梦',400,2,'horizontal','#f1d1a0'],
  ['中文 · 轻快艺术','ZCOOL KuaiLe','山河旧梦',400,3,'horizontal','#f4d58f'],
  ['English · Classic','Cormorant Garamond','Beyond the Horizon',500,2,'horizontal','#e8d4ab'],
  ['English · Roman','Cinzel','Beyond the Horizon',600,6,'horizontal','#e1bd7f'],
  ['English · Editorial','Playfair Display','Beyond the Horizon',500,3,'horizontal','#f0d3bb'],
  ['English · Condensed','Bebas Neue','Beyond the Horizon',400,3,'horizontal','#f1d1a0'],
  ['English · Future','Space Grotesk','Beyond the Horizon',600,6,'horizontal','#dceaf7'],
  ['English · Script','Dancing Script','Beyond the Horizon',400,0,'horizontal','#f0d3bb']
 ].map(([name,font,text,weight,tracking,direction,color])=>({name,font,text,weight,tracking,direction,color,size:80,x:50,y:50,outline:false,transparent:true,resolution:'1920x1080'}));
 let personal=read(styleKey,[]);if(!Array.isArray(personal))personal=[];
 const resolutions=['1280x720','1920x1080','3840x2160'];
 const number=(n,fallback,min,max)=>Number.isFinite(Number(n))?Math.max(min,Math.min(max,Number(n))):fallback;
 function normalize(p){
  if(!p||typeof p!=='object'||!fontMap.has(p.font)||typeof p.name!=='string'||!p.name.trim())return null;
  const f=fontMap.get(p.font);
  return {id:globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2),
   name:p.name.trim().slice(0,60),font:f.name,text:String(p.text||'').slice(0,100),
   weight:fontWeightFor(f,number(p.weight,400,100,900)),tracking:number(p.tracking,0,-2,12),
   direction:p.direction==='vertical'?'vertical':'horizontal',color:/^#[0-9a-f]{6}$/i.test(p.color)?p.color:'#eee7d6',
   size:number(p.size,80,20,180),x:number(p.x,50,5,95),y:number(p.y,50,5,95),
   outline:!!p.outline,transparent:p.transparent!==false,resolution:resolutions.includes(p.resolution)?p.resolution:'1920x1080'};
 }
 function download(data,name){
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=el('a');
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 function apply(p){
  const f=fontMap.get(p.font);if(!f)return;
  by('stylesDialog').close();
  openEditor(f,{...p,color:p.color,x:p.x??50,y:p.y??50});
 }
 function listStyles(){
  const root=by('personalStyles'),built=by('starterStyles');root.replaceChildren();built.replaceChildren();
  if(!personal.length)root.append(el('p','暂无个人样式。在编辑器中保存常用样式即可加入。','notice'));
  function card(p,own){
   const item=el('article',undefined,'card styleCard'),stage=el('div',p.text,'styleStage');
   stage.style.fontFamily='"'+p.font+'",serif';stage.style.fontWeight=String(p.weight);stage.style.color=p.color;
   if(p.direction==='vertical')stage.style.writingMode='vertical-rl';
   stage.style.letterSpacing=p.tracking+'px';
   const body=el('div',undefined,'screenBody');body.append(el('strong',p.name),el('p',p.font+' · '+p.weight+' · '+(p.direction==='vertical'?'竖排':'横排'),'rightsAlt'));
   const actions=el('div',undefined,'rightsActions');actions.append(button('应用样式',()=>apply(p)));
   if(own)actions.append(button('删除',()=>{
    if(!confirm('删除这个本地样式？'))return;
    const next=personal.filter(x=>x.id!==p.id);
    if(write(styleKey,next)){personal=next;listStyles()}else by('stylesStatus').textContent='无法保存删除结果。';
   }));
   body.append(actions);item.append(stage,body);
   const f=fontMap.get(p.font);if(f)loadFont(f,p.weight).catch(()=>{});
   return item;
  }
  for(const p of personal)root.append(card(p,true));
  for(const p of starters)if(fontMap.has(p.font))built.append(card(p,false));
  by('stylesExport').disabled=!personal.length;
 }
 by('stylesOpen').onclick=()=>{listStyles();by('stylesStatus').textContent='样式保存在当前浏览器。';by('stylesDialog').showModal()};
 by('stylesClose').onclick=()=>by('stylesDialog').close();
 by('saveStyle').onclick=()=>{
  if(!selected)return;
  by('styleName').value=($('editText').value||selected.name).slice(0,60);
  by('styleSaveStatus').textContent='保存字体与排版设置，当前背景不会写入样式。';
  by('styleSaveDialog').showModal();
 };
 by('styleSaveCancel').onclick=()=>by('styleSaveDialog').close();
 by('styleSaveForm').onsubmit=e=>{
  e.preventDefault();if(!selected)return;
  if(personal.length>=100){by('styleSaveStatus').textContent='最多保存 100 个个人样式，请先删除不用的样式。';return}
  const p=normalize({name:by('styleName').value,font:selected.name,text:$('editText').value,weight:$('editWeight').value,
   tracking:$('spacing').value,direction:$('editDirection').value,color:$('editColor').value,size:$('editSize').value,
   x:$('posX').value,y:$('posY').value,outline:$('outline').checked,transparent:$('transparent').checked,resolution:$('exportResolution').value});
  if(!p)return;
  const next=[p,...personal];
  if(!write(styleKey,next)){by('styleSaveStatus').textContent='浏览器无法保存样式，可能是存储空间不足。';return}
  personal=next;by('styleSaveDialog').close();$('editStatus').textContent='已保存到常用样式。';
 };
 by('stylesExport').onclick=()=>download({format:'global-font-index-style-pack',version:1,styles:personal},'font-style-pack.json');
 by('stylesImport').onchange=async()=>{
  const file=by('stylesImport').files[0];if(!file)return;
  try{
   if(file.size>1024*1024)throw Error('文件超过 1 MB');
   const pack=JSON.parse(await file.text());
   if(pack.format!=='global-font-index-style-pack'||pack.version!==1||!Array.isArray(pack.styles))throw Error('样式文件格式不正确');
   const items=pack.styles.map(normalize).filter(Boolean);
   if(!items.length)throw Error('没有可用样式，字体需存在于当前字体库');
   if(personal.length+items.length>100)throw Error('导入后将超过 100 个个人样式');
   const next=[...items,...personal];if(!write(styleKey,next))throw Error('浏览器无法保存样式');
   personal=next;listStyles();by('stylesStatus').textContent='已导入 '+items.length+' 个样式。';
  }catch(e){by('stylesStatus').textContent='导入失败，'+e.message+'。'}
  finally{by('stylesImport').value=''}
 };
 // Private research notes linked to stable screen-catalog identifiers.
 const researchKey='gfi-screen-research-v1';
 let notes=read(researchKey,{}),editing=null,returnToList=false;
 if(!notes||typeof notes!=='object'||Array.isArray(notes))notes={};
 const works=new Map(RightsCatalog.map(r=>[r.id,r]));
 const researchFields=['font','designer','source','status','rights','notes'];
 function openResearch(id,back=false){
  const work=works.get(id);if(!work)return;
  editing=id;returnToList=back;
  const entry=notes[id]||{};
  by('researchTitle').textContent=work.title+' · 研究笔记';
  for(const key of researchFields)by('research-'+key).value=entry[key]|| (key==='status'?'待核实':'');
  by('researchSaveStatus').textContent='记录保存在当前浏览器，核实状态由你填写。';
  by('researchEditDialog').showModal();
 }
 window.CreatorResearch={has:id=>!!notes[id],get:id=>notes[id]||null,open:openResearch};
 for(const a of document.querySelectorAll('a[href="#posterPanel"],a[href="#videoPanel"]')){
  a.addEventListener('click',()=>{const panel=document.querySelector(a.getAttribute('href'));if(panel)panel.open=true});
 }
 by('licenseDraftOpen').onclick=()=>{
  const work=works.get(editing);if(!work)return;
  const font=by('research-font').value.trim()||'相关字标或字体';
  const source=by('research-source').value.trim();
  by('licenseText').value='您好，\n\n我们正在为图片和视频创作者开发 Global Font Index 字体工具，希望了解《'+work.title+'》中'+font+'的权利归属及合作授权可能性。'+
   (source?'\n资料线索：'+source:'')+'\n\n希望讨论的范围包括作品资料展示、字体试用或购买入口、授权期限、地区、使用场景及可能的收益分配。具体使用方式以双方书面约定为准。\n\n如您负责相关授权，烦请告知合作流程和所需材料。\n\n联系人：\n联系方式：\n';
  by('licenseDialog').showModal();
 };
 by('licenseClose').onclick=()=>by('licenseDialog').close();
 by('licenseDownload').onclick=()=>{
  const url=URL.createObjectURL(new Blob([by('licenseText').value],{type:'text/plain;charset=utf-8'})),a=el('a');
  a.href=url;a.download='font-license-inquiry.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 by('researchEditClose').onclick=()=>by('researchEditDialog').close();
 by('researchForm').onsubmit=e=>{
  e.preventDefault();if(!editing)return;
  const entry=Object.fromEntries(researchFields.map(k=>[k,by('research-'+k).value.trim()]));
  if(entry.status!=='待核实'&&!entry.source){by('researchSaveStatus').textContent='记录核实线索时请填写资料来源链接。';return}
  if(entry.source){try{const u=new URL(entry.source);if(!['http:','https:'].includes(u.protocol))throw Error()}catch{by('researchSaveStatus').textContent='请填写有效的网页链接。';return}}
  entry.updatedAt=new Date().toISOString();const next={...notes};
  if(researchFields.every(k=>!entry[k]||k==='status'&&entry[k]==='待核实'))delete next[editing];else next[editing]=entry;
  if(!write(researchKey,next)){by('researchSaveStatus').textContent='浏览器无法保存研究笔记。';return}
  notes=next;by('researchEditDialog').close();document.dispatchEvent(new CustomEvent('creator-research-updated'));
  if(returnToList){listResearch();by('researchDialog').showModal()}
 };
 function listResearch(){
  const root=by('researchList');root.replaceChildren();
  const ids=Object.keys(notes).filter(id=>works.has(id)).sort((a,b)=>(notes[b].updatedAt||'').localeCompare(notes[a].updatedAt||''));
  if(!ids.length)root.append(el('p','暂无研究笔记。可在影视剧名卡片中添加。','notice'));
  for(const id of ids){
   const card=el('article',undefined,'card projectCard'),n=notes[id],work=works.get(id);
   card.append(el('strong',work.title),el('p',(n.font||'字体待核实')+' · '+(n.status||'待核实'),'notice'));
   const actions=el('div',undefined,'rightsActions');
   actions.append(button('编辑',()=>{by('researchDialog').close();openResearch(id,true)}),button('删除',()=>{
    if(!confirm('删除这条本地研究笔记？'))return;
    const next={...notes};delete next[id];
    if(write(researchKey,next)){notes=next;listResearch();document.dispatchEvent(new CustomEvent('creator-research-updated'))}
    else by('researchStatus').textContent='无法保存删除结果。';
   }));card.append(actions);root.append(card);
  }
  by('researchExport').disabled=!ids.length;
 }
 by('researchOpen').onclick=()=>{listResearch();by('researchStatus').textContent='研究资料仅保存在当前浏览器。';by('researchDialog').showModal()};
 by('researchClose').onclick=()=>by('researchDialog').close();
 by('researchExport').onclick=()=>download({format:'global-font-index-research',version:1,notes},'screen-research-notes.json');
 by('researchImport').onchange=async()=>{
  const file=by('researchImport').files[0];if(!file)return;
  try{
   if(file.size>2*1024*1024)throw Error('文件超过 2 MB');
   const pack=JSON.parse(await file.text());if(pack.format!=='global-font-index-research'||pack.version!==1||!pack.notes)throw Error('格式不正确');
   const next={...notes};let count=0;
   for(const [id,n] of Object.entries(pack.notes)){
    if(!works.has(id)||!n||typeof n!=='object')continue;
    const entry=Object.fromEntries(researchFields.map(k=>[k,String(n[k]||'').slice(0,k==='notes'?4000:500)]));
    if(entry.source){const u=new URL(entry.source);if(!['http:','https:'].includes(u.protocol))throw Error('来源链接格式不正确')}
    if(!['待核实','设计资料已记录','授权资料已记录'].includes(entry.status))entry.status='待核实';
    if(entry.status!=='待核实'&&!entry.source)entry.status='待核实';
    entry.updatedAt=new Date().toISOString();next[id]=entry;count++;
   }
   if(!count)throw Error('没有匹配当前目录的笔记');
   if(!write(researchKey,next))throw Error('浏览器无法保存');
   notes=next;listResearch();document.dispatchEvent(new CustomEvent('creator-research-updated'));
   by('researchStatus').textContent='已导入 '+count+' 条笔记，同编号记录已更新。';
  }catch(e){by('researchStatus').textContent='导入失败，'+e.message+'。'}
  finally{by('researchImport').value=''}
 };
})();
