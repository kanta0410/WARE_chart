// frontend/components/ComplaintForm.tsx
"use client";

import { useState } from "react";
import { createComplaint } from "../lib/api";

interface ComplaintFormProps {
  conditionId: string;      // 紐付ける調子データのID
  onSuccess: () => void;    // 送信成功時に呼び出すコールバック関数
}

export default function ComplaintForm({ conditionId, onSuccess }: ComplaintFormProps) {
  const [content, setContent] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    setLoading(true);
    setError(null);

    try {
      // APIを使って愚痴を登録 (POST /complaints)
      await createComplaint({
        content,
        condition_id: conditionId,
      });
      setContent("");
      onSuccess(); // 成功したことを親コンポーネントに伝達
    } catch (err: any) {
      setError(err.message || "愚痴の登録に失敗しました。");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-panel p-6 border-red-900/30 bg-red-950/5 space-y-4 animate-fade-in">
      <div className="space-y-1">
        <h3 className="text-base font-bold text-red-400 flex items-center gap-1.5">
          <span>😭</span> 吐き出し口（愚痴フォーム）
        </h3>
        <p className="text-xs text-zinc-500">
          調子が悪い時は、溜め込まずにここに文字として吐き出してしまいましょう。
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="つらかったこと、不満など、自由にどうぞ..."
          rows={3}
          required
          className="w-full bg-zinc-900/40 border border-red-900/20 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500 transition-all duration-200 text-zinc-200 placeholder-zinc-700 resize-none"
        />

        {error && (
          <p className="text-xs text-red-400 bg-red-950/20 p-2.5 rounded-lg border border-red-900/20 text-center">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || !content.trim()}
          className="w-full bg-red-600 hover:bg-red-700 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none text-white text-sm font-bold py-3 rounded-xl transition-all duration-200 shadow-lg shadow-red-900/20"
        >
          {loading ? (
            <div className="w-4 h-4 border-2 border-zinc-200 border-t-transparent rounded-full animate-spin mx-auto" />
          ) : (
            "感情を吐き出して浄化する"
          )}
        </button>
      </form>
    </div>
  );
}
