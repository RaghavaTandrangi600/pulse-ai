const BASE = import.meta.env.VITE_API_BASE || ''

async function get(path, params) {
  const url = new URL(BASE + path, window.location.origin)
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'All') url.searchParams.set(k, v)
  })
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${path} failed (${res.status})`)
  return res.json()
}

async function post(path, body) {
  const res = await fetch(BASE + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {})
  })
  if (!res.ok) throw new Error(`${path} failed (${res.status})`)
  return res.json()
}

export const api = {
  stats: () => get('/api/stats'),
  trending: (days = 7) => get('/api/trending', { days }),
  breaking: () => get('/api/breaking'),
  articles: (p) => get('/api/articles', p),
  article: (id) => get(`/api/articles/${id}`),
  chat: (message) => post('/api/chat', { message }),
  refresh: () => post('/api/refresh')
}
