(function(){
  const $=id=>document.getElementById(id),preview=$('newPreview');
  let reference=null,localFace=null,localName='',version=0,worker=null;
  const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  function clear(){
    if(worker){worker.terminate();worker=null;}
    version++;preview.width=800;preview.height=160;
    $('saveTitle').disabled=true;
  }
  function ready(c){
    // Keep a compact copy of the currently extracted lettering and its alpha.
    const s=Math.min(1,512/Math.max(c.width,c.height));
    reference=canvas(Math.max(1,Math.round(c.width*s)),Math.max(1,Math.round(c.height*s)));
    reference.getContext('2d').drawImage(c,0,0,reference.width,reference.height);
    $('makeTitle').disabled=false;$('titleStatus').textContent='参考字标已就绪。选择基础字体和装饰后生成。';
    clear();
  }
  document.addEventListener('lettering-ready',e=>ready(e.detail.canvas));
  document.addEventListener('lettering-cleared',()=>{
    reference=null;clear();$('makeTitle').disabled=true;$('titleStatus').textContent='请先完成字标分离。';
  });
  for(const [id,out] of [['tracking','trackingVal'],['strength','strengthVal']])
    $(id).oninput=()=>{$(out).value=$(id).value;clear()};
  for(const id of ['newText','baseFont','newDirection','decoration','sampleText','sampleDirection'])$(id).oninput=clear;
  $('fontFile').onchange=async()=>{
    const file=$('fontFile').files[0];if(!file)return;
    try{
      const name='LocalLettering'+Date.now(),face=new FontFace(name,await file.arrayBuffer());
      await face.load();document.fonts.add(face);
      if(localFace)document.fonts.delete(localFace);
      localFace=face;localName=name;
      const opt=$('baseFont').querySelector('[value=local]');opt.textContent='本地字体 · '+file.name;
      $('baseFont').value='local';clear();$('titleStatus').textContent='本地字体已加载，请确认字体包含新标题中的文字。';
    }catch{$('titleStatus').textContent='无法读取该字体文件。'}
    finally{$('fontFile').value=''}
  };
  function trim(c){
    const g=c.getContext('2d',{willReadFrequently:true}),d=g.getImageData(0,0,c.width,c.height).data;
    let l=c.width,t=c.height,r=-1,b=-1;
    for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]){
      l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);
    }
    if(r<l)return null;
    const out=canvas(r-l+1,b-t+1);out.getContext('2d').drawImage(c,l,t,out.width,out.height,0,0,out.width,out.height);return out;
  }
  function hash(x,y){
    let h=(Math.imul(x+19,374761393)^Math.imul(y+7,668265263))>>>0;
    h=Math.imul(h^(h>>>13),1274126177)>>>0;return (h^(h>>>16))>>>0;
  }
  function infer(font,text,v) {
    const labels=Array.from($('sampleText').value.trim());
    if(!labels.length||labels.length>12||labels.some(c=>/\s/u.test(c)))throw Error('请输入提取区域内的 1–12 个原字，按画面顺序填写。');
    if(Array.from(text).length>40||/\s/u.test(text))throw Error('请输入 1–40 个连续标题字。');
    const vertical=$('sampleDirection').value==='vertical',samples=[],colors=[0,0,0];
    let count=0;
    const ctx=reference.getContext('2d',{willReadFrequently:true});
    labels.forEach((char,i)=>{
      const length=vertical?reference.height:reference.width;
      const start=Math.round(i*length/labels.length),end=Math.round((i+1)*length/labels.length);
      const width=vertical?reference.width:end-start,height=vertical?end-start:reference.height;
      if(!width||!height)throw Error('参考图太小，请重新框选。');
      const pixels=ctx.getImageData(vertical?0:start,vertical?start:0,width,height).data;
      const alpha=new Uint8Array(width*height);
      let left=width,top=height,right=-1,bottom=-1;
      for(let n=0;n<alpha.length;n++){
        alpha[n]=pixels[4*n+3];if(alpha[n]<48)continue;
        const x=n%width,y=Math.floor(n/width);
        left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
        for(let c=0;c<3;c++)colors[c]+=pixels[4*n+c];count++;
      }
      if(right<0)throw Error('“'+char+'”所在区域没有提取到笔画，请调整框选或排列方向。');
      if(!samples.some(s=>s.char===char))samples.push({char,alpha,width,height,box:{x:left,y:top,width:right-left+1,height:bottom-top+1}});
    });
    const masks={},scratch=canvas(96,96),g=scratch.getContext('2d',{willReadFrequently:true});
    g.font='76px '+font;
    for(const ch of new Set([...labels,...text])){
      g.clearRect(0,0,96,96);
      const m=g.measureText(ch);
      g.fillText(ch,(96+m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,(96+m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
      const pix=g.getImageData(0,0,96,96).data;
      masks[ch]=Uint8Array.from({length:96*96},(_,n)=>pix[n*4+3]);
    }
    if(worker)worker.terminate();
    const running=new Worker('engine/cover-worker.js');worker=running;
    $('titleStatus').textContent='正在根据参考笔画生成候选…';
    running.onerror=()=>{running.terminate();if(v===version){worker=null;$('titleStatus').textContent='推导未完成，请重新生成。';}};
    running.onmessage=({data})=>{
      running.terminate();if(v!==version)return;worker=null;
      if(data.error){$('titleStatus').textContent=data.error;return;}
      const stack=$('newDirection').value==='vertical',n=data.outputs.length,cell=data.cell;
      const stride=cell+Number($('tracking').value);
      preview.width=stack?cell:cell+stride*(n-1);preview.height=stack?cell+stride*(n-1):cell;
      const ctx=preview.getContext('2d'),tile=canvas(cell,cell),tg=tile.getContext('2d');
      data.outputs.forEach((alpha,i)=>{
        const im=tg.createImageData(cell,cell);
        for(let p=0;p<alpha.length;p++){
          for(let c=0;c<3;c++)im.data[4*p+c]=Math.round(colors[c]/count);
          im.data[4*p+3]=alpha[p];
        }
        tg.putImageData(im,0,0);ctx.drawImage(tile,stack?0:i*stride,stack?i*stride:0);
      });
      $('saveTitle').disabled=false;$('titleStatus').textContent='已生成候选。原字按等宽或等高区域分离，新字使用基础字骨架和参考笔画纹理。请检查分字是否正确及风格相似度。';
    };
    running.postMessage({samples,masks,text});
  }
  $('makeTitle').onclick=async()=>{
    if(!reference)return;
    const text=$('newText').value.trim(),choice=$('baseFont').value;
    if(!text){$('titleStatus').textContent='请输入新标题。';return}
    if(choice==='local'&&!localName){$('titleStatus').textContent='请先导入有权使用的字体。';return}
    const family=choice==='local'?localName:choice;
    clear();const font='"'+family+'", serif',v=version;
    try{
      await document.fonts.load('100px '+font,text);
      if(v!==version)return;
      if($('decoration').value==='sample'){infer(font,text,v);return;}
      const vertical=$('newDirection').value==='vertical',tracking=Number($('tracking').value);
      const chars=Array.from(text),scratch=canvas(2200,1800),g=scratch.getContext('2d');
      let size=160;g.font=size+'px '+font;g.textBaseline='middle';g.textAlign='center';g.fillStyle='#fff';
      const width=chars.reduce((a,ch)=>a+g.measureText(ch).width,0)+tracking*(chars.length-1);
      const span=vertical?chars.length*(size+tracking):width;
      const scale=Math.min(1, (vertical?1600:2000)/Math.max(1,span));
      size*=scale;const gap=tracking*scale;g.font=size+'px '+font;
      if(vertical){
        const total=chars.length*size+(chars.length-1)*gap;
        chars.forEach((ch,i)=>g.fillText(ch,1100,(1800-total)/2+size/2+i*(size+gap)));
      }else if(!gap)g.fillText(text,1100,900);
      else{
        const widths=chars.map(ch=>g.measureText(ch).width);
        let x=(2200-widths.reduce((a,b)=>a+b,0)-gap*(chars.length-1))/2;
        g.textAlign='left';chars.forEach((ch,i)=>{g.fillText(ch,x,900);x+=widths[i]+gap});
      }
      const glyph=trim(scratch);if(!glyph)throw Error('无法渲染文字。');
      const gg=glyph.getContext('2d',{willReadFrequently:true}),w=glyph.width,h=glyph.height;
      const decoration=$('decoration').value,strength=Number($('strength').value)/100;
      if(decoration==='geometry'&&strength>0){
        gg.globalCompositeOperation='destination-out';gg.fillStyle='#000';
        const step=Math.max(35,size*(.9-strength*.55)),line=Math.max(1,size*.026*strength);
        for(let x=-h;x<w+h;x+=step){
          gg.beginPath();gg.moveTo(x,0);gg.lineTo(x+line,0);gg.lineTo(x+h*.38+line,h);gg.lineTo(x+h*.38,h);gg.fill();
        }
        const band=Math.max(5,size*.095);
        for(let y=band/2;y<h;y+=band){
          if(y<h*strength*.42||y>h*(1-strength*.42))gg.fillRect(0,y,w,Math.max(.7,line*.55));
        }
        gg.globalCompositeOperation='source-over';
      }
      const ref=reference.getContext('2d',{willReadFrequently:true}).getImageData(0,0,reference.width,reference.height).data;
      const palette=[];
      for(let i=0;i<ref.length;i+=4)if(ref[i+3]>128&&((i/4)%5===0))palette.push([ref[i],ref[i+1],ref[i+2]]);
      if(!palette.length)throw Error('参考字标没有可用像素。');
      const im=gg.getImageData(0,0,w,h),rw=reference.width,rh=reference.height;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=(y*w+x)*4;if(!im.data[i+3])continue;
        const k=hash(x,y),ri=(((y%rh)*rw)+(x%rw))*4;
        const rgb=ref[ri+3]>128?[ref[ri],ref[ri+1],ref[ri+2]]:palette[k%palette.length];
        im.data[i]=rgb[0];im.data[i+1]=rgb[1];im.data[i+2]=rgb[2];
        if(decoration==='grain'&&(k%10000)<strength*650)im.data[i+3]=0;
      }
      gg.putImageData(im,0,0);preview.width=w;preview.height=h;
      preview.getContext('2d').drawImage(glyph,0,0);$('saveTitle').disabled=false;
      $('titleStatus').textContent='新标题已生成。字形来自基础字体，纹理取自参考字标。请检查缺字及装饰效果。';
    }catch(e){$('titleStatus').textContent=e.message||'生成失败。'}
  };
  $('saveTitle').onclick=()=>{
    preview.toBlob(blob=>{
      if(!blob)return;
      const url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download='new-lettering.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
    },'image/png');
  };
})();
