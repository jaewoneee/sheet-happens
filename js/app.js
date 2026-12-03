// 시트 탭 · 셀 선택 · 수식 입력줄 · 보스 키
(function () {
  const $ = (id) => document.getElementById(id);
  const input = $('formula'), nameBox = $('nameBox'), main = $('sheets'), tabList = $('tabList'), sum = $('statusSum');
  const api = { input };

  const ORDER = [['report', '요약'], ['mines', '매출집계'], ['sudoku', '재고현황'], ['typing', '수식검증']];
  const sheets = {};
  let active = null, lastGame = 'mines';
  const cur = () => sheets[active];

  for (const [id, name] of ORDER) {
    const game = Q4.sheets[id](api);
    const sh = (sheets[id] = { id, name, game, sel: { r: 0, c: 0 } });
    game.grid.el.hidden = true;
    main.appendChild(game.grid.el);

    const tab = document.createElement('button');
    tab.textContent = name;
    tab.tabIndex = -1;
    tab.onclick = () => show(id);
    tabList.appendChild(tab);
    sh.tab = tab;

    game.grid.el.addEventListener('mousedown', (e) => {
      const td = e.target.closest('td');
      if (!td) return;
      e.preventDefault(); // 입력줄 포커스 유지 · 드래그 선택 방지
      const r = +td.dataset.r, c = +td.dataset.c;
      select(r, c);
      if (e.button === 0) game.onClick && game.onClick(r, c, e);
      else if (e.button === 2) game.onContext && game.onContext(r, c, e);
      refresh();
    });
    game.grid.el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  function refresh() {
    const sh = cur();
    const td = sh.game.grid.cell(sh.sel.r, sh.sel.c);
    nameBox.textContent = Q4.ref(sh.sel.r, sh.sel.c);
    if (!sh.game.formulaInput) input.value = td.dataset.f ?? td.textContent;
    const t = td.textContent;
    sum.textContent = /^[-+]?[\d,]+(\.\d+)?%?$/.test(t) ? '합계: ' + t : '';
  }

  function select(r, c) {
    const sh = cur(), g = sh.game.grid;
    r = Math.max(0, Math.min(g.rows - 1, r));
    c = Math.max(0, Math.min(g.cols - 1, c));
    g.cell(sh.sel.r, sh.sel.c).classList.remove('sel');
    g.colHeads[sh.sel.c].classList.remove('hl');
    g.rowHeads[sh.sel.r].classList.remove('hl');
    sh.sel = { r, c };
    const td = g.cell(r, c);
    td.classList.add('sel');
    g.colHeads[c].classList.add('hl');
    g.rowHeads[r].classList.add('hl');
    td.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    sh.game.onSelect && sh.game.onSelect(r, c);
    refresh();
  }

  function show(id) {
    if (active === id) return;
    if (active) {
      const prev = cur();
      prev.game.onHide && prev.game.onHide();
      prev.game.grid.el.hidden = true;
      prev.tab.classList.remove('on');
    }
    active = id;
    if (id !== 'report') lastGame = id;
    const sh = cur();
    sh.game.grid.el.hidden = false;
    sh.tab.classList.add('on');
    input.readOnly = !sh.game.formulaInput;
    input.placeholder = sh.game.placeholder || '';
    input.classList.remove('wrong');
    if (sh.game.formulaInput) { input.value = ''; input.focus(); }
    else input.blur();
    fit();
    select(sh.sel.r, sh.sel.c);
    sh.game.onShow && sh.game.onShow();
  }

  const fit = () => cur().game.grid.fill(main.clientWidth, main.clientHeight);
  window.addEventListener('resize', fit);

  const MOVES = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      show(active === 'report' ? lastGame : 'report');
      return;
    }
    if (e.target === $('docName')) return;
    const sh = cur();
    if (e.target === input && sh.game.formulaInput) return; // 입력줄이 직접 처리
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const mv = MOVES[e.key] || (e.key === 'Tab' ? [0, e.shiftKey ? -1 : 1] : null);
    if (mv) {
      e.preventDefault();
      select(sh.sel.r + mv[0], sh.sel.c + mv[1]);
      return;
    }
    if (sh.game.onKey && sh.game.onKey(e, sh.sel.r, sh.sel.c)) {
      e.preventDefault();
      refresh();
    }
  });

  input.addEventListener('keydown', (e) => {
    const game = cur().game;
    if (game.formulaInput && e.key !== 'Escape') game.onFormulaKey && game.onFormulaKey(e);
  });
  input.addEventListener('input', () => {
    const game = cur().game;
    game.onFormulaInput && game.onFormulaInput();
  });

  // 브라우저 탭을 떠나면 시계를 멈춘다
  document.addEventListener('visibilitychange', () => {
    const game = cur().game;
    if (document.hidden) game.onHide && game.onHide();
    else game.onShow && game.onShow();
  });

  const help = $('help');
  $('helpMenu').onclick = () => (help.hidden = !help.hidden);

  // 아바타 이니셜 — 눌러서 바꾸고 브라우저에 기억
  const avatar = $('avatar');
  avatar.textContent = localStorage.getItem('q4.avatar') || 'J';
  avatar.onclick = () => {
    const v = (prompt('이니셜 (1~2글자)', avatar.textContent) || '').trim().slice(0, 2);
    if (!v) return;
    avatar.textContent = v.toUpperCase();
    localStorage.setItem('q4.avatar', avatar.textContent);
  };

  // 테마색 — 문서 아이콘을 누르면 팔레트. 고른 색은 브라우저에 기억
  const THEMES = ['#4a6fa5', '#217346', '#0f9d58', '#0e7490', '#5b5fc7', '#7b4fa3', '#b7472a', '#c2410c', '#b8860b', '#57606a'];
  const palette = $('palette'), favicon = $('favicon');
  function setTheme(color) {
    document.documentElement.style.setProperty('--accent', color);
    favicon.href = 'data:image/svg+xml,' + encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><rect x='1' y='1' width='14' height='14' rx='2' fill='${color}'/><path d='M1 6h14M1 10h14M6 1v14' stroke='#fff' stroke-width='1'/></svg>`);
    for (const b of palette.children) b.classList.toggle('on', b.dataset.color === color);
    localStorage.setItem('q4.theme', color);
  }
  for (const color of THEMES) {
    const b = document.createElement('button');
    b.tabIndex = -1;
    b.dataset.color = color;
    b.style.background = color;
    b.onclick = () => { setTheme(color); palette.hidden = true; };
    palette.appendChild(b);
  }
  $('docIcon').addEventListener('click', (e) => { e.stopPropagation(); palette.hidden = !palette.hidden; });
  document.addEventListener('mousedown', (e) => {
    if (!palette.hidden && !palette.contains(e.target) && !e.target.closest('#docIcon')) palette.hidden = true;
  });
  document.addEventListener('keydown', () => (palette.hidden = true)); // 보스 키 포함, 키를 누르면 닫는다
  const saved = localStorage.getItem('q4.theme');
  setTheme(THEMES.includes(saved) ? saved : THEMES[0]);

  show('mines');
})();
