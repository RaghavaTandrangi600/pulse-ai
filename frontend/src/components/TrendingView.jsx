import { SERIES_COLORS } from '../lib/palette.js'
import { styleFor } from '../lib/format.js'
import TopicMomentum from './TopicMomentum.jsx'
import { IconTrend } from './Icons.jsx'

export default function TrendingView({ trending, onPickTopic }) {
  if (!trending) return <div className="skeleton" style={{ height: 420 }} />
  const max = Math.max(...trending.topics.map((t) => Math.max(...t.series, 1)))
  const hot = trending.topics[0]
  return (
    <>
      <div className="panel" style={{ marginBottom: 14 }}>
        <TopicMomentum trending={trending} height={320} />
      </div>
      <div className="chart-row" style={{ marginTop: 0 }}>
        <div className="panel" style={{ paddingBottom: 16 }}>
          <div className="panel-head">
            <h3>Topic leaderboard</h3>
            <span className="hint">24h volume vs the day before · click a row to filter the feed</span>
          </div>
          <table className="topic-table">
            <thead>
              <tr>
                <th>Topic</th><th>7-day shape</th><th>24h</th><th>prev</th><th>change</th><th>total</th>
              </tr>
            </thead>
            <tbody>
              {trending.topics.map((t, i) => (
                <tr key={t.topic} onClick={() => onPickTopic(t.topic)} style={{ cursor: 'pointer' }}>
                  <td className="name">
                    <span style={{ display: 'inline-block', width: 7, height: 7, borderRadius: 2, background: SERIES_COLORS[i % SERIES_COLORS.length], marginRight: 8 }} />
                    {t.topic}
                  </td>
                  <td>
                    <div className="spark">
                      {t.series.map((v, j) => (
                        <i key={j} style={{ height: `${Math.max(8, (v / max) * 100)}%` }} />
                      ))}
                    </div>
                  </td>
                  <td style={{ fontWeight: 700 }}>{t.last24h}</td>
                  <td style={{ color: 'var(--dim)' }}>{t.prev24h}</td>
                  <td>
                    <span className={`delta ${t.delta === null ? 'flat' : t.delta >= 0 ? 'up' : 'down'}`}>
                      {t.delta === null ? 'new' : `${t.delta > 0 ? '+' : ''}${t.delta}%`}
                    </span>
                  </td>
                  <td style={{ color: 'var(--muted)' }}>{t.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="panel" style={{ paddingBottom: 16 }}>
          <div className="panel-head">
            <h3>Signal check</h3>
            <span className="hint">tone across the last 80 stories</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
            {trending.sentiment.map((s) => {
              const total = trending.sentiment.reduce((a, b) => a + b.count, 0) || 1
              const color = { Positive: '#34d399', Negative: '#fb7185', Mixed: '#fbbf24', Neutral: '#8b97ae' }[s.label] || '#8b97ae'
              return (
                <div key={s.label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                    <span style={{ color: 'var(--muted)' }}>{s.label}</span>
                    <span style={{ color: 'var(--text)', fontWeight: 600 }}>{Math.round((s.count / total) * 100)}%</span>
                  </div>
                  <div className="bar" style={{ height: 6, borderRadius: 6, background: 'rgba(148,163,184,0.14)', overflow: 'hidden' }}>
                    <i style={{ display: 'block', height: '100%', width: `${(s.count / total) * 100}%`, background: color, borderRadius: 6 }} />
                  </div>
                </div>
              )
            })}
          </div>
          <div style={{ marginTop: 18, padding: '12px 14px', border: '1px solid rgba(124,92,255,0.25)', borderRadius: 12, background: 'linear-gradient(140deg, rgba(124,92,255,0.1), transparent)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 10.5, fontWeight: 800, letterSpacing: 1, textTransform: 'uppercase', color: '#b6a8ff', marginBottom: 6 }}>
              <IconTrend style={{ width: 13, height: 13 }} /> What to watch
            </div>
            <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.6, color: '#b3bdd0' }}>
              <b style={{ color: '#fff' }}>{hot.topic}</b> is the busiest thread right now with {hot.last24h} stories in 24 hours
              {hot.delta !== null ? ` (${hot.delta > 0 ? '+' : ''}${hot.delta}% vs yesterday)` : ''}. The next most active are{' '}
              {trending.topics.slice(1, 3).map((t) => t.topic).join(' and ')}.
            </p>
          </div>
          <div style={{ marginTop: 14 }}>
            <div style={{ fontSize: 10.5, color: 'var(--dim)', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700, marginBottom: 8 }}>Category split</div>
            <div className="tag-row">
              {trending.categories.map((c) => (
                <span className="tag" key={c.category} style={{ color: styleFor(c.category).color, background: 'rgba(148,163,184,0.08)' }}>
                  {c.category} {c.count}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
