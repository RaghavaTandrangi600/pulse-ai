export default function InterestPicker({ topics, interests, toggle, clear }) {
  if (!topics?.length) return null
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap', marginBottom: 16 }}>
      <span className="eyebrow" style={{ marginRight: 4 }}>Interests</span>
      {topics.map((t) => (
        <button
          key={t}
          className={`chip ${interests.includes(t) ? 'active' : ''}`}
          onClick={() => toggle(t)}
          aria-pressed={interests.includes(t)}
          style={{ padding: '5px 11px', fontSize: 11.5 }}
        >
          {interests.includes(t) ? '✓ ' : '+ '}{t}
        </button>
      ))}
      {interests.length ? (
        <button className="btn ghost small" onClick={clear}>Reset</button>
      ) : (
        <span style={{ fontSize: 11.5, color: 'var(--dim)' }}>pick a few and the feed re-ranks</span>
      )}
    </div>
  )
}
