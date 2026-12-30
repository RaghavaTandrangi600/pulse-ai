import { IconPulse, IconGrid, IconFeed, IconTrend, IconBookmark } from './Icons.jsx'

const NAV = [
  { id: 'overview', label: 'Dashboard', Icon: IconGrid },
  { id: 'feed', label: 'Feed', Icon: IconFeed },
  { id: 'trending', label: 'Trending', Icon: IconTrend },
  { id: 'saved', label: 'Saved', Icon: IconBookmark }
]

export const NAV_ITEMS = NAV

export default function Rail({ view, setView, savedCount }) {
  return (
    <aside className="rail">
      <div className="brand">
        <div className="brand-mark" title="PULSE AI" aria-hidden="true">
          <IconPulse />
        </div>
        <div className="brand-text">
          <span className="brand-name">PULSE AI</span>
          <span className="brand-sub">Signal desk</span>
        </div>
      </div>

      <nav className="rail-group" aria-label="Sections">
        <span className="rail-label">Workspace</span>
        {NAV.map(({ id, label, Icon }) => (
          <button
            key={id}
            className={`rail-btn ${view === id ? 'active' : ''}`}
            onClick={() => setView(id)}
            title={label}
            aria-label={label}
            aria-current={view === id ? 'page' : undefined}
          >
            <Icon />
            <span className="label">{label}</span>
            {id === 'saved' && savedCount ? <span className="count">{savedCount}</span> : null}
          </button>
        ))}
      </nav>

      <div className="rail-spacer" />

      <div className="rail-foot">
        <div className="avatar" title="Raghava">TR</div>
        <div className="who">
          <span className="n">Raghava</span>
          <span className="r">Reader</span>
        </div>
      </div>
    </aside>
  )
}

export function MobileNav({ view, setView, savedCount }) {
  return (
    <nav className="mobile-nav" aria-label="Sections">
      {NAV.map(({ id, label, Icon }) => (
        <button
          key={id}
          className={view === id ? 'active' : ''}
          onClick={() => setView(id)}
          aria-current={view === id ? 'page' : undefined}
        >
          <Icon />
          {label}
          {id === 'saved' && savedCount ? <span className="badge">{savedCount}</span> : null}
        </button>
      ))}
    </nav>
  )
}
