// frontend/components/ConditionChart.tsx
"use client";

import { useEffect, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { Condition } from "../types";

interface ConditionChartProps {
  conditions: Condition[];
}

export default function ConditionChart({ conditions }: ConditionChartProps) {
  // RechartsのSSR（サーバー側描画）でのレイアウト崩れを防ぐためのマウント状態管理
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return (
      <div className="h-64 flex justify-center items-center text-zinc-500 font-medium">
        グラフを読み込み中...
      </div>
    );
  }

  // グラフ用にデータを整形
  const chartData = [...conditions]
    .reverse() // 最新順（新しい順）から「古い順（左から右へ時系列）」に並び替えます
    .map((c) => {
      const date = new Date(c.created_at);
      return {
        ...c,
        // X軸に表示する日付フォーマット (例: "5/30")
        dateLabel: `${date.getMonth() + 1}/${date.getDate()}`,
      };
    });

  // マウスを乗せたときに表示される「カスタムツールチップ」の設計
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload as Condition;
      return (
        <div className="bg-zinc-900/95 border border-zinc-800 p-4 rounded-xl shadow-2xl backdrop-blur-md max-w-xs space-y-1.5">
          <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
            {new Date(data.created_at).toLocaleDateString("ja-JP", {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
          <p className="text-sm font-extrabold text-purple-400">
            調子スコア: <span className="text-lg">{data.score}</span>
          </p>
          {data.notes && (
            <p className="text-xs text-zinc-300 italic border-t border-zinc-800/50 pt-1.5 line-clamp-3">
              “ {data.notes} ”
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div style={{ width: "100%", height: "250px" }} className="font-sans flex justify-center">
      <AreaChart
        width={550}
        height={250}
        data={chartData}
        margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
      >
        {/* グラデーション（色のグラデ塗りつぶし）の定義 */}
        <defs>
          <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#a855f7" stopOpacity={0.4} />
            <stop offset="95%" stopColor="#a855f7" stopOpacity={0.0} />
          </linearGradient>
        </defs>

        {/* X軸（日付）の設定 */}
        <XAxis
          dataKey="dateLabel"
          stroke="#52525b" /* zinc-600 */
          fontSize={11}
          tickLine={false}
          axisLine={false}
          dy={10}
        />

        {/* Y軸（スコア）の設定 */}
        <YAxis
          domain={[0, 100]}
          stroke="#52525b"
          fontSize={11}
          tickLine={false}
          axisLine={false}
          dx={-5}
        />

        {/* ツールチップの登録 */}
        <Tooltip content={<CustomTooltip />} cursor={{ stroke: "#a855f7", strokeWidth: 1, strokeDasharray: "4 4" }} />

        {/* エリアグラフの描画 */}
        <Area
          type="monotone" // 曲線を滑らかにします
          dataKey="score"
          stroke="#a855f7" // 線の色
          strokeWidth={2}
          fillOpacity={1}
          fill="url(#colorScore)" // 定義したグラデーションを適用
          activeDot={{ r: 6, strokeWidth: 0, fill: "#a855f7" }}
        />
      </AreaChart>
    </div>
  );
}
