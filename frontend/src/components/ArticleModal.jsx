import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { styleFor, timeAgo, sentimentColor } from '../lib/format.js'
import { useThemeMode } from '../lib/theme.js'
import { IconClose, IconLink, IconSpark } from './Icons.jsx'

export default function ArticleModal({ article, onClose, onAsk, saved, onToggleSave }) {
  const theme = useThemeMode()
  const [full, setFull] = useState(article)
  const s = styleFor(article.category, theme)

  useEffect(() => {
    let alive = true
    api.article(article.id).then((a) => alive && setFull(a)).catch(() => {})
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => { alive = false; window.removeEventListener('keydown', onKey) }
  }, [article.id])

  const a = full || article
  return (
    <div className="overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label={a.title}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <button className="close-x" onClick={onClose} aria-label="Close"><IconClose /></button>
          <div className="cat" style={{ color: s.color }}>
            <span className="cat-dot" style={{ background: s.color }} />
            {a.category} · {a.topics.join(' / ')}
          </div>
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
              <IconSpark style={{ width: 12, height: 12 }} />
              AI brief · {a.engine === 'gemini' ? 'Gemini' : 'PULSE local engine'}
              <span className="tone" style={{ color: sentimentColor(a.sentiment?.label, theme) }}>
                {a.sentiment?.label} tone
              </span>
            </div>
            <p className="lede">{a.summary}</p>

            <h4>Key takeaways</h4>
            <div className="takeaways" style={{ marginBottom: 0 }}>
              {a.takeaways.map((t, i) => (
                <div className="takeaway" key={i}>
                  <span className="n">{i + 1}</span><span>{t}</span>
                </div>
              ))}
            </div>

            <h4>Why it matters</h4>
            <p style={{ fontSize: 12.8, lineHeight: 1.65, color: 'var(--text-2)' }}>{a.why_it_matters}</p>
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

          <div className="modal-actions">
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
