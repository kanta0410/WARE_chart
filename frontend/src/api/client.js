const BASE = '/api'

export async function postRecord(action, reason = null) {
  const res = await fetch(`${BASE}/records/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, reason }),
  })
  if (!res.ok) throw new Error('記録の保存に失敗しました')
  return res.json()
}

export async function getChartData(period = 'week', offset = 0) {
  const res = await fetch(`${BASE}/chart/?period=${period}&offset=${offset}`)
  if (!res.ok) throw new Error('チャートデータの取得に失敗しました')
  return res.json()
}

export async function getBadDays(period = 'week', offset = 0) {
  const res = await fetch(`${BASE}/chart/bad-days?period=${period}&offset=${offset}`)
  if (!res.ok) throw new Error('不調日の取得に失敗しました')
  return res.json()
}

export async function getNikkeiData(period = 'week', offset = 0) {
  const res = await fetch(`${BASE}/nikkei/?period=${period}&offset=${offset}`)
  if (!res.ok) throw new Error('日経データの取得に失敗しました')
  return res.json()
}

export async function fetchNikkeiNow() {
  const res = await fetch(`${BASE}/nikkei/fetch`, { method: 'POST' })
  if (!res.ok) throw new Error('日経取得に失敗しました')
  return res.json()
}

export async function seedInsert() {
  const res = await fetch(`${BASE}/seed/`, { method: 'POST' })
  if (!res.ok) throw new Error('シードデータの投入に失敗しました')
  return res.json()
}

export async function seedReset() {
  const res = await fetch(`${BASE}/seed/`, { method: 'DELETE' })
  if (!res.ok) throw new Error('データのリセットに失敗しました')
  return res.json()
}

export async function getLatestScore() {
  try {
    const data = await getChartData('week', 0)
    const valid = (data?.points || []).filter(p => p.score != null)
    return valid.length > 0 ? Math.round(valid[valid.length - 1].score) : 50
  } catch {
    return 50
  }
}
