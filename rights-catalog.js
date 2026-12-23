(function catalog(root){
 const parts=root.ScreenParts||[],groups=[0,1,2,3].map(i=>[...(parts[i]||[]),...(parts[i+4]||[])]),all=[];
 for(let i=0;i<Math.max(0,...groups.map(g=>g.length));i++)for(const g of groups)if(g[i])all.push(g[i]);
 root.RightsCatalog=all;
})(globalThis);
