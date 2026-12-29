export default function Ticker({ articles }) {
  if (!articles?.length) return null
  const items = [...articles, ...articles]
  return (
    <div className="ticker">
      <div className="ticker-label">
        <span className="dot" /> BREAKING
      </div>
      <div className="ticker-track">
        {items.map((a, i) => (
          <span className="ticker-item" key={a.id + '-' + i}>
            <b>{a.title.length > 96 ? a.title.slice(0, 96) + '…' : a.title}</b>
            <span className="src">{a.source}</span>
          </span>
        ))}
      </div>
    </div>
  )
}
