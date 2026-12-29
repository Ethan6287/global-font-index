(function(){
 const by=id=>document.getElementById(id);
 const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
 const button=(label,fn)=>{const e=make('button',label);e.type='button';e.onclick=fn;return e};

 // Local video frame selection
 const video=by('videoPreview');
 let videoUrl='',videoVersion=0,frameRequest=0;
 function clearVideo(){
  videoVersion++;frameRequest++;video.pause();video.removeAttribute('src');video.load();
  if(videoUrl)URL.revokeObjectURL(videoUrl);videoUrl='';
  by('videoFile').value='';by('videoStage').hidden=true;by('captureFrame').disabled=true;
  by('videoStatus').textContent='选择本地视频后，可定位画面并截取一帧。';
 }
 function loadVideo(file){
  if(!file)return;
  const version=++videoVersion,request=++frameRequest;
  backgroundVersion++;
  video.pause();if(videoUrl)URL.revokeObjectURL(videoUrl);
  videoUrl=URL.createObjectURL(file);by('videoStage').hidden=false;
  by('captureFrame').disabled=true;by('videoStatus').textContent='正在读取视频…';
  video.src=videoUrl;video.load();
  by('matchFileStatus').textContent='正在检查视频的代表画面…';
  selectRepresentative(videoUrl,version,request);
 }
 by('videoFile').onchange=()=>loadVideo(by('videoFile').files[0]);

 function waitEvent(target,name,start){
  return new Promise((resolve,reject)=>{
   const timeout=setTimeout(()=>finish(false),6500);
   function success(){finish(true)}
   function error(){finish(false)}
   function finish(ok){
    clearTimeout(timeout);
    target.removeEventListener(name,success);target.removeEventListener('error',error);
    if(ok)resolve();else reject(new Error('无法读取视频画面'));
   }
   target.addEventListener(name,success,{once:true});
   target.addEventListener('error',error,{once:true});
   if(start)start();
  });
 }
 function frameCanvas(source,maxSide){
  const canvas=make('canvas'),scale=Math.min(1,maxSide/Math.max(source.videoWidth,source.videoHeight));
  canvas.width=Math.max(1,Math.round(source.videoWidth*scale));
  canvas.height=Math.max(1,Math.round(source.videoHeight*scale));
  canvas.getContext('2d').drawImage(source,0,0,canvas.width,canvas.height);
  return canvas;
 }
 function frameScore(source){
  const analysis=ImageMatch.analyze(frameCanvas(source,320),coverBoards[by('matchDomain').value]?.ratio);
  const exposure = analysis.brightness<.1||analysis.brightness>.93?-.8:0;
  const texture = analysis.detail<.007?-.4:0;
  return analysis.regions[0].score+exposure+texture+Math.min(.1,analysis.detail);
 }
 async function selectRepresentative(url,version,request){
  const sampler=make('video');sampler.muted=true;sampler.playsInline=true;sampler.preload='auto';
  let best;
  try{
   await waitEvent(sampler,'loadeddata',()=>{sampler.src=url;sampler.load()});
   const duration=sampler.duration;
   const times=Number.isFinite(duration)&&duration>.5?[.2,.5,.8].map(part=>duration*part):[0];
   for(const time of times){
    if(version!==videoVersion||request!==frameRequest)return;
    if(Math.abs(sampler.currentTime-time)>.03){
     await waitEvent(sampler,'seeked',()=>{sampler.currentTime=time});
    }
    const score=frameScore(sampler);
    if(!best||score>best.score)best={score,time,canvas:frameCanvas(sampler,1920)};
   }
   if(!best||version!==videoVersion||request!==frameRequest)return;
   const blob=await new Promise(resolve=>best.canvas.toBlob(resolve,'image/jpeg',.94));
   if(!blob||version!==videoVersion||request!==frameRequest)return;
   await setBackgroundBlob(blob,true);
   if(version!==videoVersion||request!==frameRequest)return;
   const message='已挑选约 '+best.time.toFixed(1)+' 秒处的画面，标题方案已生成。';
   by('videoStatus').textContent=message;by('matchFileStatus').textContent=message;
  }catch{
   if(version===videoVersion&&request===frameRequest){
    const message='自动选帧未完成，可展开「本地视频截帧」手动选择画面。';
    by('videoPanel').open=true;
    by('videoStatus').textContent=message;by('matchFileStatus').textContent=message;
   }
  }finally{sampler.removeAttribute('src');sampler.load()}
 }
 by('matchFile').onchange=async()=>{
  const file=by('matchFile').files[0];if(!file)return;
  if(file.type.startsWith('video/')||/\.(mp4|m4v|mov|webm|ogv|mkv|avi)$/i.test(file.name)){loadVideo(file);return}
  clearVideo();
  by('matchFileStatus').textContent='正在把图片上传到本工具…';
  try{
   await setBackgroundBlob(file,true);
   if(by('matchFile').files[0]===file)by('matchFileStatus').textContent='图片已上传到本工具，标题方案已生成。';
  }catch{
   if(by('matchFile').files[0]===file)by('matchFileStatus').textContent='无法读取图片，请使用浏览器支持的文件格式。';
  }
 };
 function updateTime(){
  if(!Number.isFinite(video.duration))return;
  by('videoSeek').max=String(video.duration);by('videoSeek').value=String(video.currentTime);
  by('videoTime').textContent=video.currentTime.toFixed(2)+' / '+video.duration.toFixed(2)+' 秒';
 }
 video.addEventListener('loadeddata',()=>{
  updateTime();by('captureFrame').disabled=false;by('videoStatus').textContent='定位到需要的画面后截取。';
 });
 video.addEventListener('canplay',()=>{if(videoUrl)by('captureFrame').disabled=false});
 video.addEventListener('loadedmetadata',updateTime);
 video.addEventListener('timeupdate',updateTime);
 video.addEventListener('seeking',()=>{by('captureFrame').disabled=true});
 video.addEventListener('seeked',()=>{updateTime();by('captureFrame').disabled=video.readyState<2});
 video.addEventListener('error',()=>{if(videoUrl){by('captureFrame').disabled=true;by('videoStatus').textContent='浏览器无法解码此视频，请尝试其他格式。'}});
 by('videoSeek').oninput=()=>{
  if(!videoUrl||!Number.isFinite(video.duration))return;
  frameRequest++;video.pause();const t=Number(by('videoSeek').value);
  by('videoTime').textContent=t.toFixed(2)+' / '+video.duration.toFixed(2)+' 秒';
  video.currentTime=t;
 };
 by('captureFrame').onclick=async()=>{
  if(!videoUrl||video.readyState<2||!video.videoWidth||video.seeking)return;
  video.pause();frameRequest++;const version=videoVersion,time=video.currentTime;
  by('captureFrame').disabled=true;by('videoStatus').textContent='正在截取画面…';
  try{
   const canvas=make('canvas'),scale=Math.min(1,1920/Math.max(video.videoWidth,video.videoHeight));
   canvas.width=Math.max(1,Math.round(video.videoWidth*scale));canvas.height=Math.max(1,Math.round(video.videoHeight*scale));
   canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.94));
   if(!blob)throw new Error('截帧失败');
   if(version!==videoVersion)return;
   await setBackgroundBlob(blob,true);if(version!==videoVersion)return;
   by('videoStatus').textContent='已截取 '+time.toFixed(2)+' 秒画面，已生成标题建议。';
  }catch{by('videoStatus').textContent='截帧失败，请重新选择视频或画面。'}
  finally{if(version===videoVersion)by('captureFrame').disabled=video.readyState<2}
 };
 by('upload').addEventListener('change',()=>{if(by('upload').files.length)clearVideo()});
 by('clear').addEventListener('click',clearVideo);
 document.querySelector('a[href="#videoPanel"]').addEventListener('click',()=>{by('videoPanel').open=true});

 // Compare up to four fonts with the same text and background
 function renderCompare(){
  by('compareCount').textContent=String(compareNames.length);
  const grid=by('compareGrid');grid.replaceChildren();
  if(!compareNames.length){grid.append(make('p','从字体画廊选择「加入对比」，最多可并排比较四款字体。'));return}
  for(const name of compareNames){
   const f=fonts.find(item=>item.name===name);if(!f)continue;
   const card=make('article',undefined,'card compareCard'),stage=make('div',undefined,'compareStage');
   if(bg)stage.style.backgroundImage='linear-gradient(#0003,#0003),url("'+bg+'")';
   const title=make('span',by('compareText').value);title.dir='auto';title.style.fontFamily='"'+f.name+'",serif';
   title.style.color=$('color').value;title.style.letterSpacing=$('spacing').value+'px';stage.append(title);
   const info=make('div',undefined,'compareInfo'),heading=make('strong',f.name);
   const result=FontCatalog.checkCoverage(f,by('compareText').value);
   const note=make('p',result.missing.length?'常规映射缺少 '+result.missing.join(' '):'输入字符均有常规映射。','notice');
   const actions=make('div',undefined,'rightsActions');
   actions.append(button('编辑',()=>{
    const title=by('compareText').value;by('compareDialog').close();
    openEditor(f,{text:title,color:$('color').value,x:50,y:50});
   }),button('移出',()=>toggleCompare(f)));
   info.append(heading,note,actions);card.append(stage,info);grid.append(card);loadFont(f).catch(()=>{});
  }
 }
 function toggleCompare(f){
  if(compareNames.includes(f.name))compareNames=compareNames.filter(n=>n!==f.name);
  else if(compareNames.length<4)compareNames.push(f.name);
  else{by('compareHint').textContent='最多选择四款字体，请先移出一款。';return}
  by('compareHint').textContent=compareNames.length?'已选 '+compareNames.length+' 款，可打开并排对比。':'尚未选择字体。';
  render();renderCompare();
 }
 window.toggleCompare=toggleCompare;
 by('compareOpen').onclick=()=>{
  if(!by('compareText').value)by('compareText').value=$('sample').value||(compareNames.length?FontCatalog.sampleFor(fonts.find(f=>f.name===compareNames[0])):'山河旧梦');
  renderCompare();by('compareDialog').showModal();
 };
 by('compareText').oninput=renderCompare;
 by('compareClose').onclick=()=>by('compareDialog').close();
 by('compareClear').onclick=()=>{compareNames=[];by('compareHint').textContent='尚未选择字体。';render();renderCompare()};

 // Project drafts remain in the current browser, including the captured background
 let dbPromise=null;
 function database(){
  if(!('indexedDB' in window))return Promise.reject(new Error('当前浏览器不支持项目存储'));
  if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
   const req=indexedDB.open('global-font-index-studio',1);
   req.onupgradeneeded=()=>req.result.createObjectStore('projects',{keyPath:'id'});
   req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
   req.onblocked=()=>reject(new Error('项目存储暂不可用'));
  }).catch(e=>{dbPromise=null;throw e});
  return dbPromise;
 }
 async function operation(mode,fn){
  const db=await database();
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('projects',mode),req=fn(tx.objectStore('projects'));
   tx.oncomplete=()=>resolve(req.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('操作取消'));
  });
 }
 window.CreatorProjects={
  list:()=>operation('readonly',s=>s.getAll()),
  append:async projects=>{
   if(!projects.length)return;
   const db=await database();
   await new Promise((resolve,reject)=>{
    const tx=db.transaction('projects','readwrite'),s=tx.objectStore('projects');
    for(const p of projects){const id=globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2);s.add({...p,id,updatedAt:new Date().toISOString()})}
    tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('导入取消'));
   });
  }
 };
 function projectSettings(){
  return {fontName:selected.name,text:$('editText').value,size:$('editSize').value,x:$('posX').value,y:$('posY').value,
   color:$('editColor').value,spacing:$('spacing').value,outline:$('outline').checked,transparent:$('transparent').checked,resolution:$('exportResolution').value,weight:$('editWeight').value,direction:$('editDirection').value,titleStyle:selectedTitleStyle?.id};
 }
 by('saveProject').onclick=()=>{
  if(!selected)return;
  by('projectName').value=($('editText').value||selected.name).slice(0,60);
  by('saveProjectDialog').showModal();
 };
 by('saveProjectCancel').onclick=()=>by('saveProjectDialog').close();
 by('saveProjectForm').onsubmit=async e=>{
  e.preventDefault();if(!selected)return;
  const name=by('projectName').value.trim();if(!name)return;
  const id=globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2);
  const project={id,name,updatedAt:new Date().toISOString(),settings:projectSettings(),background:backgroundBlob||null};
  by('saveProjectSubmit').disabled=true;
  try{
   await operation('readwrite',s=>s.put(project));by('saveProjectDialog').close();
   $('editStatus').textContent='项目已保存在当前浏览器，可从「项目草稿」重新打开。';
  }catch{$('editStatus').textContent='项目保存失败，浏览器存储可能不可用或空间不足。';by('saveProjectDialog').close()}
  finally{by('saveProjectSubmit').disabled=false}
 };
 async function listProjects(){
  const list=by('projectList');list.replaceChildren();by('projectStatus').textContent='正在读取项目…';
  try{
   const projects=await operation('readonly',s=>s.getAll());
   projects.sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
   by('projectStatus').textContent=projects.length?projects.length+' 个本地草稿':'暂无项目草稿。可在标题编辑器中保存。';
   for(const p of projects){
    const card=make('article',undefined,'card projectCard');
    card.append(make('strong',p.name),make('p',p.settings.fontName+' · '+new Date(p.updatedAt).toLocaleString(),'notice'));
    const actions=make('div',undefined,'rightsActions');
    actions.append(button('打开',()=>restoreProject(p)),button('删除',async()=>{
     if(!confirm('删除这个本地项目草稿？此操作无法撤销。'))return;
     try{await operation('readwrite',s=>s.delete(p.id));await listProjects()}
     catch{by('projectStatus').textContent='删除失败，请重试。'}
    }));
    card.append(actions);list.append(card);
   }
  }catch{by('projectStatus').textContent='无法读取本地项目，请检查浏览器存储设置。'}
 }
 async function restoreProject(p){
  const s=p.settings,f=fonts.find(item=>item.name===s.fontName);
  if(!f){by('projectStatus').textContent='当前目录中找不到该字体。';return}
  by('projectStatus').textContent='正在打开项目…';
  try{
   clearVideo();if(p.background)await setBackgroundBlob(p.background);else clearBackground();
   $('sample').value=s.text; $('spacing').value=s.spacing;render();
   by('projectsDialog').close();
   const pending=openEditor(f,{text:s.text,color:s.color,x:s.x,y:s.y,weight:s.weight?Number(s.weight):400,direction:s.direction||'horizontal',titleStyle:s.titleStyle});
   $('editSize').value=s.size;$('editSpacing').value=s.spacing;$('outline').checked=s.outline;$('transparent').checked=s.transparent;
   if(s.resolution)$('exportResolution').value=s.resolution;
   draw();refreshEditorCoverage();await pending;
  }catch{by('projectStatus').textContent='打开项目失败，请重试。'}
 }
 by('projectsOpen').onclick=()=>{by('projectsDialog').showModal();listProjects()};
 by('projectsClose').onclick=()=>by('projectsDialog').close();
})();
