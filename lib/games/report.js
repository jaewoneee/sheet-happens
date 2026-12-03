// 「요약」 시트 — 보스 키 화면. 그럴듯한 정산 표. 아무 칸이나 골라 자유롭게 입력할 수 있다.
import { Q4 } from '../core';

export function report() {
  const { createGrid, set } = Q4;
  const g = createGrid({
    rows: 60, cols: 14,
    widths: { 0: 76, 1: 60, 2: 110, 3: 70, 4: 80, 5: 110, 6: 76, 7: 70, 8: 30, 9: 76, 10: 110 },
  });

  ['월', '지역', '품목', '수량', '단가', '매출액', '전년대비', '담당'].forEach((h, c) =>
    set(g.cell(0, c), h, 'hdr' + (c >= 3 && c <= 6 ? ' num' : '')));

  let seed = 20261202;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const fmt = (n) => n.toLocaleString('ko-KR');
  const months = ['2026-10', '2026-11', '2026-12'];
  const regions = ['서울', '경기', '부산', '대구'];
  const items = [['A-100 표준형', 42000], ['B-220 고급형', 68500], ['C-310 보급형', 27900]];
  const people = ['김민준', '이서연', '박도윤', '최지우', '정하은'];

  let r = 1, totalQ = 0, totalA = 0;
  const byRegion = {};
  for (const m of months) for (const rg of regions) for (const [item, base] of items) {
    const q = Math.round(80 + rnd() * 1400);
    const p = Math.round((base * (0.95 + rnd() * 0.1)) / 100) * 100;
    const a = q * p;
    const yoy = (rnd() * 0.37 - 0.12) * 100;
    const row = r + 1;
    set(g.cell(r, 0), m);
    set(g.cell(r, 1), rg);
    set(g.cell(r, 2), item);
    set(g.cell(r, 3), fmt(q), 'num');
    set(g.cell(r, 4), fmt(p), 'num');
    set(g.cell(r, 5), fmt(a), 'num', `=D${row}*E${row}`);
    set(g.cell(r, 6), (yoy >= 0 ? '+' : '') + yoy.toFixed(1) + '%', 'num ' + (yoy >= 0 ? 'pos' : 'neg'), `=F${row}/전년!F${row}-1`);
    set(g.cell(r, 7), people[(rnd() * people.length) | 0]);
    totalQ += q;
    totalA += a;
    byRegion[rg] = (byRegion[rg] || 0) + a;
    r++;
  }
  for (let c = 0; c < 8; c++) set(g.cell(r, c), '', 'tot');
  set(g.cell(r, 0), '합계', 'tot');
  set(g.cell(r, 3), fmt(totalQ), 'num tot', `=SUM(D2:D${r})`);
  set(g.cell(r, 5), fmt(totalA), 'num tot', `=SUM(F2:F${r})`);

  set(g.cell(0, 9), '지역', 'hdr');
  set(g.cell(0, 10), '매출 합계', 'hdr num');
  regions.forEach((rg, i) => {
    set(g.cell(i + 1, 9), rg);
    set(g.cell(i + 1, 10), fmt(byRegion[rg]), 'num', `=SUMIF(B:B,"${rg}",F:F)`);
  });

  const isNum = (v) => /^[-+]?[\d,]+(\.\d+)?%?$/.test(v.trim());

  return {
    grid: g,
    editable: true,
    // 붙여넣기: 글자 + 서식(배경·글자색·굵기·정렬·테두리 등)을 그 칸에 그대로 입힌다
    onPaste(r, c, { text, css }) {
      const td = g.cell(r, c);
      if (!td) return;
      set(td, text, isNum(text) && !css['text-align'] ? 'num' : '', text.startsWith('=') ? text : null);
      td.style.cssText = '';
      for (const k in css) {
        // 우리 칸은 오른쪽·아래 선만 가지므로 위·왼쪽 선은 이웃 칸의 아래·오른쪽 선으로 그린다
        if (k === 'border-top') g.cell(r - 1, c)?.style.setProperty('border-bottom', css[k]);
        else if (k === 'border-left') g.cell(r, c - 1)?.style.setProperty('border-right', css[k]);
        else td.style.setProperty(k, css[k]);
      }
    },
    setRowHeight(r, c, h) {
      const td = g.cell(r, c);
      if (td) td.style.height = h + 'px';
    },
    // 입력줄에 친 내용을 그 칸에 그대로 적는다 (계산은 하지 않음). 원래 칸의 정렬·서식은 유지.
    onEdit(r, c, v) {
      const td = g.cell(r, c);
      const keep = td.className.replace(/\bsel\b/, '').trim();
      set(td, v, keep || (isNum(v) ? 'num' : ''), v.startsWith('=') ? v : null);
    },
  };
}
