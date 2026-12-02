// 「재고현황」 시트 — 스도쿠
Q4.sheets.sudoku = function () {
  const { createGrid, set, makeClock, mmss } = Q4;
  const OY = 2, OX = 1;
  const LV = { 쉬움: 36, 보통: 46, 어려움: 54 }; // 비우는 칸 수
  const LVC = { 쉬움: 1, 보통: 2, 어려움: 3 };

  const g = createGrid({ rows: 40, cols: 20, width: 46, widths: { 0: 72 } });
  for (let y = 0; y < 9; y++) g.trs[OY + y].classList.add('srow');

  // 3×3 굵은 테두리 (인라인 스타일이라 클래스를 바꿔도 남는다)
  const B = '2px solid #5b6472';
  for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
    const td = g.cell(OY + y, OX + x);
    if (x % 3 === 2) td.style.borderRight = B;
    if (y % 3 === 2) td.style.borderBottom = B;
  }
  for (let y = 0; y < 9; y++) g.cell(OY + y, OX - 1).style.borderRight = B;
  for (let x = 0; x < 9; x++) g.cell(OY - 1, OX + x).style.borderBottom = B;

  set(g.cell(0, 0), '난이도', 'b');
  set(g.cell(0, 5), '빈칸', 'b');
  set(g.cell(0, 7), '경과', 'b');
  const clock = makeClock((s) => set(g.cell(0, 8), mmss(s), 'num'));
  const status = (t) => set(g.cell(0, 10), t, 'st');

  // ── 생성기 ──
  function ok(b, i, v) {
    const r = (i / 9) | 0, c = i % 9;
    for (let k = 0; k < 9; k++) if (b[r * 9 + k] === v || b[k * 9 + c] === v) return false;
    const br = r - (r % 3), bc = c - (c % 3);
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) if (b[(br + y) * 9 + bc + x] === v) return false;
    return true;
  }
  function fill(b) {
    const i = b.indexOf(0);
    if (i < 0) return true;
    for (const v of Q4.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) {
      if (ok(b, i, v)) {
        b[i] = v;
        if (fill(b)) return true;
        b[i] = 0;
      }
    }
    return false;
  }
  function count(b, limit) {
    const i = b.indexOf(0);
    if (i < 0) return 1;
    let n = 0;
    for (let v = 1; v <= 9 && n < limit; v++) {
      if (ok(b, i, v)) {
        b[i] = v;
        n += count(b, limit);
        b[i] = 0;
      }
    }
    return n;
  }
  function generate(holes) {
    const b = new Array(81).fill(0);
    fill(b);
    const solution = b.slice();
    let removed = 0;
    for (const p of Q4.shuffle([...Array(81).keys()])) {
      if (removed >= holes) break;
      const v = b[p];
      b[p] = 0;
      if (count(b, 2) !== 1) b[p] = v; // 답이 하나가 아니면 되돌림
      else removed++;
    }
    return [b, solution];
  }

  let level, sol, given, cur, playing = false, done = false, selV = 0;

  set(g.cell(1, 0), '↻ 새 게임', 'link');
  set(g.cell(2, 0), '⟲ 초기화', 'link');

  // 내가 입력한 숫자만 지운다 (주어진 숫자·경과 시간은 그대로)
  function clearInputs() {
    if (!cur.some((v, i) => v && !given[i])) return;
    if (!confirm('입력한 숫자를 모두 지울까요?')) return;
    cur = cur.map((v, i) => (given[i] ? v : 0));
    selV = 0;
    if (done) {
      done = false;
      playing = true;
      clock.start();
      status('진행');
    }
    drawAll();
  }

  function conflicts() {
    const s = new Set();
    for (let i = 0; i < 81; i++) {
      const v = cur[i];
      if (!v) continue;
      const r = (i / 9) | 0, c = i % 9;
      for (let j = 0; j < 81; j++) {
        if (j === i || cur[j] !== v) continue;
        const r2 = (j / 9) | 0, c2 = j % 9;
        if (r === r2 || c === c2 || (((r / 3) | 0) === ((r2 / 3) | 0) && ((c / 3) | 0) === ((c2 / 3) | 0))) { s.add(i); break; }
      }
    }
    return s;
  }

  function drawAll() {
    const bad = conflicts();
    for (let i = 0; i < 81; i++) {
      const v = cur[i];
      let cls = given[i] ? 'sd given' : v ? 'sd input' : 'sd';
      if (v && !given[i] && bad.has(i)) cls += ' bad';
      else if (selV && v === selV) cls += ' same';
      set(g.cell(OY + ((i / 9) | 0), OX + (i % 9)), v ? String(v) : '', cls);
    }
    set(g.cell(0, 6), String(cur.filter((v) => !v).length), 'num');
  }

  function reset(lv) {
    level = lv;
    const [p, s] = generate(LV[lv]);
    sol = s; cur = p.slice(); given = p.map((v) => v > 0);
    done = false; playing = true;
    for (const k in LV) set(g.cell(0, LVC[k]), k, 'link' + (k === lv ? ' on' : ''));
    clock.reset();
    clock.start();
    status('진행');
    drawAll();
  }

  const at = (r, c) => {
    const x = c - OX, y = r - OY;
    return x >= 0 && x < 9 && y >= 0 && y < 9 ? y * 9 + x : -1;
  };

  function input(r, c, v) {
    const i = at(r, c);
    if (i < 0) return false;
    if (given[i] || done) return true;
    cur[i] = v;
    selV = v;
    drawAll();
    if (cur.every((x, k) => x === sol[k])) {
      done = true; playing = false;
      clock.stop();
      status('완료');
    }
    return true;
  }

  reset('보통');
  clock.stop(); // 첫 화면에선 시트를 열 때부터 잰다

  return {
    grid: g,
    onClick(r, c) {
      if (r === 0) for (const k in LV) if (LVC[k] === c) reset(k);
      if (c === 0 && r === 1) reset(level);
      if (c === 0 && r === 2) clearInputs();
    },
    onSelect(r, c) {
      const i = at(r, c);
      selV = i >= 0 ? cur[i] : 0;
      drawAll();
    },
    onKey(e, r, c) {
      if (/^[1-9]$/.test(e.key)) return input(r, c, +e.key);
      if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') return input(r, c, 0);
      return false;
    },
    onShow() { if (playing) clock.start(); },
    onHide() { clock.stop(); },
  };
};
