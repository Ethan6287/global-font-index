(function(){
  const by=id=>document.getElementById(id), canvas=by('trainingCanvas'), ctx=canvas.getContext('2d');
  if(!canvas)return;
  const storeKey='gfi-training-samples-v1';
  let media=null, mediaUrl='', sourceType='', box={x:.12,y:.28,w:.76,h:.28}, drag=null, samples=[];
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const status=message=>by('trainingStatus').textContent=message;
  const checked=name=>[...document.querySelectorAll('input[name="'+name+'"]:checked')].map(input=>input.value);
  const tags=()=>({mediumTypes:checked('trainingMedium'),genres:checked('trainingGenre'),visualStyles:checked('trainingVisual'),moods:checked('trainingMoodTag')});
  const hasStyleTags=()=>tags().visualStyles.length>0||tags().genres.length>0||tags().moods.length>0||Boolean(by('trainingMood').value);
  function readStore(){try{const value=JSON.parse(localStorage.getItem(storeKey)||'[]');return Array.isArray(value)?value:[]}catch{return[]}}
  function writeStore(){try{localStorage.setItem(storeKey,JSON.stringify(samples));return true}catch{return false}}
  function sourceSize(){return media?.videoWidth?{width:media.videoWidth,height:media.videoHeight}:{width:media?.naturalWidth||canvas.width,height:media?.naturalHeight||canvas.height}}
  function draw(){
    if(!media)return;
    const size=sourceSize(),scale=Math.min(1,1100/Math.max(size.width,size.height));
    canvas.width=Math.max(1,Math.round(size.width*scale));canvas.height=Math.max(1,Math.round(size.height*scale));
    ctx.drawImage(media,0,0,canvas.width,canvas.height);
    const x=box.x*canvas.width,y=box.y*canvas.height,w=box.w*canvas.width,h=box.h*canvas.height;
    ctx.fillStyle='rgba(0,0,0,.48)';ctx.fillRect(0,0,canvas.width,y);ctx.fillRect(0,y,x,h);ctx.fillRect(x+w,y,canvas.width-x-w,h);ctx.fillRect(0,y+h,canvas.width,canvas.height-y-h);
    ctx.strokeStyle='#f0c783';ctx.lineWidth=Math.max(2,canvas.width/500);ctx.strokeRect(x,y,w,h);
    by('trainingSave').disabled=!media||!by('trainingText').value.trim()||!hasStyleTags();
  }
  function point(event){const r=canvas.getBoundingClientRect();return{x:clamp((event.clientX-r.left)/r.width,0,1),y:clamp((event.clientY-r.top)/r.height,0,1)}}
  canvas.addEventListener('pointerdown',event=>{if(!media)return;drag=point(event);canvas.setPointerCapture(event.pointerId)});
  canvas.addEventListener('pointermove',event=>{if(!drag)return;const p=point(event);box={x:Math.min(drag.x,p.x),y:Math.min(drag.y,p.y),w:Math.max(.01,Math.abs(p.x-drag.x)),h:Math.max(.01,Math.abs(p.y-drag.y))};box.x=Math.min(box.x,1-box.w);box.y=Math.min(box.y,1-box.h);draw()});
  const end=()=>{if(drag){drag=null;status('标题区域已框选，请填写标签并保存。')}};canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
  function cropData(){
    const size=sourceSize(),c=document.createElement('canvas'),scale=Math.min(1,900/Math.max(size.width*box.w,size.height*box.h));
    c.width=Math.max(1,Math.round(size.width*box.w*scale));c.height=Math.max(1,Math.round(size.height*box.h*scale));
    c.getContext('2d').drawImage(media,size.width*box.x,size.height*box.y,size.width*box.w,size.height*box.h,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.86);
  }
  function renderSamples(){
    const wrap=by('trainingSamples');wrap.replaceChildren();
    if(!samples.length){wrap.append(Object.assign(document.createElement('p'),{className:'notice',textContent:'还没有训练样本。每保存一条，系统就多一条可用于训练的数据。'}));return}
    samples.slice().reverse().forEach(sample=>{
      const card=document.createElement('article');card.className='trainingSample';
      if(sample.cropData){const image=new Image();image.src=sample.cropData;card.append(image)}
      const title=document.createElement('strong');title.textContent=sample.title;card.append(title);
      const styleTags=[...(sample.mediumTypes||[]),...(sample.genres||[]),...(sample.visualStyles||[]),...(sample.moods||[])];
      if(!styleTags.length&&sample.mood)styleTags.push(sample.mood);
      const info=document.createElement('p');info.textContent=[sample.category,styleTags.join(' / '),sample.palette,sample.layout,sample.trainingEligible?'可训练':'待核实'].filter(Boolean).join(' · ');card.append(info);
      const remove=document.createElement('button');remove.type='button';remove.textContent='删除';remove.onclick=()=>{samples=samples.filter(item=>item.id!==sample.id);writeStore();renderSamples()};card.append(remove);wrap.append(card);
    });
  }
  function loadImage(file){
    if(mediaUrl)URL.revokeObjectURL(mediaUrl);mediaUrl=URL.createObjectURL(file);sourceType=file.type.startsWith('video/')?'video':'image';
    if(sourceType==='image'){
      const image=new Image();image.onload=()=>{media=image;by('trainingStage').hidden=false;by('trainingTimeField').hidden=true;draw();status('图片已载入，请在画面上拖动框选标题区域。')};image.onerror=()=>status('图片无法读取，请换用常见格式。');image.src=mediaUrl;
    }else{
      const video=document.createElement('video');video.muted=true;video.playsInline=true;video.preload='metadata';video.onloadedmetadata=()=>{media=video;by('trainingTime').max=String(video.duration||1);by('trainingTime').value=String(Math.min(video.duration||1,(video.duration||1)*.5));by('trainingTimeField').hidden=false;video.currentTime=Number(by('trainingTime').value)};video.onseeked=()=>{by('trainingStage').hidden=false;draw();status('视频帧已载入，请拖动时间轴选择更合适的画面，再框选标题。')};video.onerror=()=>status('视频无法读取，请换用 MP4、MOV 或 WebM。');video.src=mediaUrl;video.load();
    }
  }
  by('trainingFile').onchange=()=>{const file=by('trainingFile').files[0];if(file)loadImage(file)};
  by('trainingTime').oninput=()=>{if(media?.videoWidth){by('trainingTimeValue').textContent=Number(by('trainingTime').value).toFixed(2)+' 秒';media.currentTime=Number(by('trainingTime').value)}};
  ['trainingText','trainingMood','trainingRights'].forEach(id=>by(id).addEventListener('input',draw));
  document.querySelectorAll('.tagField input[type="checkbox"]').forEach(input=>input.addEventListener('change',draw));
  by('trainingSave').onclick=()=>{
    const tagData=tags(); if(!media||!by('trainingText').value.trim()||!hasStyleTags()){status('请先上传素材、填写标题，并至少选择一个题材、视觉风格或情绪标签。');return}
    const rightsStatus=by('trainingRights').value,size=sourceSize();const sample={id:'train-'+Date.now(),title:by('trainingText').value.trim(),category:by('trainingCategory').value,mediumTypes:tagData.mediumTypes,genres:tagData.genres,visualStyles:tagData.visualStyles,moods:tagData.moods,mood:tagData.moods[0]||by('trainingMood').value,palette:by('trainingPalette').value.trim(),layout:by('trainingLayout').value.trim(),reference:by('trainingReference').value.trim(),source:by('trainingSource').value.trim(),sourceType,frameTime:sourceType==='video'?Number(by('trainingTime').value):null,box:{...box},imageWidth:size.width,imageHeight:size.height,cropData:cropData(),createdAt:new Date().toISOString(),rightsStatus,trainingEligible:['licensed','owned','public_domain'].includes(rightsStatus)};
    samples.push(sample);if(!writeStore()){status('样本已生成，但浏览器存储空间不足。请立即点击“导出训练数据”。')}else status(sample.trainingEligible?'训练样本已保存，可用于后续训练。':'样本已保存为待核实参考，不会进入训练集。');renderSamples();
  };
  by('trainingExport').onclick=()=>{if(!samples.length){status('还没有可导出的训练样本。');return}const blob=new Blob([JSON.stringify({schemaVersion:'gfi-training-v1',samples},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='gfi-training-samples.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
  by('trainingImport').onchange=async()=>{const file=by('trainingImport').files[0];if(!file)return;try{const value=JSON.parse(await file.text()),incoming=Array.isArray(value)?value:value.samples;if(!Array.isArray(incoming))throw Error();samples=[...samples,...incoming.filter(item=>item?.title&&item?.box)];writeStore();renderSamples();status('训练数据已导入 '+incoming.length+' 条。')}catch{status('训练数据文件格式不正确。')}by('trainingImport').value=''};
  samples=readStore();renderSamples();draw();
})();
