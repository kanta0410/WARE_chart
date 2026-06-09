import React from 'react'

export default function BadDayList({ badDays, loading }) {
  if (loading) {
    return (
      <div className="loading-spinner">
        <div className="spinner" />
      </div>
    )
  }

  if (!badDays || badDays.length === 0) {
    return (
      <div className="bad-days-empty">
        この期間に不調な日はありませんでした 🎉
      </div>
    )
  }

  return (
    <div>
      {badDays.map((day, i) => (
        <div key={i} className="bad-day-card">
          <div>
            <div className="bad-day-date">{day.date}</div>
            <div className="bad-day-score">{Math.round(day.score)}点</div>
          </div>
          <div className="bad-day-reason">{day.reason}</div>
        </div>
      ))}
    </div>
  )
}
