// 「문구검수」 시트 — 60초 타자 (문구 세트를 골라서 친다)
import { Q4 } from '../core';

const SETS = {
  수식: [
    '=SUM(B2:B31)', '=AVERAGE(C2:C100)', '=IF(D5>=100000,"달성","미달")', '=VLOOKUP(A2,재고!A:D,4,FALSE)',
    '=SUMIF(B:B,"서울",F:F)', '=COUNTIFS(B:B,"완료",C:C,">=2026-10-01")', '=ROUND(E7*1.1,0)', '=IFERROR(F3/G3,0)',
    '=INDEX(D2:D50,MATCH(H2,A2:A50,0))', '=TEXT(TODAY(),"yyyy-mm-dd")', '=LEFT(A2,FIND("-",A2)-1)',
    '=SUMPRODUCT(C2:C20,D2:D20)', '=MAX(F2:F200)-MIN(F2:F200)', '=XLOOKUP(B4,코드!A:A,코드!C:C,"없음")',
    '=CONCAT(A2," ",B2)', '=EOMONTH(A1,0)', '=NETWORKDAYS(B2,C2)', '=AVERAGEIFS(E:E,B:B,"영업1팀",D:D,"Q4")',
    '=IF(AND(B2>0,C2>0),B2/C2,"")', '=COUNTA(A2:A500)', '=TRIM(PROPER(B7))', '=UNIQUE(정산!C2:C300)',
    '=FILTER(A2:E100,E2:E100>0)', '=RANK(F2,$F$2:$F$40,0)', '=DATEDIF(B2,TODAY(),"m")', '=SUBSTITUTE(C3,"-","")',
    '=PMT(4.5%/12,36,-50000000)', '=ROUNDDOWN(G2/1000,0)*1000', '=IFS(H2>=90,"A",H2>=80,"B",TRUE,"C")',
  ],
  경제: [
    '금리가 오르면 대출 이자 부담이 커진다', '환율이 오르면 수입 물가가 함께 오른다', '수요가 늘고 공급이 그대로면 가격이 오른다',
    '물가가 오르면 같은 돈으로 살 수 있는 것이 줄어든다', '분산 투자는 위험을 줄이는 기본 원칙이다', '기회비용은 포기한 선택의 가치를 말한다',
    '국내총생산은 한 나라의 경제 규모를 보여 준다', '복리는 이자에 다시 이자가 붙는 방식이다', '실업률은 일할 뜻이 있는 사람 중 실업자의 비율이다',
    '중앙은행은 기준금리로 시중의 돈의 양을 조절한다', '무역수지는 수출액에서 수입액을 뺀 값이다', '주가는 기업의 미래 이익에 대한 기대를 반영한다',
    '고정비는 생산량과 관계없이 나가는 비용이다', '경기 침체기에는 소비와 투자가 함께 줄어든다', '채권 가격은 금리와 반대 방향으로 움직인다',
    '환율이 내리면 해외여행 비용이 줄어든다', '독점 시장에서는 공급자가 가격을 정하기 쉽다', '소득에서 세금을 뺀 것이 가처분 소득이다',
  ],
  사회: [
    '고령화로 일하는 인구의 비중이 줄어들고 있다', '1인 가구가 늘면서 주거 형태도 달라지고 있다', '재택근무는 일하는 방식의 선택지를 넓혔다',
    '저출생은 여러 나라가 함께 겪는 과제이다', '개인정보 보호는 디지털 시대의 기본 권리이다', '기후 변화는 모든 세대가 함께 풀어야 할 문제이다',
    '투표는 시민이 의사를 표현하는 가장 기본적인 방법이다', '공정한 경쟁은 신뢰할 수 있는 규칙에서 시작된다', '지역 간 격차를 줄이는 것은 오래된 과제이다',
    '평생 교육의 중요성이 갈수록 커지고 있다', '대중교통은 도시의 혼잡을 줄이는 데 도움이 된다', '자원봉사는 공동체를 잇는 힘이 된다',
    '가짜 뉴스를 가려내는 능력이 필요한 시대이다', '다양성을 존중하는 사회가 더 건강하다', '일과 삶의 균형을 찾으려는 사람이 늘고 있다',
    '안전한 사회는 작은 규칙을 지키는 데서 시작된다', '돌봄 노동의 가치를 다시 보려는 움직임이 있다', '온라인 소통이 늘수록 예의가 더 중요해진다',
  ],
  명언: [
    '아는 것이 힘이다', '시간은 금이다', '시작이 반이다', '천 리 길도 한 걸음부터', '너 자신을 알라', '주사위는 던져졌다',
    '나는 생각한다, 고로 존재한다', '오늘 할 일을 내일로 미루지 마라', '실패는 성공의 어머니다', '배움에는 끝이 없다',
    '천재는 1%의 영감과 99%의 노력이다', '삶이 있는 한 희망은 있다', '고통 없이는 얻는 것도 없다', '펜은 칼보다 강하다',
    '로마는 하루아침에 이루어지지 않았다', '꿈을 꿀 수 있다면 이룰 수도 있다', '늦었다고 생각할 때가 가장 빠르다',
    '가장 큰 위험은 위험을 감수하지 않는 것이다', '행동이 모든 성공의 열쇠다', '최고의 복수는 큰 성공이다',
  ],
};

export function typing(api) {
  const { createGrid, set, setStatus } = Q4;
  const ROUND = 60;
  const NAMES = Object.keys(SETS);
  const START_C = NAMES.length + 1, ST_C = START_C + 1; // 세트 버튼 다음이 「시작」, 그 옆이 상태 (다른 게임과 같은 배치)
  // 문제는 B~G, 입력은 H~M 에 걸쳐 보인다 (첫 칸의 글자가 옆 칸으로 넘침)
  const Q_C = 1, IN_C = 7, RES_C = 13, SEC_C = 14, SPAN = 6;

  const g = createGrid({ rows: 80, cols: 18, width: 72, widths: { 0: 80 } });
  // 넘친 글자 사이로 세로선이 지나가지 않게 걸친 칸들의 오른쪽 선을 숨긴다
  for (let r = 1; r < g.rows; r++) {
    if (r === 2) continue;
    for (const c0 of [Q_C, IN_C]) for (let c = c0; c < c0 + SPAN - 1; c++) g.cell(r, c).style.borderRightColor = 'transparent';
  }
  const wide = (r, c0, text, cls, f) => {
    for (let c = c0 + 1; c < c0 + SPAN; c++) set(g.cell(r, c), '', cls);
    set(g.cell(r, c0), text, cls + ' ov', f);
  };

  set(g.cell(0, 0), '분류', 'b');
  set(g.cell(0, START_C), '시작', 'link');
  set(g.cell(0, 8), '남은시간', 'b');
  set(g.cell(0, 10), '타수/분', 'b');
  set(g.cell(0, 12), '정확도', 'b');
  set(g.cell(0, 14), '최고', 'b');
  set(g.cell(1, 0), '문제', 'b');
  wide(1, IN_C, '← 위 입력줄에 그대로 입력하고 Enter (한/영 확인)', 'muted');
  set(g.cell(3, 0), '#', 'hdr');
  wide(3, Q_C, '문제', 'hdr');
  wide(3, IN_C, '입력', 'hdr');
  set(g.cell(3, RES_C), '결과', 'hdr');
  set(g.cell(3, SEC_C), '소요(s)', 'hdr');
  const status = (t) => setStatus(g.cell(0, ST_C), t);

  let name = NAMES[0];
  let phase = 'idle', left = ROUND * 1000, last = 0, iv = null, lastEnter = 0;
  let target = '', n = 0, okCount = 0, okKeys = 0, qStart = 0, bag = [];

  const bestKey = () => 'q4.typing.best.' + name; // 최고 기록은 세트별로
  const best = () => +localStorage.getItem(bestKey()) || 0;
  // 수식은 띄어쓰기·대소문자를 따지지 않고, 문장은 띄어쓰기까지 맞아야 한다
  const norm = (s) => (name === '수식' ? s.replace(/\s+/g, '').toUpperCase() : s.replace(/\s+/g, ' ').trim());
  // 타수: 한글 한 글자는 자모 수(받침 없으면 2, 있으면 3), 나머지는 1
  const keys = (s) => {
    let k = 0;
    for (const ch of s) {
      const code = ch.charCodeAt(0);
      k += code >= 0xac00 && code <= 0xd7a3 ? ((code - 0xac00) % 28 ? 3 : 2) : 1;
    }
    return k;
  };

  function stats() {
    const elapsed = ROUND * 1000 - left;
    const kpm = elapsed > 0 ? Math.round(okKeys / (elapsed / 60000)) : 0;
    set(g.cell(0, 9), (left / 1000).toFixed(1) + 's', 'num');
    set(g.cell(0, 11), String(kpm), 'num');
    set(g.cell(0, 13), n ? Math.round((okCount / n) * 100) + '%' : '-', 'num');
    set(g.cell(0, 15), String(best()), 'num');
  }

  const show = (text, f) => wide(1, Q_C, text, 'target', f);

  function next() {
    if (!bag.length) bag = Q4.shuffle(SETS[name].slice());
    target = bag.pop();
    show(target, target);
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

  const clearInput = () => { api.input.value = ''; api.input.classList.remove('wrong'); };
  function clearLog() {
    for (let r = 4; r < g.rows; r++) {
      set(g.cell(r, 0), '');
      wide(r, Q_C, '', '');
      wide(r, IN_C, '', '');
      set(g.cell(r, RES_C), '');
      set(g.cell(r, SEC_C), '');
    }
  }

  // 세트를 고르면 하던 판은 접고 대기 상태로
  function pick(k) {
    name = k;
    clearInterval(iv); iv = null;
    phase = 'idle'; left = ROUND * 1000; bag = [];
    n = okCount = okKeys = 0;
    NAMES.forEach((s, i) => set(g.cell(0, i + 1), s, 'link' + (s === k ? ' on' : '')));
    clearLog();
    clearInput();
    show('입력줄에서 Enter 를 누르면 시작');
    status('대기');
    stats();
  }

  function start() {
    clearLog();
    n = okCount = okKeys = 0;
    left = ROUND * 1000;
    phase = 'play';
    clearInput();
    status('진행');
    next();
    resume();
    stats();
  }

  function end() {
    phase = 'end';
    clearInterval(iv);
    iv = null;
    const kpm = Math.round(okKeys / (ROUND / 60));
    if (kpm > best()) localStorage.setItem(bestKey(), String(kpm));
    show(`종료 — 타수 ${kpm}/분 · Enter 로 다시`);
    status('종료');
    clearInput();
  }

  function submit() {
    const typed = api.input.value;
    if (!typed.trim()) return;
    const ok = norm(typed) === norm(target);
    const r = 4 + n;
    if (r < g.rows) {
      set(g.cell(r, 0), String(n + 1), 'num');
      wide(r, Q_C, target, 'mono', target);
      wide(r, IN_C, typed, 'mono' + (ok ? '' : ' bad'), typed);
      set(g.cell(r, RES_C), ok ? 'TRUE' : 'FALSE', 'c ' + (ok ? 'ok' : 'bad'));
      set(g.cell(r, SEC_C), ((Date.now() - qStart) / 1000).toFixed(1), 'num');
    }
    n++;
    if (ok) { okCount++; okKeys += keys(target); }
    clearInput();
    next();
    stats();
  }

  function enter() {
    if (phase === 'play') submit();
    else start();
  }

  pick(name);

  return {
    grid: g,
    formulaInput: true,
    placeholder: 'Enter 를 눌러 시작',
    onClick(r, c) {
      if (r !== 0) return;
      if (c >= 1 && c <= NAMES.length) pick(NAMES[c - 1]);
      if (c === START_C) start();
    },
    // 입력줄 밖에 포커스가 있을 때의 Enter 도 받아 준다
    onKey(e) {
      if (e.key !== 'Enter') return false;
      api.input.focus();
      enter();
      return true;
    },
    onFormulaKey(e) {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      // 한글 조합 중이면 마지막 글자가 입력줄에 들어간 다음에 처리한다.
      // 브라우저에 따라 조합을 끝낸 Enter 가 한 번 더 들어오므로 바로 이어진 것은 버린다
      if (e.isComposing) { lastEnter = Date.now(); setTimeout(enter, 0); }
      else if (Date.now() - lastEnter > 80) enter();
    },
    onFormulaInput() {
      if (phase !== 'play') return;
      const t = norm(target);
      const v = name === '수식' ? norm(api.input.value) : api.input.value.replace(/\s+/g, ' ').trimStart();
      // 한글은 마지막 글자가 조합 중일 수 있어 그 앞까지만 맞으면 틀린 것으로 보지 않는다
      const fine = t.startsWith(v) || (name !== '수식' && t.startsWith(v.slice(0, -1)) && v.length <= t.length);
      api.input.classList.toggle('wrong', !fine);
    },
    onShow() { resume(); },
    onHide() { pause(); },
  };
}
