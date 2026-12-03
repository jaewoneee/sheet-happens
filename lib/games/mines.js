// 「매출집계」 시트 — 지뢰찾기
import { Q4 } from '../core';

export function mines() {
  const { createGrid, set, makeClock, colName, mmss } = Q4;
  const OY = 2, OX = 1, MAXW = 30, MAXH = 19;
  const LV = { 초급: [9, 9, 10], 중급: [16, 16, 40], 고급: [25, 19, 99] };
  const LVC = { 초급: 1, 중급: 2, 고급: 3 };

  const g = createGrid({ rows: 40, cols: 34, width: 40, widths: { 0: 80, 1: 52, 2: 52, 3: 52, 4: 52 } }); // B~E 는 버튼이 들어가서 조금 넓게

  // 집계표 머리글용 지점 이름 (행 수만큼 앞에서부터 쓴다)
  const BRANCHES = ['강남점', '서초점', '송파점', '마포점', '영등포점', '성수점', '분당점', '수원점', '일산점', '인천점', '대전점', '대구점', '부산점', '울산점', '광주점', '제주점', '세종점', '창원점', '전주점'];

  let level, W, H, M, mine, cnt, open, flag, first, over, playing, opened;
  const clock = makeClock((s) => set(g.cell(0, 11), mmss(s), s >= 3600 ? 'num ms-time ms-long' : 'num ms-time'));

  set(g.cell(0, 0), '난이도', 'b');
  set(g.cell(0, 7), '잔여', 'b');
  set(g.cell(0, 10), '경과', 'b');

  const idx = (x, y) => y * W + x;
  const nb = (x, y, fn) => {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const a = x + dx, b = y + dy;
      if (a >= 0 && a < W && b >= 0 && b < H) fn(a, b);
    }
  };
  // 상태는 「새 게임」 바로 옆 F1 에 (좁은 칸이라 G1 쪽으로 넘쳐 보이게)
  const status = (t) => set(g.cell(0, 5), t, 'st ov' + (t === '성공!' ? ' ms-win' : t === '실패' ? ' ms-lose' : ''));
  const remain = () => {
    let f = 0;
    flag.forEach((v) => (f += v));
    set(g.cell(0, 8), String(M - f), 'num');
  };

  function draw(x, y) {
    const i = idx(x, y), td = g.cell(OY + y, OX + x);
    if (open[i]) {
      if (mine[i]) return set(td, '#REF!', 'ms-err ms-boom');
      const n = cnt[i];
      const range = `${colName(OX + Math.max(0, x - 1))}${OY + Math.max(0, y - 1) + 1}:${colName(OX + Math.min(W - 1, x + 1))}${OY + Math.min(H - 1, y + 1) + 1}`;
      // 0 은 회계 서식처럼 '-' 로 적는다
      return set(td, n ? String(n) : '-', 'ms-o' + (n ? '' : ' muted'), `=SUMPRODUCT(--ISERROR(${range}))`);
    }
    if (flag[i]) return set(td, '#N/A', 'ms-h ms-err' + (over && !mine[i] ? ' wrong' : ''));
    if (over && mine[i]) return set(td, '#REF!', 'ms-h ms-err');
    set(td, '', 'ms-h');
  }

  // 합계 행·열 — 연 칸의 숫자를 실제로 더한다
  function sums() {
    const L = colName, sumC = OX + W, sumR = OY + H;
    const row = new Array(H).fill(0), col = new Array(W).fill(0);
    let all = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = idx(x, y);
      if (!open[i] || mine[i]) continue;
      row[y] += cnt[i]; col[x] += cnt[i]; all += cnt[i];
    }
    for (let y = 0; y < H; y++) set(g.cell(OY + y, sumC), String(row[y]), 'num tot', `=SUM(${L(OX)}${OY + y + 1}:${L(OX + W - 1)}${OY + y + 1})`);
    for (let x = 0; x < W; x++) set(g.cell(sumR, OX + x), String(col[x]), 'num tot', `=SUM(${L(OX + x)}${OY + 1}:${L(OX + x)}${OY + H})`);
    set(g.cell(sumR, sumC), String(all), 'num tot', `=SUM(${L(OX)}${OY + 1}:${L(OX + W - 1)}${OY + H})`);
  }
  const drawAll = () => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) draw(x, y); sums(); };

  const restartBtn = (lost) => set(g.cell(0, 4), '새 게임', 'link ov' + (lost ? ' alert' : ''));

  function reset(lv) {
    level = lv;
    [W, H, M] = LV[lv];
    restartBtn(false);
    for (let r = OY - 1; r <= OY + MAXH; r++) for (let c = 0; c <= OX + MAXW; c++) set(g.cell(r, c), '');
    // 집계표 머리글: 지점(행) × 일자(열) + 합계
    set(g.cell(OY - 1, 0), '지점 \\ 일자', 'hdr');
    for (let x = 0; x < W; x++) set(g.cell(OY - 1, OX + x), x + 1 + '일', 'hdr num');
    set(g.cell(OY - 1, OX + W), '합계', 'hdr num');
    for (let y = 0; y < H; y++) set(g.cell(OY + y, 0), BRANCHES[y]);
    set(g.cell(OY + H, 0), '합계', 'tot');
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
    status(won ? '성공!' : '실패');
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
    if (!over) sums();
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
      if (r === 0) {
        for (const k in LV) if (LVC[k] === c) reset(k);
        if (c === 4) reset(level);
        return;
      }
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
}
