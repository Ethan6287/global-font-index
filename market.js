(function market(){
 const by=id=>document.getElementById(id);
 const root=by("rightsGrid"), dialog=by("rightsDialog"), form=by("rightsForm");
 let mode="", work=null, current={};
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
 const action=(label,fn)=>{const n=el("button",label);n.type="button";n.onclick=fn;return n};
 function render(){
  const q=by("rightsSearch").value.trim().toLowerCase(),lang=by("rightsLanguage").value,type=by("rightsType").value;
  const list=RightsCatalog.filter(r=>(!lang||r.language===lang)&&(!type||r.type===type)&&[r.title,r.alternate,r.genre].join(" ").toLowerCase().includes(q));
  root.replaceChildren();by("rightsCount").textContent=list.length+" / "+RightsCatalog.length+" 条资料";
  if(!list.length)root.append(el("p","没有匹配的作品，请调整筛选。"));
  for(const r of list){
   const card=el("article",undefined,"card rightsCard");
   const top=el("div",undefined,"rightsCardTop");
   top.append(el("span",r.language+" · "+r.type+" · "+r.year),el("span",r.rights.verified?"授权已核验":"待授权","rightsBadge"));
   card.append(top,el("h3",r.title));
   if(r.alternate)card.append(el("p",r.alternate,"rightsAlt"));
   card.append(el("p",r.genre+" · 权利方待核实","rightsAlt"));
   const links=el("div",undefined,"rightsActions");
   const source=el("a","作品资料");source.href=r.source;source.target="_blank";source.rel="noopener noreferrer";links.append(source);
   links.append(action("准备授权申请",()=>open("request",r)));
   const font=FontCatalog.fonts.find(f=>f.name===r.substitute);
   if(font)links.append(action("替代字体编辑",()=>openEditor(font,{text:r.title,color:"#eee7d6",x:50,y:50})));
   card.append(links);root.append(card);
  }
 }
 const fields={
  request:[["name","申请人或机构","text"],["email","联系邮箱","email"],["use","使用场景及商业用途","text"],["territory","使用地区与期限","text"],["notes","补充说明","textarea",false]],
  partner:[["name","权利方或代理机构","text"],["email","联系邮箱","email"],["title","作品或字标名称","text"],["scope","可授权范围及地区","text"],["evidence","权属或授权证明链接","url"],["share","建议平台分成比例（%）","number",false],["notes","合作条款说明","textarea",false]]
 };
 function open(kind,r=null){
  mode=kind;work=r;current={};form.reset();by("rightsFields").replaceChildren();
  by("rightsDialogTitle").textContent=kind==="request"?"准备授权申请":"版权方入驻资料";
  by("rightsContext").textContent=r?r.title+" · 资料尚未核实权属，申请需联系实际权利方。":"填写合作资料供后续人工核验。分成比例仅为提议。";
  by("rightsStatus").textContent="资料仅保存在当前浏览器，尚未发送。";
  try{current=JSON.parse(localStorage.getItem("rights-draft-"+kind+"-"+(r?r.id:"partner"))||"{}")}catch{}
  for(const [key,label,type,required=true] of fields[kind]){
   const wrap=el("label",label),input=el(type==="textarea"?"textarea":"input");
   if(type!=="textarea")input.type=type;
   input.name=key;input.required=required;
   if(type==="number"){input.min="0";input.max="100";input.step="0.1"}
   input.value=current[key]||"";wrap.append(input);by("rightsFields").append(wrap);
  }
  dialog.showModal();
 }
 function data(){return {kind:mode,workId:work?.id||null,workTitle:work?.title||null,fields:Object.fromEntries(new FormData(form)),updatedAt:new Date().toISOString(),status:"draft"}}
 const key=()=>"rights-draft-"+mode+"-"+(work?work.id:"partner");
 form.onsubmit=e=>{
  e.preventDefault();const d=data();
  try{localStorage.setItem(key(),JSON.stringify(d.fields));by("rightsStatus").textContent="草稿已保存在当前浏览器，尚未发送。"}
  catch{by("rightsStatus").textContent="浏览器无法保存草稿，请下载资料。"}
 };
 by("rightsDownload").onclick=()=>{
  if(!form.reportValidity())return;
  const blob=new Blob([JSON.stringify(data(),null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob),a=el("a");a.href=url;a.download="font-rights-"+mode+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  by("rightsStatus").textContent="资料已生成下载，尚未发送。";
 };
 by("rightsClose").onclick=()=>dialog.close();
 by("partnerOpen").onclick=()=>open("partner");
 ["rightsSearch","rightsLanguage","rightsType"].forEach(id=>by(id).addEventListener("input",render));
 render();
})();
