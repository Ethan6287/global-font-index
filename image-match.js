(function(root){
function analyze(image,ratio=[16,9]){
 const w=80,h=Math.round(w*ratio[1]/ratio[0]);
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 const scale=Math.max(w/image.width,h/image.height);
 ctx.fillStyle='#17191d';ctx.fillRect(0,0,w,h);
 ctx.drawImage(image,(w-image.width*scale)/2,(h-image.height*scale)/2,image.width*scale,image.height*scale);
 const pixels=ctx.getImageData(0,0,w,h).data,lum=new Float64Array(w*h);
 let sum=0,warm=0,saturation=0,edge=0;
 for(let i=0;i<w*h;i++){
  const r=pixels[4*i],g=pixels[4*i+1],b=pixels[4*i+2];
  lum[i]=(.2126*r+.7152*g+.0722*b)/255;sum+=lum[i];
  warm+=(r-b)/255;saturation+=(Math.max(r,g,b)-Math.min(r,g,b))/255;
  if(i%w>0)edge+=Math.abs(lum[i]-lum[i-1]);
 }
 const regions=[];
 for(const y of [.25,.5,.75])for(const x of [.3,.5,.7]){
   let n=0,s=0,sq=0,rs=0,gs=0,bs=0;
  for(let py=Math.floor((y-.09)*h);py<Math.ceil((y+.09)*h);py++)
   for(let px=Math.floor((x-.23)*w);px<Math.ceil((x+.23)*w);px++){
    const i=py*w+px,v=lum[i];s+=v;sq+=v*v;rs+=pixels[4*i];gs+=pixels[4*i+1];bs+=pixels[4*i+2];n++;
   }
    const mean=s/n,variance=Math.max(0,sq/n-mean*mean);
    const light=mean<.52,contrast=light?(.92-mean):(mean-.08);
    const average=[Math.round(rs/n),Math.round(gs/n),Math.round(bs/n)];
    regions.push({x:Math.round(x*100),y:Math.round(y*100),mean,variance,edge:Math.sqrt(variance),average,color:light?'#f5e4c3':'#17191d',score:contrast-1.6*Math.sqrt(variance)-.08*Math.abs(x-.5)});
 }
 regions.sort((a,b)=>b.score-a.score);
 return {brightness:sum/(w*h),warmth:warm/(w*h),saturation:saturation/(w*h),detail:edge/(w*h),regions};
}
function variantGlyphs(glyphs,index,key){
 if(!glyphs?.length||!root.GlyphModel?.reshape)return glyphs;
 const models={
  ink:[
   {width:.88,height:1.12,shear:-.12,strokeX:2,strokeY:0},
   {width:.98,height:1.06,shear:.08,strokeX:1,strokeY:0},
  ],
  song:[
   {width:1.08,height:.96,shear:0,strokeX:1,strokeY:-1},
   {width:.94,height:1.04,shear:0,strokeX:0,strokeY:0},
  ],
  grid:[
   {width:.76,height:1.1,shear:0,strokeX:0,strokeY:0},
   {width:1.12,height:.9,shear:0,strokeX:1,strokeY:0},
  ],
  bold:[
   {width:1.14,height:1.02,shear:0,strokeX:3,strokeY:2},
   {width:1.02,height:.98,shear:-.04,strokeX:2,strokeY:1},
  ],
  script:[
   {width:1.1,height:.9,shear:.16,strokeX:0,strokeY:0},
   {width:.94,height:1.08,shear:-.08,strokeX:1,strokeY:0},
  ],
  classic:[
   {width:.94,height:1.08,shear:0,strokeX:0,strokeY:0},
   {width:1.06,height:.94,shear:0,strokeX:1,strokeY:-1},
  ],
 };
 const set=models[key]||models.classic;
 const model=set[index%set.length];
 return glyphs.map(item=>({...item,mask:root.GlyphModel.reshape(item.mask,model),origin:'原创风格变体 · 待复核'}));
}
function colorLuma(hex){
 const clean=String(hex||'').replace('#','');if(clean.length!==6)return .8;
 const rgb=[0,2,4].map(i=>parseInt(clean.slice(i,i+2),16)/255);
 return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
function colorFor(region,preferred,fallback){
 const dark=region.mean>=.48;
 const candidates=[preferred,fallback,...(dark?['#171a20','#34251f','#193b55']:['#f6e3b0','#e8b86a','#f5f0df','#ffffff'])].filter(Boolean);
 return candidates.sort((a,b)=>{
  const score=value=>Math.abs(colorLuma(value)-region.mean)+(value===preferred?.trim()?-.12:0);
  return score(b)-score(a);
 })[0]||fallback;
}
function parsePrompt(prompt=''){
 const text=String(prompt).toLowerCase();
 const has=words=>words.some(word=>text.includes(word));
 const mood=has(['科幻','赛博','未来','cyber','sci-fi'])?'科幻':has(['武侠','江湖','水墨','古装','wuxia'])?'武侠':has(['悬疑','惊悚','犯罪','压迫',' noir','thriller'])?'悬疑':has(['浪漫','爱情','温柔','romance'])?'浪漫':has(['动作','热血','战争','action'])?'动作':has(['历史','年代','复古','民国','period','retro'])?'历史':has(['喜剧','轻快',' playful','comedy'])?'喜剧':has(['文艺','诗意','独立','文艺片','arthouse'])?'文艺':'';
 const palette=has(['黑金','金色','gold','black'])?'gold':has(['蓝色','冷色','冰冷','blue','cool'])?'cool':has(['红色','猩红','red'])?'red':has(['粉色','柔和','pink','soft'])?'soft':'';
 const layout=has(['竖排','竖版','vertical'])?'vertical':has(['横排','横版','horizontal'])?'horizontal':has(['紧凑','压迫','密集','tight'])?'tight':has(['留白','极简','minimal','留出空间'])?'open':'';
 const weight=has(['粗体','厚重','强烈','bold','heavy'])?'bold':has(['细体','纤细','light','delicate'])?'light':'';
 return {mood,palette,layout,weight,raw:prompt};
}
function suggest(image,fonts,samples,language,requestedMood,title,round=0,semantic=null,options={}){
 const a=analyze(image,options.ratio);
 const intent=options.intent||parsePrompt(options.prompt||'');
 const auto=a.brightness<.34?'悬疑':a.warmth>.12?'浪漫':a.saturation<.14?'文艺':a.brightness>.68?'现代':'科幻';
 const first=semantic?.[0],second=semantic?.[1];
 const semanticUsable=first&&second&&first.score-second.score>=.045;
 const derived=options.derived&&(!options.derived.text||options.derived.text===title)?options.derived:null;
 const profile=root.GfiReferenceProfiles?.find(options.reference||title);
 const mood=requestedMood||intent.mood||profile?.mood||(semanticUsable?first.mood:null)||auto;
 const styleWeights={
  '悬疑':['艺术','衬线','黑体'],'浪漫':['手写','书法','衬线'],'文艺':['衬线','宋体','手写'],
  '现代':['无衬线','黑体','艺术'],'科幻':['无衬线','黑体','艺术'],'历史':['宋体','衬线','书法'],
  '武侠':['书法','手写','宋体'],'动作':['黑体','无衬线','艺术']
 };
 const weights=styleWeights[mood]||[];
 function variation(name){
  if(!round)return 0;let hash=2166136261;
  for(const ch of name+'|'+round)hash=Math.imul(hash^ch.codePointAt(0),16777619)>>>0;
  return (hash%1000)/650;
 }
 const profileFonts=root.GfiReferenceProfiles?.resolve(profile,fonts,title,language)||[];
 const preferred=[...(derived?.font?[derived.font]:[]),...profileFonts];
 const preferredRank=new Map(preferred.map((font,index)=>[font.name,preferred.length-index]));
 const qualityBias={
  'Noto Sans SC':-3.2,'Noto Sans TC':-2.8,'Noto Serif SC':-.8,
  'ZCOOL XiaoWei':2.8,'Ma Shan Zheng':2.7,'Zhi Mang Xing':2.6,
  'Liu Jian Mao Cao':2.4,'Long Cang':2.2,'WDXL Lubrifont SC':1.8,
  'Dancing Script':2.6,'Pacifico':2.5,'Lobster Two':2.2,'Caveat':2.1,
  'Playfair Display':1.8,'Cormorant Garamond':1.8,'Bebas Neue':1.7,
 };
 const candidates=fonts.flatMap(f=>{
  if(language&&f.lang!==language)return [];
  const text=title||(f.lang==='中文'&&options.sample)||samples[f.lang]||root.FontCatalog.sampleFor(f);
  const check=root.FontCatalog.checkCoverage(f,text);
  if(!check.known||check.missing.length)return [];
  const tags=f.tags+' '+f.aliases;
  const styleScore=weights.includes(f.style)?3-weights.indexOf(f.style):0;
  const familyScore=(preferredRank.get(f.name)||0)*7+(derived?.font?.name===f.name?80:0)+(derived?.glyphs?45:0);
  const quality=qualityBias[f.name]||0;
  const lengthFit=title&&title.length>8&&['无衬线','黑体','等宽'].includes(f.style)?1.2:0;
  const secondary=!requestedMood&&semanticUsable?semantic.slice(1,3).reduce((n,s,i)=>n+(tags.includes(s.mood)?1/(i+1):0),0):0;
  const preference=root.CreatorPreferences?.score(f,mood)||0;
  return [{font:f,text,score:(tags.includes(mood)?5:0)+styleScore+familyScore+quality+lengthFit+preference+secondary+variation(f.name)}];
 });
 const result=[],used=new Map();
 while(candidates.length&&result.length<6){
  candidates.sort((a,b)=>(b.score-2*(used.get(b.font.style)||0))-(a.score-2*(used.get(a.font.style)||0)));
  const {font:f,text}=candidates.shift();used.set(f.style,(used.get(f.style)||0)+1);
  const safeRegions=a.regions.filter(candidate=>candidate.y<=35||candidate.y>=75);
  const useProfileLayout=profile&&!derived;
  const region=useProfileLayout ? {...a.regions[0],...profile.layout}
    : (safeRegions.length?safeRegions:a.regions)[Math.min(Math.floor(result.length/2),(safeRegions.length?safeRegions:a.regions).length-1)];
  const dark = region.mean < .48;
  const palette = dark
    ? ['#f6e3b0', '#e8b86a', '#f5f0df', '#d9e8e9', '#f2c3a0', '#ffffff']
    : ['#171a20', '#34251f', '#193b55', '#50213b', '#283b2d', '#121212'];
  const variants = [
    {align:'center', size:1, tracking:1},
    {align:'left', size:.82, tracking:1.15},
    {align:'center', size:.72, tracking:1.35},
    {align:'right', size:.9, tracking:.9},
    {align:'center', size:.62, tracking:1.6},
    {align:'left', size:.76, tracking:.78},
  ];
  const variant = useProfileLayout ? {...variants[0], ...profile.layout} : variants[result.length % variants.length];
  const promptColor=intent.palette==='gold'?'#e8b86a':intent.palette==='cool'?'#d9efff':intent.palette==='red'?'#e85b57':intent.palette==='soft'?'#f0c8d2':'';
  const color = colorFor(region,derived?.style?.color||promptColor||profile?.color,palette[result.length % palette.length]);
  const shadow = derived?.profile?.shadow || profile?.shadow || (dark?'0 2px 10px #000b':'0 1px 8px #fff8');
  const weightsForFont=root.GfiFontWeights?.[f.name]||[400];
  const weight=weightsForFont.reduce((best,value)=>Math.abs(value-(mood==='动作'||mood==='现代'?700:400))<Math.abs(best-(mood==='动作'||mood==='现代'?700:400))?value:best,weightsForFont[0]);
  const direction=intent.layout==='vertical'?'vertical':intent.layout==='horizontal'?'horizontal':undefined;
  const size=intent.layout==='tight'?variant.size*1.08:intent.layout==='open'?variant.size*.88:variant.size;
  result.push({font:f,text,x:region.x,y:region.y,color,mood,align:variant.align,direction,
    size, tracking:intent.layout==='tight'?Math.max(.4,variant.tracking-.35):variant.tracking, weight, contrast:dark?'light-on-dark':'dark-on-light',
    shadow, referenceProfile:derived?.profile?.id||profile?.id||null,
    derivedGlyphs:derived?.glyphs?variantGlyphs(derived.glyphs,result.length,profile?.key||derived.profile?.key):null,
    profileKey:profile?.key||derived?.profile?.key||null,
    profileConfidence:derived ? 'derived_reference' : profile ? 'title_reference' : 'visual_heuristic'});
 }
 return {analysis:a,mood,intent,automatic:!requestedMood&&!intent.mood,ai:Boolean(semanticUsable&&!requestedMood),
   reference:profile?{title:profile.sourceRecord?.title||profile.aliases?.[0]||title,key:profile.key,candidates:profileFonts.length,callable:profile.callable!==false}:null,
   results:result};
}
root.ImageMatch={analyze,suggest,parsePrompt};
})(globalThis);
