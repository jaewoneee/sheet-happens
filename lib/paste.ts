// 클립보드 → 칸 배열. 구글 스프레드시트·엑셀이 복사할 때 같이 넣는 HTML 표를 읽어
// 글자와 서식(배경·글자색·굵기·정렬·테두리·글꼴 크기)을 함께 가져온다. HTML 이 없으면 탭 구분 글자로.

export type PastedCell = { text: string; css: Record<string, string> };
export type Pasted = {
  cells: (PastedCell | undefined)[][]; // 빈 자리는 건너뛴다
  colWidths: (number | null)[];
  rowHeights: (number | null)[];
};

// 가져올 서식 (칸의 style 속성에 직접 적힌 것만)
const KEEP = [
  'background-color', 'color', 'font-weight', 'font-style', 'text-decoration', 'text-align', 'vertical-align',
  'font-size', 'font-family', 'border-top', 'border-right', 'border-bottom', 'border-left',
];

function cssOf(el: Element): Record<string, string> {
  const probe = document.createElement('span');
  probe.style.cssText = el.getAttribute('style') || '';
  const css: Record<string, string> = {};
  for (const k of KEEP) {
    const v = probe.style.getPropertyValue(k);
    if (v) css[k] = v;
  }
  return css;
}

const textOf = (el: Element) => {
  const copy = el.cloneNode(true) as Element;
  copy.querySelectorAll('br').forEach((br) => br.replaceWith(' '));
  return (copy.textContent || '').replace(/\s*\n\s*/g, ' ').trim();
};

const px = (v: string | null | undefined) => {
  const n = parseFloat(v || '');
  return Number.isFinite(n) && n > 0 ? n : null;
};

function fromHtml(html: string): Pasted | null {
  const doc = new DOMParser().parseFromString(html, 'text/html'); // 파싱만 하고 화면에 붙이지 않는다 (스크립트 실행 없음)
  const table = doc.querySelector('table');
  if (!table) {
    // 구글 시트에서 한 칸만 복사하면 표 없이 span 하나가 온다
    const one = doc.querySelector('[data-sheets-value], [data-sheets-formula], body > span[style], body > b, body > i');
    if (!one) return null;
    return { cells: [[{ text: textOf(one), css: cssOf(one) }]], colWidths: [null], rowHeights: [null] };
  }
  const cells: (PastedCell | undefined)[][] = [];
  const rowHeights: (number | null)[] = [];
  const taken = new Set<string>();
  const trs = [...table.querySelectorAll('tr')].filter((tr) => tr.closest('table') === table);
  trs.forEach((tr, r) => {
    cells[r] ??= [];
    rowHeights[r] = px((tr as HTMLElement).style.height || tr.getAttribute('height'));
    let c = 0;
    for (const td of [...tr.children].filter((el) => /^(TD|TH)$/.test(el.tagName))) {
      while (taken.has(`${r},${c}`)) c++;
      const css = cssOf(td);
      // 병합 칸: 진짜 병합은 못 하므로 글자는 왼쪽 위 칸에 두고, 나머지 칸에 같은 서식을 입혀 한 덩어리처럼 보이게 한다
      const cs = Math.max(1, +(td.getAttribute('colspan') || 1)), rs = Math.max(1, +(td.getAttribute('rowspan') || 1));
      const bg = css['background-color'] || '#fff';
      for (let dr = 0; dr < rs; dr++) for (let dc = 0; dc < cs; dc++) {
        const part = { ...css };
        if (cs > 1 || rs > 1) {
          // 덩어리 안쪽 칸 선은 배경색으로 지우고, 바깥 테두리는 가장자리 칸에만 남긴다
          if (dc < cs - 1) part['border-right'] = `1px solid ${bg}`;
          if (dr < rs - 1) part['border-bottom'] = `1px solid ${bg}`;
          if (dc > 0) delete part['border-left'];
          if (dr > 0) delete part['border-top'];
        }
        (cells[r + dr] ??= [])[c + dc] = { text: dr || dc ? '' : textOf(td), css: part };
        if (dr || dc) taken.add(`${r + dr},${c + dc}`);
      }
      c += cs;
    }
  });
  if (!cells.length) return null;
  const colWidths = [...table.querySelectorAll('colgroup > col, :scope > col')].flatMap((col) => {
    const w = px(col.getAttribute('width') || (col as HTMLElement).style.width);
    return new Array(Math.max(1, +(col.getAttribute('span') || 1))).fill(w);
  });
  return { cells, colWidths, rowHeights };
}

export function readClipboard(data: DataTransfer | null): Pasted | null {
  if (!data) return null;
  const html = data.getData('text/html');
  if (html) {
    const p = fromHtml(html);
    if (p) return p;
  }
  // 서식 없는 표: 탭·줄바꿈으로 나뉜 글자
  const text = data.getData('text/plain').replace(/\r\n?/g, '\n').replace(/\n$/, '');
  if (!/[\t\n]/.test(text)) return null; // 한 칸짜리 글자는 입력줄에 그냥 붙게 둔다
  const cells = text.split('\n').map((line) => line.split('\t').map((t) => ({ text: t, css: {} })));
  return { cells, colWidths: [], rowHeights: [] };
}
