import React, { useState } from 'react'

export default function BottomNav({ page, onChangePage }) {
  const [drawerOpen, setDrawerOpen] = useState(false)

  const toggleDrawer = () => setDrawerOpen(d => !d)
  const closeDrawer = () => setDrawerOpen(false)

  return (
    <>
      {/* ドロワー背景 */}
      {drawerOpen && (
        <div className="drawer-backdrop" onClick={closeDrawer} />
      )}

      {/* スライドアップドロワー */}
      <div className={`drawer ${drawerOpen ? 'open' : ''}`}>
        <div className="drawer-handle" onClick={closeDrawer} />
        <div className="drawer-title">割れちゃうと</div>
        <div className="drawer-subtitle">体調 × 日経平均 相関実験</div>

        <div className="drawer-links">
          <button className="drawer-link" onClick={() => { onChangePage('chart'); closeDrawer() }}>
            <span>📈</span><span>チャートを見る</span>
          </button>
          <button className="drawer-link" onClick={() => { onChangePage('input'); closeDrawer() }}>
            <span>✏️</span><span>今日の体調を記録</span>
          </button>
          <button className="drawer-link" onClick={() => { onChangePage('settings'); closeDrawer() }}>
            <span>⚙️</span><span>設定・データ管理</span>
          </button>
        </div>

        <div className="drawer-concept">
          <div className="concept-title">コンセプト</div>
          <div className="concept-text">
            人間という関数を通すことで、様々な社会的要素が「体調」に変換される。
            その体調と日経平均株価の相関を検証する実験。
          </div>
        </div>
      </div>

      {/* ボトムナビ */}
      <nav className="bottom-nav">
        {/* ハンバーガーFAB（左端） */}
        <button
          className={`nav-fab ${drawerOpen ? 'fab-open' : ''}`}
          id="nav-menu-btn"
          aria-label="メニュー"
          onClick={toggleDrawer}
        >
          <span className={`hamburger-line ${drawerOpen ? 'line-1-open' : ''}`} />
          <span className={`hamburger-line ${drawerOpen ? 'line-2-open' : ''}`} />
          <span className={`hamburger-line ${drawerOpen ? 'line-3-open' : ''}`} />
        </button>

        {/* チャートボタン */}
        <button
          id="nav-chart-btn"
          className={`nav-btn ${page === 'chart' ? 'active' : ''}`}
          onClick={() => { onChangePage('chart'); closeDrawer() }}
        >
          <span className="nav-btn-icon">📈</span>
          <span>チャート</span>
          {page === 'chart' && <span className="nav-active-dot" />}
        </button>

        {/* 入力ボタン */}
        <button
          id="nav-input-btn"
          className={`nav-btn ${page === 'input' ? 'active' : ''}`}
          onClick={() => { onChangePage('input'); closeDrawer() }}
        >
          <span className="nav-btn-icon">✏️</span>
          <span>入力</span>
          {page === 'input' && <span className="nav-active-dot" />}
        </button>

        {/* 設定ボタン */}
        <button
          id="nav-settings-btn"
          className={`nav-btn ${page === 'settings' ? 'active' : ''}`}
          onClick={() => { onChangePage('settings'); closeDrawer() }}
        >
          <span className="nav-btn-icon">⚙️</span>
          <span>設定</span>
          {page === 'settings' && <span className="nav-active-dot" />}
        </button>
      </nav>
    </>
  )
}
