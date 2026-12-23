(function(){
const entries=[["霸王别姬","电影","1993","戏曲与文艺","典雅","ZCOOL XiaoWei","#e6bd77","尝试细笔画与疏朗字距，营造文艺标题气质。","https://www.1905.com/mdb/film/57388/"],["卧虎藏龙","电影","2000","武侠","武侠","Ma Shan Zheng","#eee7d6","尝试毛笔笔势与留白，适合山水和古装画面。","https://www.1905.com/mdb/film/53745/"],["英雄","电影","2002","历史武侠","历史","Liu Jian Mao Cao","#d8af70","尝试有书写感的字形与紧凑布局，突出史诗气氛。","https://www.1905.com/mdb/film/2092218/"],["满江红","电影","2023","古装悬疑","悬疑","Zhi Mang Xing","#f0d6a4","尝试强烈笔势与暗色背景，保留标题的辨识度。","https://www.1905.com/mdb/film/2255859/"],["流浪地球2","电影","2023","科幻","科幻","Noto Sans SC","#e4edf8","尝试现代黑体、宽字距和冷色，适合科技画面。","https://www.1905.com/mdb/film/2254191/"],["觉醒年代","电视剧","2021","近代历史","历史","Noto Serif SC","#e8c68b","尝试宋体和克制的金色，适合历史题材标题。","https://tv.cctv.com/v/vd/VIDAJNNHiuXByYkLTOs0zo2k210202.html"]];
const root=document.getElementById('cinemaGrid');
for(const [title,type,year,genre,mood,fontName,color,note,url] of entries){
 const font=FontCatalog.fonts.find(f=>f.name===fontName);
 const card=document.createElement('article');card.className='card cinemaCard';
 const sample=document.createElement('div');sample.className='cinemaSample';sample.textContent=title;sample.style.color=color;
 if(font)sample.style.fontFamily='"'+font.name+'",serif';
 const body=document.createElement('div');body.className='cinemaBody';
 const heading=document.createElement('strong');heading.textContent=title+' · '+type+' · '+year;
 const detail=document.createElement('p');detail.textContent=genre+' · '+note;
 const source=document.createElement('a');source.href=url;source.target='_blank';source.rel='noopener';source.textContent='作品资料';
 body.append(heading,detail,source);
 if(font){
  const edit=document.createElement('button');edit.textContent='用此风格编辑';
  edit.onclick=()=>openEditor(font,{text:document.getElementById('sample').value.trim()||title,color,x:50,y:50});
  body.append(edit);loadFont(font).catch(()=>{});
 }
 card.append(sample,body);root.append(card);
}
})();