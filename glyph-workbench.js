(function(){
  const by=id=>document.getElementById(id);
  const side=96, defaultRefs='繁花永国青舞泉飞石山春秋月江想海';
  const output=by('glyphOutput'), details=by('glyphDetails');
  const optionFonts=new Map(FontCatalog.fonts.map(font=>[font.name,font]));
  let request=0,activeWorker,result=null,styleResult=null,derivedResult=null,resultBaseFont=null;
  function canvas(width=side,height=side){
    const node=document.createElement('canvas');
    node.width=width;node.height=height;return node;
  }
  function status(message){by('glyphStatus').textContent=message;}
  function covers(font,text){
    const result=FontCatalog.checkCoverage(font,text);
    return result.known&&result.missing.length===0;
  }
  function label(text,node){
    const wrap=document.createElement('label');
    wrap.append(text,node);return wrap;
  }
  function updateFontOptions(family='Ma Shan Zheng'){
    const chooser=by('glyphFont');
    const list=FontCatalog.fonts.slice().sort((a,b)=>{
      const score=f=>(saved.includes(f.name)?2:0)+(f.lang==='中文'?1:0);
      return score(b)-score(a);
    });
    chooser.replaceChildren(...list.map(font=>{
      const option=document.createElement('option');
      option.value=font.name;
      option.textContent=(saved.includes(font.name)?'♡ ':'')+font.name+' · '+font.lang;
      return option;
    }));
    chooser.value=optionFonts.has(family)?family:'Ma Shan Zheng';
  }
  function clear(){
    request++;
    if(activeWorker)activeWorker.terminate();
    activeWorker=null;result=null;styleResult=null;derivedResult=null;resultBaseFont=null;output.hidden=true;details.replaceChildren();
    by('glyphRun').disabled=false;by('glyphDownload').disabled=true;by('glyphEdit').hidden=true;
  }
  const styleChoice=by('glyphStyle');
  styleChoice.add(new Option('AI 自动参考库','__auto__'));
  for(const style of Object.values(TitleStyles.styles)){
    styleChoice.add(new Option('《'+style.reference+'》灵感 · '+style.label,style.id));
  }
  function syncMode(){
    const mode=by('glyphMode').value;
    by('glyphFontFields').hidden=mode!=='font';
    by('glyphSamplesFields').hidden=mode!=='samples';
    by('glyphStyleFields').hidden=mode!=='style';
    by('glyphRun').textContent=mode==='style'?'生成并预览新字':'生成字形候选';
    if(mode==='style')updateStyleInfo();
    status(mode==='samples'?'导入单字 PNG 后生成字形候选。':mode==='style'?'输入标题后，从内部参考字形库自动选择基础字形。':'输入你的标题后生成。');
  }
  function updateStyleInfo(){
    const style=TitleStyles.styles[styleChoice.value];
    by('glyphStyleInfo').textContent=style?style.description+' 内部参考方案。':'系统会按标题文字和已收录参考字形自动选择可覆盖的基础字形。';
  }
  function drawStyle(){
    const {style,text}=styleResult;
    const sourceLabel=styleResult.assetSource?' · 已使用参考海报轮廓':' · 原创风格变体';
    details.replaceChildren();
    const provenance=document.createElement('span');
    provenance.textContent=styleResult.assetSource?'参考海报轮廓已接入 · 新字由轮廓模型推导':'当前没有可读取的参考海报，已使用可编辑的风格推导';
    if(!styleResult.assetSource)provenance.className='needsReview';
    details.append(provenance);
    for(const item of styleResult.glyphs||[]){
      const chip=document.createElement('span');chip.textContent=item.character+' · '+(item.origin||'推导字形');
      if(item.origin!=='参考海报字形')chip.className='needsReview';
      details.append(chip);
    }
    if(styleResult.glyphs?.length){
      draw(styleResult.glyphs,styleResult.profile?.key);
      status('已生成「'+text+'」 · '+style.label+sourceLabel+' · 基础字形 '+styleResult.font.name+' · 可继续编辑。');
      return;
    }
    output.width=style.direction==='vertical'?320:960;
    output.height=style.direction==='vertical'?720:250;
    const context=output.getContext('2d');
    context.save();
    if(styleResult.profile?.id==='anora'){
      context.shadowColor='#f4a0b4aa';context.shadowBlur=14;context.shadowOffsetY=2;
    }
    if(styleResult.profile?.id==='anora')context.fontStyle='italic';
    TitleStyles.paintSample(output,{...styleResult,color:by('glyphColor').value});
    context.restore();
    output.hidden=false;by('glyphDownload').disabled=false;by('glyphEdit').hidden=false;
    status('已生成「'+text+'」 · '+style.label+sourceLabel+' · 基础字形 '+styleResult.font.name+' · 可继续编辑。');
  }
  async function applyWorkStyle(text,version){
    const reference=by('glyphReferenceWork').value.trim();
    const profile=globalThis.GfiReferenceProfiles?.find(reference)||globalThis.GfiReferenceProfiles?.find(text);
    const language=/[\p{Script=Han}]/u.test(text)?'中文':'英文';
    const internalFamilies=language==='中文'
      ? ['ZCOOL XiaoWei','Ma Shan Zheng','Zhi Mang Xing','Liu Jian Mao Cao','Long Cang','Noto Serif SC']
      : ['Dancing Script','Pacifico','Lobster Two','Playfair Display','Cormorant Garamond','Bebas Neue'];
    const internalFonts=profile
      ? globalThis.GfiReferenceProfiles.resolve(profile,FontCatalog.fonts,text,language)
      : internalFamilies.map(name=>optionFonts.get(name)).filter(Boolean);
    const requested=styleChoice.value==='__auto__';
    const style=requested?{
      id:'internal-auto',label:'AI 参考字形',reference:'内部参考库',example:text,
      direction:'horizontal',tracking:profile?.layout?.tracking||2,
      color:profile?.color||'#e7dbca',
      description:'从内部参考字形中选择可覆盖标题的基础字形，并保留可编辑输出。',
    }:TitleStyles.styles[styleChoice.value];
    const board=style?.board?coverBoards[style.board]:coverBoards.screen;
    const font=requested
      ? internalFonts.find(candidate=>covers(candidate,text))
      : TitleStyles.chooseFont(style,board.fonts,text,FontCatalog);
    if(!font)throw Error('此风格的基础字体未完整覆盖「'+text+'」。请换用能覆盖标题的字体或调整文字。');
    const weight=fontWeightFor(font,style.weight);
    await loadFace(font,text,weight);
    if(version!==request)return;
    const assetResult=await deriveFromReferenceAsset(font,text,profile);
    const glyphs=assetResult?.glyphs||renderStyleGlyphs(font,text,profile,language);
    const resolvedFont=assetResult?.font||font;
    styleResult={style,font:resolvedFont,text,weight,profile,reference,glyphs,assetSource:assetResult?.source||null};
    derivedResult={text,glyphs,font:resolvedFont,color:style.color,style,profile,assetSource:assetResult?.source||null};
    drawStyle();
    document.dispatchEvent(new CustomEvent('gfi-derived-title',{detail:{text,reference,font:resolvedFont,profile,assetSource:assetResult?.source||null}}));
    by('glyphRun').disabled=false;
  }
  function addSample(){
    if(by('glyphSamples').childElementCount>=4)return;
    const row=document.createElement('div');row.className='glyphSampleRow';
    const char=document.createElement('input');char.className='glyphChar';char.placeholder='如 繁';
    const file=document.createElement('input');file.type='file';file.accept='image/png';file.className='glyphSampleFile';
    const remove=document.createElement('button');remove.type='button';remove.textContent='移除';
    remove.onclick=()=>{row.remove();clear();by('glyphAdd').disabled=false;};
    char.addEventListener('input',clear);file.addEventListener('change',clear);
    row.append(label('参考字',char),label('单字透明 PNG',file),remove);
    by('glyphSamples').append(row);by('glyphAdd').disabled=by('glyphSamples').childElementCount>=4;
  }
  by('glyphAdd').onclick=addSample;
  for(let i=0;i<2;i++)addSample();
  updateFontOptions();syncMode();
  by('glyphMode').onchange=()=>{clear();syncMode();};
  styleChoice.onchange=()=>{clear();updateStyleInfo();const style=TitleStyles.styles[styleChoice.value];if(style)by('glyphColor').value=style.color;};
  by('glyphTitle').addEventListener('keydown',event=>{
    if(event.key==='Enter'&&!event.isComposing&&!by('glyphRun').disabled)by('glyphRun').click();
  });
  by('glyphEdit').onclick=()=>{
    if(!styleResult)return;
    const {style,font,text,weight}=styleResult;
    openEditor(font,{text,weight,titleStyle:style.id,color:by('glyphColor').value,direction:style.direction,
      tracking:style.tracking,size:124,resolution:coverBoards[style.board||'screen'].resolution,transparent:true});
  };
  for(const id of ['glyphTitle','glyphReferenceWork','glyphFont','glyphReference'])by(id).addEventListener('input',clear);
  by('glyphFont').addEventListener('focus',()=>updateFontOptions(by('glyphFont').value));
  by('glyphColor').oninput=()=>{if(styleResult)drawStyle();else if(result)draw(result);};

  function alphaOf(ctx,width,height){
    const pixels=ctx.getImageData(0,0,width,height).data;
    return Uint8Array.from({length:width*height},(_,i)=>pixels[i*4+3]);
  }
  function bounds(mask,width,height){
    let x0=width,y0=height,x1=-1,y1=-1;
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      if(mask[y*width+x]<32)continue;
      x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
    }
    if(x1<0)throw new Error('参考样本没有可见笔画。');
    return {x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};
  }
  async function loadFace(font,text,weight=400){
    await loadFont(font,weight);
    const faces=await document.fonts.load(weight+' 72px "'+font.name+'"',text);
    if(!faces.length)throw new Error('无法加载 '+font.name+'，请检查网络。');
  }
  function renderGlyph(font,character){
    const node=canvas(),ctx=node.getContext('2d',{willReadFrequently:true});
    ctx.font='72px "'+font.name+'"';ctx.fillStyle='#fff';
    const metrics=ctx.measureText(character);
    const x=(side-metrics.actualBoundingBoxLeft-metrics.actualBoundingBoxRight)/2+metrics.actualBoundingBoxLeft;
    const y=(side-metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2+metrics.actualBoundingBoxAscent;
    ctx.fillText(character,x,y);
    return alphaOf(ctx,side,side);
  }
  function styleModel(profile, language){
    const key=profile?.key||'song';
    const models={
      ink:{width:.9,height:1.08,shear:-.04,strokeX:1,strokeY:0},
      seal:{width:1.02,height:1.04,shear:0,strokeX:1,strokeY:0},
      song:{width:1.02,height:.98,shear:0,strokeX:0,strokeY:0},
      bold:{width:1.14,height:1.04,shear:0,strokeX:3,strokeY:2},
      grid:{width:.78,height:1.1,shear:0,strokeX:0,strokeY:0},
      playful:{width:1.06,height:.94,shear:.04,strokeX:1,strokeY:0},
      roman:{width:.96,height:1.04,shear:0,strokeX:0,strokeY:0},
      classic:{width:1,height:1,shear:0,strokeX:0,strokeY:0},
      editorial:{width:.92,height:1.06,shear:0,strokeX:0,strokeY:0},
      condensed:{width:.7,height:1.12,shear:0,strokeX:0,strokeY:0},
      ornate:{width:1.04,height:1.04,shear:.03,strokeX:1,strokeY:0},
      script:{width:1.12,height:.9,shear:.16,strokeX:0,strokeY:0},
      pop:{width:1.08,height:.96,shear:-.03,strokeX:1,strokeY:1},
      mono:{width:.9,height:1.02,shear:0,strokeX:0,strokeY:0},
    };
    return models[key]||models[language==='中文'?'song':'classic'];
  }
  function renderStyleGlyphs(font,text,profile,language){
    const model=styleModel(profile,language);
    return Array.from(text).map(character=>({character,mask:globalThis.GlyphModel?.reshape
      ? globalThis.GlyphModel.reshape(renderGlyph(font,character),model)
      : renderGlyph(font,character),origin:'原创风格变体 · 待复核'}));
  }
  async function deriveFromReferenceAsset(font,text,profile){
    const loader=globalThis.GfiReferenceAssetLoader;
    if(!loader||!profile?.assetUrls?.length||!globalThis.GlyphModel)return null;
    const extracted=await loader.extractProfile(profile);
    if(!extracted||extracted.quality<.5)return null;
    const refs=[...new Map(extracted.samples.map(sample=>[sample.character,sample])).values()];
    const characters=[...new Set([...Array.from(text),...refs.map(sample=>sample.character)])];
    const base=characters.every(character=>covers(font,character))?font:chooseBase(characters,font);
    if(!base)return null;
    await loadFace(base,characters.join(''));
    const pairs=refs.map(sample=>[renderGlyph(base,sample.character),sample.mask]);
    const model=globalThis.GlyphModel.fit(pairs),samples=new Map(refs.map(sample=>[sample.character,sample.mask]));
    const glyphs=Array.from(text).map(character=>({character,mask:samples.get(character)||globalThis.GlyphModel.predict(renderGlyph(base,character),model),origin:samples.has(character)?'参考海报字形':'海报轮廓推导 · 待复核'}));
    return {glyphs,font:base,source:extracted.url,quality:extracted.quality};
  }
  async function loadPicture(file){
    const url=URL.createObjectURL(file);
    try{
      const picture=await new Promise((resolve,reject)=>{
        const image=new Image();
        image.onload=()=>resolve(image);
        image.onerror=()=>reject(new Error('无法读取参考字 PNG。'));
        image.src=url;
      });
      const scale=Math.min(1,800/Math.max(picture.naturalWidth,picture.naturalHeight));
      const node=canvas(Math.max(1,Math.round(picture.naturalWidth*scale)),Math.max(1,Math.round(picture.naturalHeight*scale)));
      const ctx=node.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(picture,0,0,node.width,node.height);
      const mask=alphaOf(ctx,node.width,node.height);
      if(!mask.some(pixel=>pixel===0))throw new Error('参考字需要留有透明背景。');
      return {node,rect:bounds(mask,node.width,node.height)};
    }finally{URL.revokeObjectURL(url);}
  }
  function samplesFromInputs(){
    const samples=new Map();
    for(const row of by('glyphSamples').children){
      const char=row.querySelector('.glyphChar').value.trim(),file=row.querySelector('input[type=file]').files[0];
      if(!char&&!file)continue;
      if(!file||Array.from(char).length!==1)throw new Error('每个样本需要一张 PNG 和一个对应的字。');
      if(samples.has(char))throw new Error('参考字请勿重复。');
      samples.set(char,file);
    }
    if(!samples.size)throw new Error('请至少导入一个带透明背景的参考字。');
    return samples;
  }
  function chooseBase(characters,preferred){
    const sameLanguage=preferred?.lang||'中文';
    const styles=preferred?.style==='宋体'?['宋体','楷体']:['黑体','无衬线'];
    return FontCatalog.fonts.filter(font=>covers(font,characters.join(''))).sort((a,b)=>{
      const score=f=>(f.lang===sameLanguage?5:0)+(styles.includes(f.style)?3:0)
        +(['Noto Sans SC','Noto Serif SC'].includes(f.name)?2:0);
      return score(b)-score(a);
    })[0];
  }
  function alignImage(picture,scale){
    const node=canvas(),ctx=node.getContext('2d',{willReadFrequently:true}),rect=picture.rect;
    const w=Math.max(1,Math.round(rect.w*scale)),h=Math.max(1,Math.round(rect.h*scale));
    ctx.drawImage(picture.node,rect.x,rect.y,rect.w,rect.h,Math.floor((side-w)/2),Math.floor((side-h)/2),w,h);
    return alphaOf(ctx,side,side);
  }
  function draw(items,effectKey=null){
    if(effectKey&&globalThis.GfiGlyphStyleEngine?.paint){
      globalThis.GfiGlyphStyleEngine.paint(output,items,by('glyphColor').value,effectKey);
      output.hidden=false;by('glyphDownload').disabled=false;return;
    }
    output.width=side*items.length;output.height=side;
    const ctx=output.getContext('2d');
    const hex=by('glyphColor').value;
    const channels=[1,3,5].map(index=>parseInt(hex.slice(index,index+2),16));
    for(const [column,item] of items.entries()){
      const pixels=ctx.createImageData(side,side);
      item.mask.forEach((opacity,index)=>{
        pixels.data.set(channels,index*4);pixels.data[index*4+3]=opacity;
      });
      ctx.putImageData(pixels,side*column,0);
    }
    output.hidden=false;by('glyphDownload').disabled=false;
  }
  function finish(items,message){
    result=items;derivedResult={text:by('glyphTitle').value.trim(),glyphs:items,font:resultBaseFont,color:by('glyphColor').value};draw(items);
    for(const item of items){
      const chip=document.createElement('span');chip.textContent=item.character+' · '+item.origin;
      if(item.origin!=='原字形')chip.className='needsReview';
      details.append(chip);
    }
    status(message);by('glyphRun').disabled=false;
  }
  by('glyphRun').onclick=async()=>{
    clear();const version=request;
    const text=by('glyphTitle').value.trim(),chars=Array.from(text);
    const mode=by('glyphMode').value,fromImages=mode==='samples';
    if(mode==='style'){
      if(!text||chars.length>60){status('请输入 1–60 个字符作为标题。');return;}
      by('glyphRun').disabled=true;status('正在加载标题字体…');
      try{await applyWorkStyle(text,version);}
      catch(error){if(version===request){status(error.message);by('glyphRun').disabled=false;}}
      return;
    }
    if(!chars.length||chars.length>24||chars.some(char=>/\s/u.test(char))){
      status('请输入 1–24 个连续文字，去掉空白。');return;
    }
    by('glyphRun').disabled=true;
    status('正在准备参考字和基础字形…');
    try{
      const style=fromImages?null:optionFonts.get(by('glyphFont').value);
      const present=style?new Set(chars.filter(char=>covers(style,char))):new Set();
      const needed=[...new Set(chars.filter(char=>!present.has(char)))];
      if(!needed.length){
        await loadFace(style,chars.join(''));
        if(version!==request)return;
        resultBaseFont=style;
        finish(chars.map(character=>({character,mask:renderGlyph(style,character),origin:'原字形'})),
          '所选字体完整覆盖标题，已使用原字形。');
        return;
      }
      if(fromImages&&!by('glyphRightsConfirm').checked){
        throw new Error('高保真模式需要确认你拥有参考字标或字体样本的使用权。');
      }
      const images=fromImages?samplesFromInputs():null;
      const entered=Array.from(by('glyphReference').value.trim());
      const refs=images?[...images.keys()]:[...new Set(entered.length?entered:defaultRefs)]
        .filter(char=>!needed.includes(char)&&!(/\s/u.test(char))&&covers(style,char)).slice(0,12);
      if(!refs.length)throw new Error('所选字体缺少可用参考字。可填写原字体包含的参考字，或导入单字 PNG。');
      const base=chooseBase([...new Set([...needed,...refs])],style);
      if(!base)throw new Error('目录里暂缺同时覆盖这些参考字和新字的基础字体。');
      resultBaseFont=base;
      await Promise.all([
        loadFace(base,[...needed,...refs].join('')),
        style?loadFace(style,[...present,...refs].join('')):Promise.resolve(),
      ]);
      const baseline=new Map([...needed,...refs].map(char=>[char,renderGlyph(base,char)]));
      const references=new Map();
      if(images){
        const pictures=await Promise.all(refs.map(char=>loadPicture(images.get(char))));
        const scales=pictures.map((picture,i)=>bounds(baseline.get(refs[i]),side,side).h/picture.rect.h).sort((a,b)=>a-b);
        const common=Math.min(scales[Math.floor(scales.length/2)],84/Math.max(...pictures.flatMap(p=>[p.rect.w,p.rect.h])));
        refs.forEach((char,i)=>references.set(char,alignImage(pictures[i],common)));
      }else refs.forEach(char=>references.set(char,renderGlyph(style,char)));
      if(version!==request)return;
      status('正在本机学习参考字的轮廓…');
      const worker=new Worker('glyph-worker.js?v=1');activeWorker=worker;
      worker.onmessage=({data})=>{
        if(version!==request)return;
        worker.terminate();activeWorker=null;
        if(data.error){status(data.error);by('glyphRun').disabled=false;return;}
        const inferred=new Map(needed.map((char,i)=>[char,data.outputs[i]]));
        const items=chars.map(character=>{
          if(present.has(character))return {character,mask:renderGlyph(style,character),origin:'原字形'};
          const mask=inferred.get(character),unchanged=mask.every((value,index)=>value===baseline.get(character)[index]);
          return {character,mask,origin:unchanged?'基础字形 · 待复核':'推导候选 · 待复核'};
        });
        finish(items,'已参考 '+refs.length+' 个字生成候选。'+(data.method==='local'?'已应用局部轮廓修正。':'已应用整体轮廓拟合。')+
          ' 样式相似度会随参考字变化，导出前请逐字检查。');
      };
      worker.onerror=()=>{
        if(version!==request)return;
        worker.terminate();activeWorker=null;by('glyphRun').disabled=false;
        status('浏览器无法运行字形推导。可以稍后重试。');
      };
      worker.postMessage({references:refs.map(char=>[baseline.get(char),references.get(char)]),characters:needed.map(char=>baseline.get(char))});
    }catch(error){
      if(version!==request)return;
      status(error.message||'准备参考字失败。');by('glyphRun').disabled=false;
    }
  };
  by('glyphDownload').onclick=()=>{
    if(!result&&!styleResult)return;
    output.toBlob(blob=>{
      if(!blob)return;
      const url=URL.createObjectURL(blob),link=document.createElement('a');
      link.href=url;link.download=styleResult?'styled-title.png':'glyph-candidates.png';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    },'image/png');
  };
  function useStyle(id,text){
    const style=TitleStyles.styles[id];
    if(!style)return;
    clear();by('glyphMode').value='style';styleChoice.value=id;syncMode();
    by('glyphTitle').value=text||by('matchTitle').value.trim()||style.example;
    by('glyphColor').value=style.color;
    by('glyphInference').scrollIntoView({block:'start'});
    by('glyphTitle').focus({preventScroll:true});
    by('glyphRun').click();
  }
  function useReference(text,reference=''){
    clear();
    by('glyphMode').value='style';
    styleChoice.value='__auto__';
    syncMode();
    by('glyphReferenceWork').value=reference;
    by('glyphTitle').value=text||by('matchTitle').value.trim()||'动静等观';
    by('glyphInference').scrollIntoView({block:'start'});
    by('glyphTitle').focus({preventScroll:true});
    by('glyphRun').click();
  }
  window.GlyphWorkbench={
    useStyle,
    useReference,
    current(){return styleResult?{...styleResult}:derivedResult?{...derivedResult}:null;},
    useFont(font,text){
      clear();by('glyphMode').value='font';syncMode();updateFontOptions(font.name);
      if(text)by('glyphTitle').value=Array.from(text).slice(0,24).join('');
      by('glyphInference').scrollIntoView({block:'start'});by('glyphTitle').focus({preventScroll:true});
      status('已选 '+font.name+'。输入标题后生成。');
    },
  };
  function openLinkedStyle(){
    const id=location.hash.slice('#style-'.length);
    if(location.hash.startsWith('#style-')&&TitleStyles.styles[id])useStyle(id);
  }
  window.addEventListener('hashchange',openLinkedStyle);
  openLinkedStyle();
})();
