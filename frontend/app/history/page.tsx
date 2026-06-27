// frontend/app/history/page.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getConditions } from "../../lib/api";
import { Condition } from "../../types";
import dynamic from "next/dynamic";
const ConditionChart = dynamic(() => import("../../components/ConditionChart"), {
  ssr: false,
});

export default function HistoryPage() {
  const [conditions, setConditions] = useState<Condition[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // 画面が表示された時に一度だけデータを読み込む処理
  useEffect(() => {
    async function loadData() {
      try {
        const data = await getConditions();
        setConditions(data);
      } catch (err: any) {
        setError(err.message || "データの取得に失敗しました。");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  return (
    <div className="w-full min-h-screen py-12 px-4 flex flex-col items-center bg-zinc-950">
      <div className="w-full max-w-2xl space-y-8">
        
        {/* 1. ヘッダーと戻るリンク */}
        <header className="flex justify-between items-center">
          <Link
            href="/"
            className="text-sm font-semibold text-zinc-400 hover:text-zinc-200 transition-colors duration-200"
          >
            ← 記録画面へ戻る
          </Link>
          <h1 className="text-2xl font-bold font-outfit gradient-text">
            調子の推移と履歴
          </h1>
        </header>

        {/* 2. メインコンテンツの分岐表示 */}
        {loading ? (
          // ローディング中
          <div className="glass-panel p-12 text-center text-zinc-500 font-medium">
            <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            データを読み込んでいます...
          </div>
        ) : error ? (
          // エラー発生時
          <div className="glass-panel p-8 text-center text-red-400 border-red-900/30">
            ⚠️ {error}
          </div>
        ) : conditions.length === 0 ? (
          // まだ記録データが1件もない時
          <div className="glass-panel p-12 text-center text-zinc-500 space-y-4">
            <p>まだ記録された調子データがありません。</p>
            <Link href="/" className="btn-primary inline-block text-sm">
              最初の調子を記録する
            </Link>
          </div>
        ) : (
          // データが存在する時
          <>
            {/* グラフエリア */}
            <div className="glass-panel p-6 space-y-4">
              <h3 className="text-sm font-semibold text-zinc-400">調子ウェーブ</h3>
              <ConditionChart conditions={conditions} />
            </div>

            {/* 履歴リストエリア */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-zinc-400">これまでの記録</h3>
              <div className="space-y-3">
                {conditions.map((item) => (
                  <div key={item.id} className="glass-panel p-5 flex justify-between items-start gap-4">
                    {/* 左側: スコアと日付 */}
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-mono font-bold text-lg ${
                        item.score < 40
                          ? "bg-red-950/20 text-red-400 border border-red-900/30"
                          : item.score >= 70
                          ? "bg-purple-950/20 text-purple-400 border border-purple-900/30"
                          : "bg-zinc-900 text-zinc-300 border border-zinc-800"
                      }`}>
                        {item.score}
                      </div>
                      <div>
                        <p className="text-xs text-zinc-500 font-bold">
                          {new Date(item.created_at).toLocaleDateString("ja-JP", {
                            month: "short",
                            day: "numeric",
                            weekday: "short"
                          })}
                        </p>
                        {item.notes ? (
                          <p className="text-sm text-zinc-200 mt-0.5">{item.notes}</p>
                        ) : (
                          <p className="text-sm text-zinc-600 italic mt-0.5">メモなし</p>
                        )}
                      </div>
                    </div>

                    {/* 右側: 登録時間 */}
                    <div className="text-[10px] text-zinc-600 font-bold uppercase tracking-wider">
                      {new Date(item.created_at).toLocaleTimeString("ja-JP", {
                        hour: "2-digit",
                        minute: "2-digit"
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
