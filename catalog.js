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
const expanded=[{"name":"Noto Sans Arabic","lang":"阿拉伯文","style":"无衬线","alias":"Arab Arabic 阿拉伯 波斯","sample":"مرحبا بالعالم","slug":"notosansarabic"},{"name":"Cairo","lang":"阿拉伯文","style":"无衬线","alias":"Arab Arabic 阿拉伯 波斯","sample":"مرحبا بالعالم","slug":"cairo"},{"name":"Noto Naskh Arabic","lang":"阿拉伯文","style":"衬线","alias":"Arab Arabic 阿拉伯 书法","sample":"مرحبا بالعالم","slug":"notonaskharabic"},{"name":"Amiri","lang":"阿拉伯文","style":"衬线","alias":"Arab Arabic 阿拉伯 书法","sample":"مرحبا بالعالم","slug":"amiri"},{"name":"Aref Ruqaa","lang":"阿拉伯文","style":"书法","alias":"Arab Arabic 阿拉伯 书法","sample":"مرحبا بالعالم","slug":"arefruqaa"},{"name":"Noto Sans Hebrew","lang":"希伯来文","style":"无衬线","alias":"Hebrew עברית 希伯来","sample":"שלום עולם","slug":"notosanshebrew"},{"name":"Noto Serif Hebrew","lang":"希伯来文","style":"衬线","alias":"Hebrew עברית 希伯来","sample":"שלום עולם","slug":"notoserifhebrew"},{"name":"Noto Sans Devanagari","lang":"天城文","style":"无衬线","alias":"Devanagari Hindi हिन्दी 印地","sample":"नमस्ते दुनिया","slug":"notosansdevanagari"},{"name":"Noto Serif Devanagari","lang":"天城文","style":"衬线","alias":"Devanagari Hindi हिन्दी 印地","sample":"नमस्ते दुनिया","slug":"notoserifdevanagari"},{"name":"Noto Sans Thai","lang":"泰文","style":"无衬线","alias":"Thai ไทย 泰国","sample":"สวัสดีชาวโลก","slug":"notosansthai"},{"name":"Noto Serif Thai","lang":"泰文","style":"衬线","alias":"Thai ไทย 泰国","sample":"สวัสดีชาวโลก","slug":"notoserifthai"},{"name":"Noto Sans Bengali","lang":"孟加拉文","style":"无衬线","alias":"Bengali বাংলা 孟加拉","sample":"নমস্কার বিশ্ব","slug":"notosansbengali"},{"name":"Noto Serif Bengali","lang":"孟加拉文","style":"衬线","alias":"Bengali বাংলা 孟加拉","sample":"নমস্কার বিশ্ব","slug":"notoserifbengali"},{"name":"Noto Sans Tamil","lang":"泰米尔文","style":"无衬线","alias":"Tamil தமிழ் 印度","sample":"வணக்கம் உலகம்","slug":"notosanstamil"},{"name":"Noto Serif Tamil","lang":"泰米尔文","style":"衬线","alias":"Tamil தமிழ் 印度","sample":"வணக்கம் உலகம்","slug":"notoseriftamil"},{"name":"Noto Sans Telugu","lang":"泰卢固文","style":"无衬线","alias":"Telugu తెలుగు 印度","sample":"హలో ప్రపంచం","slug":"notosanstelugu"},{"name":"Noto Sans Gujarati","lang":"古吉拉特文","style":"无衬线","alias":"Gujarati ગુજરાતી 印度","sample":"નમસ્તે વિશ્વ","slug":"notosansgujarati"},{"name":"Noto Sans Kannada","lang":"卡纳达文","style":"无衬线","alias":"Kannada ಕನ್ನಡ 印度","sample":"ನಮಸ್ಕಾರ ಜಗತ್ತು","slug":"notosanskannada"},{"name":"Noto Sans Malayalam","lang":"马拉雅拉姆文","style":"无衬线","alias":"Malayalam മലയാളം 印度","sample":"നമസ്കാരം ലോകം","slug":"notosansmalayalam"},{"name":"Noto Sans Gurmukhi","lang":"古木基文","style":"无衬线","alias":"Gurmukhi ਪੰਜਾਬੀ 旁遮普","sample":"ਸਤ ਸ੍ਰੀ ਅਕਾਲ","slug":"notosansgurmukhi"},{"name":"Noto Sans Ethiopic","lang":"埃塞俄比亚文","style":"无衬线","alias":"Ethiopic Amharic አማርኛ","sample":"ሰላም ዓለም","slug":"notosansethiopic"},{"name":"Noto Sans Georgian","lang":"格鲁吉亚文","style":"无衬线","alias":"Georgian ქართული","sample":"გამარჯობა მსოფლიო","slug":"notosansgeorgian"},{"name":"Noto Sans Armenian","lang":"亚美尼亚文","style":"无衬线","alias":"Armenian հայերեն","sample":"Բարև աշխարհ","slug":"notosansarmenian"},{"name":"Noto Sans Khmer","lang":"高棉文","style":"无衬线","alias":"Khmer ខ្មែរ 柬埔寨","sample":"សួស្តីពិភពលោក","slug":"notosanskhmer"},{"name":"Noto Sans Lao","lang":"老挝文","style":"无衬线","alias":"Lao ລາວ","sample":"ສະບາຍດີ","slug":"notosanslao"},{"name":"Noto Sans Myanmar","lang":"缅甸文","style":"无衬线","alias":"Myanmar Burmese မြန်မာ","sample":"မင်္ဂလာပါ","slug":"notosansmyanmar"},{"name":"Noto Sans Sinhala","lang":"僧伽罗文","style":"无衬线","alias":"Sinhala සිංහල 斯里兰卡","sample":"ආයුබෝවන්","slug":"notosanssinhala"},{"name":"PT Serif","lang":"西里尔文","style":"衬线","alias":"Cyrillic Russian русский 俄语","sample":"Привет, мир","slug":"ptserif"},{"name":"Russo One","lang":"西里尔文","style":"艺术","alias":"Cyrillic Russian русский 俄语","sample":"Привет, мир","slug":"russoone"},{"name":"Rubik","lang":"西里尔文","style":"无衬线","alias":"Cyrillic Russian русский 俄语","sample":"Привет, мир","slug":"rubik"},{"name":"LXGW WenKai TC","lang":"中文","style":"书法","alias":"繁体 香港 手写 楷书","sample":"山河舊夢","slug":"lxgwwenkaitc"},{"name":"Noto Serif HK","lang":"中文","style":"衬线","alias":"繁体 香港 手写 楷书","sample":"山河舊夢","slug":"notoserifhk"},{"name":"Yuji Boku","lang":"日文","style":"书法","alias":"Japanese 日本 明朝 复古","sample":"春の記憶","slug":"yujiboku"},{"name":"Yuji Syuku","lang":"日文","style":"书法","alias":"Japanese 日本 明朝 复古","sample":"春の記憶","slug":"yujisyuku"},{"name":"Zen Antique","lang":"日文","style":"衬线","alias":"Japanese 日本 明朝 复古","sample":"春の記憶","slug":"zenantique"},{"name":"Zen Old Mincho","lang":"日文","style":"衬线","alias":"Japanese 日本 明朝 复古","sample":"春の記憶","slug":"zenoldmincho"}];
for(const e of expanded)rows.push([e.name,e.lang,e.style,e.alias,e.lang+' '+e.style,e.name]);
const fonts=rows.map(([name,lang,style,aliases,tags,google])=>({name,lang,style,aliases,tags,google,source:'https://fonts.google.com/specimen/'+encodeURIComponent(google).replace(/%20/g,'+'),license:expanded.some(e=>e.name===name)?'SIL OFL 1.1':'以字体来源页面许可为准',licenseUrl:expanded.some(e=>e.name===name)?'https://github.com/google/fonts/blob/main/ofl/'+expanded.find(e=>e.name===name).slug+'/OFL.txt':null}));
const samples={'中文':'山河旧梦','英文':'Beyond the Horizon','日文':'春の記憶','韩文':'봄의 기억'};
for(const e of expanded)samples[e.lang]=e.sample;
samples['中文']='山河旧梦';samples['日文']='春の記憶';
function matches(font,query,category='全部'){
 const hay=[font.name,font.lang,font.style,font.aliases,font.tags].join(' ').toLowerCase();
 return (category==='全部'||[font.lang,font.style].includes(category))&&query.toLowerCase().trim().split(/\s+/).every(t=>hay.includes(t));
}
function rank(font,tag){return tag&&font.tags.includes(tag)?1:0}
const api={fonts,samples,matches,rank};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.FontCatalog=api;
})(typeof globalThis!=='undefined'?globalThis:this);
