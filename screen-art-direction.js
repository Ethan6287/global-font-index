(function(root){
 const variants={
  ink:{fonts:["Ma Shan Zheng","Liu Jian Mao Cao","Zhi Mang Xing"],weight:400,tracking:5,direction:"vertical",shape:"书写体，笔势有提按变化",stroke:"保留收笔与飞白感",layout:"短标题可竖排，字间留白",colors:["#eee7d6","#d8af70","#27211d"]},
  seal:{fonts:["Noto Serif SC","Noto Serif TC","ZCOOL XiaoWei"],weight:600,tracking:8,direction:"horizontal",shape:"宋体骨架，横细竖粗",stroke:"突出竖画，保持横画清晰",layout:"横排居中，适度拉开字距",colors:["#e1bd7f","#f0e4cf","#29231d"]},
  song:{fonts:["ZCOOL XiaoWei","Noto Serif SC","Noto Serif TC"],weight:400,tracking:6,direction:"horizontal",shape:"宋体式衬线，字面舒展",stroke:"细横画与清晰的衬线",layout:"横排，标题周围保留留白",colors:["#e7dbca","#d8af70","#302822"]},
  bold:{fonts:["ZCOOL QingKe HuangYou","Noto Sans SC","WDXL Lubrifont SC"],weight:700,tracking:2,direction:"horizontal",shape:"黑体式粗笔画，轮廓鲜明",stroke:"加强笔画的整体分量",layout:"横排紧凑，适合醒目标题",colors:["#f1d1a0","#eee7d6","#232323"]},
  grid:{fonts:["Noto Sans SC","WDXL Lubrifont SC","Noto Sans TC"],weight:500,tracking:8,direction:"horizontal",shape:"无衬线，结构规整",stroke:"笔画粗细相对均匀",layout:"横排对齐，使用规律字距",colors:["#dceaf7","#85b8de","#202b38"]},
  playful:{fonts:["ZCOOL KuaiLe","WDXL Lubrifont SC","Noto Sans SC"],weight:400,tracking:3,direction:"horizontal",shape:"艺术字，轮廓富有变化",stroke:"保留圆转和轻快笔势",layout:"横排，字距略微放松",colors:["#f4d58f","#f39b76","#302329"]},
  roman:{fonts:["Cinzel","Old Standard TT","EB Garamond"],weight:600,tracking:6,direction:"horizontal",shape:"罗马式衬线，字形庄重",stroke:"强调粗细对比与衬线",layout:"横排居中，适当增加字距",colors:["#e1bd7f","#f0e4cf","#29231d"]},
  classic:{fonts:["Cormorant Garamond","EB Garamond","Libre Baskerville"],weight:500,tracking:2,direction:"horizontal",shape:"古典衬线，笔画对比清晰",stroke:"保留细衬线与竖画对比",layout:"横排，保持自然字距",colors:["#e8d4ab","#e7dbca","#29231d"]},
  editorial:{fonts:["Playfair Display","Bodoni Moda","Instrument Serif"],weight:500,tracking:3,direction:"horizontal",shape:"高对比衬线，标题感鲜明",stroke:"突出粗竖画和细衬线",layout:"横排，留出宽松边距",colors:["#f0d3bb","#d8af70","#302822"]},
  condensed:{fonts:["Bebas Neue","Oswald","Anton"],weight:400,tracking:3,direction:"horizontal",shape:"窄体无衬线，字面紧凑",stroke:"以清晰的直线轮廓为主",layout:"横排紧凑，适合较长标题",colors:["#f1d1a0","#eee7d6","#232323"]},
  tech:{fonts:["Space Grotesk","Orbitron","Oxanium"],weight:600,tracking:6,direction:"horizontal",shape:"几何无衬线，结构清晰",stroke:"保持均匀笔画与明确边角",layout:"横排，适当拉开字距",colors:["#dceaf7","#85b8de","#202b38"]},
  ornate:{fonts:["Cinzel Decorative","Cinzel","Uncial Antiqua"],weight:400,tracking:3,direction:"horizontal",shape:"装饰性衬线，字形变化明显",stroke:"保留装饰细节，避免过密",layout:"横排居中，控制标题宽度",colors:["#e4c998","#b28a55","#29231d"]},
  script:{fonts:["Dancing Script","Allura","Great Vibes"],weight:400,tracking:0,direction:"horizontal",shape:"连笔书写体，线条流畅",stroke:"保持连笔和曲线的连续性",layout:"横排，留足字形延伸空间",colors:["#f0d3bb","#e7dbca","#302822"]},
  pop:{fonts:["Bangers","Righteous","Changa One"],weight:400,tracking:2,direction:"horizontal",shape:"展示字体，字形夸张醒目",stroke:"保持清晰的外轮廓",layout:"横排紧凑，适合轻快节奏",colors:["#f4d58f","#f39b76","#302329"]},
  mono:{fonts:["IBM Plex Mono","Share Tech Mono","Roboto Mono"],weight:400,tracking:2,direction:"horizontal",shape:"等宽字形，节奏规整",stroke:"笔画均衡，保持清楚的字腔",layout:"横排对齐，适合信息感布局",colors:["#dceaf7","#85b8de","#202b38"]}
 };
 const defaults={
  中文:{历史:["seal","song"],书法:["ink","seal"],科幻:["grid","bold"],悬疑:["song","grid"],动作:["bold","grid"],喜剧:["playful","bold"],浪漫:["song","playful"],奇幻:["ink","song"],文艺:["song","ink"],经典:["seal","song"]},
  英文:{历史:["roman","classic"],书法:["script","roman"],科幻:["tech","mono"],悬疑:["condensed","classic"],动作:["condensed","tech"],喜剧:["pop","editorial"],浪漫:["editorial","script"],奇幻:["ornate","roman"],文艺:["classic","editorial"],经典:["classic","roman"]}
 };
 // Editorial design proposals. These are not observations of original wordmarks.
 const curatedText=`霸王别姬|song|以细线宋体和暖色留白呼应戏曲主题。
卧虎藏龙|ink|可用短竖排与书写笔势表现山水空间。
英雄|seal|用疏朗字距和金色衬线强调双字标题。
满江红|ink|可尝试紧凑的书写笔势，保留深色背景空间。
流浪地球2|grid|用规整无衬线与冷色突出科幻主题。
觉醒年代|seal|可用稳重宋体和宽字距表达年代感。
大话西游之月光宝盒|playful|可用轻快的展示字形，适当收紧长标题。
黄土地|song|用温暖色彩和简洁宋体保留画面空间。
红高粱|seal|可尝试厚重宋体与暖金色，保持标题简练。
活着|song|双字标题适合克制的宋体与舒展留白。
让子弹飞|bold|可用醒目黑体与紧凑字距增强节奏。
一代宗师|ink|短标题可尝试竖排书写体，保留笔势变化。
功夫|playful|可用鲜明展示字形，营造喜剧节奏。
少林足球|bold|可用粗笔画和紧凑横排突出动感。
无间道|song|可用克制的衬线字形，配合暗色留白。
重庆森林|song|可用细线宋体和暖色探索都市文艺气质。
花样年华|song|可用舒展衬线和温暖色彩，保留字间空间。
春光乍泄|song|可尝试细线宋体与疏朗布局。
甜蜜蜜|playful|可尝试柔和展示字形，保持标题亲切。
喜剧之王|playful|可用活泼字形与暖色，控制字距。
倩女幽魂|ink|可用书写体竖排探索奇幻气氛。
新龙门客栈|ink|短标题可尝试书写体与纵向留白。
大红灯笼高高挂|seal|可用沉稳宋体搭配暖色，注意长标题宽度。
大鱼海棠|song|可用细衬线与温暖配色，保持舒展。
哪吒之魔童降世|bold|可尝试有分量的展示字形，适度收紧字距。
哪吒之魔童闹海|bold|可用醒目的粗笔画与紧凑横排。
白蛇：缘起|song|可用细线宋体与温暖色彩，保留标点空间。
长安三万里|seal|可用疏朗宋体与金色，探索古典诗意。
唐人街探案|bold|可用醒目黑体与短字距，兼顾喜剧节奏。
流浪地球|grid|可用清晰黑体与冷色宽字距。
少年的你|song|可用细衬线与柔和色彩，保持克制。
沉默的真相|song|可用细线宋体和较紧字距，保留暗部。
隐秘的角落|song|可用安静的衬线与低饱和色彩。
三体|grid|短标题可用规整黑体和宽字距。
庆余年|seal|可用宋体与疏朗字距探索古装气质。
琅琊榜|ink|短标题可尝试竖排书写体和留白。
甄嬛传|seal|可用端正宋体与暖金色，保持布局平稳。
如懿传|song|可用细线衬线与舒展字距，突出雅致。
延禧攻略|seal|可用清晰宋体和温暖色彩。
梦华录|song|可尝试细衬线与柔和配色，留足空间。
苍兰诀|ink|可用书写笔势和疏朗字距探索仙侠气质。
长相思|song|可用细线衬线与柔和色彩。
莲花楼|ink|短标题可尝试竖排书写体。
大明王朝1566|seal|可用稳重宋体，数字与汉字保持视觉平衡。
西游记|ink|可尝试书写体与纵向留白。
三国演义|seal|可用庄重宋体和宽字距。
水浒传|ink|短标题可探索书写体竖排。
繁花|song|可用精简衬线与暖色，保留都市感。
漫长的季节|song|可用细线宋体与低饱和色彩。
狂飙|bold|双字标题可用粗黑体与紧凑布局。
山海情|song|可用温暖宋体与舒展字距。
人世间|song|可用平稳衬线和温暖色彩。
去有风的地方|song|可用细衬线和较宽字距，保留轻盈感。
开端|grid|双字标题可用规整黑体与宽字距。
仙剑奇侠传|ink|可用书写笔势探索仙侠标题。
陈情令|ink|短标题可尝试竖排与舒展笔势。
长月烬明|song|可用衬线字形与柔和色彩探索奇幻气质。
Interstellar|tech|可用几何无衬线与冷色，保持标题清晰。
Spider-Man: Into the Spider-Verse|condensed|长标题可用窄体并控制整体宽度。
The Crown|roman|可用罗马衬线与疏朗字距探索庄重感。
Stranger Things|classic|可用高对比衬线与克制配色探索悬疑气质。
The Godfather|classic|可用经典衬线与简洁居中布局。
The Godfather Part II|classic|可用经典衬线并保持副标题清晰。
Casablanca|editorial|可用高对比衬线与柔和色彩。
Citizen Kane|roman|可用稳重衬线与宽字距探索经典感。
The Shawshank Redemption|classic|可用克制衬线，控制长标题宽度。
Pulp Fiction|condensed|可用窄体与紧凑字距增强海报感。
The Lord of the Rings: The Fellowship of the Ring|ornate|可用装饰性衬线，避免长标题过密。
The Lord of the Rings: The Two Towers|roman|可用罗马衬线与宽字距探索史诗感。
The Lord of the Rings: The Return of the King|roman|可用庄重衬线，保持长标题留白。
Harry Potter and the Philosopher's Stone|ornate|可用装饰衬线探索奇幻气质。
The Matrix|tech|可用几何无衬线与冷色，保留清晰轮廓。
Blade Runner|tech|可用几何无衬线与适度宽字距。
Blade Runner 2049|mono|可用规整等宽字形，平衡数字与字母。
Dune|roman|短标题可用疏朗罗马衬线与沙金色。
Dune: Part Two|roman|可用宽字距衬线，保持副标题易读。
2001: A Space Odyssey|tech|可用几何字形与冷色，注意数字间距。
Alien|condensed|短标题可用窄体和宽字距探索紧张感。
Star Wars|roman|可用醒目的罗马式衬线探索史诗感。
Jurassic Park|condensed|可用清晰窄体与紧凑布局。
Inception|tech|可用几何无衬线与简洁布局。
The Dark Knight|condensed|可用窄体和低饱和色彩，保持标题紧凑。
The Grand Budapest Hotel|editorial|可用高对比衬线和暖色探索文艺气质。
Titanic|editorial|可用舒展衬线与温暖色彩。
La La Land|editorial|可用细衬线与柔和配色探索浪漫感。
The King's Speech|roman|可用庄重衬线与清晰字距。
The Silence of the Lambs|classic|可用克制衬线，控制长标题宽度。
Mad Max: Fury Road|condensed|可用窄体与紧凑布局增强动感。
Barbie|playful|可用展示字形与明亮配色探索喜剧感。
Oppenheimer|roman|可用稳重衬线与适当宽字距。
Game of Thrones|ornate|可用装饰衬线与暖金色探索奇幻气质。
Breaking Bad|mono|可用规整字形与冷色探索现代感。
Better Call Saul|editorial|可用高对比衬线，保持横排紧凑。
Sherlock|condensed|可用窄体与克制配色突出悬疑感。
Downton Abbey|roman|可用庄重衬线与宽字距。
Succession|classic|可用克制的古典衬线探索剧情气质。
Severance|tech|可用规整无衬线与规律字距。
Black Mirror|mono|可用等宽字形与冷色探索科技感。
The Bear|condensed|可用紧凑窄体，突出短标题。
Fleabag|editorial|可用高对比衬线与克制的色彩。
The Queen's Gambit|classic|可用古典衬线与舒展留白。
Bridgerton|script|可用连笔书写体与温暖色彩。
Peaky Blinders|condensed|可用窄体与沉稳色彩探索年代感。
Chernobyl|mono|可用等宽字形与低饱和色彩。
House of the Dragon|ornate|可用装饰衬线与金色探索奇幻气质。
Stranger Things 3|classic|可用衬线与宽字距，注意数字层次。`;
 const curated=new Map(curatedText.split("\n").map(line=>{const [title,variant,reason]=line.split("|");return [title,{variant,reason}]}));
 const genreGroups={
  武侠:"金燕子 (1968年电影)|捕风追影|倚天屠龙记|射雕英雄传|精武门|神雕侠侣|笑傲江湖|盖世豪侠|绝代双骄 (1988年电视剧)|飞刀又见飞刀|杨门虎将|龙门飞甲",
  "喜剧":"食神|家有囍事|赌侠2之上海滩赌圣|整蛊专家|丑女无敌|欢喜婆婆俏媳妇|一屋老友记|火线下的江湖大佬",
  "爱情":"爱情万岁|得闲炒饭|金枝玉叶2|心动|以你的心诠释我的爱|漂亮的李慧珍|你是我的荣耀|千山暮雪|良言写意|花开半夏|我的男孩|还来得及再爱你",
  "历史 · 剧情":"宋家皇朝|吴清源|郑和下西洋|洛神|孤城闭|兵圣|朱元璋|秦始皇|汉武大帝|历史转折中的邓小平|任弼时",
  "犯罪 · 悬疑":"人民的名义|拆局专家|刑侦日记|三大队 (网络剧)|警界线|飞虎3壮志英雄|新扎师兄|刑事侦缉档案系列|香港秘密搜查官|警徽天职|警徽天职2",
  "奇幻":"僵尸道长|狐妖小红娘月红篇|无忧渡|青丘狐传说|请君|铠甲勇士|寻秦记",
  "都市 · 剧情":"溏心风暴|溏心风暴之家好月圆|冲上云霄|一把青|九重紫|生万物|好先生|大秧歌|再见艳阳天|巨轮2|欢迎光临|推拿|命运交响曲",
  "动画 · 奇幻":"坏蛋狐狸的故事|非洲和尚",
  "剧情 · 文艺":"十年|游|白毛女",
  "综艺":"快乐男声|中国有嘻哈|中国好歌曲|ERROR自肥企画|壹周·立波秀|百家讲坛|Teletubbies|MythBusters|American Idol|Top Gear|Keeping Up with the Kardashians|Man vs. Wild|The Oprah Winfrey Show|The Daily Show|Good Morning America|Late Show with David Letterman|The Grand Tour|Jeopardy!|The Apprentice|Meet the Press|Pawn Stars|Wheel of Fortune|The Voice",
  "剧情 · 肥皂剧":"Dallas|Coronation Street|The Bold and the Beautiful|Days of Our Lives|Home and Away|Neighbours|Dynasty|Melrose Place|The Young and the Restless|Guiding Light|Santa Barbara",
  "剧情":"Captain America: Civil War|Batman v Superman: Dawn of Justice|12 Monkeys|One Tree Hill|The O.C.|Blue Bloods|Revenge|The Closer|90210"
 };
 const genres=new Map();
 for(const [genre,titles] of Object.entries(genreGroups))for(const title of titles.split("|"))genres.set(title,genre);
 for(const [title,genre] of Object.entries({
  "老九门":"年代 · 奇幻悬疑","御赐小仵作":"古装 · 悬疑","古董局中局之掠宝清单":"年代 · 悬疑",
  "解密":"谍战 · 悬疑","号手就位":"军旅 · 剧情","城寨英雄":"动作 · 武侠",
  "Thunderbolt Fantasy 东离剑游纪":"布袋戏 · 奇幻","逆袭之爱上情敌":"爱情 · 喜剧",
  "WWE Raw":"体育娱乐","WWE NXT":"体育娱乐","Eurovision Young Musicians":"音乐竞演",
  "The Ed Sullivan Show":"综艺 · 访谈","Walking with Dinosaurs":"纪录"
 }))genres.set(title,genre);
 const fontMap=new Map(FontCatalog.fonts.map(f=>[f.name,f])),cache=new WeakMap();
 function genreFor(work){return work.genre==="类型待补充"&&genres.has(work.title)?genres.get(work.title):work.genre}
 function weightFor(font,desired){
  const weights=root.GfiFontWeights?.[font.name]||[400];
  return weights.reduce((a,b)=>Math.abs(b-desired)<Math.abs(a-desired)?b:a,weights[0]);
 }
 function detail(work){
  if(cache.has(work))return cache.get(work);
  const c=curated.get(work.title),choices=defaults[work.language]?.[work.mood]||["classic"];
  let hash=0;for(const ch of work.id)hash=(hash*31+ch.codePointAt(0))>>>0;
  const variant=c?.variant||choices[hash%choices.length],v=variants[variant]||variants.classic;
  const available=v.fonts.map(name=>fontMap.get(name)).filter(f=>f&&FontCatalog.checkCoverage(f,work.title).known&&!FontCatalog.checkCoverage(f,work.title).missing.length);
  const fallback=fontMap.get(work.substitute);
  if(fallback&&!available.includes(fallback)){
   const c=FontCatalog.checkCoverage(fallback,work.title);if(c.known&&!c.missing.length)available.push(fallback);
  }
  const font=available[0]||fallback;
  const preferredFont=font&&v.fonts.includes(font.name);
  const direction=v.direction==="vertical"&&work.language==="中文"&&Array.from(work.title).length<=6&&/^[\p{Script=Han}]+$/u.test(work.title)?"vertical":"horizontal";
  const genre=genreFor(work);
  const result={font:font?.name||null,alternative:available.find(f=>f!==font)?.name||null,
   weight:font?weightFor(font,v.weight):400,tracking:v.tracking,direction,
   shape:preferredFont?v.shape:(font?font.style+"风格，使用可覆盖标题的字体":"待选择字体"),
   stroke:preferredFont?v.stroke:"以所选字体实际笔画为准，调整对比度与大小",
   layout:direction==="vertical"?"短标题竖排，保留上下留白":v.layout,colors:v.colors,
   reason:c?.reason||"依据题材提供的排版尝试，可根据画面调整。",
   basis:c?"人工排版建议":"题材规则建议",genre,genreBasis:genre===work.genre?(genre==="类型待补充"?"待核实":"目录资料"):"编辑初分",
   originalFontStatus:"待核实"};
  cache.set(work,result);return result;
 }
 root.ScreenArt={detail,weightFor,genreFor};
})(globalThis);

