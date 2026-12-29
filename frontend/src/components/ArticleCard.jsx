import { styleFor, timeAgo } from '../lib/format.js'
import { IconBookmark, IconChat, IconLink } from './Icons.jsx'

export default function ArticleCard({ a, onOpen, onAsk, saved, onToggleSave }) {
  const s = styleFor(a.category)
  return (
    <article className="card" style={{ '--accent': s.color }}>
      <div
        className="thumb"
        style={{ '--thumb-bg': `linear-gradient(135deg, ${s.from}, ${s.to})`, '--cat': s.color }}
      >
        <span className="glyph">{s.glyph}</span>
        <span className="cat">{a.category}</span>
        <span className="src">{a.source}</span>
      </div>
      <div className="card-body">
        <h3 onClick={() => onOpen(a)} style={{ cursor: 'pointer' }}>{a.title}</h3>
        <div className="meta">
          <b>{a.source}</b>
          <span className="sep">·</span>
          <span>{timeAgo(a.published)}</span>
          <span className="sep">·</span>
          <span>{a.reading_minutes} min read</span>
        </div>
        <p className="summary">{a.summary}</p>
        <div className="takeaways">
          {a.takeaways.slice(0, 3).map((t, i) => (
            <div className="takeaway" key={i}>
              <span className="n">{i + 1}</span>
              <span>{t}</span>
            </div>
          ))}
        </div>
        {a.why_it_matters ? (
          <div className="why"><b>Why it matters</b>{a.why_it_matters}</div>
        ) : null}
        <div className="card-foot">
          <button className={`btn ghost ${saved ? 'saved-on' : ''}`} onClick={() => onToggleSave(a.id)} title="Save for later">
            <IconBookmark style={{ width: 13, height: 13, fill: saved ? 'currentColor' : 'none' }} />
            {saved ? 'Saved' : 'Save'}
          </button>
          <button className="btn ghost" onClick={() => onAsk(a)} title="Ask the assistant about this">
            <IconChat style={{ width: 13, height: 13 }} />
          </button>
          <a className="btn ghost" href={a.url} target="_blank" rel="noreferrer" title="Open the original article">
            <IconLink style={{ width: 13, height: 13 }} />
          </a>
          <span className="score">AI {Math.round(a.importance)}</span>
        </div>
      </div>
    </article>
  )
}
