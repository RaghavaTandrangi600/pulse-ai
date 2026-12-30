export default function FilterBar({ categories, category, setCategory, source, setSource, sources, sort, setSort, count }) {
  return (
    <div className="filters">
      <button className={`chip ${category === 'All' ? 'active' : ''}`} onClick={() => setCategory('All')}>
        All<span className="n">{categories.reduce((s, c) => s + c.count, 0)}</span>
      </button>
      {categories.map((c) => (
        <button
          key={c.category}
          className={`chip ${category === c.category ? 'active' : ''}`}
          onClick={() => setCategory(c.category)}
          aria-pressed={category === c.category}
        >
          {c.category}<span className="n">{c.count}</span>
        </button>
      ))}
      <div className="filter-selects">
      <select className="select" value={source} onChange={(e) => setSource(e.target.value)} aria-label="Filter by source">
        <option value="All">All sources</option>
        {sources.map((s) => <option key={s.source} value={s.source}>{s.source}</option>)}
      </select>
      <select className="select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort stories">
        <option value="latest">Newest first</option>
        <option value="importance">Most important</option>
        <option value="personalized">For you</option>
      </select>
      </div>
      <span className="count">{count} stories</span>
    </div>
  )
}
