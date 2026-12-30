import { styleFor, timeAgo } from '../lib/format.js'
import { useThemeMode } from '../lib/theme.js'
import { IconBookmark, IconChat, IconLink } from './Icons.jsx'

export default function ArticleCard({ a, onOpen, onAsk, saved, onToggleSave, feature }) {
  const theme = useThemeMode()
  const s = styleFor(a.category, theme)
  return (
    <article className={`card ${feature ? 'feature' : ''}`}>
      <div className="card-top">
        <span className="cat-dot" style={{ background: s.color }} />
        <span className="cat-name" style={{ color: s.color }}>{a.category}</span>
        <span className="src">{a.source}</span>
      </div>

      <h3 className="clickable" onClick={() => onOpen(a)}>{a.title}</h3>

      <div className="meta">
        <span>{timeAgo(a.published)}</span>
        <span className="sep">·</span>
        <span>{a.reading_minutes} min read</span>
        <span className="sep">·</span>
        <span>{a.topics?.[0] || a.category}</span>
      </div>

      <p className="summary">{a.summary}</p>

      {a.takeaways?.length ? (
        <div className="takeaways">
          {a.takeaways.slice(0, 3).map((t, i) => (
            <div className="takeaway" key={i}>
              <span className="n">{i + 1}</span>
              <span>{t}</span>
            </div>
          ))}
        </div>
      ) : null}

      {a.why_it_matters ? (
        <div className="why"><b>Why it matters</b>{a.why_it_matters}</div>
      ) : null}

      <div className="card-foot">
        <button
          className={`btn ghost ${saved ? 'saved-on' : ''}`}
          onClick={() => onToggleSave(a.id)}
          title="Save for later"
          aria-pressed={saved}
        >
          <IconBookmark style={{ fill: saved ? 'currentColor' : 'none' }} />
          {saved ? 'Saved' : 'Save'}
        </button>
        <button className="btn ghost" onClick={() => onAsk(a)} title="Ask the assistant about this" aria-label="Ask the assistant about this story">
          <IconChat />
        </button>
        <a className="btn ghost" href={a.url} target="_blank" rel="noreferrer" title="Open the original article" aria-label="Open the original article">
          <IconLink />
        </a>
        <span className="score">SIGNAL {Math.round(a.importance)}</span>
      </div>
    </article>
  )
}
