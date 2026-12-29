(function (root) {
  const styles = {
    'screen-image-editorial': {
      board: 'screen', label: '画面自适应', reference: '当前画面', example: '动静等观',
      fonts: ['Noto Sans SC', 'Noto Serif SC'], weight: 500, color: '#1d344f',
      background: '#d9e4f4', tracking: 7, moods: ['现代', '文艺', '浪漫'],
      source: 'image_analysis',
      description: '根据画面留白、主体位置和明暗关系自动决定字色、字距和标题位置，不套用具体影视作品字形。',
    },
    'screen-image-contrast': {
      board: 'screen', label: '画面对比', reference: '当前画面', example: '动静等观',
      fonts: ['Noto Sans SC'], weight: 700, color: '#f5f0df',
      background: '#17191d', tracking: 5,
      moods: ['历史', '武侠', '科幻', '动作', '悬疑', '恐怖', '复古', '迷幻'],
      source: 'image_analysis',
      description: '针对高反差或主体复杂画面，优先选择安全留白区，并让标题颜色与局部背景保持清晰对比。',
    },
    'blossoms-gold': {
      board: 'screen', label: '金色几何', reference: '繁花', example: '动静等观',
      fonts: ['Noto Sans SC', 'Noto Sans TC', 'Cinzel'], weight: 900, color: '#dbad59',
      background: '#151312', tracking: 7, moods: ['历史', '文艺', '悬疑'],
      description: '宽阔的重笔画、倾斜边线和金色颗粒。根据海报的视觉特征重新设计。',
    },
    'blue-note-block': {
      board: 'album', label: '爵士块面', reference: 'Blue Note 爵士封面', example: '午夜来信',
      fonts: ['LXGW Marker Gothic', 'Archivo Black'], weight: 400, color: '#2b85c6',
      background: '#141b28', tracking: 4, moods: ['现代', '动作', '文艺'],
      description: '紧凑粗体与错位色块，参考爵士唱片封面常见的标题层次。',
    },
    'novel-brush': {
      board: 'novel', label: '墨色题签', reference: '一日三秋', example: '长夜来信',
      fonts: ['Long Cang'], weight: 400, color: '#3d2a24', background: '#ebe0c5',
      tracking: 6, direction: 'vertical', moods: ['文艺', '历史', '浪漫'],
      description: '细墨笔触与竖排留白，参考书封的书写式书名。',
    },
  };
  for (const [id, style] of Object.entries(styles)) style.id = id;

  function chooseFont(style, fonts, title, catalog) {
    const candidates = style.fonts.map(name => fonts.find(font => font.name === name)).filter(Boolean);
    return candidates.find(font => {
      const cover = catalog.checkCoverage(font, title);
      return cover.known && !cover.missing.length;
    });
  }

  let grain;
  function texture(ctx, color, size) {
    if (!grain) {
      grain = document.createElement('canvas');
      grain.width = grain.height = 64;
      const tile = grain.getContext('2d');
      let seed = 1837;
      const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
      for (let i = 0; i < 210; i++) {
        tile.fillStyle = i % 4 === 0 ? '#120c0655' : '#fff4ceaa';
        tile.fillRect(Math.floor(random() * 64), Math.floor(random() * 64), random() * 1.7 + .4, random() + .4);
      }
    }
    const pattern = ctx.createPattern(grain, 'repeat');
    const scale = Math.max(.52, size / 115);
    pattern?.setTransform(new DOMMatrix().scale(scale));
    return pattern || color;
  }

  function paint(ctx, style, x, y, size, color, draw, outline = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = '#17191d'; ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(1.4, size / 12);
    if (style?.id === 'blossoms-gold') {
      ctx.transform(1, 0, -.16, .89, 0, 0);
      const gradient = ctx.createLinearGradient(0, -size / 2, 0, size / 2);
      gradient.addColorStop(0, color==='#3d2a24'?'#734627':'#fff2bb');
      gradient.addColorStop(.52, color);
      gradient.addColorStop(1, color==='#3d2a24'?'#211a16':'#825e37');
      if (outline) draw(true);
      ctx.fillStyle = gradient;
      draw(false);
      ctx.fillStyle = texture(ctx, color, size);
      draw(false);
    } else if (style?.id === 'blue-note-block') {
      ctx.scale(.92, 1);
      if (outline) draw(true);
      ctx.save(); ctx.translate(size * .036, size * .052);
      ctx.fillStyle = '#172d50'; draw(false); ctx.restore();
      ctx.fillStyle = color; draw(false);
    } else {
      if (outline) draw(true);
      ctx.fillStyle = color; draw(false);
    }
    ctx.restore();
  }

  function paintText(ctx, options) {
    const {style, text, x, y, size, maxWidth, color, outline} = options;
    paint(ctx, style, x, y, size, color, stroke => {
      const method = stroke ? 'strokeText' : 'fillText';
      if (maxWidth) ctx[method](text, 0, 0, maxWidth);
      else ctx[method](text, 0, 0);
    }, outline);
  }

  function paintSample(canvas, {style, font, text, weight, color = style.color, horizontal = false}) {
    const width = canvas.width, height = canvas.height;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, width, height);
    const vertical = !horizontal && style.direction === 'vertical';
    const chars = Array.from(text);
    const size = vertical ? Math.min(width * .55, height / Math.max(1, chars.length) * .84)
      : Math.min(height * .65, width / Math.max(1, Math.min(8, chars.length)) * .88);
    ctx.font = weight + ' ' + size + 'px "' + font.name + '"';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    if (vertical) {
      const step = size * 1.08;
      chars.forEach((char, i) => paintText(ctx, {style, text: char, size, color,
        x: width / 2, y: height / 2 + (i - (chars.length - 1) / 2) * step}));
    } else {
      if ('letterSpacing' in ctx) ctx.letterSpacing = Math.round(size * style.tracking / 80) + 'px';
      paintText(ctx, {style, text, size, color, x: width / 2, y: height / 2, maxWidth: width * .86});
    }
  }

  root.TitleStyles = {styles, chooseFont, paintText, paintSample};
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TitleStyles;
})(globalThis);
