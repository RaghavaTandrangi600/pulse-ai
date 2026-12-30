import { styleFor, timeAgo } from '../lib/format.js'
import { useThemeMode } from '../lib/theme.js'
import { IconSpark } from './Icons.jsx'

export default function HeroStory({ lead, others, onOpen, onAsk }) {
  const theme = useThemeMode()
  if (!lead) return <div className="skeleton" style={{ height: 300 }} />
  const s = styleFor(lead.category, theme)
  return (
    <div className="hero">
      <div className="hero-main">
        <span className="hero-tag">
          <IconSpark style={{ width: 12, height: 12 }} />
          {lead.category} · Top story
        </span>
        <h1 className="clickable" onClick={() => onOpen(lead)}>{lead.title}</h1>
        <div className="meta" style={{ display: 'flex', gap: 7, fontSize: 11.5, color: 'var(--dim)', marginBottom: 14, flexWrap: 'wrap' }}>
          <b style={{ color: 'var(--muted)', fontWeight: 500 }}>{lead.source}</b>
          <span className="sep">·</span>
          <span>{timeAgo(lead.published)}</span>
          <span className="sep">·</span>
          <span>{lead.reading_minutes} min read → 30 sec brief</span>
        </div>
        <p className="summary">{lead.summary}</p>
        <div className="takeaways">
          {lead.takeaways.map((t, i) => (
            <div className="takeaway" key={i}><span className="n">{i + 1}</span><span>{t}</span></div>
          ))}
        </div>
        <div className="why"><b>Why it matters</b>{lead.why_it_matters}</div>
        <div className="hero-actions">
          <button className="btn primary" onClick={() => onOpen(lead)}>Open full brief</button>
          <button className="btn" onClick={() => onAsk(lead)}>Ask AI about this</button>
        </div>
      </div>

      <div className="hero-side">
        <div className="side-head">
          <h3>Also moving</h3>
          <span>ranked by signal</span>
        </div>
        {others.slice(0, 5).map((a, i) => (
          <div className="mini" key={a.id} onClick={() => onOpen(a)}>
            <span className="idx">{String(i + 1).padStart(2, '0')}</span>
            <div className="body">
              <div className="t">{a.title}</div>
              <div className="m">{a.source} · {timeAgo(a.published)} · {a.topics?.[0] || a.category}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
