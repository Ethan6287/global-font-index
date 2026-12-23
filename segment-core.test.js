const assert=require('node:assert/strict');
const {segment}=require('./segment-core.js');
function fixture(w,h){
  const data=new Uint8ClampedArray(w*h*4),seeds=new Uint8Array(w*h);
  const expected=new Uint8Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const p=y*w+x,fg=x>w/4&&x<3*w/4&&y>h/4&&y<3*h/4;
    data.set(fg?[180,15,20,255]:[20,20,20,255],p*4);expected[p]=fg?255:0;
    if(x===0||y===0||x===w-1||y===h-1)seeds[p]=3;
    if(x===Math.floor(w/2)&&y===Math.floor(h/2))seeds[p]=1;
  }
  return {data,seeds,expected,width:w,height:h};
}
for(const [w,h] of [[10,10],[100,100],[300,300],[680,500]]){
  const f=fixture(w,h);assert.deepEqual(segment(f),f.expected);
}
assert.throws(()=>segment({...fixture(10,10),seeds:new Uint8Array(100)}));
console.log('字标分离测试通过');
