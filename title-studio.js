(function(){
  const $=id=>document.getElementById(id),preview=$('newPreview');
  let reference=null,localFace=null,localName='',version=0;
  const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  function clear(){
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
  for(const id of ['newText','baseFont','newDirection','decoration'])$(id).oninput=clear;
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
  $('makeTitle').onclick=async()=>{
    if(!reference)return;
    const text=$('newText').value.trim(),choice=$('baseFont').value;
    if(!text){$('titleStatus').textContent='请输入新标题。';return}
    if(choice==='local'&&!localName){$('titleStatus').textContent='请先导入有权使用的字体。';return}
    const family=choice==='local'?localName:choice;
    const font='"'+family+'", serif',v=++version;
    try{
      await document.fonts.load('100px '+font,text);
      if(v!==version)return;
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
