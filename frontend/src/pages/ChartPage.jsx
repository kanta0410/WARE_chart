import React, { useState, useEffect, useCallback, useMemo } from 'react'
import Chart from '../components/Chart'
import BadDayList from '../components/BadDayList'
import { getChartData, getBadDays, getNikkeiData } from '../api/client'

const PERIODS = [
  { key: 'week', label: '週' },
  { key: 'month', label: '月' },
  { key: 'year', label: '年' },
]

// 最小二乗法（ピアソン相関係数）で類似度を計算
function calcCorrelation(condPoints, nikkeiPoints) {
  const pairs = condPoints
    .map((c, i) => ({ x: nikkeiPoints[i]?.price, y: c.score }))
    .filter(p => p.x != null && p.y != null)

  if (pairs.length < 3) return null

  const n = pairs.length
  const xArr = pairs.map(p => p.x)
  const yArr = pairs.map(p => p.y)
  const xMean = xArr.reduce((a, b) => a + b, 0) / n
  const yMean = yArr.reduce((a, b) => a + b, 0) / n

  const num = xArr.reduce((s, x, i) => s + (x - xMean) * (yArr[i] - yMean), 0)
  const denX = Math.sqrt(xArr.reduce((s, x) => s + (x - xMean) ** 2, 0))
  const denY = Math.sqrt(yArr.reduce((s, y) => s + (y - yMean) ** 2, 0))

  if (denX === 0 || denY === 0) return 0
  const r = num / (denX * denY)
  return Math.round(Math.abs(r) * 100)
}

// 現在の月から offset ヶ月前のラベルを返す
function getMonthLabel(offset) {
  const d = new Date()
  d.setMonth(d.getMonth() - offset)
  return `${d.getFullYear()}年${d.getMonth() + 1}月`
}

// 現在の週から offset 週前のラベルを返す
function getWeekLabel(offset) {
  const now = new Date()
  const monday = new Date(now)
  monday.setDate(now.getDate() - now.getDay() + 1 - offset * 7)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  const fmt = d => `${d.getMonth() + 1}/${d.getDate()}`
  return `${fmt(monday)} 〜 ${fmt(sunday)}`
}

export default function ChartPage() {
  const [period, setPeriod] = useState('month')
  const [offset, setOffset] = useState(1) // デフォルトは1つ前
  const [chartData, setChartData] = useState(null)
  const [nikkeiData, setNikkeiData] = useState(null)
  const [badDays, setBadDays] = useState([])
  const [loading, setLoading] = useState(true)
  const [overlays, setOverlays] = useState({ ware: true, nikkei: false })

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [chart, bad, nikkei] = await Promise.all([
        getChartData(period, offset),
        getBadDays(period, offset),
        getNikkeiData(period, offset),
      ])
      setChartData(chart)
      setBadDays(bad)
      setNikkeiData(nikkei)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [period, offset])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // 期間が変わったらoffsetをリセット
  const handlePeriodChange = (p) => {
    setPeriod(p)
    setOffset(p === 'year' ? 1 : 1)
  }

  const toggleOverlay = (key) => {
    setOverlays(prev => ({ ...prev, [key]: !prev[key] }))
  }

  // 相関スコア計算
  const correlation = useMemo(() => {
    if (!overlays.nikkei || !chartData || !nikkeiData) return null
    return calcCorrelation(chartData.points || [], nikkeiData.points || [])
  }, [overlays.nikkei, chartData, nikkeiData])

  // 期間ナビゲーションラベル
  const periodLabel = period === 'week'
    ? getWeekLabel(offset)
    : period === 'month'
      ? getMonthLabel(offset)
      : `${new Date().getFullYear() - offset}年`

  return (
    <div className="chart-page page">
      {/* ヘッダー */}
      <div className="chart-header">
        <div className="chart-header-dot" />
        <h1>我チャート</h1>
      </div>

      {/* 重ね表示ボタン（我 / 日経） */}
      <div className="chart-overlay-btns">
        <button
          id="overlay-ware-btn"
          className={`overlay-btn ${overlays.ware ? 'active' : ''}`}
          onClick={() => toggleOverlay('ware')}
        >
          我
        </button>
        <button
          id="overlay-nikkei-btn"
          className={`overlay-btn nikkei-btn ${overlays.nikkei ? 'active-nikkei' : ''}`}
          onClick={() => toggleOverlay('nikkei')}
        >
          日経
        </button>

        {/* 相関スコア */}
        {correlation !== null && (
          <div className="correlation-badge">
            <span className="corr-label">類似度</span>
            <span className="corr-value">{correlation}%</span>
          </div>
        )}
      </div>

      {/* チャートエリア */}
      <div className="chart-area">
        <div className="chart-svg-wrapper">
          {loading ? (
            <div className="loading-spinner"><div className="spinner" /></div>
          ) : (
            <Chart
              points={chartData?.points || []}
              nikkeiPoints={nikkeiData?.points || []}
              showNikkei={overlays.nikkei}
              period={period}
            />
          )}
        </div>
      </div>

      {/* 期間切り替え + 時期ナビ */}
      <div className="period-control">
        <div className="period-btns">
          {PERIODS.map(p => (
            <button
              key={p.key}
              id={`period-btn-${p.key}`}
              className={`period-btn ${period === p.key ? 'active' : ''}`}
              onClick={() => handlePeriodChange(p.key)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* 時期選択（前後ナビ） */}
        <div className="period-nav">
          <button
            className="period-nav-btn"
            onClick={() => setOffset(o => o + 1)}
            aria-label="前の期間"
          >
            ‹
          </button>
          <span className="period-nav-label">{periodLabel}</span>
          <button
            className="period-nav-btn"
            onClick={() => setOffset(o => Math.max(0, o - 1))}
            disabled={offset === 0}
            aria-label="次の期間"
          >
            ›
          </button>
        </div>
      </div>

      {/* 不調日一覧 */}
      <div className="bad-days-section">
        <div className="bad-days-title">不調だった日</div>
        <BadDayList badDays={badDays} loading={loading} />
      </div>
    </div>
  )
}
