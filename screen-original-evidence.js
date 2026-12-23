// Source notes describe the scope of each report. They do not license artwork.
(function (root) {
  const urls = {
    xj:'https://m.bjnews.com.cn/detail/162929065714688.html',
    yz:'https://k.sina.cn/article_1653603955_628ffe7301901fens.html?from=cul',
    hero:'https://mil.news.sina.com.cn/2009-10-30/0708571890.html',
    grand:'https://www.sohu.com/a/240417516_523187',
    fan:'https://www.51design.com/creative-news/700.html',
    foundry:'https://www.foundertype.com/index.php/News/newsdetails/id/147.html',
    phoenix:'https://i.ifeng.com/c/88wxuOtKrUd',
    stranger:'https://time.com/4984529/stranger-things-font/',
    forces:'https://imaginaryforces.com/project/stranger-things',
    itc:'https://www.myfonts.com/collections/benguiat-font-itc',
    got:'https://www.artofthetitle.com/title/game-of-thrones/',
    severance:'https://www.artofthetitle.com/title/severance/',
    mad:'https://www.artofthetitle.com/designer/steve-fuller/',
    rga:'https://www.artofthetitle.com/feature/r-greenberg-associates-a-film-title-retrospective/'
  };
  const entry = (kind,credit,summary,sources,visual='') => ({kind,credit,summary,sources,visual});
  const film = {};
  for (const title of ['悬崖之上','一秒钟','影','坚如磐石'])
    film[title] = entry('题字资料','许静','报道记载许静为作品题写片名。具体海报版本仍需核对。',[urls.xj]);
  for (const title of ['满江红','无名'])
    film[title] = entry('题字资料','许静','报道记载许静题写片名。字标可能经过后期排版处理。',[urls.yz]);
  for (const title of ['八佰','超越'])
    film[title] = entry('书法设计资料','马德帆','采访记载马德帆参与片名书法设计。',[urls.xj]);
  film['英雄'] = entry('题写归属有分歧','汪德龙、许静的相关报道',
    '不同报道对片名题写者的记载有差异。需按海报版本继续核实。',
    [urls.hero,urls.yz],'金色书写版本可见明显笔势。不同海报的颜色与构图可能变化。');
  film['一代宗师'] = entry('题写归属有分歧','华戈、许静的相关报道',
    '不同报道分别提及华戈和许静。当前无法确认所示版本的完整制作过程。',
    [urls.grand,urls.yz],'红色书写版本横向舒展，笔画带有飞白效果。');
  film['我不是药神'] = entry('字体使用报道','尚巍',
    '报道提及影片使用过尚巍的手写字体。具体字标版本与字体名称仍需核对。',[urls.xj,urls.phoenix]);
  for (const title of ['杀破狼','墨攻'])
    film[title] = entry('题字资料','刘德华','报道记载刘德华为影片题写片名。',[urls.phoenix]);
  const series = {
    '繁花':entry('设计资料','标准字设计资料',
      '设计报道提及萌芽体灵感及几何装饰处理。方正潮流体用于剧集中插字幕，具体片名字标仍需核对。',
      [urls.fan,urls.foundry],'金色版本可见几何切分、纹理与强烈粗细对比。'),
    'Stranger Things':entry('片头字体资料','ITC Benguiat',
      '报道指出片头采用 ITC Benguiat，制作方另作字标与动态处理。字体使用需核实许可。',
      [urls.stranger,urls.forces,urls.itc]),
    'Game of Thrones':entry('片头设计资料','Elastic','资料记载 Elastic 制作片头。具体字体文件未核实。',[urls.got]),
    'Severance':entry('片头设计资料','Teddy Blanks、Oliver Latta','资料记载片头字体设计与主视觉制作人员。字体文件未核实。',[urls.severance]),
    'Mad Men':entry('片头设计资料','Steve Fuller','资料记载 Steve Fuller 参与片头设计。字体文件未核实。',[urls.mad])
  };
  const englishFilm = {
    'Alien':entry('片头设计资料','R/Greenberg Associates','设计师访谈介绍字母分段与无衬线字距处理。具体字体文件未核实。',[urls.rga]),
    'Superman':entry('片头设计资料','R/Greenberg Associates','资料记载其参与 1978 年影片的片头设计。',[urls.rga]),
    'Psycho':entry('片头设计资料','Saul Bass','资料记载 Saul Bass 的影片标题设计传统。具体字体文件未核实。',[urls.rga]),
    'North by Northwest':entry('片头设计资料','Saul Bass','资料记载 Saul Bass 的标题设计。具体字体文件未核实。',[urls.rga]),
    'West Side Story':entry('片头设计资料','Saul Bass','资料记载 Saul Bass 的标题设计。需区分不同年份版本。',[urls.rga])
  };
  const years = {'悬崖之上':2021,'一秒钟':2020,'影':2018,'坚如磐石':2023,'满江红':2023,
    '无名':2023,'八佰':2020,'超越':2021,'英雄':2002,'一代宗师':2013,'我不是药神':2018,
    '杀破狼':2005,'墨攻':2006,'Alien':1979,'Superman':1978,'Psycho':1960,
    'North by Northwest':1959,'West Side Story':1961,'繁花':2023,'Stranger Things':2016,
    'Game of Thrones':2011,'Severance':2022,'Mad Men':2007};
  root.ScreenEvidence = {
    get(work) {
      if (!Object.hasOwn(years,work.title) || !work.year || Math.abs(work.year - years[work.title]) > 1) return null;
      if (work.type === '电视剧') return series[work.title] || null;
      if (work.type !== '电影') return null;
      if (work.title === 'Superman' && work.year !== 1978) return null;
      return film[work.title] || englishFilm[work.title] || null;
    }
  };
})(globalThis);
