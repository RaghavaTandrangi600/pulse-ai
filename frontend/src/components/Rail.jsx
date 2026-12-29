import { IconPulse, IconGrid, IconFeed, IconTrend, IconBookmark } from './Icons.jsx'

const NAV = [
  { id: 'overview', label: 'Dashboard', Icon: IconGrid },
  { id: 'feed', label: 'Feed', Icon: IconFeed },
  { id: 'trending', label: 'Trending', Icon: IconTrend },
  { id: 'saved', label: 'Saved', Icon: IconBookmark }
]

export default function Rail({ view, setView, savedCount }) {
  return (
    <aside className="rail">
      <div className="brand-mark" title="PULSE AI">
        <IconPulse style={{ color: '#fff' }} />
      </div>
      {NAV.map(({ id, label, Icon }) => (
        <button
          key={id}
          className={`rail-btn ${view === id ? 'active' : ''}`}
          onClick={() => setView(id)}
          title={label}
          aria-label={label}
        >
          <Icon />
        </button>
      ))}
      <div className="rail-spacer" />
      <div className="avatar" title="Raghava">TR</div>
    </aside>
  )
}
