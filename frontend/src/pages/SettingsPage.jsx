import React, { useState } from 'react'
import { seedInsert, seedReset } from '../api/client'

export default function SettingsPage({ onToast }) {
  const [seeding, setSeeding] = useState(false)
  const [mode, setMode] = useState(
    localStorage.getItem('ware_mode') || 'personal'
  )

  const handleMode = (m) => {
    setMode(m)
    localStorage.setItem('ware_mode', m)
    onToast(`モードを「${m === 'personal' ? '個人' : '研究'}」に変更しました`)
  }

  const handleSeed = async () => {
    setSeeding(true)
    try {
      const res = await seedInsert()
      if (res.status === 'skipped') {
        onToast(res.message)
      } else {
        onToast(`✓ ダミーデータ投入完了（体調${res.condition_records}件・日経${res.nikkei_records}件）`)
      }
    } catch (e) {
      onToast(e.message || 'データ投入に失敗しました')
    } finally {
      setSeeding(false)
    }
  }

  const handleReset = async () => {
    if (!window.confirm('全データを削除しますか？')) return
    setSeeding(true)
    try {
      const res = await seedReset()
      onToast(`リセット完了（体調${res.deleted_condition}件・日経${res.deleted_nikkei}件を削除）`)
    } catch (e) {
      onToast(e.message || 'リセットに失敗しました')
    } finally {
      setSeeding(false)
    }
  }

  return (
    <div className="settings-page page">
      <div className="settings-header">
        <h1>設定</h1>
      </div>

      {/* モード変更 */}
      <div className="settings-section">
        <div className="settings-section-title">モード変更</div>
        <div className="settings-mode-btns">
          <button
            id="mode-personal-btn"
            className={`settings-mode-btn ${mode === 'personal' ? 'active' : ''}`}
            onClick={() => handleMode('personal')}
          >
            <span className="mode-icon">🧑</span>
            <span className="mode-label">個人モード</span>
            <span className="mode-desc">日々の体調を記録する</span>
          </button>
          <button
            id="mode-research-btn"
            className={`settings-mode-btn ${mode === 'research' ? 'active' : ''}`}
            onClick={() => handleMode('research')}
          >
            <span className="mode-icon">🔬</span>
            <span className="mode-label">研究モード</span>
            <span className="mode-desc">株価との相関を分析する</span>
          </button>
        </div>
      </div>

      {/* スコアアルゴリズム説明 */}
      <div className="settings-section">
        <div className="settings-section-title">スコアアルゴリズム</div>
        <div className="algo-card">
          <div className="algo-desc">現在のスコアに応じてプラス幅・マイナス幅が変わります。<br/>50点（中央）に向かって回帰する設計です。</div>
          <table className="algo-table">
            <thead>
              <tr><th>スコア帯</th><th>⬆ 上がる</th><th>⬇ 下がる</th></tr>
            </thead>
            <tbody>
              <tr><td>100〜90</td><td className="up">+3</td><td className="down">-20</td></tr>
              <tr><td>90〜80</td><td className="up">+5</td><td className="down">-15</td></tr>
              <tr><td>80〜70</td><td className="up">+7</td><td className="down">-7</td></tr>
              <tr><td>70〜60</td><td className="up">+15</td><td className="down">-5</td></tr>
              <tr><td>60〜50</td><td className="up">+20</td><td className="down">-3</td></tr>
              <tr className="mid-row"><td colSpan="3">← 50点（中央）→</td></tr>
              <tr><td>50〜40</td><td className="up">+20</td><td className="down">-3</td></tr>
              <tr><td>40〜30</td><td className="up">+15</td><td className="down">-5</td></tr>
              <tr><td>30〜20</td><td className="up">+7</td><td className="down">-7</td></tr>
              <tr><td>20〜10</td><td className="up">+5</td><td className="down">-15</td></tr>
              <tr><td>10〜0</td><td className="up">+3</td><td className="down">-20</td></tr>
            </tbody>
          </table>
          <div className="algo-file">
            実装箇所: <code>backend/routers/records.py</code> の <code>calc_new_score()</code>
          </div>
        </div>
      </div>

      {/* データ管理 */}
      <div className="settings-section">
        <div className="settings-section-title">データ管理</div>
        <button
          id="seed-insert-btn"
          className="settings-action-btn seed"
          onClick={handleSeed}
          disabled={seeding}
        >
          {seeding ? '処理中...' : '📊 ダミーデータを投入（3ヶ月分）'}
        </button>
        <button
          id="seed-reset-btn"
          className="settings-action-btn danger"
          onClick={handleReset}
          disabled={seeding}
        >
          🗑 全データをリセット
        </button>
      </div>

      {/* バージョン情報 */}
      <div className="settings-section">
        <div className="settings-section-title">アプリ情報</div>
        <div className="settings-info-card">
          <div className="info-row"><span>アプリ名</span><span>ワレチャート</span></div>
          <div className="info-row"><span>バージョン</span><span>1.0.0</span></div>
          <div className="info-row"><span>技術スタック</span><span>React + FastAPI + Docker</span></div>
          <div className="info-row"><span>株価データ</span><span>Yahoo Finance (yfinance)</span></div>
        </div>
      </div>
    </div>
  )
}
