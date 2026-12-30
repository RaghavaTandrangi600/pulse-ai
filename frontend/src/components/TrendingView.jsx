import { styleFor, sentimentColor } from '../lib/format.js'
import { useThemeMode, chartTheme } from '../lib/theme.js'
import TopicMomentum from './TopicMomentum.jsx'
import { IconTrend } from './Icons.jsx'

export default function TrendingView({ trending, onPickTopic }) {
  const theme = useThemeMode()
  const t = chartTheme(theme)
  if (!trending) return <div className="skeleton" style={{ height: 420 }} />
  const max = Math.max(...trending.topics.map((x) => Math.max(...x.series, 1)))
  const hot = trending.topics[0]
  const totalSentiment = trending.sentiment.reduce((a, b) => a + b.count, 0) || 1

  return (
    <>
      <div className="panel" style={{ marginBottom: 14 }}>
        <TopicMomentum trending={trending} height={310} />
      </div>

      <div className="chart-row" style={{ marginTop: 0 }}>
        <div className="panel" style={{ paddingBottom: 18 }}>
          <div className="panel-head">
            <h3>Topic leaderboard</h3>
            <span className="hint">24h volume vs the day before · click a row to filter the feed</span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="topic-table">
              <thead>
                <tr>
                  <th>Topic</th>
                  <th className="hide-sm">7-day shape</th>
                  <th>24h</th>
                  <th className="hide-sm">prev</th>
                  <th>change</th>
                  <th className="hide-sm">total</th>
                </tr>
              </thead>
              <tbody>
                {trending.topics.map((x, i) => (
                  <tr key={x.topic} onClick={() => onPickTopic(x.topic)}>
                    <td className="name">
                      <span
                        style={{
                          display: 'inline-block',
                          width: 6,
                          height: 6,
                          borderRadius: '50%',
                          background: t.series[i % t.series.length],
                          marginRight: 9,
                          verticalAlign: 'middle'
                        }}
                      />
                      {x.topic}
                    </td>
                    <td className="hide-sm">
                      <div className="spark">
                        {x.series.map((v, j) => (
                          <i key={j} style={{ height: `${Math.max(8, (v / max) * 100)}%`, background: t.series[i % t.series.length] }} />
                        ))}
                      </div>
                    </td>
                    <td style={{ fontWeight: 600 }}>{x.last24h}</td>
                    <td className="hide-sm" style={{ color: 'var(--dim)' }}>{x.prev24h}</td>
                    <td>
                      <span className={`delta ${x.delta === null ? 'flat' : x.delta >= 0 ? 'up' : 'down'}`}>
                        {x.delta === null ? 'new' : `${x.delta > 0 ? '+' : ''}${x.delta}%`}
                      </span>
                    </td>
                    <td className="hide-sm" style={{ color: 'var(--muted)' }}>{x.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel" style={{ paddingBottom: 18 }}>
          <div className="panel-head">
            <h3>Signal check</h3>
            <span className="hint">tone across the last 80 stories</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11, marginTop: 12 }}>
            {trending.sentiment.map((s) => (
              <div key={s.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 5 }}>
                  <span style={{ color: 'var(--muted)' }}>{s.label}</span>
                  <span className="mono" style={{ color: 'var(--text-2)', fontWeight: 600 }}>
                    {Math.round((s.count / totalSentiment) * 100)}%
                  </span>
                </div>
                <div className="bar-track">
                  <i style={{ width: `${(s.count / totalSentiment) * 100}%`, background: sentimentColor(s.label, theme) }} />
                </div>
              </div>
            ))}
          </div>

          <div className="note-box" style={{ marginTop: 18 }}>
            <div className="hd">
              <IconTrend style={{ width: 12, height: 12 }} /> What to watch
            </div>
            <p>
              <b>{hot.topic}</b> is the busiest thread right now with {hot.last24h} stories in 24 hours
              {hot.delta !== null ? ` (${hot.delta > 0 ? '+' : ''}${hot.delta}% vs yesterday)` : ''}. Next most active are{' '}
              {trending.topics.slice(1, 3).map((x) => x.topic).join(' and ')}.
            </p>
          </div>

          <div style={{ marginTop: 16 }}>
            <div className="eyebrow" style={{ marginBottom: 8 }}>Category split</div>
            <div className="tag-row">
              {trending.categories.map((c) => (
                <span className="tag" key={c.category} style={{ color: styleFor(c.category, theme).color }}>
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
