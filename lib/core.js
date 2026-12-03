// 공용 도구: 격자 생성, 셀 쓰기, 시계
/** @type {Record<string, any>} */
export const Q4 = {};
(function () {

  Q4.colName = function (c) {
    let s = '';
    c += 1;
    while (c > 0) {
      const m = (c - 1) % 26;
      s = String.fromCharCode(65 + m) + s;
      c = Math.floor((c - 1) / 26);
    }
    return s;
  };
  Q4.ref = (r, c) => Q4.colName(c) + (r + 1);

  Q4.shuffle = function (a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  // 셀 값·클래스·수식 쓰기. 선택 표시(sel)는 유지한다.
  Q4.set = function (td, text, cls, formula) {
    const sel = td.classList.contains('sel');
    td.textContent = text == null ? '' : text;
    td.className = cls || '';
    if (sel) td.classList.add('sel');
    if (formula != null) td.dataset.f = formula;
    else delete td.dataset.f;
  };

  // 게임 상태 칸: 모든 게임이 같은 문구·색을 쓴다 (성공! = 초록, 실패 = 빨강, 나머지 = 회색)
  Q4.setStatus = function (td, t) {
    Q4.set(td, t, 'st ov' + (t === '성공!' ? ' st-win' : t === '실패' ? ' st-lose' : ''));
  };

  Q4.createGrid = function ({ rows = 50, cols = 26, width = 96, widths = {} } = {}) {
    const el = document.createElement('div');
    el.className = 'sheet';
    const table = document.createElement('table');
    table.className = 'grid';
    const cg = document.createElement('colgroup');
    const colEls = [], colW = [];
    const addCol = (w) => {
      const col = document.createElement('col');
      col.style.width = w + 'px';
      cg.appendChild(col);
      colEls.push(col); colW.push(w);
      return w;
    };
    let total = addCol(46);
    table.appendChild(cg);

    const hr = table.createTHead().insertRow();
    const corner = document.createElement('th');
    corner.className = 'corner';
    hr.appendChild(corner);
    const tbody = table.createTBody();
    const cells = [], colHeads = [], rowHeads = [], trs = [];
    const g = { el, rows: 0, cols: 0, cells, colHeads, rowHeads, trs, cell: (r, c) => cells[r] && cells[r][c] };

    const newCell = (tr, r, c) => {
      const td = tr.insertCell();
      td.dataset.r = r;
      td.dataset.c = c;
      return td;
    };
    function addColumn() {
      const c = g.cols++;
      total += addCol(widths[c] ?? width);
      table.style.width = total + 'px';
      const th = document.createElement('th');
      th.textContent = Q4.colName(c);
      hr.appendChild(th);
      colHeads.push(th);
      for (let r = 0; r < g.rows; r++) cells[r].push(newCell(trs[r], r, c));
    }
    function addRow() {
      const r = g.rows++;
      const tr = tbody.insertRow();
      const th = document.createElement('th');
      th.textContent = r + 1;
      tr.appendChild(th);
      rowHeads.push(th);
      trs.push(tr);
      const row = [];
      for (let c = 0; c < g.cols; c++) row.push(newCell(tr, r, c));
      cells.push(row);
    }

    for (let r = 0; r < rows; r++) addRow();
    for (let c = 0; c < cols; c++) addColumn();
    table.style.width = total + 'px';
    el.appendChild(table);

    // 열 너비 바꾸기 (c = 데이터 열 번호. 맨 앞 행 번호 열은 제외)
    g.setColWidth = function (c, w) {
      if (!colEls[c + 1]) return;
      total += w - colW[c + 1];
      colW[c + 1] = w;
      colEls[c + 1].style.width = w + 'px';
      table.style.width = total + 'px';
    };

    g.colWidth = (c) => colW[c + 1];

    // 보이는 영역 끝까지 열·행을 채운다 (여유 한 칸 더)
    g.fill = function (w, h) {
      while (total < w + 100) addColumn();
      while (table.offsetHeight < h + 30) addRow();
    };
    return g;
  };

  // 멈췄다 이어 가는 초 단위 시계
  Q4.makeClock = function (onTick) {
    let acc = 0, t0 = 0, iv = null;
    const secs = () => Math.floor((acc + (t0 ? Date.now() - t0 : 0)) / 1000);
    return {
      secs,
      start() {
        if (t0) return;
        t0 = Date.now();
        iv = setInterval(() => onTick(secs()), 250);
      },
      stop() {
        if (!t0) return;
        acc += Date.now() - t0;
        t0 = 0;
        clearInterval(iv);
        onTick(secs());
      },
      reset() {
        this.stop();
        acc = 0;
        onTick(0);
      },
    };
  };

  // 경과 시간: 기본 MM:SS, 한 시간을 넘기면 HH:MM:SS
  Q4.mmss = (s) => {
    const p = (n) => String(n).padStart(2, '0');
    const h = (s / 3600) | 0;
    return (h ? p(h) + ':' : '') + p(((s % 3600) / 60) | 0) + ':' + p(s % 60);
  };
})();
