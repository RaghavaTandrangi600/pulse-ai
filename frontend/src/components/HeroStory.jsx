import { styleFor, timeAgo } from '../lib/format.js'
import { IconSpark } from './Icons.jsx'

export default function HeroStory({ lead, others, onOpen, onAsk }) {
  if (!lead) return <div className="skeleton" style={{ height: 260 }} />
  const s = styleFor(lead.category)
  return (
    <div className="hero" style={{ '--accent': s.color }}>
      <div className="hero-main">
        <div className="hero-tag">
          <IconSpark style={{ width: 13, height: 13 }} />
          Top story · {lead.category}
        </div>
        <h1 onClick={() => onOpen(lead)} style={{ cursor: 'pointer' }}>{lead.title}</h1>
        <div className="meta" style={{ marginBottom: 12 }}>
          <b>{lead.source}</b><span className="sep">·</span>
          <span>{timeAgo(lead.published)}</span><span className="sep">·</span>
          <span>{lead.reading_minutes} min read → 30 sec brief</span>
        </div>
        <p className="summary">{lead.summary}</p>
        <div className="takeaways">
          {lead.takeaways.map((t, i) => (
            <div className="takeaway" key={i}><span className="n">{i + 1}</span><span>{t}</span></div>
          ))}
        </div>
        <div className="why"><b>Why it matters · </b>{lead.why_it_matters}</div>
        <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
          <button className="btn primary" onClick={() => onOpen(lead)}>Open full brief</button>
          <button className="btn" onClick={() => onAsk(lead)}>Ask AI about this</button>
        </div>
      </div>
      <div className="hero-side">
        <div className="panel-head" style={{ marginBottom: 2 }}>
          <h3 style={{ fontSize: 12.5 }}>Also moving</h3>
          <span className="hint">ranked by signal</span>
        </div>
        {others.slice(0, 5).map((a, i) => (
          <div className="mini" key={a.id} onClick={() => onOpen(a)} style={{ cursor: 'pointer' }}>
            <span className="idx">0{i + 1}</span>
            <div className="body">
              <div className="t">{a.title}</div>
              <div className="m">{a.source} · {timeAgo(a.published)} · {a.topics[0] || a.category}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
