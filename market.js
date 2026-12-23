(function screenMarket(){
 const by=id=>document.getElementById(id),root=by("rightsGrid"),dialog=by("rightsDialog"),form=by("rightsForm");
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
 const action=(label,fn)=>{const n=el("button",label);n.type="button";n.onclick=fn;return n};
 const link=(label,url)=>{const n=el("a",label);n.href=url;n.target="_blank";n.rel="noopener noreferrer";return n};
 const ids=new Set(RightsCatalog.map(r=>r.id)),storageKey="screen-ranks-v1";
 let ranks={},limit=24,mode="",work=null,current={};
 try{const x=JSON.parse(localStorage.getItem(storageKey)||"{}");for(const [id,v] of Object.entries(x))if(ids.has(id)&&v&&typeof v==="object")ranks[id]=v}catch{}
 const observer=typeof IntersectionObserver!=="undefined"?new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting){observer.unobserve(e.target);loadFont(e.target.fontRecord,e.target.artWeight).catch(()=>{})}
 },{rootMargin:"150px"}):null;
 function render(){
 const q=by("rightsSearch").value.trim().toLowerCase(),lang=by("rightsLanguage").value,type=by("rightsType").value,
  mood=by("rightsMood").value,sort=by("rightsSort").value,edition=by("rightsEdition").value,languageBasis=by("rightsLanguageBasis").value;
 const list=RightsCatalog.filter(r=>(!lang||r.language===lang)&&(!type||r.type===type)&&(!mood||r.mood===mood)&&(!edition||String(r.edition||1)===edition)&&(!languageBasis||(languageBasis==="inferred"?!!r.languageBasis:!r.languageBasis))&&
  [r.title,r.alternate,ScreenArt.genreFor(r),r.mood,r.id].join(" ").toLowerCase().includes(q));
 if(sort==="links")list.sort((a,b)=>(b.links||0)-(a.links||0));
 else if(sort==="year")list.sort((a,b)=>(b.year||0)-(a.year||0));
 else if(sort==="imdb"||sort==="douban")list.sort((a,b)=>(ranks[a.id]?.[sort]??Infinity)-(ranks[b.id]?.[sort]??Infinity));
 if(observer)observer.disconnect();
 root.replaceChildren();by("rightsCount").textContent=list.length+" / "+RightsCatalog.length+" 部作品";
 if(!list.length)root.append(el("p","没有匹配的作品，请调整筛选。"));
 for(const r of list.slice(0,limit)){
  const art=ScreenArt.detail(r),font=FontCatalog.fonts.find(f=>f.name===art.font);
  const card=el("article",undefined,"card screenCard"),stage=el("div",undefined,"screenStage");
  const title=el("span",r.title);title.dir="auto";title.style.color=art.colors[0];stage.style.backgroundColor=art.colors[2];stage.style.backgroundImage="none";
  if(font){title.style.fontFamily='"'+font.name+'",serif';title.style.fontWeight=String(art.weight);title.style.letterSpacing=art.tracking+"px";title.fontRecord=font;title.artWeight=art.weight}
  if(art.direction==="vertical")title.style.writingMode="vertical-rl";
  stage.append(title);card.append(stage);
  if(font){if(observer)observer.observe(title);else loadFont(font,art.weight).catch(()=>{})}
  const body=el("div",undefined,"screenBody"),top=el("div",undefined,"rightsCardTop");
  top.append(el("span",[r.languageBasis?"中文地区作品 · 语言待核实":r.language,r.type,r.year||"年份待补充"].join(" · ")),el("span",(r.edition===2?"新增 · ":"")+art.basis,"rightsBadge"));
  body.append(top,el("h3",r.title));
  if(r.alternate&&r.alternate!==r.title)body.append(el("p",r.alternate,"rightsAlt"));
  body.append(el("p",art.genre+" · "+art.genreBasis+" · 原字标字体待核实","rightsAlt"),el("p",art.reason,"screenNote"));
  const rankText=[ranks[r.id]?.imdb?"IMDb 本地排名 "+ranks[r.id].imdb:"",ranks[r.id]?.douban?"豆瓣本地排名 "+ranks[r.id].douban:""].filter(Boolean).join(" · ");
  if(rankText)body.append(el("p",rankText,"rightsAlt"));
  const details=el("details",undefined,"artDetails"),summary=el("summary","查看排版参数");
  const dl=el("dl");
  const fields=[["字形",art.shape],["笔画",art.stroke],["字重",String(art.weight)],["字距",art.tracking+" px（80 px 字号参考）"],
   ["方向",art.direction==="vertical"?"竖排":"横排"],["布局",art.layout],["原作字体",art.originalFontStatus]];
  for(const [label,value] of fields)dl.append(el("dt",label),el("dd",value));
  const palette=el("div",undefined,"artPalette");
  for(const [i,c] of art.colors.entries()){const sw=el("span",["文字 ","点缀 ","背景 "][i]+c);sw.style.borderColor=c;palette.append(sw)}
  details.append(summary,dl,palette);body.append(details);
  if(font)body.append(el("p","替代字体 · "+font.name,"rightsAlt"));
  const actions=el("div",undefined,"rightsActions");
  const proposal={text:$("sample").value.trim()||r.title,color:art.colors[0],x:50,y:50,weight:art.weight,tracking:art.tracking,direction:art.direction};
  if(font)actions.append(action("应用排版编辑",()=>openEditor(font,proposal)));
  const alt=FontCatalog.fonts.find(f=>f.name===art.alternative);
  if(alt)actions.append(action("备选字体",()=>openEditor(alt,{...proposal,weight:fontWeightFor(alt,art.weight)})));
  actions.append(action("授权申请草稿",()=>open("request",r)),action("研究笔记",()=>CreatorResearch.open(r.id)));
   const localNote=CreatorResearch.get(r.id);
   if(localNote)body.append(el("p","本机记录 · "+(localNote.font||"字体待核实")+" · "+localNote.status,"rightsAlt"));
  const sources=el("div",undefined,"rightsActions screenSources");
  sources.append(link("作品资料",r.source),link("IMDb 查询","https://www.imdb.com/find/?q="+encodeURIComponent(r.alternate||r.title)),
   link("豆瓣查询","https://search.douban.com/movie/subject_search?search_text="+encodeURIComponent(r.title)));
  if(r.wikidata&&r.wikidata!==r.source)sources.append(link("Wikidata",r.wikidata));
  body.append(actions,sources,el("small","目录编号 "+r.id,"rightsAlt"));card.append(body);root.append(card);
 }
 by("rightsMore").hidden=list.length<=limit;by("rightsMore").textContent="显示更多 · "+Math.min(24,Math.max(0,list.length-limit))+" 部";
}
 const fields={
  request:[["name","申请人或机构","text"],["email","联系邮箱","email"],["use","使用场景及商业用途","text"],["territory","使用地区与期限","text"],["notes","补充说明","textarea",false]],
  partner:[["name","权利方或代理机构","text"],["email","联系邮箱","email"],["title","作品或字标名称","text"],["scope","可授权范围及地区","text"],["evidence","权属或授权证明链接","url"],["share","建议平台分成比例（%）","number",false],["notes","合作条款说明","textarea",false]]
 };
 function open(kind,r=null){
  mode=kind;work=r;current={};form.reset();by("rightsFields").replaceChildren();
  by("rightsDialogTitle").textContent=kind==="request"?"准备授权申请":"版权方入驻资料";
  by("rightsContext").textContent=r?r.title+" · 权利方尚未核实，请联系实际权利方。":"填写合作资料供后续人工核验。分成比例仅为提议。";
  by("rightsStatus").textContent="资料仅保存在当前浏览器，尚未发送。";
  try{current=JSON.parse(localStorage.getItem("rights-draft-"+kind+"-"+(r?r.id:"partner"))||"{}")}catch{}
  for(const [key,label,type,required=true] of fields[kind]){
   const wrap=el("label",label),input=el(type==="textarea"?"textarea":"input");
   if(type!=="textarea")input.type=type;
   input.name=key;input.required=required;
   if(type==="number"){input.min="0";input.max="100";input.step="0.1"}
   input.value=current[key]??"";wrap.append(input);by("rightsFields").append(wrap);
  }
  dialog.showModal();
 }
 function data(){return {kind:mode,workId:work?.id||null,workTitle:work?.title||null,fields:Object.fromEntries(new FormData(form)),updatedAt:new Date().toISOString(),status:"draft"}}
 const key=()=>"rights-draft-"+mode+"-"+(work?work.id:"partner");
 form.onsubmit=e=>{
  e.preventDefault();try{localStorage.setItem(key(),JSON.stringify(data().fields));by("rightsStatus").textContent="草稿已保存在当前浏览器，尚未发送。"}
  catch{by("rightsStatus").textContent="浏览器无法保存草稿，请下载资料。"}
 };
 function download(blob,name){
  const url=URL.createObjectURL(blob),a=el("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 by("rightsDownload").onclick=()=>{if(!form.reportValidity())return;download(new Blob([JSON.stringify(data(),null,2)],{type:"application/json"}),"font-rights-"+mode+".json");by("rightsStatus").textContent="资料已生成下载，尚未发送。"};
 by("rightsClose").onclick=()=>dialog.close();by("partnerOpen").onclick=()=>open("partner");
 function csvCell(v){return '"'+String(v??"").replaceAll('"','""')+'"'}
 by("rankTemplate").onclick=()=>{
  const rows=[["id","source","rank","title"],...RightsCatalog.map(r=>[r.id,"","",r.title])];
  download(new Blob(["\uFEFF"+rows.map(row=>row.map(csvCell).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}),"screen-rank-template.csv");
 };
 function parseCSV(text){
  const rows=[];let row=[],cell="",quoted=false;
  text=text.replace(/^\uFEFF/,"");
  for(let i=0;i<text.length;i++){
   const c=text[i];
   if(quoted){if(c==='"'&&text[i+1]==='"'){cell+='"';i++}else if(c==='"')quoted=false;else cell+=c}
   else if(c==='"'&&cell==="")quoted=true;
   else if(c===","){row.push(cell);cell=""}
   else if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;row.push(cell);rows.push(row);row=[];cell=""}
   else cell+=c;
  }
  if(quoted)throw Error("CSV 引号未闭合");
  if(cell||row.length){row.push(cell);rows.push(row)}
  return rows;
 }
 by("rankFile").onchange=async()=>{
  const file=by("rankFile").files[0];if(!file)return;
  try{
   if(file.size>2*1024*1024)throw Error("文件超过 2 MB");
   const rows=parseCSV(await file.text()),head=(rows.shift()||[]).map(s=>s.trim().toLowerCase());
   const ix=["id","source","rank"].map(k=>head.indexOf(k));if(ix.some(i=>i<0))throw Error("缺少 id、source 或 rank 列");
   const next=JSON.parse(JSON.stringify(ranks)),seen=new Set();let count=0;
   for(const row of rows){
    const [id,rawSource,rawRank]=ix.map(i=>(row[i]||"").trim());
    if(!rawSource&&!rawRank)continue;
    const source=rawSource.toLowerCase()==="豆瓣"?"douban":rawSource.toLowerCase(),n=Number(rawRank);
    if(!ids.has(id)||!["imdb","douban"].includes(source)||!/^\d+$/.test(rawRank)||n<1||n>2000)throw Error("存在无效编号、来源或排名（1–2000）");
    const key=id+":"+source;if(seen.has(key))throw Error("存在重复作品和来源");seen.add(key);
    (next[id]||(next[id]={}))[source]=n;count++;
   }
   if(!count)throw Error("没有填写排名");
   localStorage.setItem(storageKey,JSON.stringify(next));ranks=next;limit=24;render();
   by("rankStatus").textContent="已在本机导入 "+count+" 条排名。可通过排序菜单查看。";
  }catch(e){by("rankStatus").textContent="导入失败："+e.message+"。原有排名保持不变。"}
  finally{by("rankFile").value=""}
 };
 by("rankClear").onclick=()=>{
  if(!confirm("清除当前浏览器的导入排名？"))return;
  try{localStorage.removeItem(storageKey);ranks={};limit=24;render();by("rankStatus").textContent="本地排名已清除。"}
  catch{by("rankStatus").textContent="无法清除本地排名。"}
 };
 ["rightsSearch","rightsLanguage","rightsType","rightsMood","rightsSort","rightsEdition","rightsLanguageBasis"].forEach(id=>by(id).addEventListener("input",()=>{limit=24;render()}));
 by("rightsMore").onclick=()=>{limit+=24;render()};document.addEventListener("creator-research-updated",render);render();
})();
