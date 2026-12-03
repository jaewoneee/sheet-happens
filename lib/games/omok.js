// 「근태현황」 시트 — 오목 (나 = O 출근, 상대 = X 결근)
import { Q4 } from '../core';

export function omok() {
  const { createGrid, set, makeClock, mmss, setStatus, colName } = Q4;
  const OY = 2, OX = 1, N = 15;
  // k = 내 줄을 막는 데 두는 무게, noise = 수를 고를 때 섞는 흔들림 (클수록 허술하다)
  const LV = { 쉬움: { k: 0.25, noise: 0.5 }, 보통: { k: 0.6, noise: 0.15 }, 어려움: { k: 1, noise: 0 } };
  const LVC = { 쉬움: 1, 보통: 2, 어려움: 3 };
  const SUM_R = OY + N, SUM_C = OX + N;

  // B~F 는 버튼이 들어가서 조금 넓게 (지뢰찾기와 같은 모양)
  const g = createGrid({ rows: 40, cols: 24, width: 40, widths: { 0: 80, 1: 52, 2: 52, 3: 52, 4: 52, 5: 52 } });

  const STAFF = ['김민준', '이서연', '박도윤', '최지우', '정하준', '강서윤', '조시우', '윤하은', '장주원', '임지호', '한예린', '오건우', '서채원', '신유준', '권소율'];
  set(g.cell(OY - 1, 0), '사원 \\ 일자', 'hdr');
  for (let x = 0; x < N; x++) set(g.cell(OY - 1, OX + x), x + 1 + '일', 'hdr c');
  set(g.cell(OY - 1, SUM_C), '출근', 'hdr num');
  STAFF.forEach((s, y) => set(g.cell(OY + y, 0), s));
  set(g.cell(SUM_R, 0), '결근', 'tot');

  set(g.cell(0, 0), '난이도', 'b');
  set(g.cell(0, 4), '새 게임', 'link');
  set(g.cell(0, 5), '무르기', 'link');
  set(g.cell(0, 8), '수순', 'b');
  set(g.cell(0, 10), '경과', 'b');
  const clock = makeClock((s) => set(g.cell(0, 11), mmss(s), s >= 3600 ? 'num ms-time ms-long' : 'num ms-time'));
  const status = (t) => setStatus(g.cell(0, 6), t); // 다른 게임과 같이 버튼 바로 옆

  const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
  // 다섯 칸짜리 창 하나에 같은 편 돌만 a개 있을 때의 값 (내 줄 잇기 / 상대 줄 막기)
  const OWN = [7, 35, 800, 15000, 800000], OPP = [7, 15, 400, 1800, 100000];

  let level, bd, hist, win, over, playing, busy, turn = 0;

  // 빈 칸 i 에 me 가 뒀을 때의 값: 그 칸을 지나는 모든 다섯 칸 창을 본다
  function value(i, me, k) {
    const x = i % N, y = (i / N) | 0;
    let s = 0;
    for (const [dx, dy] of DIRS) for (let o = -4; o <= 0; o++) {
      let a = 0, b = 0, inside = true;
      for (let t = 0; t < 5; t++) {
        const xx = x + (o + t) * dx, yy = y + (o + t) * dy;
        if (xx < 0 || yy < 0 || xx >= N || yy >= N) { inside = false; break; }
        const v = bd[yy * N + xx];
        if (v === me) a++; else if (v) b++;
      }
      if (!inside || (a && b)) continue; // 두 편이 섞인 창은 다섯이 될 수 없다
      s += b ? OPP[b] * k : OWN[a];
    }
    return s;
  }

  function think() {
    const { k, noise } = LV[level];
    let best = -1, top = -1;
    for (let i = 0; i < N * N; i++) {
      if (bd[i]) continue;
      const s = value(i, 2, k) * (1 - Math.random() * noise) + Math.random(); // 끝의 작은 값은 동점 가르기
      if (s > top) { top = s; best = i; }
    }
    return best;
  }

  // i 에 놓인 돌이 다섯(이상)을 만들었으면 그 칸들을 돌려준다
  function five(i) {
    const p = bd[i], x = i % N, y = (i / N) | 0;
    for (const [dx, dy] of DIRS) {
      const line = [i];
      for (const d of [1, -1]) for (let t = 1; ; t++) {
        const xx = x + d * t * dx, yy = y + d * t * dy;
        if (xx < 0 || yy < 0 || xx >= N || yy >= N || bd[yy * N + xx] !== p) break;
        line.push(yy * N + xx);
      }
      if (line.length >= 5) return line;
    }
    return null;
  }

  function drawAll() {
    const last = hist[hist.length - 1];
    for (let i = 0; i < N * N; i++) {
      const v = bd[i];
      const cls = 'om' + (v === 2 ? ' om-x' : '') + (win?.includes(i) ? ' om-win' : i === last ? ' om-last' : '');
      set(g.cell(OY + ((i / N) | 0), OX + (i % N)), v === 1 ? 'O' : v === 2 ? 'X' : '', cls);
    }
    // 출근(O)·결근(X) 수 — 실제로 센다
    const L = colName;
    for (let k = 0; k < N; k++) {
      let o = 0, x = 0;
      for (let j = 0; j < N; j++) { if (bd[k * N + j] === 1) o++; if (bd[j * N + k] === 2) x++; }
      set(g.cell(OY + k, SUM_C), String(o), 'num tot', `=COUNTIF(${L(OX)}${OY + k + 1}:${L(OX + N - 1)}${OY + k + 1},"O")`);
      set(g.cell(SUM_R, OX + k), String(x), 'num tot', `=COUNTIF(${L(OX + k)}${OY + 1}:${L(OX + k)}${OY + N},"X")`);
    }
    set(g.cell(SUM_R, SUM_C), String(hist.length), 'num tot', `=COUNTA(${L(OX)}${OY + 1}:${L(OX + N - 1)}${OY + N})`);
    set(g.cell(0, 9), String(hist.length), 'num');
  }

  // 돌을 놓고 판이 끝났는지 본다. 끝났으면 true
  function put(i, p) {
    bd[i] = p;
    hist.push(i);
    win = five(i);
    if (win || hist.length === N * N) {
      over = true; playing = false;
      clock.stop();
      status(!win ? '무승부' : p === 1 ? '성공!' : '실패');
    }
    drawAll();
    return over;
  }

  function play(i) {
    if (over || busy || bd[i]) return;
    if (!playing) { playing = true; clock.start(); status('진행'); }
    if (put(i, 1)) return;
    // 상대는 잠깐 뜸을 들였다 둔다
    busy = true;
    const mine = ++turn;
    setTimeout(() => {
      if (mine !== turn) return; // 그 사이 새 게임·무르기를 눌렀다
      busy = false;
      put(think(), 2);
    }, 220);
  }

  // 무르기: 내 차례로 돌아올 때까지 (상대 수 + 내 수) 물린다
  function undo() {
    if (!hist.length) return;
    turn++; busy = false;
    const n = hist.length % 2 ? 1 : 2; // 홀수면 내가 마지막으로 둔 상태
    for (let k = 0; k < n; k++) bd[hist.pop()] = 0;
    win = null; over = false;
    playing = hist.length > 0;
    if (playing) clock.start(); else clock.reset();
    status(playing ? '진행' : '대기');
    drawAll();
  }

  function reset(lv) {
    level = lv;
    bd = new Uint8Array(N * N); hist = []; win = null;
    over = false; playing = false; busy = false; turn++;
    for (const k in LV) set(g.cell(0, LVC[k]), k, 'link' + (k === lv ? ' on' : ''));
    clock.reset();
    status('대기');
    drawAll();
  }

  const at = (r, c) => {
    const x = c - OX, y = r - OY;
    return x >= 0 && x < N && y >= 0 && y < N ? y * N + x : -1;
  };

  reset('보통');

  return {
    grid: g,
    onClick(r, c) {
      if (r === 0) {
        for (const k in LV) if (LVC[k] === c) reset(k);
        if (c === 4) reset(level);
        if (c === 5) undo();
        return;
      }
      const i = at(r, c);
      if (i >= 0) play(i);
    },
    onKey(e, r, c) {
      const key = e.key.toLowerCase();
      if (key === 'r') { reset(level); return true; }
      if (key === 'u') { undo(); return true; }
      if (key === 'enter' || key === ' ' || key === 'o') {
        const i = at(r, c);
        if (i < 0) return false;
        play(i);
        return true;
      }
      return false;
    },
    onShow() { if (playing) clock.start(); },
    onHide() { clock.stop(); },
  };
}
