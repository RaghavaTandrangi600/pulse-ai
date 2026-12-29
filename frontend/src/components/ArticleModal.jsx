import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { styleFor, timeAgo, SENTIMENT_COLOR } from '../lib/format.js'
import { IconClose, IconLink, IconSpark } from './Icons.jsx'

export default function ArticleModal({ article, onClose, onAsk, saved, onToggleSave }) {
  const [full, setFull] = useState(article)
  const s = styleFor(article.category)

  useEffect(() => {
    let alive = true
    api.article(article.id).then((a) => alive && setFull(a)).catch(() => {})
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => { alive = false; window.removeEventListener('keydown', onKey) }
  }, [article.id])

  const a = full || article
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div
          className="modal-hero"
          style={{ '--thumb-bg': `linear-gradient(135deg, ${s.from}, ${s.to})`, '--cat': s.color }}
        >
          <button className="close-x" onClick={onClose}><IconClose style={{ width: 15, height: 15 }} /></button>
          <div className="cat">{a.category} · {a.topics.join(' / ')}</div>
          <h2>{a.title}</h2>
          <div className="meta">
            <b>{a.source}</b><span className="sep">·</span>
            <span>{a.author || 'Staff'}</span><span className="sep">·</span>
            <span>{timeAgo(a.published)}</span><span className="sep">·</span>
            <span>{a.reading_minutes} min read</span>
          </div>
        </div>
        <div className="modal-body">
          <div className="ai-block">
            <div className="hd">
              <IconSpark style={{ width: 13, height: 13 }} />
              AI brief · {a.engine === 'gemini' ? 'Gemini' : 'PULSE local engine'}
              <span style={{ marginLeft: 'auto', color: SENTIMENT_COLOR[a.sentiment?.label] || 'var(--muted)', textTransform: 'none', letterSpacing: 0 }}>
                {a.sentiment?.label} tone
              </span>
            </div>
            <p style={{ margin: '0 0 12px', fontSize: 13.5, lineHeight: 1.65, color: '#cfd8e6' }}>{a.summary}</p>
            <h4 style={{ marginBottom: 8 }}>Key takeaways</h4>
            <div className="takeaways">
              {a.takeaways.map((t, i) => (
                <div className="takeaway" key={i} style={{ '--accent': s.color }}>
                  <span className="n">{i + 1}</span><span>{t}</span>
                </div>
              ))}
            </div>
            <h4 style={{ marginBottom: 6 }}>Why it matters</h4>
            <p style={{ margin: 0, fontSize: 12.8, lineHeight: 1.6, color: '#b3bdd0' }}>{a.why_it_matters}</p>
          </div>

          {a.keywords?.length ? (
            <div className="tag-row">
              {a.keywords.map((k) => <span className="tag" key={k}>{k}</span>)}
            </div>
          ) : null}

          <div>
            <h4>Original article{a.word_count ? ` · ${a.word_count} words` : ''}</h4>
            <div className="article-text">{a.body || a.description}</div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <a className="btn primary" href={a.url} target="_blank" rel="noreferrer">
              <IconLink /> Read on {a.source}
            </a>
            <button className="btn" onClick={() => onAsk(a)}>Ask AI about this</button>
            <button className="btn" onClick={() => onToggleSave(a.id)}>{saved ? 'Saved' : 'Save for later'}</button>
          </div>
        </div>
      </div>
    </div>
  )
}
