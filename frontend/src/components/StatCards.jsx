import { IconLayers, IconTarget, IconSpark, IconClock } from './Icons.jsx'
import { shortNum } from '../lib/format.js'

export default function StatCards({ stats, todayCount }) {
  if (!stats) {
    return (
      <div className="stat-grid">
        {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 104 }} />)}
      </div>
    )
  }
  const cards = [
    {
      label: 'Articles tracked', value: shortNum(stats.articles), Icon: IconLayers,
      foot: <><b>{todayCount}</b> published in the last 24h</>
    },
    {
      label: 'Live sources', value: stats.sources, Icon: IconTarget,
      foot: <>RSS feeds, no manual curation</>
    },
    {
      label: 'AI briefs', value: shortNum(stats.summaries), Icon: IconSpark,
      foot: <>{stats.engine === 'gemini' ? 'Gemini 2.5 Flash' : 'Offline NLP engine'}</>
    },
    {
      label: 'Reading saved', value: `${Math.round(stats.minutes_saved / 60)}h`, Icon: IconClock,
      foot: <>{stats.minutes_saved} minutes of articles skipped</>
    }
  ]
  return (
    <div className="stat-grid">
      {cards.map((c) => (
        <div className="stat" key={c.label}>
          <div className="label">
            <span className="ico"><c.Icon /></span>
            {c.label}
          </div>
          <div className="value">{c.value}</div>
          <div className="foot">{c.foot}</div>
        </div>
      ))}
    </div>
  )
}
