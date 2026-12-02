// 「매출집계」 시트 — 지뢰찾기
Q4.sheets.mines = function () {
  const { createGrid, set, makeClock, colName } = Q4;
  const OY = 2, OX = 1, MAXW = 30, MAXH = 16;
  const LV = { 초급: [9, 9, 10], 중급: [16, 16, 40], 고급: [30, 16, 99] };
  const LVC = { 초급: 1, 중급: 2, 고급: 3 };

  const g = createGrid({ rows: 40, cols: 34, width: 32, widths: { 0: 72 } });
  for (let y = 0; y < MAXH; y++) g.trs[OY + y].classList.add('mrow');

  let level, W, H, M, mine, cnt, open, flag, first, over, playing, opened;
  const clock = makeClock((s) => set(g.cell(0, 9), String(s), 'num'));

  set(g.cell(0, 0), '난이도', 'b');
  set(g.cell(0, 5), '잔여', 'b');
  set(g.cell(0, 8), '경과', 'b');

  const idx = (x, y) => y * W + x;
  const nb = (x, y, fn) => {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const a = x + dx, b = y + dy;
      if (a >= 0 && a < W && b >= 0 && b < H) fn(a, b);
    }
  };
  const status = (t) => set(g.cell(0, 11), t, 'st');
  const remain = () => {
    let f = 0;
    flag.forEach((v) => (f += v));
    set(g.cell(0, 6), String(M - f), 'num');
  };

  function draw(x, y) {
    const i = idx(x, y), td = g.cell(OY + y, OX + x);
    if (open[i]) {
      if (mine[i]) return set(td, '#REF!', 'ms-boom');
      const n = cnt[i];
      const range = `${colName(OX + Math.max(0, x - 1))}${OY + Math.max(0, y - 1) + 1}:${colName(OX + Math.min(W - 1, x + 1))}${OY + Math.min(H - 1, y + 1) + 1}`;
      return set(td, n ? String(n) : '', 'ms-o' + (n ? ' n' + n : ''), `=COUNTIF(${range},"●")`);
    }
    if (flag[i]) return set(td, '#N/A', 'ms-h ms-flag' + (over && !mine[i] ? ' wrong' : ''));
    if (over && mine[i]) return set(td, '●', 'ms-h');
    set(td, '', 'ms-h');
  }
  const drawAll = () => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) draw(x, y); };

  const restartBtn = (lost) => set(g.cell(1, 0), '↻ 새 게임', 'link' + (lost ? ' alert' : ''));

  function reset(lv) {
    level = lv;
    [W, H, M] = LV[lv];
    restartBtn(false);
    for (let y = 0; y < MAXH; y++) for (let x = 0; x < MAXW; x++) set(g.cell(OY + y, OX + x), '');
    mine = new Uint8Array(W * H); cnt = new Uint8Array(W * H);
    open = new Uint8Array(W * H); flag = new Uint8Array(W * H);
    first = true; over = false; playing = false; opened = 0;
    clock.reset();
    for (const k in LV) set(g.cell(0, LVC[k]), k, 'link' + (k === lv ? ' on' : ''));
    drawAll();
    remain();
    status('대기');
  }

  function place(sx, sy) {
    const cand = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
      if (Math.abs(x - sx) > 1 || Math.abs(y - sy) > 1) cand.push(idx(x, y));
    Q4.shuffle(cand);
    for (let k = 0; k < M; k++) mine[cand[k]] = 1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let n = 0;
      nb(x, y, (a, b) => (n += mine[idx(a, b)]));
      cnt[idx(x, y)] = n;
    }
  }

  function finish(won) {
    over = true; playing = false;
    clock.stop();
    if (won) { for (let i = 0; i < W * H; i++) if (mine[i]) flag[i] = 1; remain(); }
    drawAll();
    status(won ? '완료' : '실패');
    restartBtn(!won);
  }

  function reveal(x, y) {
    const stack = [[x, y]];
    while (stack.length && !over) {
      const [a, b] = stack.pop();
      const i = idx(a, b);
      if (open[i] || flag[i]) continue;
      open[i] = 1;
      opened++;
      if (mine[i]) return finish(false);
      draw(a, b);
      if (cnt[i] === 0) nb(a, b, (p, q) => { if (!open[idx(p, q)]) stack.push([p, q]); });
    }
    if (!over && opened === W * H - M) finish(true);
  }

  function act(x, y) {
    if (over) return;
    const i = idx(x, y);
    if (flag[i]) return;
    if (first) {
      first = false;
      place(x, y);
      playing = true;
      clock.start();
      status('진행');
    }
    if (!open[i]) return reveal(x, y);
    // 숫자 칸: 주변 깃발 수가 맞으면 나머지를 한 번에 연다
    if (!cnt[i]) return;
    let f = 0;
    nb(x, y, (a, b) => (f += flag[idx(a, b)]));
    if (f === cnt[i]) nb(x, y, (a, b) => { if (!over) reveal(a, b); });
  }

  function toggle(x, y) {
    if (over) return;
    const i = idx(x, y);
    if (open[i]) return;
    flag[i] ^= 1;
    draw(x, y);
    remain();
  }

  const at = (r, c) => {
    const x = c - OX, y = r - OY;
    return x >= 0 && x < W && y >= 0 && y < H ? [x, y] : null;
  };

  reset('초급');

  return {
    grid: g,
    onClick(r, c) {
      if (r === 0) { for (const k in LV) if (LVC[k] === c) reset(k); return; }
      if (r === 1 && c === 0) return reset(level);
      const p = at(r, c);
      if (p) act(...p);
    },
    onContext(r, c) {
      const p = at(r, c);
      if (p) toggle(...p);
    },
    onKey(e, r, c) {
      if (e.key === 'r' || e.key === 'R' || e.key === 'ㄱ') { reset(level); return true; }
      const p = at(r, c);
      if (!p) return false;
      if (e.key === 'Enter' || e.key === ' ') { act(...p); return true; }
      if (e.key === 'f' || e.key === 'F' || e.key === 'ㄹ') { toggle(...p); return true; }
      return false;
    },
    onShow() { if (playing) clock.start(); },
    onHide() { clock.stop(); },
  };
};
