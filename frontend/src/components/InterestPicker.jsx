export default function InterestPicker({ topics, interests, toggle, clear }) {
  if (!topics?.length) return null
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
      <span style={{ fontSize: 11, color: 'var(--dim)', textTransform: 'uppercase', letterSpacing: '.9px', fontWeight: 700 }}>
        Your interests
      </span>
      {topics.map((t) => (
        <button
          key={t}
          className={`chip ${interests.includes(t) ? 'active' : ''}`}
          onClick={() => toggle(t)}
          style={{ padding: '5px 11px', fontSize: 11.5 }}
        >
          {interests.includes(t) ? '✓ ' : '+ '}{t}
        </button>
      ))}
      {interests.length ? (
        <button className="btn ghost small" onClick={clear}>reset</button>
      ) : (
        <span style={{ fontSize: 11, color: 'var(--dim)' }}>pick a few and the feed re-ranks</span>
      )}
    </div>
  )
}
