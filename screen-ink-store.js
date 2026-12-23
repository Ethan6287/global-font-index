(function () {
  let connection=null, keys=new Set(), urls=new Set();
  function db(){
    if(!connection)connection=new Promise((resolve,reject)=>{
      if(!window.indexedDB){reject(Error('浏览器不支持本机字标存储。'));return}
      const request=indexedDB.open('gfi-screen-ink',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('titles',{keyPath:'id'});
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    return connection;
  }
  async function operation(mode,fn){
    const database=await db();
    return new Promise((resolve,reject)=>{
      const tx=database.transaction('titles',mode),request=fn(tx.objectStore('titles'));
      tx.oncomplete=()=>resolve(request.result);
      tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('存储已取消。'));
    });
  }
  const changed=()=>document.dispatchEvent(new Event('screen-ink-updated'));
  window.ScreenInkStore={
    has:id=>keys.has(id),
    get:id=>operation('readonly',s=>s.get(id)),
    async save(id,blob,version){
      await operation('readwrite',s=>s.put({id,blob,version,updatedAt:new Date().toISOString()}));
      keys.add(id);changed();
    },
    async remove(id){
      if(!confirm('移除这部作品保存在本机的字标图片？'))return;
      try{await operation('readwrite',s=>s.delete(id));keys.delete(id);changed()}
      catch{alert('无法移除本机字标。')}
    },
    clearUrls(){for(const url of urls)URL.revokeObjectURL(url);urls.clear()},
    async attach(id,stage){
      try{
        const record=await this.get(id);
        if(!record||!stage.isConnected)return;
        const url=URL.createObjectURL(record.blob);urls.add(url);
        const img=document.createElement('img');img.src=url;img.alt='本机提取字标';img.className='screenInkImage';
        const label=document.createElement('small');label.className='screenStageLabel';
        label.textContent='本机海报字标'+(record.version?' · '+record.version:'');
        stage.replaceChildren(label,img);
      }catch{}
    }
  };
  operation('readonly',s=>s.getAllKeys()).then(list=>{keys=new Set(list);changed()}).catch(()=>{});
})();
