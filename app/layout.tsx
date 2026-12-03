import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '2026_Q4_정산_최종.xlsx',
  robots: { index: false, follow: false },
  // 기본 탭 아이콘 (테마색을 고르면 Workbook 이 이 링크를 바꾼다)
  icons: {
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect x='1' y='1' width='14' height='14' rx='2' fill='%234a6fa5'/%3E%3Cpath d='M1 6h14M1 10h14M6 1v14' stroke='%23fff' stroke-width='1'/%3E%3C/svg%3E",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
