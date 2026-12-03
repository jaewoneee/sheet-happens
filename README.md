# q4-report

스프레드시트처럼 보이는 미니게임 모음. Next.js(App Router) + TypeScript, 아이콘은 lucide-react.

| 시트 탭 | 게임 |
|---|---|
| 요약 | 보스 키 화면 (가짜 정산 표) |
| 매출집계 | 지뢰찾기 |
| 재고현황 | 스도쿠 |
| 수식검증 | 60초 수식 타자 |

`Esc` = 보스 키 (요약 ↔ 하던 게임). 나머지 조작은 상단 메뉴 「도움말」.

## 구조
    app/                 layout · page · globals.css
    components/Workbook.tsx   상단·툴바·수식줄·시트 탭 + 선택·키보드·보스 키
    lib/core.js          격자 생성·셀 쓰기·시계
    lib/games/*.js       시트별 게임 (격자를 DOM 으로 직접 그림)

## 로컬 실행
    pnpm install
    pnpm dev          # → http://localhost:8765

## 배포 (Vercel)
    npx vercel        # 미리보기
    npx vercel --prod # 운영

`robots.txt` 와 `noindex` 로 검색 노출을 막아 두었다.
