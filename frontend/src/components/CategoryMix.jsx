import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { styleFor } from '../lib/format.js'
import { useThemeMode, chartTheme } from '../lib/theme.js'

export default function CategoryMix({ trending, total }) {
  const theme = useThemeMode()
  const t = chartTheme(theme)
  if (!trending) return <div className="skeleton" style={{ height: 262 }} />
  const cats = trending.categories.slice(0, 6)
  const data = cats.map((c) => ({ name: c.category, value: c.count, color: styleFor(c.category, theme).color }))
  const peak = Math.max(...cats.map((c) => c.count), 1)
  return (
    <>
      <div className="panel-head">
        <h3>Coverage mix</h3>
        <span className="hint">by category</span>
      </div>
      <div className="donut-wrap" style={{ height: 156 }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={48} outerRadius={68} paddingAngle={2} stroke="none" isAnimationActive={false}>
              {data.map((d) => <Cell key={d.name} fill={d.color} />)}
            </Pie>
            <Tooltip
              contentStyle={{
                background: t.tooltipBg,
                border: `1px solid ${t.tooltipBorder}`,
                borderRadius: 10,
                fontSize: 12
              }}
              itemStyle={{ color: t.tooltipText }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center">
          <div>
            <div className="n">{total ?? data.reduce((s, d) => s + d.value, 0)}</div>
            <div className="t">stories</div>
          </div>
        </div>
      </div>
      <div className="cat-list" style={{ padding: '6px 0 12px' }}>
        {cats.map((c) => (
          <div className="cat-row" key={c.category}>
            <span className="name">{c.category}</span>
            <span className="bar"><i style={{ width: `${Math.round((c.count / peak) * 100)}%`, background: styleFor(c.category, theme).color }} /></span>
            <span className="n">{c.count}</span>
          </div>
        ))}
      </div>
    </>
  )
}
