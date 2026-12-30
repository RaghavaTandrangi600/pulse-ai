import { useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useThemeMode, chartTheme } from '../lib/theme.js'
import { prettyDate } from '../lib/format.js'

export default function TopicMomentum({ trending, height = 262 }) {
  const theme = useThemeMode()
  const t = chartTheme(theme)
  const topics = trending?.topics || []
  const [hidden, setHidden] = useState([])
  const shown = topics.slice(0, 5)
  const key = shown.map((x) => x.topic).join(',')

  const data = useMemo(() => {
    if (!trending) return []
    return trending.dates.map((d, i) => {
      const row = { date: prettyDate(d) }
      shown.forEach((x) => { row[x.topic] = x.series[i] })
      return row
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trending, key])

  if (!trending) return <div className="skeleton" style={{ height }} />

  return (
    <>
      <div className="panel-head">
        <h3>Topic momentum</h3>
        <span className="hint">stories per day · last 7 days</span>
        <div className="right legend">
          {shown.map((x, i) => (
            <button
              key={x.topic}
              className={`legend-chip ${hidden.includes(x.topic) ? 'off' : ''}`}
              onClick={() => setHidden((h) => (h.includes(x.topic) ? h.filter((y) => y !== x.topic) : [...h, x.topic]))}
              aria-pressed={!hidden.includes(x.topic)}
            >
              <i style={{ background: t.series[i % t.series.length] }} />
              {x.topic}
            </button>
          ))}
        </div>
      </div>
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} margin={{ top: 12, right: 6, left: -24, bottom: 0 }}>
          <defs>
            {shown.map((x, i) => (
              <linearGradient key={x.topic} id={`g-${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={t.series[i % t.series.length]} stopOpacity={0.28} />
                <stop offset="100%" stopColor={t.series[i % t.series.length]} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid stroke={t.grid} vertical={false} />
          <XAxis dataKey="date" tick={{ fill: t.axis, fontSize: 11 }} axisLine={false} tickLine={false} dy={4} />
          <YAxis tick={{ fill: t.axis, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} width={44} />
          <Tooltip
            contentStyle={{
              background: t.tooltipBg,
              border: `1px solid ${t.tooltipBorder}`,
              borderRadius: 10,
              fontSize: 12,
              boxShadow: '0 18px 40px -24px rgba(0,0,0,.5)'
            }}
            labelStyle={{ color: t.tooltipText, fontWeight: 600, marginBottom: 4 }}
            itemStyle={{ padding: 0 }}
            cursor={{ stroke: t.tooltipBorder }}
          />
          {shown.map((x, i) => (
            hidden.includes(x.topic) ? null : (
              <Area
                key={x.topic}
                type="monotone"
                dataKey={x.topic}
                stroke={t.series[i % t.series.length]}
                strokeWidth={1.8}
                fill={`url(#g-${i})`}
                dot={false}
                isAnimationActive={false}
                activeDot={{ r: 3, strokeWidth: 0 }}
              />
            )
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </>
  )
}
