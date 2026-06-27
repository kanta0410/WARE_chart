// frontend/app/page.tsx
import Link from "next/link";
import ConditionInput from "../components/ConditionInput";

export default function Home() {
  return (
    <div className="w-full min-h-screen py-12 px-4 flex flex-col justify-between items-center bg-zinc-950">
      {/* 1. ヘッダー（ブランド）部分 */}
      <header className="text-center space-y-2 mt-8">
        <h1 className="text-4xl font-extrabold tracking-tight font-outfit">
          <span className="gradient-text">Condition Tracker</span>
        </h1>
        <p className="text-zinc-500 text-sm max-w-xs mx-auto">
          日々の心の波を記録して、穏やかなライフサイクルを。
        </p>
      </header>

      {/* 2. メインコンテンツ（調子入力フォーム） */}
      <main className="flex-grow flex items-center justify-center w-full my-8">
        <ConditionInput />
      </main>

      {/* 3. フッター・ナビゲーション部分 */}
      <footer className="w-full max-w-md text-center space-y-4 mb-8">
        <div className="flex justify-center">
          <Link
            href="/history"
            className="text-sm font-semibold text-purple-400 hover:text-purple-300 transition-colors duration-200 flex items-center gap-1.5"
          >
            📊 過去の調子データを振り返る (履歴画面へ) →
          </Link>
        </div>
        <p className="text-xs text-zinc-600">
          © {new Date().getFullYear()} Condition Tracker. All rights reserved.
        </p>
      </footer>
    </div>
  );
}
