// frontend/components/ConditionInput.tsx
"use client";

import { useState } from "react";
import { createCondition } from "../lib/api";
import ComplaintForm from "./ComplaintForm"; // 愚痴フォームを読み込みます

export default function ConditionInput() {
  const [score, setScore] = useState<number>(50); // 調子の点数（デフォルト50）
  const [notes, setNotes] = useState<string>(""); // メモ欄
  const [loading, setLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // 送信が完了した調子データのIDを一時的に保存する状態
  const [createdConditionId, setCreatedConditionId] = useState<string | null>(null);
  // 愚痴フォームを表示するかどうかを管理するフラグ
  const [showComplaint, setShowComplaint] = useState<boolean>(false);

  // 簡易ボタンを押したときに点数を一発設定する関数
  const handleQuickSelect = (value: number) => {
    setScore(value);
  };

  // フォームが送信されたときの処理
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setCreatedConditionId(null);
    setShowComplaint(false);

    try {
      // APIを使って調子データを保存
      const result = await createCondition({ score, notes });
      
      // 保存が成功し、データが返ってきた場合 (配列と単一オブジェクトの両方に対応)
      const isArray = Array.isArray(result);
      const data = isArray ? result[0] : (result as any);
      const newId = data?.id;

      if (newId) {
        setCreatedConditionId(newId);

        // 調子スコアが40未満（＝下がった）の場合、愚痴フォームを表示する
        if (score < 40) {
          setShowComplaint(true);
          setMessage({
            text: "今日の調子は低めのようです。もしよければ、下に愚痴を吐き出して少しスッキリしませんか？",
            type: "success",
          });
        } else {
          setMessage({ text: "今日の調子を記録しました！✨", type: "success" });
        }
      } else {
        // 万が一IDの抽出に失敗した場合でも、動作するように安全策をとる
        if (score < 40) {
          // ダミーIDを入れて表示させる
          setCreatedConditionId("dummy-id");
          setShowComplaint(true);
          setMessage({
            text: "今日の調子は低めのようです。もしよければ、下に愚痴を吐き出して少しスッキリしませんか？",
            type: "success",
          });
        } else {
          setMessage({ text: "今日の調子を記録しました！✨", type: "success" });
        }
      }
      setNotes(""); // メモ欄をクリア
    } catch (err: any) {
      setMessage({ text: err.message || "エラーが発生しました。", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  // 愚痴の送信が成功したときの処理（コールバック）
  const handleComplaintSuccess = () => {
    setShowComplaint(false); // 愚痴フォームを閉じる
    setCreatedConditionId(null);
    setMessage({
      text: "愚痴を吐き出しました！心が少しでも軽くなりますように。✨",
      type: "success",
    });
  };

  return (
    <div className="w-full max-w-md space-y-6">
      {/* 1. 調子入力カード */}
      <div className="glass-panel p-8">
        <h2 className="text-2xl font-bold mb-6 gradient-text text-center font-outfit">
          今日の調子は？
        </h2>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 簡易選択ボタン */}
          <div className="grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => handleQuickSelect(80)}
              className={`py-3 rounded-xl border text-sm font-semibold transition-all duration-200 ${
                score >= 70
                  ? "bg-purple-600/20 border-purple-500 text-purple-200"
                  : "border-zinc-800 hover:border-zinc-700 text-zinc-400"
              }`}
            >
              🔥 上がった (80)
            </button>
            <button
              type="button"
              onClick={() => handleQuickSelect(50)}
              className={`py-3 rounded-xl border text-sm font-semibold transition-all duration-200 ${
                score >= 40 && score < 70
                  ? "bg-zinc-800 border-zinc-700 text-zinc-200"
                  : "border-zinc-800 hover:border-zinc-700 text-zinc-400"
              }`}
            >
              😐 変わらない (50)
            </button>
            <button
              type="button"
              onClick={() => handleQuickSelect(20)}
              className={`py-3 rounded-xl border text-sm font-semibold transition-all duration-200 ${
                score < 40
                  ? "bg-red-950/30 border-red-900 text-red-200"
                  : "border-zinc-800 hover:border-zinc-700 text-zinc-400"
              }`}
            >
              😭 下がった (20)
            </button>
          </div>

          {/* 点数スライダー */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm font-medium">
              <span className="text-zinc-400">調子スコア</span>
              <span className={`font-mono text-lg font-bold ${score < 40 ? "text-red-400" : score >= 70 ? "text-purple-400" : "text-zinc-200"}`}>
                {score} / 100
              </span>
            </div>
            <input
              type="range"
              min="1"
              max="100"
              value={score}
              onChange={(e) => setScore(Number(e.target.value))}
              className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-purple-500"
            />
          </div>

          {/* メモ入力欄 */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-zinc-400">メモ（任意）</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="今日の出来事や気分など..."
              rows={3}
              className="w-full bg-zinc-900/50 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 transition-all duration-200 text-zinc-200 placeholder-zinc-600 resize-none"
            />
          </div>

          {/* 送信ボタン */}
          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full py-3.5 rounded-xl font-bold flex justify-center items-center gap-2"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-zinc-300 border-t-transparent rounded-full animate-spin" />
            ) : (
              "調子を記録する"
            )}
          </button>

          {/* メッセージ表示 */}
          {message && (
            <div
              className={`p-4 rounded-xl text-sm font-medium text-center ${
                message.type === "success"
                  ? "bg-purple-950/20 text-purple-400 border border-purple-900/30"
                  : "bg-red-950/20 text-red-400 border border-red-900/30"
              }`}
            >
              {message.text}
            </div>
          )}
        </form>
      </div>

      {/* 2. 愚痴入力カード (条件付き表示) */}
      {showComplaint && createdConditionId && (
        <ComplaintForm
          conditionId={createdConditionId}
          onSuccess={handleComplaintSuccess}
        />
      )}
    </div>
  );
}
