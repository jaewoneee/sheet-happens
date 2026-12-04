'use client';

// 스프레드시트 껍데기(상단·툴바·수식줄·시트 탭)와 시트 조작(선택·키보드·보스 키).
// 게임 격자는 lib/games 가 DOM 으로 직접 그리고, 여기서는 그 격자를 끼워 넣기만 한다.
import { useEffect, useRef, useState } from 'react';
import {
  AlignLeft, ArrowDownToLine, Baseline, Bold, ChartColumn, Filter, Grid2x2, Italic, Link, Menu,
  MessageSquarePlus, Minus, PaintBucket, PaintRoller, Plus, Printer, Redo2, Search, Sigma,
  Strikethrough, TableCellsMerge, Undo2, WrapText,
} from 'lucide-react';
import { Q4 } from '@/lib/core';
import { readClipboard } from '@/lib/paste';
import { report } from '@/lib/games/report';
import { mines } from '@/lib/games/mines';
import { sudoku } from '@/lib/games/sudoku';
import { omok } from '@/lib/games/omok';
import { typing } from '@/lib/games/typing';

type SheetId = 'report' | 'mines' | 'sudoku' | 'omok' | 'typing';
const SHEETS: { id: SheetId; name: string; make: (api: { input: HTMLInputElement }) => any }[] = [
  { id: 'report', name: '요약', make: report },
  { id: 'mines', name: '매출집계', make: mines },
  { id: 'sudoku', name: '재고현황', make: sudoku },
  { id: 'omok', name: '근태현황', make: omok },
  { id: 'typing', name: '문구검수', make: typing },
];

const THEMES = ['#4a6fa5', '#217346', '#0f9d58', '#0e7490', '#5b5fc7', '#7b4fa3', '#b7472a', '#c2410c', '#b8860b', '#57606a'];
const MOVES: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
const IC = { size: 17, strokeWidth: 2 };

export default function Workbook() {
  const [active, setActive] = useState<SheetId>('mines');
  const [helpOpen, setHelpOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [pad, setPad] = useState<[string, string][]>([]); // 터치 화면용 버튼 줄 (게임이 정한다)
  const [theme, setTheme] = useState(THEMES[0]);
  const [avatar, setAvatar] = useState('J');

  const mainRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const nameBoxRef = useRef<HTMLDivElement>(null);
  const sumRef = useRef<HTMLDivElement>(null);
  const docNameRef = useRef<HTMLInputElement>(null);
  const paletteRef = useRef<HTMLDivElement>(null);
  const docIconRef = useRef<SVGSVGElement>(null);
  const showRef = useRef<(id: SheetId) => void>(() => {});
  const padRef = useRef<(key: string) => void>(() => {});
  const undoRef = useRef(() => {});
  const redoRef = useRef(() => {});

  // ── 시트 조작 ──
  useEffect(() => {
    const main = mainRef.current!, input = inputRef.current!, nameBox = nameBoxRef.current!, sum = sumRef.current!;
    type Pos = { r: number; c: number };
    // sel = 선택(기준) 칸, end = 드래그·Shift 로 넓힌 범위의 반대쪽 끝, box = 범위 표시 상자, hl = 강조된 머리글
    const sheets = {} as Record<SheetId, { game: any; sel: Pos; end: Pos | null; box: HTMLElement; hl: HTMLElement[] }>;
    const NUM = /^[-+]?[\d,]+(\.\d+)?%?$/;
    const fmt = (n: number) => n.toLocaleString('ko-KR', { maximumFractionDigits: 2 });
    let drag = false;
    const coarse = matchMedia('(pointer: coarse)').matches; // 손가락으로 쓰는 화면
    let pressedAt = 0; // 길게 누르기가 처리된 시각 (뒤따라오는 탭을 버리려고)
    let current: SheetId | null = null, lastGame: SheetId = 'mines';
    let editing = false; // 자유 입력 시트: 칸을 고른 뒤 글자를 치기 시작했는지
    const cur = () => sheets[current!];
    const ac = new AbortController();
    const on = { signal: ac.signal };

    function refresh() {
      const sh = cur();
      const td = sh.game.grid.cell(sh.sel.r, sh.sel.c);
      nameBox.textContent = Q4.ref(sh.sel.r, sh.sel.c);
      if (!sh.game.formulaInput) input.value = td.dataset.f ?? td.textContent;
      const t = td.textContent;
      sum.textContent = NUM.test(t) ? '합계: ' + t : '';
      if (sh.end) paintRange();
    }

    const bounds = (sh: { sel: Pos; end: Pos | null }) => {
      const e = sh.end ?? sh.sel;
      return [Math.min(sh.sel.r, e.r), Math.min(sh.sel.c, e.c), Math.max(sh.sel.r, e.r), Math.max(sh.sel.c, e.c)];
    };

    // 머리글 강조 + 범위 상자 + 아래 상태줄(합계·평균·개수)
    function paintRange() {
      const sh = cur(), g = sh.game.grid;
      for (const th of sh.hl) th.classList.remove('hl');
      const [r1, c1, r2, c2] = bounds(sh);
      sh.hl = [...g.rowHeads.slice(r1, r2 + 1), ...g.colHeads.slice(c1, c2 + 1)];
      for (const th of sh.hl) th.classList.add('hl');
      sh.box.hidden = !sh.end;
      if (!sh.end) return;
      const a = g.cell(r1, c1), b = g.cell(r2, c2);
      sh.box.style.left = a.offsetLeft + 'px';
      sh.box.style.top = a.offsetTop + 'px';
      sh.box.style.width = b.offsetLeft + b.offsetWidth - a.offsetLeft + 'px';
      sh.box.style.height = b.offsetTop + b.offsetHeight - a.offsetTop + 'px';
      let total = 0, n = 0, count = 0;
      for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) {
        const t = g.cell(r, c).textContent.trim();
        if (!t) continue;
        count++;
        if (NUM.test(t)) { total += parseFloat(t.replace(/,/g, '')); n++; }
      }
      nameBox.textContent = `${Q4.ref(r1, c1)}:${Q4.ref(r2, c2)}`;
      sum.textContent = n ? `합계: ${fmt(total)}　평균: ${fmt(total / n)}　개수: ${count}` : count ? `개수: ${count}` : '';
    }

    // 선택 칸은 그대로 두고 범위의 반대쪽 끝만 옮긴다 (드래그 · Shift+클릭 · Shift+방향키)
    function extend(r: number, c: number) {
      const sh = cur(), g = sh.game.grid;
      r = Math.max(0, Math.min(g.rows - 1, r));
      c = Math.max(0, Math.min(g.cols - 1, c));
      sh.end = r === sh.sel.r && c === sh.sel.c ? null : { r, c };
      g.cell(r, c).scrollIntoView({ block: 'nearest', inline: 'nearest' });
      paintRange();
      if (!sh.end) refresh();
    }

    function select(r: number, c: number) {
      const sh = cur(), g = sh.game.grid;
      r = Math.max(0, Math.min(g.rows - 1, r));
      c = Math.max(0, Math.min(g.cols - 1, c));
      g.cell(sh.sel.r, sh.sel.c).classList.remove('sel');
      const same = sh.sel.r === r && sh.sel.c === c;
      sh.sel = { r, c };
      sh.end = null;
      const td = g.cell(r, c);
      td.classList.add('sel');
      paintRange();
      td.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      sh.game.onSelect?.(r, c);
      refresh();
      editing = false;
      if (sh.game.editable) {
        // 자유 입력 시트: 입력줄에 포커스를 두고 전체 선택 → 바로 치면 그 칸 내용이 바뀐다.
        // 터치 화면에서는 탭할 때마다 자판이 올라오지 않게, 같은 칸을 한 번 더 눌렀을 때만 연다
        if (!coarse || same) { input.focus({ preventScroll: true }); input.select(); }
        else input.blur();
      }
    }

    const fit = () => cur().game.grid.fill(main.clientWidth, main.clientHeight);

    // ── 되돌리기 (자유 입력 시트) ──────────────────────────────
    // 한 단계 = 바뀌기 전 칸들의 모습(글자·서식) + 열 너비 + 그때의 선택. 칸은 바뀌기 직전에 touch 로 찍어 둔다.
    type Snap = { text: string; cls: string; f: string | undefined; css: string };
    type Step = { cells: Map<HTMLElement, Snap>; cols: Map<number, number>; sel: Pos; end: Pos | null };
    const undoStack: Step[] = [], redoStack: Step[] = [];
    const snap = (td: HTMLElement): Snap => ({
      text: td.textContent ?? '', cls: td.className.replace(/\bsel\b/, '').trim(), f: td.dataset.f, css: td.style.cssText,
    });
    const newStep = (): Step => ({ cells: new Map(), cols: new Map(), sel: { ...cur().sel }, end: cur().end && { ...cur().end! } });
    function begin() {
      const st = newStep();
      undoStack.push(st);
      if (undoStack.length > 200) undoStack.shift();
      redoStack.length = 0;
      return st;
    }
    function touch(st: Step, r: number, c: number) {
      const td = cur().game.grid.cell(r, c);
      if (td && !st.cells.has(td)) st.cells.set(td, snap(td));
    }
    function touchCol(st: Step, c: number) {
      const w = cur().game.grid.colWidth(c);
      if (w != null && !st.cols.has(c)) st.cols.set(c, w);
    }
    // from 의 맨 위 단계를 되살리고, 지금 모습은 반대편(to)에 쌓는다
    function travel(from: Step[], to: Step[]) {
      const sh = cur();
      if (!sh.game.editable) return;
      const st = from.pop();
      if (!st) return;
      const g = sh.game.grid, back = newStep();
      for (const [td, s] of st.cells) {
        back.cells.set(td, snap(td));
        Q4.set(td, s.text, s.cls, s.f ?? null);
        td.style.cssText = s.css;
      }
      for (const [c, w] of st.cols) { back.cols.set(c, g.colWidth(c)); g.setColWidth(c, w); }
      to.push(back);
      select(st.sel.r, st.sel.c);
      sh.end = st.end;
      paintRange();
    }
    const undo = () => travel(undoStack, redoStack);
    const redo = () => travel(redoStack, undoStack);
    undoRef.current = undo;
    redoRef.current = redo;

    function show(id: SheetId) {
      if (current === id) return;
      if (current) {
        const prev = cur();
        prev.game.onHide?.();
        prev.game.grid.el.hidden = true;
      }
      current = id;
      if (id !== 'report') lastGame = id;
      setActive(id);
      const sh = cur();
      sh.game.grid.el.hidden = false;
      setPad(sh.game.pad ?? []);
      input.readOnly = !(sh.game.formulaInput || sh.game.editable);
      input.placeholder = sh.game.placeholder || '';
      input.classList.remove('wrong');
      // 타자 시트는 입력줄에 바로 친다
      if (sh.game.formulaInput) { input.value = ''; input.focus(); }
      else input.blur();
      fit();
      select(sh.sel.r, sh.sel.c);
      sh.game.onShow?.();
    }
    showRef.current = show;
    padRef.current = (key) => {
      const sh = cur();
      if (sh.game.onKey?.({ key, preventDefault() {} }, sh.sel.r, sh.sel.c)) refresh();
    };

    for (const { id, make } of SHEETS) {
      const game = make({ input });
      const box = document.createElement('div');
      box.className = 'range-box';
      box.hidden = true;
      game.grid.el.appendChild(box);
      sheets[id] = { game, sel: { r: 0, c: 0 }, end: null, box, hl: [] };
      const el: HTMLElement = game.grid.el;
      el.hidden = true;
      main.appendChild(el);
      el.addEventListener('mousedown', (e) => {
        const td = (e.target as HTMLElement).closest('td');
        if (!td) return;
        e.preventDefault(); // 입력줄 포커스 유지 · 드래그 선택 방지
        if (Date.now() - pressedAt < 700) return; // 방금 길게 누르기로 처리한 터치
        const r = +td.dataset.r!, c = +td.dataset.c!;
        drag = e.button === 0;
        if (e.shiftKey && e.button === 0) return extend(r, c);
        select(r, c);
        if (e.button === 0) game.onClick?.(r, c, e);
        else if (e.button === 2) game.onContext?.(r, c, e);
        refresh();
      }, on);
      el.addEventListener('mouseover', (e) => {
        if (!drag || !(e.buttons & 1)) return;
        const td = (e.target as HTMLElement).closest('td');
        if (td) extend(+td.dataset.r!, +td.dataset.c!);
      }, on);
      el.addEventListener('contextmenu', (e) => e.preventDefault(), on);
      // 터치: 길게 누르기 = 우클릭 (지뢰찾기 깃발 등). 손가락이 움직이면 스크롤로 보고 취소
      let press: ReturnType<typeof setTimeout> | undefined;
      const cancel = () => clearTimeout(press);
      el.addEventListener('touchstart', (e) => {
        cancel();
        const td = (e.target as HTMLElement).closest('td');
        if (!td || e.touches.length > 1) return;
        press = setTimeout(() => {
          pressedAt = Date.now();
          const r = +td.dataset.r!, c = +td.dataset.c!;
          select(r, c);
          game.onContext?.(r, c, e);
          refresh();
          navigator.vibrate?.(10);
        }, 450);
      }, { ...on, passive: true });
      for (const ev of ['touchmove', 'touchend', 'touchcancel']) el.addEventListener(ev, cancel, { ...on, passive: true });
    }
    window.addEventListener('mouseup', () => (drag = false), on);

    // 범위를 복사하면 탭으로 구분한 표로 (엑셀에 그대로 붙는다)
    document.addEventListener('copy', (e) => {
      const sh = cur();
      if (!sh.end || e.target === docNameRef.current) return;
      const [r1, c1, r2, c2] = bounds(sh);
      const rows = [];
      for (let r = r1; r <= r2; r++) {
        const row = [];
        for (let c = c1; c <= c2; c++) row.push(sh.game.grid.cell(r, c).textContent);
        rows.push(row.join('\t'));
      }
      e.clipboardData?.setData('text/plain', rows.join('\n'));
      e.preventDefault();
    }, on);

    window.addEventListener('resize', fit, on);

    // 자유 입력 시트에 표를 붙여넣으면 선택 칸부터 글자·서식·열 너비·행 높이를 그대로 옮긴다
    document.addEventListener('paste', (e) => {
      const sh = cur();
      if (!sh.game.editable || e.target === docNameRef.current) return;
      const p = readClipboard(e.clipboardData);
      if (!p) return;
      e.preventDefault();
      const g = sh.game.grid, { r: r0, c: c0 } = sh.sel;
      const h = Math.min(p.cells.length, g.rows - r0);
      let w = 0;
      const st = begin();
      // 위·왼쪽 테두리는 이웃 칸에 그려지므로 한 칸 바깥까지 찍어 둔다
      for (let i = -1; i < h; i++) for (let j = -1; j < (p.cells[Math.max(i, 0)]?.length ?? 0); j++) touch(st, r0 + i, c0 + j);
      p.colWidths.forEach((cw, j) => { if (cw) touchCol(st, c0 + j); });
      for (let i = 0; i < h; i++) {
        const row = p.cells[i];
        w = Math.max(w, Math.min(row.length, g.cols - c0));
        for (let j = 0; j < row.length && c0 + j < g.cols; j++) if (row[j]) sh.game.onPaste(r0 + i, c0 + j, row[j]);
        if ((p.rowHeights[i] ?? 0) > 22) sh.game.setRowHeight(r0 + i, c0, p.rowHeights[i]);
      }
      p.colWidths.forEach((cw, j) => { if (cw && j < w) g.setColWidth(c0 + j, Math.round(cw)); });
      editing = false;
      sh.end = h > 1 || w > 1 ? { r: r0 + h - 1, c: c0 + Math.max(w, 1) - 1 } : null;
      fit();
      refresh();
      paintRange();
      input.select();
    }, on);

    document.addEventListener('keydown', (e) => {
      setPaletteOpen(false);
      if (e.key === 'Escape') {
        e.preventDefault();
        show(current === 'report' ? lastGame : 'report'); // 보스 키
        return;
      }
      if (e.target === docNameRef.current) return;
      const sh = cur();
      if (e.target === input && sh.game.formulaInput) return; // 입력줄이 직접 처리
      if (sh.game.editable && (e.metaKey || e.ctrlKey) && !e.altKey) {
        const k = e.key.toLowerCase();
        if (k === 'z' || k === 'y') {
          e.preventDefault(); // 입력줄 자체의 되돌리기 대신 시트 단위로
          if (k === 'y' || e.shiftKey) redo(); else undo();
          return;
        }
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.shiftKey && MOVES[e.key] && !(sh.game.editable && editing)) {
        e.preventDefault();
        const p = sh.end ?? sh.sel;
        extend(p.r + MOVES[e.key][0], p.c + MOVES[e.key][1]);
        return;
      }
      if (sh.game.editable) {
        if (e.isComposing) return; // 한글 조합 중
        if (e.target !== input) { input.focus({ preventScroll: true }); input.select(); }
        if (sh.end && !editing && (e.key === 'Backspace' || e.key === 'Delete')) {
          // 범위를 잡고 지우면 범위 전체를 비운다
          e.preventDefault();
          const [r1, c1, r2, c2] = bounds(sh);
          const st = begin();
          for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) { touch(st, r, c); sh.game.onEdit(r, c, ''); }
          input.value = '';
          paintRange();
          return;
        }
        const mv = e.key === 'Enter' ? [e.shiftKey ? -1 : 1, 0] : e.key === 'Tab' ? [0, e.shiftKey ? -1 : 1] : MOVES[e.key];
        // 치는 중에는 ←→ 가 글자 사이를 움직이고, ↑↓·Enter·Tab 은 다음 칸으로
        if (mv && !(editing && (e.key === 'ArrowLeft' || e.key === 'ArrowRight'))) {
          e.preventDefault();
          select(sh.sel.r + mv[0], sh.sel.c + mv[1]);
        }
        return;
      }
      const mv = MOVES[e.key] || (e.key === 'Tab' ? [0, e.shiftKey ? -1 : 1] : null);
      if (mv) {
        e.preventDefault();
        select(sh.sel.r + mv[0], sh.sel.c + mv[1]);
        return;
      }
      if (sh.game.onKey?.(e, sh.sel.r, sh.sel.c)) {
        e.preventDefault();
        refresh();
      }
    }, on);

    input.addEventListener('keydown', (e) => {
      const game = cur().game;
      if (game.formulaInput && e.key !== 'Escape') game.onFormulaKey?.(e);
    }, on);
    input.addEventListener('input', () => {
      const sh = cur();
      sh.game.onFormulaInput?.();
      if (sh.game.editable) {
        // 한 칸에서 이어 친 글자는 한 단계로 묶는다
        if (!editing) touch(begin(), sh.sel.r, sh.sel.c);
        editing = true;
        sh.game.onEdit(sh.sel.r, sh.sel.c, input.value);
        if (sh.end) paintRange();
        else sum.textContent = NUM.test(input.value) ? '합계: ' + input.value : '';
      }
    }, on);

    // 브라우저 탭을 떠나면 시계를 멈춘다
    document.addEventListener('visibilitychange', () => {
      const game = cur().game;
      if (document.hidden) game.onHide?.();
      else game.onShow?.();
    }, on);

    show('mines');

    return () => {
      ac.abort();
      for (const { id } of SHEETS) {
        sheets[id].game.onHide?.();
        sheets[id].game.grid.el.remove();
      }
    };
  }, []);

  // ── 브라우저에 기억한 테마색·이니셜 ──
  useEffect(() => {
    const t = localStorage.getItem('q4.theme');
    if (t && THEMES.includes(t)) setTheme(t);
    const a = localStorage.getItem('q4.avatar');
    if (a) setAvatar(a);
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty('--accent', theme);
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = 'data:image/svg+xml,' + encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><rect x='1' y='1' width='14' height='14' rx='2' fill='${theme}'/><path d='M1 6h14M1 10h14M6 1v14' stroke='#fff' stroke-width='1'/></svg>`);
  }, [theme]);

  // 팔레트 바깥을 누르면 닫는다
  useEffect(() => {
    if (!paletteOpen) return;
    const close = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!paletteRef.current?.contains(t) && !docIconRef.current?.contains(t)) setPaletteOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [paletteOpen]);

  const pickTheme = (color: string) => {
    setTheme(color);
    localStorage.setItem('q4.theme', color);
    setPaletteOpen(false);
  };
  const changeAvatar = () => {
    const v = (prompt('이니셜 (1~2글자)', avatar) || '').trim().slice(0, 2).toUpperCase();
    if (!v) return;
    setAvatar(v);
    localStorage.setItem('q4.avatar', v);
  };

  return (
    <>
      <header className="top">
        <svg ref={docIconRef} className="doc-icon" width="26" height="30" viewBox="0 0 26 30" onClick={() => setPaletteOpen((o) => !o)}>
          <title>테마색 바꾸기</title>
          <path d="M2 1h16l7 7v20a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1z" className="ic-body" />
          <path d="M18 1v7h7" className="ic-fold" />
          <path d="M6 13h14v11H6zM6 17h14M6 21h14M11 13v11" fill="none" stroke="#fff" strokeWidth="1.2" />
        </svg>
        <div className="doc-meta">
          <div className="doc-title">
            <input ref={docNameRef} defaultValue="2026_Q4_정산_최종" spellCheck={false} />
            <span className="ext">.xlsx</span>
          </div>
          <nav className="menu">
            {['파일', '수정', '보기', '삽입', '서식', '데이터', '도구'].map((m) => <span key={m}>{m}</span>)}
            <span className="help-btn" onClick={() => setHelpOpen((o) => !o)}>도움말</span>
          </nav>
        </div>
        <div className="top-right">
          <button className="avatar" title="이니셜 바꾸기" onClick={changeAvatar}>{avatar}</button>
        </div>
      </header>

      <div className="toolbar">
        <span className="tb-search"><Search size={15} strokeWidth={2} />메뉴</span>
        <span className="tb" title="실행취소" onMouseDown={(e) => { e.preventDefault(); undoRef.current(); }}><Undo2 {...IC} /></span>
        <span className="tb" title="재실행" onMouseDown={(e) => { e.preventDefault(); redoRef.current(); }}><Redo2 {...IC} /></span>
        <span className="tb"><Printer {...IC} /></span>
        <span className="tb"><PaintRoller {...IC} /></span>
        <span className="tb">100%<i className="caret" /></span>
        <span className="sep" />
        <span className="tb">₩</span>
        <span className="tb">%</span>
        <span className="tb">.0</span>
        <span className="tb">.00</span>
        <span className="tb">123</span>
        <span className="sep" />
        <span className="tb">기본값<i className="caret" /></span>
        <span className="sep" />
        <span className="tb"><Minus {...IC} /></span>
        <span className="tb fs">10</span>
        <span className="tb"><Plus {...IC} /></span>
        <span className="sep" />
        <span className="tb"><Bold {...IC} /></span>
        <span className="tb"><Italic {...IC} /></span>
        <span className="tb"><Strikethrough {...IC} /></span>
        <span className="tb"><Baseline {...IC} /></span>
        <span className="sep" />
        <span className="tb"><PaintBucket {...IC} /></span>
        <span className="tb"><Grid2x2 {...IC} /></span>
        <span className="tb"><TableCellsMerge {...IC} /><i className="caret" /></span>
        <span className="sep" />
        <span className="tb"><AlignLeft {...IC} /><i className="caret" /></span>
        <span className="tb"><ArrowDownToLine {...IC} /><i className="caret" /></span>
        <span className="tb"><WrapText {...IC} /><i className="caret" /></span>
        <span className="sep" />
        <span className="tb"><Link {...IC} /></span>
        <span className="tb"><MessageSquarePlus {...IC} /></span>
        <span className="tb"><ChartColumn {...IC} /></span>
        <span className="tb"><Filter {...IC} /></span>
        <span className="tb"><Sigma {...IC} /></span>
      </div>

      <div className="fbar">
        <div ref={nameBoxRef} className="namebox">A1</div>
        <div className="fx">fx</div>
        <input ref={inputRef} id="formula" readOnly spellCheck={false} autoComplete="off" />
      </div>

      <main ref={mainRef} id="sheets" />

      {pad.length > 0 && (
        <div className="pad">
          {pad.map(([label, key]) => (
            <button key={key} tabIndex={-1} className={label.length > 1 ? 'sm' : undefined} onPointerDown={(e) => { e.preventDefault(); padRef.current(key); }}>{label}</button>
          ))}
        </div>
      )}

      <footer className="tabs">
        <button tabIndex={-1}><Plus size={18} strokeWidth={2} /></button>
        <button tabIndex={-1}><Menu size={18} strokeWidth={2} /></button>
        <div id="tabList">
          {SHEETS.map(({ id, name }) => (
            <button key={id} tabIndex={-1} className={active === id ? 'on' : undefined} onClick={() => showRef.current(id)}>
              {name}
            </button>
          ))}
        </div>
        <div ref={sumRef} className="status-sum" />
      </footer>

      <div ref={paletteRef} className="palette" hidden={!paletteOpen}>
        {THEMES.map((color) => (
          <button key={color} tabIndex={-1} className={color === theme ? 'on' : undefined} style={{ background: color }} onClick={() => pickTheme(color)} />
        ))}
      </div>

      <div className="help" hidden={!helpOpen}>
        <h4>단축키</h4>
        <p><kbd>Esc</kbd> 보스 키 — 「요약」 시트 ↔ 하던 게임</p>
        <p><b>요약</b> 아무 칸이나 골라 그냥 입력 · <kbd>Enter</kbd>·방향키로 다음 칸</p>
        <p>드래그 또는 <kbd>Shift</kbd>+클릭·방향키 = 범위 선택 (오른쪽 아래에 합계·평균·개수) · 복사하면 표로 붙음</p>
        <p><b>요약</b>에 구글 시트·엑셀에서 복사한 표를 붙여넣으면 서식(색·굵기·정렬·테두리·열 너비)까지 따라옴</p>
        <p><b>요약</b>에서 <kbd>Ctrl/⌘+Z</kbd> 되돌리기 · <kbd>Ctrl/⌘+Shift+Z</kbd> 다시 실행</p>
        <p>왼쪽 위 문서 아이콘 = 테마색 바꾸기</p>
        <p>
          <b>매출집계</b> 지뢰찾기<br />
          클릭 열기 · 우클릭 또는 <kbd>F</kbd> 깃발(#N/A) · 숫자 칸 클릭 = 주변 한 번에 열기 · <kbd>R</kbd> 또는 E1 「새 게임」 = 다시 시작
        </p>
        <p>
          <b>재고현황</b> 스도쿠<br />
          칸 선택 후 <kbd>1</kbd>~<kbd>9</kbd> · <kbd>Backspace</kbd> 지우기 · 방향키 이동<br />
          <kbd>,</kbd> 쉼표로 메모 — <kbd>1</kbd><kbd>,</kbd><kbd>3</kbd><kbd>,</kbd><kbd>7</kbd> → 1,3,7 (같은 숫자 다시 누르면 빠짐) · 칸을 옮기면 메모 입력 끝<br />
          E1 「새 게임」 새 문제 · F1 「초기화」 입력한 숫자만 지우기
        </p>
        <p>
          <b>근태현황</b> 오목 (나 = O, 상대 = X)<br />
          칸 클릭 또는 <kbd>Enter</kbd> 로 두기 · <kbd>U</kbd> 또는 F1 「무르기」 · <kbd>R</kbd> 또는 E1 「새 게임」
        </p>
        <p>
          <b>문구검수</b> 60초 타자<br />
          B1~E1 에서 문구 세트(수식·경제·사회·명언) 선택 · 입력줄에서 <kbd>Enter</kbd> 로 시작·제출 (한/영 확인)
        </p>
        <p><b>모바일</b> 길게 누르기 = 우클릭(깃발) · 숫자는 아래 버튼 줄 · 요약은 같은 칸을 한 번 더 눌러 입력 · 보스 키는 「요약」 탭</p>
        <p className="muted">도움말을 다시 누르면 닫힙니다.</p>
      </div>
    </>
  );
}
