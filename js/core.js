// 공용 도구: 격자 생성, 셀 쓰기, 시계
(function () {
  const Q4 = (window.Q4 = { sheets: {} });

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

  Q4.createGrid = function ({ rows = 50, cols = 26, width = 96, widths = {} } = {}) {
    const el = document.createElement('div');
    el.className = 'sheet';
    const table = document.createElement('table');
    table.className = 'grid';
    const cg = document.createElement('colgroup');
    const addCol = (w) => {
      const col = document.createElement('col');
      col.style.width = w + 'px';
      cg.appendChild(col);
      return w;
    };
    let total = addCol(46);
    for (let c = 0; c < cols; c++) total += addCol(widths[c] ?? width);
    table.style.width = total + 'px';
    table.appendChild(cg);

    const hr = table.createTHead().insertRow();
    const corner = document.createElement('th');
    corner.className = 'corner';
    hr.appendChild(corner);
    const colHeads = [];
    for (let c = 0; c < cols; c++) {
      const th = document.createElement('th');
      th.textContent = Q4.colName(c);
      hr.appendChild(th);
      colHeads.push(th);
    }

    const tbody = table.createTBody();
    const cells = [], rowHeads = [], trs = [];
    for (let r = 0; r < rows; r++) {
      const tr = tbody.insertRow();
      const th = document.createElement('th');
      th.textContent = r + 1;
      tr.appendChild(th);
      rowHeads.push(th);
      trs.push(tr);
      const row = [];
      for (let c = 0; c < cols; c++) {
        const td = tr.insertCell();
        td.dataset.r = r;
        td.dataset.c = c;
        row.push(td);
      }
      cells.push(row);
    }
    el.appendChild(table);
    return { el, rows, cols, cells, colHeads, rowHeads, trs, cell: (r, c) => cells[r] && cells[r][c] };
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

  Q4.mmss = (s) => `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`;
})();
