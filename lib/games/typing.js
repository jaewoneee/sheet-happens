// 「수식검증」 시트 — 60초 수식 타자
import { Q4 } from '../core';

export function typing(api) {
  const { createGrid, set } = Q4;
  const ROUND = 60;
  const BEST_KEY = 'q4.typing.best';
  const POOL = [
    '=SUM(B2:B31)', '=AVERAGE(C2:C100)', '=IF(D5>=100000,"달성","미달")', '=VLOOKUP(A2,재고!A:D,4,FALSE)',
    '=SUMIF(B:B,"서울",F:F)', '=COUNTIFS(B:B,"완료",C:C,">=2026-10-01")', '=ROUND(E7*1.1,0)', '=IFERROR(F3/G3,0)',
    '=INDEX(D2:D50,MATCH(H2,A2:A50,0))', '=TEXT(TODAY(),"yyyy-mm-dd")', '=LEFT(A2,FIND("-",A2)-1)',
    '=SUMPRODUCT(C2:C20,D2:D20)', '=MAX(F2:F200)-MIN(F2:F200)', '=XLOOKUP(B4,코드!A:A,코드!C:C,"없음")',
    '=CONCAT(A2," ",B2)', '=EOMONTH(A1,0)', '=NETWORKDAYS(B2,C2)', '=AVERAGEIFS(E:E,B:B,"영업1팀",D:D,"Q4")',
    '=IF(AND(B2>0,C2>0),B2/C2,"")', '=COUNTA(A2:A500)', '=TRIM(PROPER(B7))', '=UNIQUE(정산!C2:C300)',
    '=FILTER(A2:E100,E2:E100>0)', '=RANK(F2,$F$2:$F$40,0)', '=DATEDIF(B2,TODAY(),"m")', '=SUBSTITUTE(C3,"-","")',
    '=PMT(4.5%/12,36,-50000000)', '=ROUNDDOWN(G2/1000,0)*1000', '=IFS(H2>=90,"A",H2>=80,"B",TRUE,"C")',
  ];

  const g = createGrid({
    rows: 80, cols: 16, width: 84,
    widths: { 0: 56, 1: 330, 2: 330, 3: 64, 4: 64, 5: 64, 6: 56, 7: 56, 8: 56, 9: 48, 10: 56 },
  });
  set(g.cell(0, 0), '수식검증', 'b');
  set(g.cell(0, 1), '시작 (입력줄에서 Enter)', 'link');
  set(g.cell(0, 3), '남은시간', 'b');
  set(g.cell(0, 5), '타수/분', 'b');
  set(g.cell(0, 7), '정확도', 'b');
  set(g.cell(0, 9), '최고', 'b');
  set(g.cell(1, 0), '문제', 'b');
  set(g.cell(1, 2), '← 이 수식을 위 입력줄에 그대로 입력 (한/영 확인)', 'muted');
  ['#', '문제', '입력', '결과', '소요(s)'].forEach((h, c) => set(g.cell(3, c), h, 'hdr'));

  let phase = 'idle', left = ROUND * 1000, last = 0, iv = null;
  let target = '', n = 0, okCount = 0, okChars = 0, qStart = 0, bag = [];

  const best = () => +localStorage.getItem(BEST_KEY) || 0;
  const norm = (s) => s.replace(/\s+/g, '').toUpperCase();

  function stats() {
    const elapsed = ROUND * 1000 - left;
    const cpm = elapsed > 0 ? Math.round(okChars / (elapsed / 60000)) : 0;
    set(g.cell(0, 4), (left / 1000).toFixed(1) + 's', 'num');
    set(g.cell(0, 6), String(cpm), 'num');
    set(g.cell(0, 8), n ? Math.round((okCount / n) * 100) + '%' : '-', 'num');
    set(g.cell(0, 10), String(best()), 'num');
  }

  function next() {
    if (!bag.length) bag = Q4.shuffle(POOL.slice());
    target = bag.pop();
    set(g.cell(1, 1), target, 'target', target);
    qStart = Date.now();
  }

  function tick() {
    const now = Date.now();
    left -= now - last;
    last = now;
    if (left <= 0) { left = 0; end(); }
    stats();
  }
  function resume() {
    if (phase !== 'play' || iv) return;
    last = Date.now();
    iv = setInterval(tick, 100);
  }
  function pause() {
    if (!iv) return;
    tick();
    clearInterval(iv);
    iv = null;
  }

  function start() {
    for (let r = 4; r < g.rows; r++) for (let c = 0; c < 5; c++) set(g.cell(r, c), '');
    n = okCount = okChars = 0;
    left = ROUND * 1000;
    phase = 'play';
    api.input.value = '';
    api.input.classList.remove('wrong');
    next();
    resume();
    stats();
  }

  function end() {
    phase = 'end';
    clearInterval(iv);
    iv = null;
    const cpm = Math.round(okChars / (ROUND / 60));
    if (cpm > best()) localStorage.setItem(BEST_KEY, String(cpm));
    set(g.cell(1, 1), `종료 — 타수 ${cpm}/분 · Enter 로 다시`, 'target');
    api.input.value = '';
    api.input.classList.remove('wrong');
  }

  function submit() {
    const typed = api.input.value;
    if (!typed.trim()) return;
    const ok = norm(typed) === norm(target);
    const r = 4 + n;
    if (r < g.rows) {
      set(g.cell(r, 0), String(n + 1), 'num');
      set(g.cell(r, 1), target, 'mono', target);
      set(g.cell(r, 2), typed, 'mono' + (ok ? '' : ' bad'), typed);
      set(g.cell(r, 3), ok ? 'TRUE' : 'FALSE', 'c ' + (ok ? 'ok' : 'bad'));
      set(g.cell(r, 4), ((Date.now() - qStart) / 1000).toFixed(1), 'num');
    }
    n++;
    if (ok) { okCount++; okChars += target.length; }
    api.input.value = '';
    api.input.classList.remove('wrong');
    next();
    stats();
  }

  stats();

  return {
    grid: g,
    formulaInput: true,
    placeholder: 'Enter 를 눌러 시작',
    onClick(r, c) {
      if (r === 0 && c === 1) start();
    },
    onFormulaKey(e) {
      if (e.key !== 'Enter' || e.isComposing) return;
      e.preventDefault();
      if (phase === 'play') submit();
      else start();
    },
    onFormulaInput() {
      if (phase !== 'play') return;
      const v = norm(api.input.value);
      api.input.classList.toggle('wrong', !norm(target).startsWith(v));
    },
    onShow() { resume(); },
    onHide() { pause(); },
  };
}
