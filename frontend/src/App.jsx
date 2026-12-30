import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api } from './api.js'
import Rail, { MobileNav } from './components/Rail.jsx'
import TopBar from './components/TopBar.jsx'
import Ticker from './components/Ticker.jsx'
import StatCards from './components/StatCards.jsx'
import TopicMomentum from './components/TopicMomentum.jsx'
import CategoryMix from './components/CategoryMix.jsx'
import HeroStory from './components/HeroStory.jsx'
import ArticleCard from './components/ArticleCard.jsx'
import ArticleModal from './components/ArticleModal.jsx'
import FilterBar from './components/FilterBar.jsx'
import InterestPicker from './components/InterestPicker.jsx'
import ChatDock from './components/ChatDock.jsx'
import TrendingView from './components/TrendingView.jsx'
import { IconPulse, IconArrowUp } from './components/Icons.jsx'
import { ThemeContext, readTheme, applyTheme } from './lib/theme.js'

const read = (k, fallback) => {
  try { return JSON.parse(localStorage.getItem(k)) ?? fallback } catch { return fallback }
}

export default function App() {
  const [view, setView] = useState('overview')
  const [stats, setStats] = useState(null)
  const [trending, setTrending] = useState(null)
  const [breaking, setBreaking] = useState([])
  const [articles, setArticles] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('All')
  const [source, setSource] = useState('All')
  const [sort, setSort] = useState('personalized')
  const [interests, setInterests] = useState(() => read('pulse.interests', []))
  const [saved, setSaved] = useState(() => read('pulse.saved', []))
  const [savedItems, setSavedItems] = useState([])
  const [selected, setSelected] = useState(null)
  const [chatOpen, setChatOpen] = useState(false)
  const [seed, setSeed] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const [toast, setToast] = useState('')
  const [theme, setTheme] = useState(() => readTheme())
  const firstLoad = useRef(true)

  useEffect(() => { applyTheme(theme) }, [theme])
  useEffect(() => { localStorage.setItem('pulse.interests', JSON.stringify(interests)) }, [interests])
  useEffect(() => { localStorage.setItem('pulse.saved', JSON.stringify(saved)) }, [saved])

  const loadShell = useCallback(async () => {
    const [s, t, b] = await Promise.all([api.stats(), api.trending(7), api.breaking()])
    setStats(s)
    setTrending(t)
    setBreaking(b.articles || [])
  }, [])

  const loadFeed = useCallback(async () => {
    // "For you" only means something once interests are picked; otherwise show the newest
    const effectiveSort = sort === 'personalized' && !interests.length ? 'latest' : sort
    const res = await api.articles({
      category, source, q, sort: effectiveSort, limit: 60, interests: interests.join(',')
    })
    setArticles(res.articles || [])
    setTotal(res.total || 0)
  }, [category, source, q, sort, interests])

  useEffect(() => {
    loadShell().catch(() => setToast('Backend not reachable on :8000'))
      .finally(() => setTimeout(() => setLoading(false), 150))
  }, [loadShell])

  useEffect(() => {
    const t = setTimeout(() => { loadFeed().catch(() => {}) }, firstLoad.current ? 0 : 220)
    firstLoad.current = false
    return () => clearTimeout(t)
  }, [loadFeed])

  // deep links for demo/screenshots: #chat opens the assistant, #brief opens the top story
  useEffect(() => {
    const h = window.location.hash
    if (h === '#chat') {
      setSeed('What should a CS student watch this week?')
      setChatOpen(true)
    }
    if (h === '#feed') setView('feed')
    if (h === '#trending') setView('trending')
  }, [])

  useEffect(() => {
    if (window.location.hash === '#brief' && breaking.length) setSelected(breaking[0])
  }, [breaking])

  useEffect(() => {
    if (view !== 'saved' || !saved.length) { setSavedItems([]); return }
    Promise.all(saved.map((id) => api.article(id).catch(() => null)))
      .then((rows) => setSavedItems(rows.filter(Boolean)))
  }, [view, saved])

  const toggleSave = (id) => setSaved((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const toggleInterest = (t) => setInterests((s) => (s.includes(t) ? s.filter((x) => x !== t) : [...s, t]))
  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))

  const onRefresh = async () => {
    setRefreshing(true)
    try {
      const r = await api.refresh()
      await Promise.all([loadShell(), loadFeed()])
      setToast(r.note || 'Feed refreshed')
    } catch {
      setToast('Refresh failed — check the backend')
    } finally {
      setRefreshing(false)
      setTimeout(() => setToast(''), 4200)
    }
  }

  const onAsk = (a) => {
    setSeed(`What does this story mean: "${a.title}"?`)
    setChatOpen(true)
  }

  const topicNames = useMemo(() => (trending?.topics || []).map((t) => t.topic), [trending])
  const todayCount = stats?.articles_24h ?? 0

  const grid = (items) => (
    <div className="grid">
      {items.map((a, i) => (
        <ArticleCard
          key={a.id}
          a={a}
          feature={i === 0}
          onOpen={setSelected}
          onAsk={onAsk}
          saved={saved.includes(a.id)}
          onToggleSave={toggleSave}
        />
      ))}
    </div>
  )

  return (
    <ThemeContext.Provider value={theme}>
      <div className="app">
        <Rail view={view} setView={setView} savedCount={saved.length} />
        <div className="shell">
          <TopBar
            q={q} setQ={setQ} onRefresh={onRefresh} refreshing={refreshing}
            engine={stats?.engine} updated={stats?.updated} sourceCount={stats?.sources}
            theme={theme} onToggleTheme={toggleTheme}
          />
          <main className="content">
            <Ticker articles={breaking.slice(0, 6)} />

            {view === 'overview' && (
              <>
                <StatCards stats={stats} todayCount={todayCount} />
                <div className="chart-row">
                  <div className="panel"><TopicMomentum trending={trending} /></div>
                  <div className="panel"><CategoryMix trending={trending} total={stats?.articles} /></div>
                </div>

                <div className="section-head">
                  <h2>Today's brief</h2>
                  <span className="sub">one story that matters, three points, thirty seconds</span>
                </div>
                <HeroStory lead={breaking[0]} others={breaking.slice(1)} onOpen={setSelected} onAsk={onAsk} />

                <div className="section-head">
                  <h2>Personalised feed</h2>
                  <span className="sub">{interests.length ? `ranked for ${interests.join(', ')}` : 'add interests to re-rank'}</span>
                  <div className="right">
                    <button className="btn small" onClick={() => setView('feed')}>Open full feed →</button>
                  </div>
                </div>
                <InterestPicker
                  topics={topicNames}
                  interests={interests}
                  toggle={toggleInterest}
                  clear={() => setInterests([])}
                />
                {loading && !articles.length
                  ? <div className="grid">{[0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 320 }} />)}</div>
                  : grid(articles.slice(0, 6))}
              </>
            )}

            {view === 'feed' && (
              <>
                <div className="section-head" style={{ marginTop: 4 }}>
                  <h2>Feed</h2>
                  <span className="sub">every story PULSE has ingested, filtered and ranked</span>
                </div>
                <InterestPicker topics={topicNames} interests={interests} toggle={toggleInterest} clear={() => setInterests([])} />
                <FilterBar
                  categories={stats?.categories || []}
                  category={category} setCategory={setCategory}
                  source={source} setSource={setSource}
                  sources={stats?.source_list || []}
                  sort={sort} setSort={setSort}
                  count={total}
                />
                {articles.length ? grid(articles) : (
                  <div className="empty">No stories match “{q}”{category !== 'All' ? ` in ${category}` : ''}. Try a broader search.</div>
                )}
              </>
            )}

            {view === 'trending' && (
              <>
                <div className="section-head" style={{ marginTop: 4 }}>
                  <h2>Trending</h2>
                  <span className="sub">what the technology world is actually talking about</span>
                </div>
                <TrendingView
                  trending={trending}
                  onPickTopic={(t) => { setQ(t); setView('feed') }}
                />
              </>
            )}

            {view === 'saved' && (
              <>
                <div className="section-head" style={{ marginTop: 4 }}>
                  <h2>Saved briefs</h2>
                  <span className="sub">{saved.length} kept for later</span>
                </div>
                {savedItems.length ? grid(savedItems) : (
                  <div className="empty">Nothing saved yet. Tap “Save” on any story to keep its brief here.</div>
                )}
              </>
            )}

            <footer className="site-foot">
              <span className="f-brand">
                <span className="brand-mark" aria-hidden="true"><IconPulse /></span>
                PULSE AI
              </span>
              <span className="sep-dot" />
              <span>Real-time technology intelligence</span>
              <div className="right">
                <span className="mono">
                  {stats ? `${stats.sources} sources · ${stats.articles} stories` : 'loading sources'}
                </span>
                <button className="to-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                  Back to top <IconArrowUp style={{ width: 12, height: 12 }} />
                </button>
              </div>
            </footer>
          </main>
        </div>

        <MobileNav view={view} setView={setView} savedCount={saved.length} />

        {selected ? (
          <ArticleModal
            article={selected}
            onClose={() => setSelected(null)}
            onAsk={(a) => { setSelected(null); onAsk(a) }}
            saved={saved.includes(selected.id)}
            onToggleSave={toggleSave}
          />
        ) : null}

        <ChatDock open={chatOpen} setOpen={setChatOpen} seedQuestion={seed} clearSeed={() => setSeed(null)} />
        {toast ? <div className="toast">{toast}</div> : null}
      </div>
    </ThemeContext.Provider>
  )
}
