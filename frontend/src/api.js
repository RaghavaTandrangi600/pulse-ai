import { askModel } from './lib/aiChat.js'

const BASE = import.meta.env.VITE_API_BASE || ''

// The GitHub Pages build has no server, so it reads frozen JSON from public/data
// and does the filtering, sorting and chat in the browser.
const STATIC = import.meta.env.VITE_STATIC === '1'
const DATA = `${import.meta.env.BASE_URL}data/`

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
  if (!res.ok) {
    let detail = ''
    try {
      const data = await res.json()
      detail = data.detail || data.error || ''
    } catch (e) {
      detail = ''
    }
    throw new Error(detail || `${path} failed (${res.status})`)
  }
  return res.json()
}

/* ---------- the model the assistant talks to ---------- */

// No key is committed to this repo. A private build can pass one in as
// VITE_GEMINI_KEY; otherwise the key is supplied once per browser with
// ?gkey=... - it is kept in localStorage and stripped from the address bar.
// Without a key the assistant still answers, through a free anonymous model,
// which is rate limited and says so when it is.
const GEMINI_MODEL = import.meta.env.VITE_GEMINI_MODEL || 'gemini-2.5-flash'
const KEY_STORAGE = 'pulse-ai.gemini-key'

function geminiKey() {
  let key = ''
  try {
    const url = new URL(window.location.href)
    const fromLink = (url.searchParams.get('gkey') || '').trim()
    if (fromLink) {
      window.localStorage.setItem(KEY_STORAGE, fromLink)
      url.searchParams.delete('gkey')
      window.history.replaceState({}, '', url.pathname + url.search + url.hash)
      key = fromLink
    }
    if (!key) key = window.localStorage.getItem(KEY_STORAGE) || ''
  } catch (e) {
    key = ''
  }
  return (key || import.meta.env.VITE_GEMINI_KEY || '').trim()
}

/* ---------- static mode ---------- */

let corpusPromise = null
const corpus = () => {
  if (!corpusPromise) corpusPromise = fetch(`${DATA}articles.json`).then((r) => r.json())
  return corpusPromise
}
const jsonFile = (name) => fetch(`${DATA}${name}`).then((r) => r.json())

const STOP = new Set(
  ('what which who whom whose when where why how should could would will does did doing done have has had the and for ' +
    'with from about into over under than then that this these those they them their there here you your our its is are ' +
    'was were be been being not now just also very much many more most some any all can may might must tell give show me ' +
    'my week today latest news update updates happening happened going on in at to of a an or but if so such as by')
    .split(/\s+/)
)

function matches(a, q) {
  const needle = (q || '').toLowerCase().trim()
  if (!needle) return true
  const hay = [a.title, a.description || '', (a.body || '').slice(0, 2500), a.source, a.category, (a.topics || []).join(' ')]
    .join(' ')
    .toLowerCase()
  return needle.split(/\s+/).filter(Boolean).every((t) => hay.includes(t))
}

function strip(a) {
  const { body, word_count, ...rest } = a
  return rest
}

async function staticArticles(p = {}) {
  let items = await corpus()
  if (p.category && p.category !== 'All') items = items.filter((a) => a.category === p.category)
  if (p.source && p.source !== 'All') items = items.filter((a) => a.source === p.source)
  if (p.topic) items = items.filter((a) => (a.topics || []).includes(p.topic))
  if (p.q) items = items.filter((a) => matches(a, p.q))
  if (p.sort === 'importance') items = [...items].sort((a, b) => b.importance - a.importance)
  else if (p.sort === 'personalized') {
    const prefs = new Set((p.interests || '').split(',').filter(Boolean))
    const score = (a) =>
      a.importance * 0.55 +
      (45 * ((a.topics || []).some((t) => prefs.has(t)) ? 1 : 0)) +
      (20 * (prefs.has(a.category) ? 1 : 0))
    items = [...items].sort((a, b) => score(b) - score(a))
  } else items = [...items].sort((a, b) => (a.published < b.published ? 1 : -1))
  const total = items.length
  const limit = Math.min(p.limit || 60, 200)
  return { count: Math.min(limit, total), total, articles: items.slice(0, limit).map(strip) }
}

function words(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w))
}

// The static build has no server, so it asks the model straight from the
// browser. The question is sent as asked; feed articles are only context.
async function staticChat(message, history = []) {
  const items = await corpus()
  const terms = [...new Set(words(message))]
  const scored = items
    .map((a) => {
      const title = (a.title || '').toLowerCase()
      const desc = (a.description || '').toLowerCase()
      const body = (a.body || '').toLowerCase()
      let score = 0
      terms.forEach((t) => {
        if (title.includes(t)) score += 6
        if ((a.topics || []).join(' ').toLowerCase().includes(t)) score += 3
        if (desc.includes(t)) score += 2
        if (body.includes(t)) score += 1
      })
      return { a, score }
    })
    .filter((x) => x.score > 0)
    .sort((x, y) => y.score - x.score)

  const picked = scored.slice(0, 4).map((x) => x.a)
  const key = geminiKey()
  let answer
  let engine
  try {
    ;({ answer, engine } = await askModel({ question: message, history, articles: picked, key, model: GEMINI_MODEL }))
  } catch (e) {
    if (!key && ['rate_limited', 'upstream', 'network'].includes(e.code)) {
      const page = `${window.location.origin}${window.location.pathname}`
      throw new Error(`${e.message} Connect a free Gemini key once to remove the limit: open ${page}?gkey=YOUR_KEY`)
    }
    throw e
  }
  // Only the stories the answer actually cites are sources; a retrieval that
  // turned out to be irrelevant is not dressed up as one.
  const sources = picked
    .map((a, i) => ({ a, mark: `[${i + 1}]` }))
    .filter(({ mark }) => answer.includes(mark))
    .map(({ a }) => ({ id: a.id, title: a.title, url: a.url, source: a.source }))
  return { answer, sources, engine }
}

/* ---------- public surface ---------- */

export const api = STATIC
  ? {
      stats: () => jsonFile('stats.json'),
      trending: () => jsonFile('trending.json'),
      breaking: () => jsonFile('breaking.json'),
      articles: (p) => staticArticles(p),
      article: async (id) => {
        const items = await corpus()
        const found = items.find((a) => a.id === id)
        if (!found) throw new Error('article not found')
        return found
      },
      chat: (message, history) => staticChat(message, history),
      refresh: async () => ({
        note: 'Static demo build — the live RSS refresh needs the API server, which runs locally with uvicorn.'
      })
    }
  : {
      stats: () => get('/api/stats'),
      trending: (days = 7) => get('/api/trending', { days }),
      breaking: () => get('/api/breaking'),
      articles: (p) => get('/api/articles', p),
      article: (id) => get(`/api/articles/${id}`),
      chat: (message, history) => post('/api/chat', { message, history: history || [] }),
      refresh: () => post('/api/refresh')
    }
