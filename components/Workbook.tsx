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
import { report } from '@/lib/games/report';
import { mines } from '@/lib/games/mines';
import { sudoku } from '@/lib/games/sudoku';
import { typing } from '@/lib/games/typing';

type SheetId = 'report' | 'mines' | 'sudoku' | 'typing';
const SHEETS: { id: SheetId; name: string; make: (api: { input: HTMLInputElement }) => any }[] = [
  { id: 'report', name: '요약', make: report },
  { id: 'mines', name: '매출집계', make: mines },
  { id: 'sudoku', name: '재고현황', make: sudoku },
  { id: 'typing', name: '수식검증', make: typing },
];

const THEMES = ['#4a6fa5', '#217346', '#0f9d58', '#0e7490', '#5b5fc7', '#7b4fa3', '#b7472a', '#c2410c', '#b8860b', '#57606a'];
const MOVES: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
const IC = { size: 17, strokeWidth: 2 };

export default function Workbook() {
  const [active, setActive] = useState<SheetId>('mines');
  const [helpOpen, setHelpOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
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

  // ── 시트 조작 ──
  useEffect(() => {
    const main = mainRef.current!, input = inputRef.current!, nameBox = nameBoxRef.current!, sum = sumRef.current!;
    const sheets = {} as Record<SheetId, { game: any; sel: { r: number; c: number } }>;
    let current: SheetId | null = null, lastGame: SheetId = 'mines';
    const cur = () => sheets[current!];
    const ac = new AbortController();
    const on = { signal: ac.signal };

    function refresh() {
      const sh = cur();
      const td = sh.game.grid.cell(sh.sel.r, sh.sel.c);
      nameBox.textContent = Q4.ref(sh.sel.r, sh.sel.c);
      if (!sh.game.formulaInput) input.value = td.dataset.f ?? td.textContent;
      const t = td.textContent;
      sum.textContent = /^[-+]?[\d,]+(\.\d+)?%?$/.test(t) ? '합계: ' + t : '';
    }

    function select(r: number, c: number) {
      const sh = cur(), g = sh.game.grid;
      r = Math.max(0, Math.min(g.rows - 1, r));
      c = Math.max(0, Math.min(g.cols - 1, c));
      g.cell(sh.sel.r, sh.sel.c).classList.remove('sel');
      g.colHeads[sh.sel.c].classList.remove('hl');
      g.rowHeads[sh.sel.r].classList.remove('hl');
      sh.sel = { r, c };
      const td = g.cell(r, c);
      td.classList.add('sel');
      g.colHeads[c].classList.add('hl');
      g.rowHeads[r].classList.add('hl');
      td.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      sh.game.onSelect?.(r, c);
      refresh();
    }

    const fit = () => cur().game.grid.fill(main.clientWidth, main.clientHeight);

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
      input.readOnly = !sh.game.formulaInput;
      input.placeholder = sh.game.placeholder || '';
      input.classList.remove('wrong');
      if (sh.game.formulaInput) { input.value = ''; input.focus(); }
      else input.blur();
      fit();
      select(sh.sel.r, sh.sel.c);
      sh.game.onShow?.();
    }
    showRef.current = show;

    for (const { id, make } of SHEETS) {
      const game = make({ input });
      sheets[id] = { game, sel: { r: 0, c: 0 } };
      const el: HTMLElement = game.grid.el;
      el.hidden = true;
      main.appendChild(el);
      el.addEventListener('mousedown', (e) => {
        const td = (e.target as HTMLElement).closest('td');
        if (!td) return;
        e.preventDefault(); // 입력줄 포커스 유지 · 드래그 선택 방지
        const r = +td.dataset.r!, c = +td.dataset.c!;
        select(r, c);
        if (e.button === 0) game.onClick?.(r, c, e);
        else if (e.button === 2) game.onContext?.(r, c, e);
        refresh();
      }, on);
      el.addEventListener('contextmenu', (e) => e.preventDefault(), on);
    }

    window.addEventListener('resize', fit, on);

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
      if (e.metaKey || e.ctrlKey || e.altKey) return;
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
    input.addEventListener('input', () => cur().game.onFormulaInput?.(), on);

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
            <span onClick={() => setHelpOpen((o) => !o)}>도움말</span>
          </nav>
        </div>
        <div className="top-right">
          <button className="avatar" title="이니셜 바꾸기" onClick={changeAvatar}>{avatar}</button>
        </div>
      </header>

      <div className="toolbar">
        <span className="tb-search"><Search size={15} strokeWidth={2} />메뉴</span>
        <span className="tb"><Undo2 {...IC} /></span>
        <span className="tb"><Redo2 {...IC} /></span>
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
          <b>수식검증</b> 60초 수식 타자<br />
          입력줄에서 <kbd>Enter</kbd> 로 시작·제출 (한/영 확인)
        </p>
        <p className="muted">도움말을 다시 누르면 닫힙니다.</p>
      </div>
    </>
  );
}
