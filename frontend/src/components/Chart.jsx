import React, { useRef, useState, useCallback } from 'react'

function getScoreColor(score) {
  if (score >= 70) return 'var(--color-up)'
  if (score >= 40) return 'var(--color-accent2)'
  return 'var(--color-down)'
}

function buildSmoothPath(dataPoints, totalCount, W, H, padX, padY) {
  const valid = dataPoints
    .map((p, i) => ({ value: p.value, idx: i, meta: p.meta }))
    .filter(p => p.value != null)

  if (valid.length === 0) return { d: '', coords: [] }

  const values = valid.map(p => p.value)
  const minV = 0
  const maxV = 100
  const range = 100

  const totalW = W - padX * 2
  const totalH = H - padY * 2

  const toX = (idx) => {
    if (totalCount <= 1) return padX + totalW / 2;
    return padX + (idx / (totalCount - 1)) * totalW;
  }
  const toY = (v) => padY + totalH - ((v - minV) / range) * totalH

  const coords = valid.map(p => ({
    x: toX(p.idx),
    y: toY(p.value),
    value: p.value,
    meta: p.meta,
  }))

  let d = `M ${coords[0].x} ${coords[0].y}`
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i - 1] || coords[i]
    const p1 = coords[i]
    const p2 = coords[i + 1]
    const p3 = coords[i + 2] || coords[i + 1]

    const cp1x = p1.x + (p2.x - p0.x) / 6
    const cp1y = p1.y + (p2.y - p0.y) / 6
    const cp2x = p2.x - (p3.x - p1.x) / 6
    const cp2y = p2.y - (p3.y - p1.y) / 6
    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`
  }

  return { d, coords }
}

// 日経データを0〜100にノーマライズして体調スコアと同じ軸に乗せる
function normalizeNikkei(nikkeiPoints, condPoints) {
  const condValid = condPoints.filter(p => p.score != null).map(p => p.score)
  const nikkeiValid = nikkeiPoints.filter(p => p.price != null).map(p => p.price)
  if (nikkeiValid.length === 0 || condValid.length === 0) return nikkeiPoints.map(() => null)

  const nMin = Math.min(...nikkeiValid)
  const nMax = Math.max(...nikkeiValid)
  const nRange = nMax - nMin || 1

  const cMin = 0
  const cRange = 100

  return nikkeiPoints.map(p => {
    if (p.price == null) return null
    // 日経の値域を体調スコアの値域にマッピング
    return cMin + ((p.price - nMin) / nRange) * cRange
  })
}

export default function Chart({ points = [], nikkeiPoints = [], showNikkei = false, period }) {
  const svgRef = useRef(null)
  const [tooltip, setTooltip] = useState(null)

  const W = 340
  const H = 160
  const padX = 20
  const padY = 16

  // 体調スコアのパス
  const condData = points.map(p => ({ value: p.score, meta: p }))
  const { d: condD, coords: condCoords } = buildSmoothPath(condData, points.length, W, H, padX, padY)
  const condFillD = condD && condCoords.length > 0
    ? `${condD} L ${condCoords[condCoords.length - 1].x} ${H} L ${condCoords[0].x} ${H} Z`
    : ''

  // 日経のパス（ノーマライズして同じ軸に）
  const normalizedNikkei = showNikkei ? normalizeNikkei(nikkeiPoints, points) : []
  const nikkeiData = nikkeiPoints.map((p, i) => ({
    value: showNikkei ? normalizedNikkei[i] : null,
    meta: p,
  }))
  const { d: nikkeiD, coords: nikkeiCoords } = buildSmoothPath(
    nikkeiData,
    nikkeiPoints.length || points.length,
    W, H, padX, padY
  )

  const handleDotClick = useCallback((e, coord) => {
    if (!coord.meta?.is_down || !coord.meta?.reason) return
    const svg = svgRef.current
    const rect = svg.getBoundingClientRect()
    const scaleX = rect.width / W
    const scaleY = rect.height / H
    setTooltip({
      x: coord.x * scaleX + rect.left,
      y: coord.y * scaleY + rect.top,
      reason: coord.meta.reason,
      date: coord.meta.label,
    })
  }, [])

  const labelStep = points.length <= 7 ? 1 : points.length <= 31 ? 5 : 1

  return (
    <div style={{ position: 'relative' }}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
        onClick={() => setTooltip(null)}
      >
        <defs>
          <linearGradient id="lineGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.3" />
            <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id="nikkeiGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.0" />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* 体調グラデーション塗りつぶし */}
        {condFillD && <path d={condFillD} fill="url(#lineGrad)" />}

        {/* 日経ライン */}
        {showNikkei && nikkeiD && (
          <path
            d={nikkeiD}
            fill="none"
            stroke="#f59e0b"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeDasharray="5 3"
            opacity="0.85"
          />
        )}

        {/* 体調メイン折れ線 */}
        {condD && (
          <path
            d={condD}
            fill="none"
            stroke="var(--color-accent)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#glow)"
          />
        )}

        {/* 体調データポイント */}
        {condCoords.map((c, i) => (
          <g key={i} onClick={(e) => { e.stopPropagation(); handleDotClick(e, c) }}>
            <circle
              cx={c.x}
              cy={c.y}
              r={c.meta?.is_down ? 6 : 4}
              fill={c.meta?.is_down ? 'var(--color-down)' : getScoreColor(c.value)}
              stroke={c.meta?.is_down ? 'var(--color-bg)' : 'none'}
              strokeWidth="2"
              style={{ cursor: c.meta?.is_down && c.meta?.reason ? 'pointer' : 'default' }}
              filter={c.meta?.is_down ? 'url(#glow)' : undefined}
            />
            {c.meta?.is_down && (
              <circle cx={c.x} cy={c.y} r={10} fill="var(--color-down)" fillOpacity={0.18} />
            )}
          </g>
        ))}

        {/* 日経データポイント（小さく） */}
        {showNikkei && nikkeiCoords.map((c, i) => (
          <circle key={`n${i}`} cx={c.x} cy={c.y} r={2.5} fill="#f59e0b" opacity={0.7} />
        ))}

        {/* X軸ラベル */}
        {points.map((p, i) => {
          if (i % labelStep !== 0 && i !== points.length - 1) return null
          const x = padX + (i / (points.length - 1 || 1)) * (W - padX * 2)
          return (
            <text key={i} x={x} y={H - 2} textAnchor="middle" fontSize="9" fill="var(--color-text-muted)">
              {p.label}
            </text>
          )
        })}

        {/* データなし */}
        {condCoords.length === 0 && (
          <text x={W / 2} y={H / 2} textAnchor="middle" fontSize="12" fill="var(--color-text-muted)">
            データがありません
          </text>
        )}

        {/* 凡例 */}
        {showNikkei && (
          <g>
            <rect x={W - 80} y={4} width={8} height={3} fill="#f59e0b" rx="1" />
            <text x={W - 68} y={8} fontSize="8" fill="#f59e0b">日経平均</text>
            <rect x={W - 80} y={12} width={8} height={3} fill="var(--color-accent)" rx="1" />
            <text x={W - 68} y={17} fontSize="8" fill="var(--color-accent)">調子</text>
          </g>
        )}
      </svg>

      {tooltip && (
        <div
          className="chart-tooltip"
          style={{
            position: 'fixed',
            left: Math.min(tooltip.x, window.innerWidth - 220),
            top: tooltip.y - 80,
          }}
        >
          <div style={{ fontWeight: 700, color: 'var(--color-down)', marginBottom: 4 }}>
            {tooltip.date} — 不調
          </div>
          <div>{tooltip.reason}</div>
        </div>
      )}
    </div>
  )
}
