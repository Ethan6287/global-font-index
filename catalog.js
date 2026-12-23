(function(root){
const rows=[
["Noto Serif SC","中文","宋体","思源 宋体 明朝","典雅 历史 古装","Noto Serif SC"],
["Noto Sans SC","中文","黑体","思源 黑体 现代","现代 极简 科幻","Noto Sans SC"],
["Ma Shan Zheng","中文","书法","马善政 毛笔 行楷","武侠 古装 书法","Ma Shan Zheng"],
["Zhi Mang Xing","中文","书法","芝芒星 草书 毛笔","武侠 动感 书法","Zhi Mang Xing"],
["Long Cang","中文","手写","龙藏 手写 毛笔","文艺 怀旧 手写","Long Cang"],
["Liu Jian Mao Cao","中文","书法","刘健毛草 毛笔","武侠 历史 书法","Liu Jian Mao Cao"],
["ZCOOL XiaoWei","中文","宋体","站酷 小薇 宋体","典雅 文艺 历史","ZCOOL XiaoWei"],
["ZCOOL KuaiLe","中文","艺术","站酷 快乐 艺术","喜剧 活泼 可爱","ZCOOL KuaiLe"],
["ZCOOL QingKe HuangYou","中文","黑体","站酷 演艺 黄油 粗体","商业 动感 海报","ZCOOL QingKe HuangYou"],
["ZCOOL WenYi Song","中文","宋体","站酷 文艺 宋体","文艺 怀旧 典雅","ZCOOL WenYi Song"],
["Noto Serif TC","中文","宋体","繁体 明朝 台湾","典雅 历史 繁体","Noto Serif TC"],
["Noto Sans TC","中文","黑体","繁体 台湾 黑体","现代 极简 繁体","Noto Sans TC"],
["Inter","英文","无衬线","modern sans","现代 极简 科技","Inter"],
["Playfair Display","英文","衬线","editorial serif","典雅 浪漫 时尚","Playfair Display"],
["Bebas Neue","英文","无衬线","condensed bold","动作 海报 力量","Bebas Neue"],
["Cinzel","英文","衬线","roman capitals","历史 史诗 奇幻","Cinzel"],
["Oswald","英文","无衬线","condensed sans","动作 现代 海报","Oswald"],
["Pacifico","英文","手写","script cursive","复古 轻松 手写","Pacifico"],
["Cormorant Garamond","英文","衬线","classic serif","文艺 浪漫 典雅","Cormorant Garamond"],
["Space Grotesk","英文","无衬线","space futuristic","科幻 科技 现代","Space Grotesk"],
["Dancing Script","英文","手写","cursive script","浪漫 手写 优雅","Dancing Script"],
["Roboto Slab","英文","衬线","slab serif","工业 力量 复古","Roboto Slab"],
["Bodoni Moda","英文","衬线","high contrast serif","时尚 奢华 典雅","Bodoni Moda"],
["Anton","英文","无衬线","bold display","动作 力量 海报","Anton"],
["Noto Sans JP","日文","无衬线","日本語 日本 黑体","现代 极简","Noto Sans JP"],
["Noto Serif JP","日文","衬线","日本語 明朝","典雅 历史","Noto Serif JP"],
["Noto Sans KR","韩文","无衬线","한국어 韩国","现代 极简","Noto Sans KR"],
["Noto Serif KR","韩文","衬线","한국어 韩国","典雅 文艺","Noto Serif KR"]
];
const fonts=rows.map(([name,lang,style,aliases,tags,google])=>({name,lang,style,aliases,tags,google,source:'https://fonts.google.com/specimen/'+encodeURIComponent(google).replace(/%20/g,'+'),license:'以字体来源页面许可为准'}));
const samples={'中文':'山河旧梦','英文':'Beyond the Horizon','日文':'春の記憶','韩文':'봄의 기억'};
function matches(font,query,category='全部'){
 const hay=[font.name,font.lang,font.style,font.aliases,font.tags].join(' ').toLowerCase();
 return (category==='全部'||[font.lang,font.style].includes(category))&&query.toLowerCase().trim().split(/\s+/).every(t=>hay.includes(t));
}
function rank(font,tag){return tag&&font.tags.includes(tag)?1:0}
const api={fonts,samples,matches,rank};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.FontCatalog=api;
})(typeof globalThis!=='undefined'?globalThis:this);
