import { useEffect, useRef, useState } from 'react'
import { api } from '../api.js'
import { IconChat, IconClose, IconSend, IconPulse } from './Icons.jsx'

const SUGGESTIONS = [
  'What happened with Gemini this week?',
  'Summarise the cybersecurity stories',
  'Which chip stories actually matter?',
  'What should a CS student watch this week?'
]

export default function ChatDock({ open, setOpen, seedQuestion, clearSeed }) {
  const [messages, setMessages] = useState([
    {
      role: 'ai',
      welcome: true,
      text: "I'm PULSE AI. I read every story in the feed and answer from them directly — ask about a company, a topic, or what changed this week."
    }
  ])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const logRef = useRef(null)

  const ask = async (text) => {
    const q = (text || '').trim()
    if (!q || busy) return
    // Earlier turns travel with the request so follow-ups resolve, but the new
    // question is always the question the model is asked to answer.
    const history = messages.filter((m) => !m.welcome).map((m) => ({ role: m.role, text: m.text }))
    setMessages((m) => [...m, { role: 'user', text: q }])
    setInput('')
    setBusy(true)
    try {
      const res = await api.chat(q, history)
      setMessages((m) => [...m, { role: 'ai', text: res.answer, sources: res.sources }])
    } catch (e) {
      setMessages((m) => [...m, { role: 'ai', failed: true, text: `The assistant could not answer: ${e.message}` }])
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (seedQuestion && open) {
      ask(seedQuestion)
      clearSeed?.()
    }
  }, [seedQuestion, open])

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, busy])

  if (!open) {
    return (
      <button className="chat-fab" onClick={() => setOpen(true)}>
        <IconChat /> Ask PULSE AI
      </button>
    )
  }

  return (
    <div className="chat-panel" role="dialog" aria-label="PULSE AI assistant">
      <div className="chat-head">
        <div className="brand-mark" aria-hidden="true">
          <IconPulse />
        </div>
        <div>
          <div className="t">PULSE AI assistant</div>
          <div className="s">grounded in {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}'s feed</div>
        </div>
        <button className="icon-btn" style={{ marginLeft: 'auto', width: 30, height: 30 }} onClick={() => setOpen(false)} aria-label="Close assistant">
          <IconClose style={{ width: 14, height: 14 }} />
        </button>
      </div>

      <div className="chat-log" ref={logRef}>
        {messages.map((m, i) => (
          <div className={`msg ${m.role} ${m.failed ? 'failed' : ''}`} key={i}>
            {m.text}
            {m.sources?.length ? (
              <div className="srcs">
                {m.sources.map((s, j) => (
                  <a key={j} href={s.url} target="_blank" rel="noreferrer">[{j + 1}] {s.source} — {s.title.slice(0, 58)}…</a>
                ))}
              </div>
            ) : null}
          </div>
        ))}
        {busy ? (
          <div className="msg ai"><span className="typing"><i /><i /><i /></span></div>
        ) : null}
      </div>

      <div className="suggest">
        {SUGGESTIONS.map((s) => (
          <button key={s} onClick={() => ask(s)}>{s}</button>
        ))}
      </div>

      <form className="chat-input" onSubmit={(e) => { e.preventDefault(); ask(input) }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about any story…"
          aria-label="Ask the assistant"
        />
        <button className="send" type="submit" aria-label="Send"><IconSend /></button>
      </form>
    </div>
  )
}
