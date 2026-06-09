import React, { useState } from 'react'
import ChartPage from './pages/ChartPage'
import InputPage from './pages/InputPage'
import SettingsPage from './pages/SettingsPage'
import BottomNav from './components/BottomNav'

export default function App() {
  const [page, setPage] = useState('chart')
  const [toast, setToast] = useState(null)

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  return (
    <div className="app">
      {page === 'chart' && <ChartPage />}
      {page === 'input' && <InputPage onToast={showToast} />}
      {page === 'settings' && <SettingsPage onToast={showToast} />}

      <BottomNav page={page} onChangePage={setPage} />

      {toast && (
        <div className="toast" role="alert">
          {toast}
        </div>
      )}
    </div>
  )
}
