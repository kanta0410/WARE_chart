const BASE = '/api'

let tokenPromise

function loadToken() {
  if (!tokenPromise) {
    tokenPromise = fetch('/config.json', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : { token: '' }))
      .then((data) => (data && data.token) || import.meta.env.VITE_API_TOKEN || '')
      .catch(() => import.meta.env.VITE_API_TOKEN || '')
  }
  return tokenPromise
}

async function writeHeaders(extra = {}) {
  const headers = { ...extra }
  const token = await loadToken()
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }
  return headers
}

async function parseWriteResponse(res, fallback) {
  if (res.ok) return res.json()
  if (res.status === 401 || res.status === 503) {
    throw new Error('書き込みが拒否されました。APIトークンの設定を確認してください')
  }
  throw new Error(fallback)
}

export async function postRecord(action, reason = null) {
  const res = await fetch(`${BASE}/records/`, {
    method: 'POST',
    headers: await writeHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ action, reason }),
  })
  return parseWriteResponse(res, '記録の保存に失敗しました')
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
  const res = await fetch(`${BASE}/nikkei/fetch`, {
    method: 'POST',
    headers: await writeHeaders(),
  })
  return parseWriteResponse(res, '日経取得に失敗しました')
}

export async function seedInsert() {
  const res = await fetch(`${BASE}/seed/`, {
    method: 'POST',
    headers: await writeHeaders(),
  })
  return parseWriteResponse(res, 'シードデータの投入に失敗しました')
}

export async function seedReset() {
  const res = await fetch(`${BASE}/seed/`, {
    method: 'DELETE',
    headers: await writeHeaders(),
  })
  return parseWriteResponse(res, 'データのリセットに失敗しました')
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
