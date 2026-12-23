(function catalog(root){
 const parts=root.ScreenParts||[],all=[];
 for(let i=0;i<Math.max(0,...parts.map(p=>p.length));i++)for(const p of parts)if(p[i])all.push(p[i]);
 root.RightsCatalog=all;
})(globalThis);
