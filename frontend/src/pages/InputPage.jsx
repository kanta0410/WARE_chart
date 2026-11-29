import React, { useState, useEffect } from 'react'
import { postRecord, getChartData } from '../api/client'

export default function InputPage({ onToast }) {
  const [currentScore, setCurrentScore] = useState(50)
  const [selected, setSelected] = useState(null)  // 'up' | 'stay' | 'down'
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)

  // 最新スコアを取得
  useEffect(() => {
    getChartData('week').then(data => {
      const valid = (data?.points || []).filter(p => p.score != null)
      if (valid.length > 0) {
        setCurrentScore(Math.round(valid[valid.length - 1].score))
      }
    }).catch(() => {})
  }, [])

  const handleSelect = (action) => {
    setSelected(action)
    if (action !== 'down') setReason('')
  }

  const handleSubmit = async () => {
    if (!selected) return
    setLoading(true)
    try {
      const rec = await postRecord(selected, reason || null)
      setCurrentScore(Math.round(rec.score))
      setSelected(null)
      setReason('')
      onToast('記録しました ✓')
    } catch (e) {
      onToast(e.message || '保存に失敗しました')
    } finally {
      setLoading(false)
    }
  }

  const scoreColor =
    currentScore >= 70 ? 'var(--color-up)'
    : currentScore >= 40 ? 'var(--color-accent2)'
    : 'var(--color-down)'

  return (
    <div className="input-page page">
      {/* ヘッダー */}
      <div className="input-header">
        <h1>今日の調子は？</h1>
        <p>正直に記録しよう</p>
      </div>

      {/* 現在スコア */}
      <div className="score-display">
        <div className="score-label">現在のスコア</div>
        <div
          className="score-value"
          style={{
            background: 'transparent',
            WebkitBackgroundClip: 'unset',
            WebkitTextFillColor: 'white',
            backgroundClip: 'unset',
            color: 'white'
          }}
        >
          {currentScore}
        </div>
        <div className="score-sublabel">/ 100</div>
      </div>

      {/* 体調選択ボタン */}
      <div className="condition-btns">
        <button
          id="cond-up-btn"
          className={`condition-btn up ${selected === 'up' ? 'selected' : ''}`}
          onClick={() => handleSelect('up')}
          style={selected === 'up' ? { background: 'rgba(52,211,153,0.12)', borderColor: 'var(--color-up)' } : {}}
        >
          <span className="cond-icon">↑</span>
          <div className="cond-text">
            <span className="cond-label">上がる</span>
            <span className="cond-sub">調子が良い！</span>
          </div>
          {selected === 'up' && (
            <span style={{ marginLeft: 'auto', color: 'var(--color-up)', fontSize: 18 }}>✓</span>
          )}
        </button>

        <button
          id="cond-stay-btn"
          className={`condition-btn stay ${selected === 'stay' ? 'selected' : ''}`}
          onClick={() => handleSelect('stay')}
          style={selected === 'stay' ? { background: 'rgba(148,163,184,0.12)', borderColor: 'var(--color-stay)' } : {}}
        >
          <span className="cond-icon">→</span>
          <div className="cond-text">
            <span className="cond-label">横ばい</span>
            <span className="cond-sub">まあまあかな</span>
          </div>
          {selected === 'stay' && (
            <span style={{ marginLeft: 'auto', color: 'var(--color-stay)', fontSize: 18 }}>✓</span>
          )}
        </button>

        <button
          id="cond-down-btn"
          className={`condition-btn down ${selected === 'down' ? 'selected' : ''}`}
          onClick={() => handleSelect('down')}
          style={selected === 'down' ? { background: 'rgba(248,113,113,0.12)', borderColor: 'var(--color-down)' } : {}}
        >
          <span className="cond-icon">↓</span>
          <div className="cond-text">
            <span className="cond-label">下がる</span>
            <span className="cond-sub">ちょっとしんどい</span>
          </div>
          {selected === 'down' && (
            <span style={{ marginLeft: 'auto', color: 'var(--color-down)', fontSize: 18 }}>✓</span>
          )}
        </button>
      </div>

      {/* 理由入力（downの時だけ表示） */}
      {selected === 'down' && (
        <div className="reason-area">
          <div className="reason-label">
            <span>💬</span>
            <span>なぜ？（理由を教えてください）</span>
          </div>
          <textarea
            id="reason-textarea"
            className="reason-textarea"
            placeholder="例：睡眠が足りなかった、仕事でミスをした..."
            value={reason}
            onChange={e => setReason(e.target.value)}
            rows={3}
          />
        </div>
      )}

      {/* 完了ボタン */}
      <button
        id="submit-btn"
        className="submit-btn"
        onClick={handleSubmit}
        disabled={!selected || loading}
      >
        {loading ? '保存中...' : '完了'}
      </button>
    </div>
  )
}
