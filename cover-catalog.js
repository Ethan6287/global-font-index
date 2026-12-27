(function (root) {
  const boards = {
    album: {
      id: 'album-covers', label: '音乐专辑封面', ratio: [1, 1], resolution: '3000x3000',
      sample: '午夜来信',
      intro: '从爵士、电子、摇滚到独立流行，比较专辑标题的字重、节奏和留白。',
      names: [
        'ZCOOL KuaiLe', 'ZCOOL QingKe HuangYou', 'Chocolate Classical Sans', 'Huninn',
        'LXGW Marker Gothic', 'WDXL Lubrifont SC', 'Bpmf Huninn',
        'Bebas Neue', 'Bricolage Grotesque', 'Righteous', 'Bungee', 'Metal Mania',
        'Staatliches', 'Unbounded', 'Archivo Black', 'Barlow Condensed', 'Changa One',
        'Rubik Mono One', 'Audiowide', 'Bowlby One SC', 'Jost',
        'Chokokutai', 'Zen Maru Gothic', 'Black Han Sans', 'Jua', 'Cairo', 'Tajawal',
        'Russo One', 'Kanit', 'Prompt', 'Poppins', 'Atma', 'Secular One',
      ],
      cases: [
        {title:'Animals', credit:'Pink Floyd · 1977', locale:'英国',
         kind:'设计方资料', note:'原封面的模板字成为 Pentagram 后来制作唱片品牌完整字母表的参考。', url:'https://www.pentagram.com/work/pink-floyd-records/story'},
        {title:'12', credit:'坂本龙一 · 2023', locale:'日本',
         kind:'设计者访谈', note:'包装以创作日期组织版面，用重复、留白和标记形成视觉节奏。', url:'https://shop.mu-mo.net/st/special/ryuichisakamoto_12/inthebrain/03.html'},
        {title:'Unknown Pleasures', credit:'Joy Division · 1979', locale:'英国',
         kind:'无正面字标', note:'原版正面以脉冲图形为视觉主体，封面正面没有专辑名。', url:'https://live.grammy.com/news/iconic-album-covers/'},
        {title:'Blue Note 爵士封面', style:'blue-note-block', credit:'Reid Miles · 厂牌设计案例', locale:'美国',
         kind:'设计研究', note:'研究记录了粗重无衬线、窄体 Helvetica 和强烈字号层级等厂牌做法。具体唱片和版本需再核对。', url:'https://thesis.ncad.ie/T2204_The%20graphic%20design%20of%20Blue%20Note%20Records_NC00179841.pdf#page=32'},
        {title:'Please', credit:'Pet Shop Boys · 1986', locale:'英国',
         kind:'设计者访谈', note:'Mark Farrow 讲述了首张专辑起步时的视觉方向和长期合作。', url:'https://www.wallpaper.com/art/music/pet-shop-boys-mark-farrow-interview'},
      ],
    },
    novel: {
      id: 'novel-covers', label: '小说封面', ratio: [2, 3], resolution: '1600x2400',
      sample: '长夜来信',
      intro: '按文学、历史、悬疑和浪漫题材探索书名排版，预览竖幅封面的阅读效果。',
      names: [
        'Noto Serif SC', 'Noto Serif TC', 'Noto Serif HK', 'Cactus Classical Serif',
        'ZCOOL XiaoWei', 'LXGW WenKai TC', 'LXGW WenKai Mono TC', 'Long Cang', 'Chiron Sung HK',
        'EB Garamond', 'Libre Baskerville', 'Cormorant Garamond', 'Cormorant',
        'Baskervville', 'Crimson Pro', 'Crimson Text', 'Lora', 'Newsreader', 'Fraunces',
        'Spectral', 'Vollkorn', 'Old Standard TT', 'Libre Caslon Display', 'Instrument Serif',
        'Noto Serif JP', 'Shippori Mincho', 'Zen Old Mincho', 'Noto Serif KR',
        'Amiri', 'Noto Naskh Arabic', 'PT Serif', 'Noto Serif Thai',
        'Noto Serif Devanagari', 'Noto Serif Bengali', 'Frank Ruhl Libre',
      ],
      cases: [
        {title:'Dune', credit:'Frank Herbert · Berkley 1984 电影联动版', locale:'美国',
         kind:'用字资料', note:'该版本使用联动电影视觉识别，排版资料将标题识别为宽字距 Albertus 大写字。', url:'https://news.abstractfonts.com/fontsinuse/dune-by-frank-herbert-berkley-1984-'},
        {title:'一日三秋', style:'novel-brush', credit:'刘震云 · 三联书籍设计资料所示版本', locale:'中国',
         kind:'版本设计资料', note:'该版样本的封面使用竖排书写式书名。具体字体或题字作者待核实。', url:'https://www.jointpublishing.com/wp-content/uploads/2024/10/9789620453663-contentstext.pdf#page=15'},
        {title:'Penguin Modern Classics', credit:'企鹅现代经典 · 系列装帧', locale:'英国',
         kind:'出版社资料', note:'出版社记录了不同年代的书封排版，部分版本由 Joanna 换为 Helvetica。具体小说按版次核对。', url:'https://www.penguin.co.uk/discover/articles/penguin-modern-classics-design'},
        {title:'Kafka on the Shore', credit:'村上春树 · David Bauer 个人设计练习', locale:'日本作品',
         kind:'独立设计练习', note:'该设计以克制的文字排版衬托大型插画，为设计师自述的个人创作。', url:'https://designedbydab.com/kafka-book-cover'},
        {title:'Wuthering Heights', credit:'Emily Brontë · 多版封面对照', locale:'英国',
         kind:'多版设计资料', note:'同一小说在不同时期采用了不同题材表达和封面版式，适合比较版本差异。', url:'https://www.creativebloq.com/design/graphic-design/from-moorland-to-margot-what-179-years-of-wuthering-heights-covers-can-teach-designers-today'},
      ],
    },
    screen: {
      id: 'screen-titles', label: '影视剧名', ratio: [16, 9], resolution: '1920x1080',
      sample: '山河旧梦',
      intro: '按电影、剧集和片头的视觉语境，选择适合画面的剧名与主标题字体。',
      names: [
        'Noto Sans SC', 'Noto Sans TC', 'Noto Sans HK', 'Ma Shan Zheng', 'Zhi Mang Xing',
        'Liu Jian Mao Cao', 'Iansui', 'Bpmf Iansui', 'Bpmf Zihi Kai Std', 'Chiron Hei HK',
        'Cinzel', 'Cinzel Decorative', 'Playfair Display', 'Bodoni Moda', 'Anton', 'Oswald',
        'Space Grotesk', 'Orbitron', 'Black Ops One', 'Rajdhani', 'DM Serif Display',
        'Teko', 'Oxanium', 'Fjalla One', 'Bangers',
        'Noto Sans JP', 'Yuji Boku', 'Yuji Syuku', 'Nanum Gothic', 'Noto Sans KR',
        'Noto Kufi Arabic', 'Aref Ruqaa', 'Monomakh', 'Chakra Petch', 'Kripa', 'Baloo Da 2',
      ],
      cases: [
        {title:'繁花', style:'blossoms-gold', credit:'中文电视剧 · 2023', locale:'中国',
         kind:'定制字标资料', note:'字标采用几何装饰处理。剧集字幕中的用字需与海报字标分别记录。', url:'https://www.51design.com/creative-news/700.html'},
        {title:'Stranger Things', credit:'英文电视剧 · 2016', locale:'美国',
         kind:'片头设计资料', note:'制作团队展示了片头的字标、动效和设计过程。', url:'https://imaginaryforces.com/work/stranger-things/'},
        {title:'Isle of Dogs', credit:'电影 · 2018', locale:'美日题材',
         kind:'设计方作品集', note:'Erica Dorn 的设计作品集中展示了为本片制作的文字与视觉道具。', url:'https://www.ericadorn.co.uk/films-listing/isleofdogs-gallery'},
      ],
    },
  };

  const normalize = name => name.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
  function compile(fonts) {
    const available = new Map(fonts.map(font => [normalize(font.name), font]));
    const assigned = new Set();
    return Object.fromEntries(Object.entries(boards).map(([id, board]) => {
      const records = board.names.map(name => {
        const key = normalize(name);
        if (assigned.has(key)) throw new Error('跨板块重复字体 · ' + name);
        assigned.add(key);
        const font = available.get(key);
        if (!font) throw new Error('字体目录缺少 · ' + name);
        return font;
      });
      return [id, {...board, fonts: records}];
    }));
  }

  const catalog = {boards, compile};
  if (typeof module !== 'undefined' && module.exports) module.exports = catalog;
  else root.CoverCatalog = catalog;
})(globalThis);
