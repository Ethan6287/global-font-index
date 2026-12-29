const {fonts,samples,matches,rank}=FontCatalog;
const coverBoards=CoverCatalog.compile(fonts);
const $=id=>document.getElementById(id);
let saved=[];try{saved=JSON.parse(localStorage.getItem('font-favorites')||'[]');if(!Array.isArray(saved))saved=[]}catch{}
let pageLimit=48,lastQuery='',fontReady=false,recommendRound=0;
let backgroundBlob=null,backgroundVersion=0,compareNames=[];
let filter='全部', only=false, bg='', image=null, selected=null, loadVersion=0;
let selectedTitleStyle=null;
const filters=['全部','中文','英文','日文','韩文','宋体','黑体','楷体','书法','手写','衬线','无衬线','艺术','历史风格'];
const loading=new Map();
for(const lang of [...new Set(fonts.map(f=>f.lang))].sort((a,b)=>a.localeCompare(b,'zh-CN'))){
 const option=document.createElement('option');option.value=lang;option.textContent=lang;$('scriptFilter').append(option);
}
function fontWeightFor(f,desired=400){
 const weights=window.GfiFontWeights?.[f.name]||[400];
 return weights.reduce((a,b)=>Math.abs(b-desired)<Math.abs(a-desired)?b:a,weights[0]);
}
function loadFont(f,desired=400){
 const weight=fontWeightFor(f,desired),key=f.name+':'+weight;
 if(loading.has(key))return loading.get(key);
 const promise=new Promise((resolve,reject)=>{
  const link=document.createElement('link');link.rel='stylesheet';
  link.href='https://fonts.googleapis.com/css2?family='+encodeURIComponent(f.google).replace(/%20/g,'+')+':wght@'+weight+'&display=swap';
  link.onload=()=>resolve();link.onerror=()=>reject(new Error('字体加载失败'));document.head.append(link);
 });
 loading.set(key,promise);promise.catch(()=>loading.delete(key));return promise;
}
const observer=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(entries=>{
 for(const e of entries)if(e.isIntersecting){observer.unobserve(e.target);loadFont(e.target.fontRecord).catch(()=>{e.target.title='在线字体加载失败，请检查网络'});}
},{rootMargin:'150px'}):null;
function render(){
 $('catalogCount').textContent=fonts.length;$('count').textContent=saved.length;
 $('favorites').classList.toggle('active',only);$('filters').replaceChildren();
 filters.forEach(f=>{let b=document.createElement('button');b.textContent=f;b.className=f===filter?'active':'';b.setAttribute('aria-pressed',String(f===filter));b.onclick=()=>{filter=f;only=false;render()};$('filters').append(b)});
 const q=$('search').value, mood=$('mood').value;
 const list=fonts.filter(f=>matches(f,q,filter)&&(!$('scriptFilter').value||f.lang===$('scriptFilter').value)&&(!only||saved.includes(f.name))).sort((a,b)=>rank(b,mood)-rank(a,mood));
 const queryKey=JSON.stringify([q,mood,filter,$('scriptFilter').value,only]);if(queryKey!==lastQuery){pageLimit=48;lastQuery=queryKey}
 $('heading').textContent=only?'我的收藏':'字体画廊';$('total').textContent=list.length+' 款字体';
 $('sizeValue').textContent=$('size').value+' px';$('spacingValue').textContent=$('spacing').value+' px';
 if(observer)observer.disconnect();$('grid').replaceChildren();
 if(!list.length){let p=document.createElement('p');p.textContent='没有符合条件的字体，试试其他关键词。';$('grid').append(p)}
 list.slice(0,pageLimit).forEach(f=>{
 const card=document.createElement('article');card.className='card';
 const preview=document.createElement('div');preview.className='preview';preview.style.fontFamily='"'+f.name+'",serif';
 preview.style.fontSize=$('size').value+'px';preview.style.letterSpacing=$('spacing').value+'px';preview.style.color=$('color').value;
 if(bg)preview.style.backgroundImage='linear-gradient(#0004,#0004),url("'+bg+'")';
 preview.dir='auto';preview.textContent=$('sample').value||FontCatalog.sampleFor(f);
 const meta=document.createElement('div');meta.className='meta';
 const info=document.createElement('div'), title=document.createElement('strong'), sub=document.createElement('small');
 title.textContent=f.name;sub.textContent=f.lang+' · '+f.style+' · '+f.tags;info.append(title,sub);
 const heart=document.createElement('button');heart.textContent=saved.includes(f.name)?'♥':'♡';heart.setAttribute('aria-label','收藏 '+f.name);heart.setAttribute('aria-pressed',String(saved.includes(f.name)));
 heart.onclick=()=>{saved=saved.includes(f.name)?saved.filter(n=>n!==f.name):[...saved,f.name];try{localStorage.setItem('font-favorites',JSON.stringify(saved))}catch{}render()};
 meta.append(info,heart);
 const links=document.createElement('div');links.className='links';
 const a=document.createElement('a');a.href=f.source;a.target='_blank';a.rel='noopener';a.textContent='来源与许可';
 const edit=document.createElement('button');edit.textContent='编辑标题';edit.onclick=()=>openEditor(f);
 links.append(a);if(f.licenseUrl){const lic=document.createElement('a');lic.href=f.licenseUrl;lic.target='_blank';lic.rel='noopener';lic.textContent=f.license;links.append(lic)}
 const coverage=document.createElement('button');coverage.textContent='字符覆盖';coverage.onclick=()=>openCoverage(f);const compare=document.createElement('button');compare.textContent=compareNames.includes(f.name)?'移出对比':'加入对比';compare.onclick=()=>toggleCompare(f);links.append(coverage,compare,edit);card.append(preview,meta,links);$('grid').append(card);
 preview.fontRecord=f;if(observer)observer.observe(preview);else loadFont(f).catch(()=>{});
 });
 $('moreFonts').hidden=list.length<=pageLimit;
 $('moreFonts').textContent='显示更多字体 · '+Math.min(48,Math.max(0,list.length-pageLimit))+' 款';
}
function paintTitle(ctx,w,h,withBackground){
 const scale=w/1280;ctx.clearRect(0,0,w,h);
 if(withBackground&&image){const s=Math.max(w/image.width,h/image.height);ctx.drawImage(image,(w-image.width*s)/2,(h-image.height*s)/2,image.width*s,image.height*s)}
 let size=Number($('editSize').value)*scale;
 const weight=Number($('editWeight').value),tracking=Number($('spacing').value)*scale;
 ctx.direction=['阿拉伯文','希伯来文','塔纳文','叙利亚文','腓尼基文'].includes(selected.lang)?'rtl':'ltr';
 const setFont=()=>{ctx.font=weight+' '+size+'px "'+selected.name+'", serif'};
 setFont();ctx.textAlign='center';ctx.textBaseline='middle';
 const x=w*Number($('posX').value)/100,y=h*Number($('posY').value)/100,text=$('editText').value;
 const drawAt=(t,px,py,maxWidth)=>TitleStyles.paintText(ctx,{style:selectedTitleStyle,text:t,
  x:px,y:py,size,color:$('editColor').value,outline:$('outline').checked,maxWidth});
 if($('editDirection').value==='vertical'){
  const chars=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text)].map(v=>v.segment):Array.from(text);
  if(!chars.length)return;
  let gap=tracking,total=chars.length*size+(chars.length-1)*gap;
  if(total>h*.9){const ratio=h*.9/total;size*=ratio;gap*=ratio;total*=ratio;setFont()}
  if('letterSpacing' in ctx)ctx.letterSpacing='0px';
  chars.forEach((ch,i)=>drawAt(ch,x,y-total/2+size/2+i*(size+gap)));
 }else{
  if('letterSpacing' in ctx)ctx.letterSpacing=tracking+'px';
  drawAt(text,x,y,Math.max(w*.12,2*Math.min(x-w*.04,w*.96-x)));
 }
}
function draw(){
 if(!selected)return;
 const [width,height]=$('exportResolution').value.split('x').map(Number);
 const factor=Math.min(1,1280/Math.max(width,height));
 const canvas=$('canvas'),w=Math.round(width*factor),h=Math.round(height*factor);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 $('selectedName').textContent=selected.name+' · '+width+' × '+height;
 paintTitle(canvas.getContext('2d'),canvas.width,canvas.height,true);
}
async function prepareEditorFont(f,version){
 fontReady=false;$('export').disabled=true;$('editStatus').textContent='正在加载字体…';
 const weight=Number($('editWeight').value);
 try{
  await loadFont(f,weight);
  const text=$('editText').value,valid=Array.from(text).filter(ch=>!FontCatalog.checkCoverage(f,ch).missing.length).join('');
  const probe=valid||FontCatalog.sampleFor(f);
  const faces=await document.fonts.load(weight+' 80px "'+f.name+'"',probe);
  if(!faces.length)throw new Error('字体不可用');
  if(version!==loadVersion||selected!==f)return;
  fontReady=true;refreshEditorCoverage();draw();
 }catch{if(version===loadVersion&&selected===f)$('editStatus').textContent='字体加载失败，请检查网络后重新打开编辑器。'}
}
async function openEditor(f,suggestion=null){
 selected=f;fontReady=false;const version=++loadVersion;
 selectedTitleStyle=TitleStyles.styles[suggestion?.titleStyle]||null;
 $('editStyleInfo').hidden=!selectedTitleStyle;
 $('editStyleInfo').textContent=selectedTitleStyle?selectedTitleStyle.label+' · 原创风格方案 · 基础字体 '+f.name:'';
 $('selectedName').textContent=f.name+' · 1280 × 720 预览';
 $('editText').value=suggestion?suggestion.text:($('sample').value||FontCatalog.sampleFor(f));$('editColor').value=suggestion?suggestion.color:$('color').value;
 $('editSize').value=suggestion?.size??80;$('posX').value=suggestion?.x??50;$('posY').value=suggestion?.y??50;
 $('outline').checked=suggestion?.outline??false;$('transparent').checked=suggestion?.transparent??true;
 if(suggestion?.resolution)$('exportResolution').value=suggestion.resolution;
 const weights=window.GfiFontWeights?.[f.name]||[400];$('editWeight').replaceChildren();
 for(const w of weights){const o=document.createElement('option');o.value=String(w);o.textContent=String(w);$('editWeight').append(o)}
 $('editWeight').value=String(fontWeightFor(f,suggestion?.weight||400));
 $('editDirection').value=suggestion?.direction||'horizontal';
 if(suggestion?.tracking!==undefined){$('spacing').value=suggestion.tracking;$('spacingValue').textContent=$('spacing').value+' px'}
 $('editSpacing').value=$('spacing').value;
 $('editStatus').textContent='正在加载字体…';$('export').disabled=true;
 $('editor').showModal();draw();await prepareEditorFont(f,version);
}
$('editWeight').onchange=()=>{if(selected){draw();prepareEditorFont(selected,++loadVersion)}};
$('editDirection').onchange=draw;
$('exportResolution').onchange=draw;
let textLoadTimer;
['sample','search','size','color','spacing','mood','scriptFilter'].forEach(id=>$(id).addEventListener('input',render));
$('favorites').onclick=()=>{only=!only;filter='全部';$('scriptFilter').value='';render()};
function setBackgroundBlob(file,automatic=false){
 const version=++backgroundVersion,url=URL.createObjectURL(file),im=new Image();
 return new Promise((resolve,reject)=>{
  im.onload=()=>{
   if(version!==backgroundVersion){URL.revokeObjectURL(url);reject(new Error('已取消'));return}
   if(bg)URL.revokeObjectURL(bg);bg=url;image=im;backgroundBlob=file;render();resetSuggestions();
   document.dispatchEvent(new CustomEvent('creator-image-changed',{detail:{automatic}}));
   if(automatic)$('recommend').click();
   resolve();
  };
  im.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('无法读取图片'))};im.src=url;
 });
}
function clearBackground(){
 backgroundVersion++;if(bg)URL.revokeObjectURL(bg);bg='';image=null;backgroundBlob=null;
 $('upload').value='';$('matchFile').value='';render();resetSuggestions();
 document.dispatchEvent(new CustomEvent('creator-image-changed',{detail:{automatic:false}}));
}
$('upload').onchange=async()=>{
 const file=$('upload').files[0];if(!file)return;
 try{await setBackgroundBlob(file,true)}catch{$('upload').value='';$('matchStatus').textContent='无法读取该图片，请重新选择。'}
};
$('clear').onclick=clearBackground;
['editText','editSize','posX','posY','editColor','outline'].forEach(id=>$(id).addEventListener('input',draw));
$('closeEditor').onclick=()=>$('editor').close();
$('editor').addEventListener('close',()=>{loadVersion++;selected=null;fontReady=false;selectedTitleStyle=null});
$('export').onclick=()=>{
 if(!selected||!fontReady||FontCatalog.checkCoverage(selected,$('editText').value).missing.length)return;
 const [w,h]=$('exportResolution').value.split('x').map(Number),out=document.createElement('canvas');
 out.width=w;out.height=h;paintTitle(out.getContext('2d'),w,h,!$('transparent').checked);
 out.toBlob(blob=>{if(!blob){$('editStatus').textContent='导出失败。';return}
  const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='font-title-'+w+'x'+h+'.png';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 },'image/png');
};
$('editSpacing').oninput=()=>{$('spacing').value=$('editSpacing').value;$('spacingValue').textContent=$('spacing').value+' px';draw()};

render();

function updateMatchWorkOptions(selected=''){
 const select=$('matchWork'),domain=$('matchDomain').value;
 const options=Object.values(TitleStyles.styles).filter(style=>!domain||style.board===domain);
 const auto=new Option('随画面推荐','');
 select.replaceChildren(auto,...options.map(style=>new Option('《'+style.reference+'》灵感 · '+style.label,style.id)));
 select.value=options.some(style=>style.id===selected)?selected:'';
 $('matchWorkField').hidden=!options.length;
}
updateMatchWorkOptions();
$('matchDomain').addEventListener('change',()=>updateMatchWorkOptions());
function selectMatchWork(style){
 $('matchDomain').value=style.board;
 $('matchDomain').dispatchEvent(new Event('change'));
 updateMatchWorkOptions(style.id);
 if(!$('matchTitle').value.trim())$('matchTitle').value=style.example;
 $('matchWork').dispatchEvent(new Event('change'));
 $('autoMatch').scrollIntoView({block:'start'});
 (image?$('matchTitle'):$('matchFile')).focus({preventScroll:true});
}
function previewWorkStyle(canvas,style,font,text,weight,color=style.color){
 loadFont(font,weight).then(()=>document.fonts.load(weight+' 80px "'+font.name+'"',text)).then(faces=>{
  if(!faces.length)throw Error('字体不可用');
  TitleStyles.paintSample(canvas,{style,font,text,weight,color});
 }).catch(()=>{canvas.replaceWith(document.createTextNode('字体预览加载失败，请检查网络。'))});
}
function previewDerivedGlyphs(canvas,glyphs,color,key,direction='horizontal'){
 if(window.GfiGlyphStyleEngine?.paint){
  if(direction==='vertical'){
   const gap=6,side=96;canvas.width=side;canvas.height=side*glyphs.length+gap*Math.max(0,glyphs.length-1);
   const ctx=canvas.getContext('2d');glyphs.forEach((glyph,index)=>{const piece=document.createElement('canvas');window.GfiGlyphStyleEngine.paint(piece,[glyph],color,key);ctx.drawImage(piece,0,index*(side+gap));});
  }else window.GfiGlyphStyleEngine.paint(canvas,glyphs,color,key);
  return;
 }
 const side=96,hex=(color||'#eee7d6').replace('#','');
 const rgb=[parseInt(hex.slice(0,2),16)||238,parseInt(hex.slice(2,4),16)||238,parseInt(hex.slice(4,6),16)||214];
 canvas.width=side*Math.max(1,glyphs.length);canvas.height=side;
 const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(canvas.width,side);
 glyphs.forEach((item,column)=>{
  const mask=item.mask||[];
  for(let i=0;i<side*side;i++){
   const opacity=mask[i]||0,offset=(i%side+column*side+(i/side|0)*canvas.width)*4;
   pixels.data[offset]=rgb[0];pixels.data[offset+1]=rgb[1];pixels.data[offset+2]=rgb[2];pixels.data[offset+3]=opacity;
  }
 });
 ctx.putImageData(pixels,0,0);
}
function resetSuggestions(){
 recommendRound=0;$('recommendAgain').hidden=true;
 $('suggestions').replaceChildren();$('dismissRecommend').hidden=true;
 $('recommend').disabled=!image;$('matchStatus').textContent=image?'画面已就绪，可以生成方案。':'请先选择背景图片或截取视频画面。';
}
$('recommend').onclick=()=>{
 if(!image)return;
 const text=$('matchTitle').value.trim()||$('sample').value.trim();
 const board=coverBoards[$('matchDomain').value];
 const lang=text?(/^[\p{Script=Latin}\p{Number}\p{Punctuation}\p{Separator}]+$/u.test(text)?'英文':''):$('scriptFilter').value||'中文';
 try{
  // Reference boards are an internal retrieval index. Automatic matching must
  // search the complete catalogue instead of falling back to one board's first
  // safe font (which previously made almost every result Noto Sans SC).
  const derived=window.GlyphWorkbench?.current?.()||null;
  const match=ImageMatch.suggest(image,fonts,samples,lang,$('matchMood').value||$('mood').value,
   text,recommendRound,window.CreatorScene?.get(image),{...(board||{}),derived,reference:$('glyphReferenceWork')?.value||'',prompt:$('matchPrompt')?.value||''});
  const explicit=TitleStyles.styles[$('matchWork').value];
  // Do not inject a fixed Noto style into automatic results. The matcher has
  // already selected a real candidate and its internal reference profile.
  const automatic=null;
  // A manually selected style wins. Otherwise the image-derived style is actually used.
  const style=explicit||automatic,workText=text||style?.example;
  const styleFont=style&&TitleStyles.chooseFont(style,coverBoards[style.board].fonts,workText,FontCatalog);
  let plan=null;
  if(styleFont){
   const region=match.analysis.regions[0];
   plan={font:styleFont,text:workText,weight:fontWeightFor(styleFont,style.weight),tracking:style.tracking,
    direction:style.direction,titleStyle:style.id,x:region.x,y:region.y,color:style.source==='image_analysis'?region.color:(region.color==='#17191d'?'#3d2a24':style.id==='novel-brush'?'#f5e4c3':style.color),mood:match.mood};
   match.results=[plan,...match.results.filter(item=>item.font!==styleFont)].slice(0,6);
  }
  $('suggestions').replaceChildren();$('dismissRecommend').hidden=false;$('recommendAgain').hidden=!match.results.length;
  const a=match.analysis;
  $('matchStatus').textContent='已生成 '+match.results.length+' 套 · '+(board?.label||'全部字体')+' · '+
   (a.brightness<.34?'偏暗':a.brightness>.68?'明亮':'明暗适中')+' · '+(match.ai?'AI 风格 ':match.automatic?'画面风格 ':'所选风格 ')+match.mood+'。'+
   (match.intent?.raw?' 已结合画面描述。':'')+
   (match.reference?' 已调用内部参考「'+match.reference.title+'」的 '+match.reference.candidates+' 个可用字形方案。':'')+
   (explicit&&!plan?' 所选作品风格的基础字体缺字，以下是其他可用方案。':'');
  for(const s of match.results){
   const card=document.createElement('article');card.className='card suggestion';
   const stage=document.createElement('div');stage.className='suggestionStage';
   if(board)stage.style.aspectRatio=board.ratio.join(' / ');
   stage.style.backgroundImage='url("'+bg+'")';
   const preset=TitleStyles.styles[s.titleStyle];
   if(s.derivedGlyphs?.length){
    const ink=document.createElement('canvas');
    ink.setAttribute('aria-label',s.text);ink.className='suggestionInk';
    ink.style.left=s.x+'%';ink.style.top=s.y+'%';stage.append(ink);
    ink.style.transform=s.align==='left'?'translate(0,-50%)':s.align==='right'?'translate(-100%,-50%)':'translate(-50%,-50%)';
    if(s.shadow)ink.style.filter='drop-shadow(0 2px 8px rgba(0,0,0,.38))';
    previewDerivedGlyphs(ink,s.derivedGlyphs,s.color,s.profileKey,s.direction);
   }else if(preset){
    const ink=document.createElement('canvas');
    ink.setAttribute('aria-label',s.text);ink.className='suggestionInk';
    ink.width=640;ink.height=preset.direction==='vertical'?260:128;
    ink.style.left=s.x+'%';ink.style.top=s.y+'%';stage.append(ink);
    previewWorkStyle(ink,preset,s.font,s.text,s.weight,s.color);
   }else{
    const title=document.createElement('span');title.textContent=s.text;title.dir='auto';
    title.style.fontFamily='"'+s.font.name+'",serif';title.style.color=s.color;
    title.style.left=s.x+'%';title.style.top=s.y+'%';
    title.style.fontSize=(6.25*(s.size||1))+'cqw';
    title.style.letterSpacing=(Math.round(3*(s.tracking||1)))+'px';
    title.style.textShadow=s.shadow||'none';
    title.style.textAlign=s.align||'center';
    title.style.fontWeight=String(s.weight||400);
    if(s.direction==='vertical')title.style.writingMode='vertical-rl';
    if(s.referenceProfile==='anora')title.style.fontStyle='italic';
    title.style.transform=s.align==='left'?'translateY(-50%)':s.align==='right'?'translate(-100%,-50%)':'translate(-50%,-50%)';
    stage.append(title);
   }
   const meta=document.createElement('div');meta.className='meta';
   const name=document.createElement('strong');name.textContent=preset?preset.label+' · 画面方案':s.font.name+' · '+s.font.style;
   const edit=document.createElement('button');edit.textContent='编辑方案';
   edit.onclick=()=>openEditor(s.font,{size:90,transparent:false,...s,resolution:board?.resolution||'1920x1080'});
   const derive=document.createElement('button');derive.type='button';derive.textContent='推导新字';
   derive.onclick=()=>s.referenceProfile?GlyphWorkbench.useReference(s.text,s.referenceProfile):preset?GlyphWorkbench.useStyle(preset.id,s.text):GlyphWorkbench.useFont(s.font,s.text);
   meta.append(name,edit,derive);card.append(stage,meta);
   const reason=document.createElement('p');reason.className='notice';reason.textContent=(preset?'画面分析方案 · 基础字体 '+s.font.name:s.referenceProfile?'参考字形推导 · '+s.font.style:s.font.style+' · '+s.mood+' 风格建议')+' · 已检查标题字符覆盖';card.append(reason);
   const feedback=document.createElement('div');feedback.className='suggestionFeedback';
   const buttons=[];
   for(const [label,value] of [['喜欢',1],['少推荐',-1]]){
    const b=document.createElement('button');b.type='button';b.textContent=label;buttons.push([b,value]);
    b.onclick=()=>{
     if(!CreatorPreferences.enabled()){$('matchStatus').textContent='本机偏好已关闭，可在「推荐偏好」中开启。';return}
     const ok=CreatorPreferences.rate(s.font.name,s.mood,value);refresh();
     $('matchStatus').textContent=ok?'已记录本机偏好，下次生成方案时生效。':'本机偏好无法持久保存。';
    };feedback.append(b);
   }
   function refresh(){for(const [b,v] of buttons)b.setAttribute('aria-pressed',String(CreatorPreferences.rating(s.font.name,s.mood)===v))}
   refresh();card.append(feedback);$('suggestions').append(card);loadFont(s.font).catch(()=>{});
  }
  if(!match.results.length)$('matchStatus').textContent='这个板块暂缺能完整显示标题的字体。可修改文字，或选择「全部字体」扩大范围。';
 }catch{$('matchStatus').textContent='图片分析失败，请重新选择图片。'}
};
$('dismissRecommend').onclick=resetSuggestions;
 $('recommendAgain').onclick=()=>{recommendRound++;$('recommend').click()};
$('upload').addEventListener('change',()=>{$('recommend').disabled=true});
let matchTimer;
for(const id of ['sample','scriptFilter','mood','matchTitle','matchMood','matchPrompt','matchDomain','matchWork']){
 $(id).addEventListener(['matchDomain','matchMood','matchWork'].includes(id)?'change':'input',()=>{
  recommendRound=0;clearTimeout(matchTimer);
  if(image)matchTimer=setTimeout(()=>$('recommend').click(),140);
 });
}

// The primary flow is reference glyphs first, image matching second. The
// advanced controls remain available below, but new users can stay in this card.
let easyPendingMatch=false;
function refreshEasyReference(){
 const value=$('easyReference')?.value.trim(), profile=value&&window.GfiReferenceProfiles?.find?.(value);
 if(!$('referenceCoverage'))return;
 if(!value){
  const count=window.GfiReferenceProfiles?.count?.()||0;
  $('referenceCoverage').textContent=count?'内部可调用参考记录 '+count.toLocaleString('zh-CN')+' 条；可输入《繁花》《隐入尘烟》《阿诺拉》等作品。':'正在载入内部参考索引…';
  return;
 }
 if(profile){
  const asset=profile.assetUrls?.length?' · 已绑定海报参考':' · 使用风格参考';
  $('referenceCoverage').textContent='已识别「'+(profile.sourceRecord?.title||profile.aliases?.[0]||value)+'」'+asset+'，生成后可继续编辑。';
 }else $('referenceCoverage').textContent='未找到精确作品，将按画面和文字自动选择风格；也可继续使用。';
}
function refreshEasyStart(){
 const hasImage=Boolean(image),hasTitle=Boolean($('easyTitle')?.value.trim());
 const referenceCount=window.GfiReferenceProfiles?.count?.()||0;
 refreshEasyReference();
 $('easyRun').disabled=!hasImage||!hasTitle;
 $('easyStatus').textContent=hasImage
   ? (window.GlyphWorkbench?.current?.()?'字形已准备好，可以自动匹配画面。':'先点击“先推导新字”，再自动匹配画面。')
   : '先推导出你的标题字形，再选择图片或视频。';
}
$('easyChoose').onclick=()=>$('matchFile').click();
$('easyReference').addEventListener('input',()=>{
 $('glyphReferenceWork').value=$('easyReference').value;
 $('glyphReferenceWork').dispatchEvent(new Event('input'));
 refreshEasyReference();
});
$('easyTitle').addEventListener('input',()=>{
 const text=$('easyTitle').value;
 $('matchTitle').value=text;$('glyphTitle').value=text;$('glyphTitle').dispatchEvent(new Event('input'));
 refreshEasyStart();
});
$('easyDerive').onclick=()=>{
 const text=$('easyTitle').value.trim(),reference=$('easyReference').value.trim();
 if(!text){$('easyStatus').textContent='先输入你要使用的标题文字。';$('easyTitle').focus();return}
 GlyphWorkbench.useReference(text,reference);
};
$('easyRun').onclick=()=>{
 const text=$('easyTitle').value.trim();
 if(!image){$('easyStatus').textContent='先选择图片或视频。';$('easyChoose').focus();return}
 if(!text){$('easyStatus').textContent='先输入你要使用的标题文字。';$('easyTitle').focus();return}
 const derived=window.GlyphWorkbench?.current?.();
 if(!derived){easyPendingMatch=true;GlyphWorkbench.useReference(text,$('easyReference').value.trim());return}
 $('autoMatch').scrollIntoView({behavior:'smooth',block:'start'});$('recommend').click();
};
document.addEventListener('creator-image-changed',refreshEasyStart);
document.addEventListener('gfi-derived-title',()=>{
 $('easyStatus').textContent='标题字形已生成。现在可以自动匹配画面。';
 if(easyPendingMatch){easyPendingMatch=false;$('autoMatch').scrollIntoView({behavior:'smooth',block:'start'});$('recommend').click();}
 else if(image&&$('matchTitle').value.trim()===(window.GlyphWorkbench?.current?.()?.text||''))setTimeout(()=>$('recommend').click(),0);
 refreshEasyStart();
});
refreshEasyStart();
window.addEventListener('load',refreshEasyStart,{once:true});

$('moreFonts').onclick=()=>{pageLimit+=48;render()};
function refreshEditorCoverage(){
 if(!selected||!fontReady)return;
 const result=FontCatalog.checkCoverage(selected,$('editText').value);
 const ok=result.known&&!result.missing.length;
 $('export').disabled=!ok;
 $('editStatus').textContent=!result.known?'此字体的字符映射未知。':result.missing.length?'常规字符映射缺少 '+result.missing.join(' ' )+'，请换字体或修改文字后导出。':'字体已加载，输入字符均有常规映射。';
}
$('editText').addEventListener('input',()=>{
 if(!selected)return;
 clearTimeout(textLoadTimer);fontReady=false;$('export').disabled=true;$('editStatus').textContent='正在更新文字…';
 const version=++loadVersion,f=selected;textLoadTimer=setTimeout(()=>{if(selected===f&&version===loadVersion)prepareEditorFont(f,version)},180);
});
let coverageFont=null;
function openCoverage(f){
 coverageFont=f;
 $('coverageTitle').textContent=f.name+' · 字符覆盖';
 $('coverageText').value=$('sample').value||FontCatalog.sampleFor(f);
 $('coverageMeta').textContent='主文字系统 '+f.primaryScript+' · 官方声明子集 '+f.subsets.join(', ')+' · '+f.license;
 $('coverageLicense').href=f.licenseUrl;
 $('coverageSource').href='https://github.com/google/fonts/blob/main/'+f.cmapFile.split('/').map(encodeURIComponent).join('/');
 updateCoverage();$('coverageDialog').showModal();
}
function updateCoverage(){
 if(!coverageFont)return;
 const r=FontCatalog.checkCoverage(coverageFont,$('coverageText').value);
 $('coverageResult').textContent=!r.known?'无映射数据。':r.missing.length?'已映射 '+(r.total-r.missing.length)+' / '+r.total+' 个不同字符。缺少 '+r.missing.map(c=>c+' (U+'+c.codePointAt(0).toString(16).toUpperCase()+')').join(' · '):'已映射 '+r.total+' 个不同字符。';
}
$('coverageText').oninput=updateCoverage;
$('coverageClose').onclick=()=>$('coverageDialog').close();
