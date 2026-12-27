(function () {
  const by = id => document.getElementById(id);
  const make = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  const previewObserver = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          previewObserver.unobserve(entry.target);
          loadFont(entry.target.coverFont).catch(() => {});
        }
      }
    }, {rootMargin: '100px'})
    : null;
  const buttons = [...document.querySelectorAll('[data-cover]')];
  const boardNodes = new Map();

  function select(key, scroll) {
    for (const [id, content] of boardNodes) content.hidden = id !== key;
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.cover === key));
    if (scroll) boardNodes.get(key).scrollIntoView({block: 'start'});
  }

  for (const [key, board] of Object.entries(coverBoards)) {
    const panel = make('article', null, 'coverBoard');
    panel.id = board.id;
    const title = make('h3', board.label);
    const description = make('p', board.intro);
    const action = make('button', '为' + board.label + '匹配字体', 'coverAction');
    action.type = 'button';
    action.onclick = () => {
      by('matchDomain').value = key;
      by('matchDomain').dispatchEvent(new Event('change'));
      by('autoMatch').scrollIntoView({block: 'start'});
      by('matchTitle').focus({preventScroll: true});
    };
    const filters = make('div', null, 'coverFilters');
    const textLabel = make('label', '搜索精选字体');
    const query = make('input');
    query.type = 'search';
    query.placeholder = '字体名、语言或风格';
    textLabel.append(query);
    const languageLabel = make('label', '文字类别');
    const language = make('select');
    const all = make('option', '全部文字');
    all.value = '';
    language.append(all);
    for (const label of [...new Set(board.fonts.map(font => font.lang))]) {
      const option = make('option', label);
      option.value = label;
      language.append(option);
    }
    languageLabel.append(language);
    filters.append(textLabel, languageLabel);
    const count = make('p', null, 'notice');
    count.setAttribute('aria-live', 'polite');
    const grid = make('div', null, 'coverFontGrid');
    const more = make('button', '查看全部精选字体');
    more.type = 'button';
    let limit = 12;

    function render() {
      const term = query.value.trim().toLowerCase();
      const fonts = board.fonts.filter(font => (!language.value || font.lang === language.value) &&
        [font.name, font.lang, font.style, font.tags, font.aliases].join(' ').toLowerCase().includes(term));
      for (const preview of grid.querySelectorAll('.coverTypeSample')) previewObserver?.unobserve(preview);
      grid.replaceChildren();
      count.textContent = '显示 ' + Math.min(limit, fonts.length) + ' / ' + fonts.length + ' 款 · 板块共 ' + board.fonts.length + ' 款';
      more.hidden = fonts.length <= limit;
      for (const font of fonts.slice(0, limit)) {
        const card = make('article', null, 'coverTypeCard');
        const boardText = font.lang === '中文' ? board.sample : '';
        const coverage = boardText && FontCatalog.checkCoverage(font, boardText);
        const text = coverage?.known && !coverage.missing.length ? boardText : FontCatalog.sampleFor(font);
        const sample = make('div', text, 'coverTypeSample');
        sample.dir = 'auto';
        sample.style.fontFamily = '"' + font.name + '", serif';
        sample.coverFont = font;
        const info = make('div', null, 'coverTypeInfo');
        const source = make('a', font.license || '字体来源');
        source.href = font.licenseUrl || font.source;
        source.target = '_blank';
        source.rel = 'noopener noreferrer';
        const edit = make('button', '用此字体做标题');
        edit.type = 'button';
        edit.onclick = () => openEditor(font, {text: by('matchTitle').value.trim() || text, color: '#f5e4c3', size: 96, resolution: board.resolution, transparent: true});
        const derive=make('button','推导新字');
        derive.type='button';
        derive.onclick=()=>GlyphWorkbench.useFont(font, by('matchTitle').value.trim() || undefined);
        info.append(make('strong', font.name), make('p', font.lang + ' · ' + font.style, 'notice'), source, edit, derive);
        card.append(sample, info);
        grid.append(card);
        if (previewObserver) previewObserver.observe(sample);
        else loadFont(font).catch(() => {});
      }
    }

    query.oninput = language.onchange = () => { limit = 12; render(); };
    more.onclick = () => { limit = board.fonts.length; render(); };
    const examples = make('details', null, 'coverExamples');
    examples.append(make('summary', '作品案例与出处 · ' + board.cases.length + ' 条'));
    const list = make('div', null, 'coverCaseGrid');
    for (const item of board.cases) {
      const caseCard = make('article', null, 'coverCase');
      const source = make('a', '查看资料来源');
      source.href = item.url;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      caseCard.append(make('p', item.locale + ' · ' + item.kind, 'notice'), make('h4', item.title),
        make('p', item.credit), make('p', item.note), source);
      list.append(caseCard);
    }
    examples.append(list);
    panel.append(title, description, action);
    for (const item of board.cases.filter(item => item.style)) {
      const style = TitleStyles.styles[item.style];
      const card = make('article', null, 'coverWorkStyle');
      const canvas = make('canvas');
      canvas.width = 410;
      canvas.height = 166;
      canvas.style.background = style.background;
      canvas.setAttribute('aria-label', style.example + '样张');
      const font = TitleStyles.chooseFont(style, board.fonts, style.example, FontCatalog);
      if (font) previewWorkStyle(canvas, style, font, style.example, fontWeightFor(font, style.weight));
      const details = make('div');
      const generate = make('button', '用《' + item.title + '》风格做标题', 'coverAction');
      const match = make('button', '匹配到我的画面');
      generate.type = match.type = 'button';
      generate.onclick = () => GlyphWorkbench.useStyle(style.id);
      match.onclick = () => selectMatchWork(style);
      const actions = make('div', null, 'rightsActions');
      actions.append(generate, match);
      details.append(make('h4', item.title + ' · ' + style.label), make('p', style.description), actions);
      card.append(canvas, details);
      panel.append(card);
    }
    panel.append(filters, count, grid, more, examples);
    if (key === 'screen') {
      const library = make('a', '浏览完整影视剧名目录', 'coverFullLibrary');
      library.href = '#rightsCatalog';
      panel.append(library);
    }
    boardNodes.set(key, panel);
    by('coverBoards').append(panel);
    render();
  }
  for (const button of buttons) button.onclick = () => select(button.dataset.cover, false);
  function hashChange() {
    const entry = Object.entries(coverBoards).find(([, board]) => '#' + board.id === location.hash);
    if (entry) select(entry[0], true);
  }
  document.querySelectorAll('.studioNav a').forEach(link => {
    const entry = Object.entries(coverBoards).find(([, board]) => link.getAttribute('href') === '#' + board.id);
    if (entry) link.addEventListener('click', () => select(entry[0], false));
  });
  window.addEventListener('hashchange', hashChange);
  select('screen', false);
  hashChange();
})();
