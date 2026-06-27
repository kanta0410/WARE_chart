// frontend/app/layout.tsx
import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css"; // 後ほど作成するグローバルスタイル（CSS）を読み込みます

// Google Fonts からフォントを読み込みます
const inter = Inter({ 
  subsets: ["latin"],
  variable: "--font-inter", // CSS変数として使えるようにします
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
});

// 検索エンジン対策（SEO）やブラウザのタブに表示されるタイトル情報
export const metadata: Metadata = {
  title: "Condition Tracker | 今日の調子を記録しよう",
  description: "あなたの心と体の調子をスマートに記録・可視化し、セルフケアをサポートするアプリです。",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja" className={`${inter.variable} ${outfit.variable}`}>
      <body className="antialiased min-h-screen flex flex-col bg-zinc-950 text-zinc-100">
        {/* children には各ページ（page.tsx）の中身が自動的にはめ込まれます */}
        <main className="flex-grow flex flex-col justify-center items-center">
          {children}
        </main>
      </body>
    </html>
  );
}
