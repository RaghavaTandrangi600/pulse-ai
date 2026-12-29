import { useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { SERIES_COLORS } from '../lib/palette.js'
import { prettyDate } from '../lib/format.js'

export default function TopicMomentum({ trending, height = 268 }) {
  const topics = trending?.topics || []
  const [hidden, setHidden] = useState([])
  const shown = topics.slice(0, 5)

  const data = useMemo(() => {
    if (!trending) return []
    return trending.dates.map((d, i) => {
      const row = { date: prettyDate(d) }
      shown.forEach((t) => { row[t.topic] = t.series[i] })
      return row
    })
  }, [trending, shown.map((t) => t.topic).join(',')])

  if (!trending) return <div className="skeleton" style={{ height }} />

  return (
    <>
      <div className="panel-head">
        <h3>Topic momentum</h3>
        <span className="hint">stories per day, last 7 days</span>
        <div className="right legend">
          {shown.map((t, i) => (
            <button
              key={t.topic}
              className={`legend-chip ${hidden.includes(t.topic) ? 'off' : ''}`}
              onClick={() => setHidden((h) => (h.includes(t.topic) ? h.filter((x) => x !== t.topic) : [...h, t.topic]))}
            >
              <i style={{ background: SERIES_COLORS[i % SERIES_COLORS.length] }} />
              {t.topic}
            </button>
          ))}
        </div>
      </div>
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} margin={{ top: 10, right: 6, left: -22, bottom: 0 }}>
          <defs>
            {shown.map((t, i) => (
              <linearGradient key={t.topic} id={`g-${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={SERIES_COLORS[i % SERIES_COLORS.length]} stopOpacity={0.45} />
                <stop offset="100%" stopColor={SERIES_COLORS[i % SERIES_COLORS.length]} stopOpacity={0.02} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid stroke="rgba(148,163,184,0.09)" vertical={false} />
          <XAxis dataKey="date" tick={{ fill: '#5b667c', fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: '#5b667c', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} width={44} />
          <Tooltip
            contentStyle={{ background: '#0b1019', border: '1px solid rgba(148,163,184,0.22)', borderRadius: 10, fontSize: 12 }}
            labelStyle={{ color: '#e9eef8', fontWeight: 700, marginBottom: 4 }}
            itemStyle={{ padding: 0 }}
            cursor={{ stroke: 'rgba(124,92,255,0.4)' }}
          />
          {shown.map((t, i) => (
            hidden.includes(t.topic) ? null : (
              <Area
                key={t.topic}
                type="monotone"
                dataKey={t.topic}
                stroke={SERIES_COLORS[i % SERIES_COLORS.length]}
                strokeWidth={2}
                fill={`url(#g-${i})`}
                dot={false}
                isAnimationActive={false}
                activeDot={{ r: 3.5, strokeWidth: 0 }}
              />
            )
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </>
  )
}
